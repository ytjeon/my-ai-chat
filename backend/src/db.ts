import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { config } from './config.js';
import type { AppSettings, ChatRecord, MessageRecord, MessageStats } from './types.js';

const dbDir = path.dirname(config.dbPath);
fs.mkdirSync(dbDir, { recursive: true });

const db = new DatabaseSync(config.dbPath);
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

db.exec(`
  CREATE TABLE IF NOT EXISTS chats (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    model TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS messages (
    id TEXT PRIMARY KEY,
    chat_id TEXT NOT NULL,
    role TEXT NOT NULL,
    content TEXT NOT NULL,
    thinking TEXT,
    images_json TEXT,
    model TEXT,
    stats_json TEXT,
    created_at TEXT NOT NULL,
    FOREIGN KEY (chat_id) REFERENCES chats(id) ON DELETE CASCADE
  );

  CREATE INDEX IF NOT EXISTS idx_messages_chat_id_created
    ON messages(chat_id, created_at);

  CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );
`);

const DEFAULT_SETTINGS: AppSettings = {
  ollamaUrl: config.ollamaBaseUrl,
  defaultModel: config.defaultModel,
  systemPrompt:
    '당신은 로컬 환경에서 실행 중인 Gemma 4 기반의 친절하고 유능한 AI 어시스턴트입니다. 사용자의 질문에 명확하고 정확하게 답변하며, 필요할 때는 마크다운과 코드 블록을 활용해 보기 쉽게 정리해 주세요.',
  temperature: 0.7,
  topP: 0.9,
  enableThinking: true,
};

interface ChatRow {
  id: string;
  title: string;
  model: string;
  created_at: string;
  updated_at: string;
  message_count?: number;
  last_message?: string | null;
}

interface MessageRow {
  id: string;
  chat_id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  thinking: string | null;
  images_json: string | null;
  model: string | null;
  stats_json: string | null;
  created_at: string;
}

function mapChatRow(row: ChatRow): ChatRecord {
  return {
    id: row.id,
    title: row.title,
    model: row.model,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    messageCount: typeof row.message_count === 'number' ? row.message_count : undefined,
    lastMessage: row.last_message ?? null,
  };
}

function mapMessageRow(row: MessageRow): MessageRecord {
  return {
    id: row.id,
    chatId: row.chat_id,
    role: row.role,
    content: row.content,
    thinking: row.thinking ?? null,
    images: row.images_json ? (JSON.parse(row.images_json) as string[]) : [],
    model: row.model ?? null,
    stats: row.stats_json ? (JSON.parse(row.stats_json) as MessageStats) : null,
    createdAt: row.created_at,
  };
}

export function listChats(): ChatRecord[] {
  const stmt = db.prepare(`
    SELECT
      c.id,
      c.title,
      c.model,
      c.created_at,
      c.updated_at,
      COUNT(m.id) AS message_count,
      (
        SELECT content FROM messages m2
        WHERE m2.chat_id = c.id
        ORDER BY m2.created_at DESC
        LIMIT 1
      ) AS last_message
    FROM chats c
    LEFT JOIN messages m ON m.chat_id = c.id
    GROUP BY c.id
    ORDER BY c.updated_at DESC
  `);
  const rows = stmt.all() as unknown as ChatRow[];
  return rows.map(mapChatRow);
}

export function getChat(id: string): ChatRecord | null {
  const stmt = db.prepare('SELECT id, title, model, created_at, updated_at FROM chats WHERE id = ?');
  const row = stmt.get(id) as unknown as ChatRow | undefined;
  return row ? mapChatRow(row) : null;
}

export function createChat(params: { title?: string; model?: string } = {}): ChatRecord {
  const settings = getSettings();
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  const title = (params.title ?? '').trim() || '새 대화';
  const model = (params.model ?? '').trim() || settings.defaultModel;

  const stmt = db.prepare(
    'INSERT INTO chats (id, title, model, created_at, updated_at) VALUES (?, ?, ?, ?, ?)'
  );
  stmt.run(id, title, model, now, now);

  return {
    id,
    title,
    model,
    createdAt: now,
    updatedAt: now,
    messageCount: 0,
    lastMessage: null,
  };
}

export function updateChat(
  id: string,
  updates: { title?: string; model?: string }
): ChatRecord | null {
  const existing = getChat(id);
  if (!existing) return null;

  const nextTitle = updates.title !== undefined ? updates.title.trim() || existing.title : existing.title;
  const nextModel = updates.model !== undefined ? updates.model.trim() || existing.model : existing.model;
  const now = new Date().toISOString();

  const stmt = db.prepare('UPDATE chats SET title = ?, model = ?, updated_at = ? WHERE id = ?');
  stmt.run(nextTitle, nextModel, now, id);

  return {
    ...existing,
    title: nextTitle,
    model: nextModel,
    updatedAt: now,
  };
}

export function touchChat(id: string): void {
  const now = new Date().toISOString();
  db.prepare('UPDATE chats SET updated_at = ? WHERE id = ?').run(now, id);
}

export function deleteChat(id: string): boolean {
  const result = db.prepare('DELETE FROM chats WHERE id = ?').run(id);
  return Number(result.changes) > 0;
}

export function listMessages(chatId: string): MessageRecord[] {
  const stmt = db.prepare(
    `SELECT id, chat_id, role, content, thinking, images_json, model, stats_json, created_at
     FROM messages
     WHERE chat_id = ?
     ORDER BY created_at ASC, rowid ASC`
  );
  const rows = stmt.all(chatId) as unknown as MessageRow[];
  return rows.map(mapMessageRow);
}

export function addMessage(params: {
  chatId: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  thinking?: string | null;
  images?: string[];
  model?: string | null;
  stats?: MessageStats | null;
}): MessageRecord {
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  const images = params.images ?? [];
  const imagesJson = images.length > 0 ? JSON.stringify(images) : null;
  const statsJson = params.stats ? JSON.stringify(params.stats) : null;
  const thinking = params.thinking ?? null;
  const model = params.model ?? null;

  db.prepare(
    `INSERT INTO messages (id, chat_id, role, content, thinking, images_json, model, stats_json, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(id, params.chatId, params.role, params.content, thinking, imagesJson, model, statsJson, now);

  touchChat(params.chatId);

  return {
    id,
    chatId: params.chatId,
    role: params.role,
    content: params.content,
    thinking,
    images,
    model,
    stats: params.stats ?? null,
    createdAt: now,
  };
}

export function deleteMessage(messageId: string): boolean {
  const result = db.prepare('DELETE FROM messages WHERE id = ?').run(messageId);
  return Number(result.changes) > 0;
}

export function getSettings(): AppSettings {
  const rows = db.prepare('SELECT key, value FROM settings').all() as unknown as Array<{
    key: string;
    value: string;
  }>;
  const map = new Map(rows.map((r) => [r.key, r.value]));

  const parseNumber = (key: string, fallback: number): number => {
    const raw = map.get(key);
    if (raw === undefined) return fallback;
    const n = Number(raw);
    return Number.isFinite(n) ? n : fallback;
  };

  return {
    ollamaUrl: (map.get('ollamaUrl') ?? DEFAULT_SETTINGS.ollamaUrl).replace(/\/+$/, ''),
    defaultModel: map.get('defaultModel') ?? DEFAULT_SETTINGS.defaultModel,
    systemPrompt: map.get('systemPrompt') ?? DEFAULT_SETTINGS.systemPrompt,
    temperature: parseNumber('temperature', DEFAULT_SETTINGS.temperature),
    topP: parseNumber('topP', DEFAULT_SETTINGS.topP),
    enableThinking:
      map.get('enableThinking') !== undefined
        ? map.get('enableThinking') === 'true'
        : DEFAULT_SETTINGS.enableThinking,
  };
}

export function updateSettings(partial: Partial<AppSettings>): AppSettings {
  const current = getSettings();
  const next: AppSettings = {
    ollamaUrl:
      partial.ollamaUrl !== undefined
        ? partial.ollamaUrl.trim().replace(/\/+$/, '') || DEFAULT_SETTINGS.ollamaUrl
        : current.ollamaUrl,
    defaultModel:
      partial.defaultModel !== undefined
        ? partial.defaultModel.trim() || DEFAULT_SETTINGS.defaultModel
        : current.defaultModel,
    systemPrompt:
      partial.systemPrompt !== undefined ? partial.systemPrompt : current.systemPrompt,
    temperature:
      typeof partial.temperature === 'number' && Number.isFinite(partial.temperature)
        ? Math.min(2, Math.max(0, partial.temperature))
        : current.temperature,
    topP:
      typeof partial.topP === 'number' && Number.isFinite(partial.topP)
        ? Math.min(1, Math.max(0.05, partial.topP))
        : current.topP,
    enableThinking:
      typeof partial.enableThinking === 'boolean'
        ? partial.enableThinking
        : current.enableThinking,
  };

  const upsert = db.prepare(
    'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value'
  );
  upsert.run('ollamaUrl', next.ollamaUrl);
  upsert.run('defaultModel', next.defaultModel);
  upsert.run('systemPrompt', next.systemPrompt);
  upsert.run('temperature', String(next.temperature));
  upsert.run('topP', String(next.topP));
  upsert.run('enableThinking', String(next.enableThinking));

  return next;
}
