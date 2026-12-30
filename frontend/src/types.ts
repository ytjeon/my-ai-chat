export type ThemeMode = 'light' | 'dark' | 'retro';

export interface MessageStats {
  evalCount?: number;
  evalDurationMs?: number;
  tokensPerSec?: number;
  promptEvalCount?: number;
  totalDurationMs?: number;
}

export interface ChatRecord {
  id: string;
  title: string;
  model: string;
  createdAt: string;
  updatedAt: string;
  messageCount?: number;
  lastMessage?: string | null;
}

export interface MessageRecord {
  id: string;
  chatId: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  thinking: string | null;
  images: string[];
  model: string | null;
  stats: MessageStats | null;
  createdAt: string;
  isStreaming?: boolean;
}

export interface AppSettings {
  ollamaUrl: string;
  defaultModel: string;
  systemPrompt: string;
  temperature: number;
  topP: number;
  enableThinking: boolean;
}

export interface OllamaModelInfo {
  name: string;
  size: number;
  modifiedAt: string;
  parameterSize?: string;
  quantizationLevel?: string;
  family?: string;
}

export interface HealthStatus {
  server: string;
  ollama: {
    ok: boolean;
    baseUrl: string;
    version?: string;
    error?: string;
  };
}
