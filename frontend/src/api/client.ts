import type { AppSettings, ChatRecord, HealthStatus, MessageRecord, OllamaModelInfo } from '../types';

async function fetchJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
    ...init,
  });

  if (!res.ok) {
    let errorMsg = `요청 실패 (HTTP ${res.status})`;
    try {
      const data = (await res.json()) as { error?: string };
      if (data.error) errorMsg = data.error;
    } catch {
      // ignore
    }
    throw new Error(errorMsg);
  }

  return (await res.json()) as T;
}

export const api = {
  getHealth: () => fetchJson<HealthStatus>('/api/health'),

  getModels: () =>
    fetchJson<{
      models: OllamaModelInfo[];
      recommendedModel: string;
      connected: boolean;
      error?: string;
    }>('/api/models'),

  getSettings: () => fetchJson<AppSettings>('/api/settings'),

  updateSettings: (settings: Partial<AppSettings>) =>
    fetchJson<AppSettings>('/api/settings', {
      method: 'PUT',
      body: JSON.stringify(settings),
    }),

  listChats: () => fetchJson<{ chats: ChatRecord[] }>('/api/chats'),

  createChat: (params: { title?: string; model?: string } = {}) =>
    fetchJson<{ chat: ChatRecord }>('/api/chats', {
      method: 'POST',
      body: JSON.stringify(params),
    }),

  getChat: (id: string) =>
    fetchJson<{ chat: ChatRecord; messages: MessageRecord[] }>(`/api/chats/${id}`),

  updateChat: (id: string, updates: { title?: string; model?: string }) =>
    fetchJson<{ chat: ChatRecord }>(`/api/chats/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(updates),
    }),

  deleteChat: (id: string) =>
    fetchJson<{ ok: boolean }>(`/api/chats/${id}`, {
      method: 'DELETE',
    }),
};

export interface StreamHandlers {
  onMeta?: (data: {
    userMessage?: MessageRecord;
    chatTitle?: string;
    model?: string;
    regenerated?: boolean;
    removedMessageId?: string | null;
  }) => void;
  onThinking?: (delta: string) => void;
  onContent?: (delta: string) => void;
  onDone?: (assistantMessage: MessageRecord) => void;
  onError?: (message: string) => void;
}

async function consumeSseStream(
  url: string,
  body: Record<string, unknown>,
  handlers: StreamHandlers,
  signal?: AbortSignal
): Promise<void> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal,
  });

  if (!res.ok) {
    let msg = `스트리밍 오류 (HTTP ${res.status})`;
    try {
      const data = (await res.json()) as { error?: string };
      if (data.error) msg = data.error;
    } catch {
      // ignore
    }
    throw new Error(msg);
  }

  if (!res.body) {
    throw new Error('서버 응답 스트림이 비어 있습니다.');
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const blocks = buffer.split('\n\n');
      buffer = blocks.pop() ?? '';

      for (const block of blocks) {
        if (!block.trim()) continue;
        let eventName = 'message';
        const dataLines: string[] = [];

        for (const line of block.split('\n')) {
          if (line.startsWith('event:')) {
            eventName = line.slice(6).trim();
          } else if (line.startsWith('data:')) {
            dataLines.push(line.slice(5).trim());
          }
        }

        const rawData = dataLines.join('\n');
        if (!rawData) continue;

        let parsed: Record<string, unknown>;
        try {
          parsed = JSON.parse(rawData) as Record<string, unknown>;
        } catch {
          continue;
        }

        if (eventName === 'meta') {
          handlers.onMeta?.(parsed as Parameters<NonNullable<StreamHandlers['onMeta']>>[0]);
        } else if (eventName === 'thinking' && typeof parsed.delta === 'string') {
          handlers.onThinking?.(parsed.delta);
        } else if (eventName === 'content' && typeof parsed.delta === 'string') {
          handlers.onContent?.(parsed.delta);
        } else if (eventName === 'done' && parsed.assistantMessage) {
          handlers.onDone?.(parsed.assistantMessage as MessageRecord);
        } else if (eventName === 'error') {
          const msg =
            typeof parsed.message === 'string'
              ? parsed.message
              : '응답 생성 중 오류가 발생했습니다.';
          handlers.onError?.(msg);
        }
      }
    }
  } finally {
    reader.releaseLock();
  }
}

export function streamChatMessage(
  chatId: string,
  payload: { content: string; images?: string[]; model?: string; think?: boolean },
  handlers: StreamHandlers,
  signal?: AbortSignal
): Promise<void> {
  return consumeSseStream(`/api/chats/${chatId}/messages`, payload, handlers, signal);
}

export function streamRegenerate(
  chatId: string,
  payload: { model?: string; think?: boolean },
  handlers: StreamHandlers,
  signal?: AbortSignal
): Promise<void> {
  return consumeSseStream(`/api/chats/${chatId}/regenerate`, payload, handlers, signal);
}
