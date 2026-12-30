import { getSettings } from './db.js';
import type { MessageStats, OllamaModelInfo } from './types.js';

interface OllamaTagsResponse {
  models?: Array<{
    name: string;
    size: number;
    modified_at: string;
    details?: {
      parameter_size?: string;
      quantization_level?: string;
      family?: string;
    };
  }>;
}

interface OllamaChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
  images?: string[];
}

interface OllamaStreamChunk {
  model?: string;
  message?: {
    role?: string;
    content?: string;
    thinking?: string;
  };
  done?: boolean;
  eval_count?: number;
  eval_duration?: number;
  prompt_eval_count?: number;
  total_duration?: number;
  error?: string;
}

export function getOllamaBaseUrl(): string {
  return getSettings().ollamaUrl;
}

export async function checkOllamaHealth(): Promise<{
  ok: boolean;
  baseUrl: string;
  version?: string;
  error?: string;
}> {
  const baseUrl = getOllamaBaseUrl();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 3000);

  try {
    const res = await fetch(`${baseUrl}/api/version`, { signal: controller.signal });
    if (!res.ok) {
      return { ok: false, baseUrl, error: `Ollama responded with HTTP ${res.status}` };
    }
    const data = (await res.json()) as { version?: string };
    return { ok: true, baseUrl, version: data.version };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Ollama 서버에 연결할 수 없습니다.';
    return { ok: false, baseUrl, error: msg };
  } finally {
    clearTimeout(timeout);
  }
}

function modelPriority(name: string): number {
  const lower = name.toLowerCase();
  if (lower === 'gemma4' || lower === 'gemma4:latest') return 0;
  if (lower.startsWith('gemma4')) return 1;
  if (lower.includes('gemma')) return 2;
  return 3;
}

export async function listOllamaModels(): Promise<{
  models: OllamaModelInfo[];
  recommendedModel: string;
  connected: boolean;
  error?: string;
}> {
  const baseUrl = getOllamaBaseUrl();
  const settings = getSettings();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 4000);

  try {
    const res = await fetch(`${baseUrl}/api/tags`, { signal: controller.signal });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const data = (await res.json()) as OllamaTagsResponse;
    const models: OllamaModelInfo[] = (data.models ?? [])
      .map((m) => ({
        name: m.name,
        size: m.size,
        modifiedAt: m.modified_at,
        parameterSize: m.details?.parameter_size,
        quantizationLevel: m.details?.quantization_level,
        family: m.details?.family,
      }))
      .sort((a, b) => {
        const diff = modelPriority(a.name) - modelPriority(b.name);
        return diff !== 0 ? diff : a.name.localeCompare(b.name);
      });

    const gemma4Model = models.find((m) => m.name.toLowerCase().startsWith('gemma4'));
    const defaultInstalled = models.find((m) => m.name === settings.defaultModel);
    const recommendedModel =
      gemma4Model?.name ?? defaultInstalled?.name ?? models[0]?.name ?? settings.defaultModel;

    return { models, recommendedModel, connected: true };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Ollama 연결 실패';
    return {
      models: [],
      recommendedModel: settings.defaultModel,
      connected: false,
      error: msg,
    };
  } finally {
    clearTimeout(timeout);
  }
}

function stripDataUrlPrefix(img: string): string {
  const commaIdx = img.indexOf(',');
  return img.startsWith('data:') && commaIdx !== -1 ? img.slice(commaIdx + 1) : img;
}

export async function streamOllamaChat(params: {
  model: string;
  messages: OllamaChatMessage[];
  temperature: number;
  topP: number;
  think?: boolean;
  signal?: AbortSignal;
  onThinking?: (delta: string) => void;
  onContent?: (delta: string) => void;
}): Promise<{ content: string; thinking: string; stats: MessageStats | null }> {
  const baseUrl = getOllamaBaseUrl();
  const formattedMessages = params.messages.map((m) => ({
    role: m.role,
    content: m.content,
    ...(m.images && m.images.length > 0
      ? { images: m.images.map(stripDataUrlPrefix) }
      : {}),
  }));

  const makeRequest = async (includeThink: boolean): Promise<Response> => {
    const body: Record<string, unknown> = {
      model: params.model,
      messages: formattedMessages,
      stream: true,
      options: {
        temperature: params.temperature,
        top_p: params.topP,
      },
    };
    if (includeThink && params.think !== undefined) {
      body.think = params.think;
    }

    return fetch(`${baseUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: params.signal,
    });
  };

  let res = await makeRequest(true);

  // If the selected model or Ollama version does not support `think`, retry cleanly without it.
  if (!res.ok && res.status === 400 && params.think !== undefined) {
    const errText = await res.text();
    if (errText.toLowerCase().includes('think')) {
      res = await makeRequest(false);
    } else {
      throw new Error(parseOllamaError(errText, res.status));
    }
  }

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(parseOllamaError(errText, res.status));
  }

  if (!res.body) {
    throw new Error('Ollama 응답 스트림이 비어 있습니다.');
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let fullContent = '';
  let fullThinking = '';
  let stats: MessageStats | null = null;

  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() ?? '';

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed) continue;

        let chunk: OllamaStreamChunk;
        try {
          chunk = JSON.parse(trimmed) as OllamaStreamChunk;
        } catch {
          continue;
        }

        if (chunk.error) {
          throw new Error(chunk.error);
        }

        const thinkingDelta = chunk.message?.thinking;
        if (thinkingDelta) {
          fullThinking += thinkingDelta;
          params.onThinking?.(thinkingDelta);
        }

        const contentDelta = chunk.message?.content;
        if (contentDelta) {
          fullContent += contentDelta;
          params.onContent?.(contentDelta);
        }

        if (chunk.done) {
          const evalDurationMs = chunk.eval_duration
            ? Math.round(chunk.eval_duration / 1e6)
            : undefined;
          const totalDurationMs = chunk.total_duration
            ? Math.round(chunk.total_duration / 1e6)
            : undefined;
          const tokensPerSec =
            chunk.eval_count && chunk.eval_duration && chunk.eval_duration > 0
              ? Number(((chunk.eval_count / chunk.eval_duration) * 1e9).toFixed(1))
              : undefined;

          stats = {
            evalCount: chunk.eval_count,
            evalDurationMs,
            tokensPerSec,
            promptEvalCount: chunk.prompt_eval_count,
            totalDurationMs,
          };
        }
      }
    }
  } finally {
    reader.releaseLock();
  }

  return { content: fullContent, thinking: fullThinking, stats };
}

function parseOllamaError(raw: string, status: number): string {
  try {
    const parsed = JSON.parse(raw) as { error?: string };
    if (parsed.error) return parsed.error;
  } catch {
    // ignore JSON parse failure
  }
  return raw.trim() || `Ollama API 오류 (HTTP ${status})`;
}
