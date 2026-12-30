import { Router, type Response } from 'express';
import {
  addMessage,
  createChat,
  deleteChat,
  deleteMessage,
  getChat,
  getSettings,
  listChats,
  listMessages,
  updateChat,
} from '../db.js';
import { streamOllamaChat } from '../ollama.js';

export const chatsRouter = Router();

function sendSseEvent(res: Response, event: string, data: unknown): void {
  if (res.writableEnded) return;
  res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
}

function deriveChatTitle(content: string): string {
  const cleaned = content.replace(/\s+/g, ' ').trim();
  if (!cleaned) return '새 대화';
  return cleaned.length > 42 ? `${cleaned.slice(0, 42)}…` : cleaned;
}

chatsRouter.get('/', (_req, res) => {
  res.json({ chats: listChats() });
});

chatsRouter.post('/', (req, res) => {
  const body = (req.body ?? {}) as { title?: string; model?: string };
  const chat = createChat({ title: body.title, model: body.model });
  res.status(201).json({ chat });
});

chatsRouter.get('/:id', (req, res) => {
  const chat = getChat(req.params.id);
  if (!chat) {
    res.status(404).json({ error: '대화를 찾을 수 없습니다.' });
    return;
  }
  const messages = listMessages(chat.id);
  res.json({ chat, messages });
});

chatsRouter.patch('/:id', (req, res) => {
  const body = (req.body ?? {}) as { title?: string; model?: string };
  const updated = updateChat(req.params.id, {
    title: typeof body.title === 'string' ? body.title : undefined,
    model: typeof body.model === 'string' ? body.model : undefined,
  });
  if (!updated) {
    res.status(404).json({ error: '대화를 찾을 수 없습니다.' });
    return;
  }
  res.json({ chat: updated });
});

chatsRouter.delete('/:id', (req, res) => {
  const deleted = deleteChat(req.params.id);
  if (!deleted) {
    res.status(404).json({ error: '대화를 찾을 수 없습니다.' });
    return;
  }
  res.json({ ok: true });
});

async function streamAssistantResponse(params: {
  chatId: string;
  model: string;
  think?: boolean;
  res: Response;
  extraMeta?: Record<string, unknown>;
}): Promise<void> {
  const { chatId, model, think, res, extraMeta } = params;
  const settings = getSettings();
  const history = listMessages(chatId);

  const ollamaMessages: Array<{
    role: 'system' | 'user' | 'assistant';
    content: string;
    images?: string[];
  }> = [];

  if (settings.systemPrompt.trim()) {
    ollamaMessages.push({
      role: 'system',
      content: settings.systemPrompt.trim(),
    });
  }

  for (const m of history) {
    if (m.role === 'user' || m.role === 'assistant') {
      ollamaMessages.push({
        role: m.role,
        content: m.content,
        images: m.images.length > 0 ? m.images : undefined,
      });
    }
  }

  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders();

  if (extraMeta) {
    sendSseEvent(res, 'meta', extraMeta);
  }

  const abortController = new AbortController();
  let aborted = false;

  // Use res.on('close') — in Node 16+/24, req.on('close') fires as soon as the POST body
  // is consumed, which would prematurely abort the upstream Ollama request.
  res.on('close', () => {
    if (!res.writableEnded) {
      aborted = true;
      abortController.abort();
    }
  });

  let accumulatedContent = '';
  let accumulatedThinking = '';

  try {
    const result = await streamOllamaChat({
      model,
      messages: ollamaMessages,
      temperature: settings.temperature,
      topP: settings.topP,
      think: think ?? settings.enableThinking,
      signal: abortController.signal,
      onThinking: (delta) => {
        accumulatedThinking += delta;
        sendSseEvent(res, 'thinking', { delta });
      },
      onContent: (delta) => {
        accumulatedContent += delta;
        sendSseEvent(res, 'content', { delta });
      },
    });

    const assistantMessage = addMessage({
      chatId,
      role: 'assistant',
      content: result.content,
      thinking: result.thinking || null,
      model,
      stats: result.stats,
    });

    sendSseEvent(res, 'done', { assistantMessage });
  } catch (err) {
    if (aborted || (err instanceof Error && err.name === 'AbortError')) {
      if (accumulatedContent.trim() || accumulatedThinking.trim()) {
        addMessage({
          chatId,
          role: 'assistant',
          content: accumulatedContent,
          thinking: accumulatedThinking || null,
          model,
          stats: null,
        });
      }
      return;
    }

    const message =
      err instanceof Error
        ? err.message
        : 'Ollama 모델 응답 중 알 수 없는 오류가 발생했습니다.';
    console.error(`[API] Ollama stream error (model=${model}):`, err);
    sendSseEvent(res, 'error', { message });
  } finally {
    if (!res.writableEnded) {
      res.end();
    }
  }
}

chatsRouter.post('/:id/messages', async (req, res) => {
  const chat = getChat(req.params.id);
  if (!chat) {
    res.status(404).json({ error: '대화를 찾을 수 없습니다.' });
    return;
  }

  const body = (req.body ?? {}) as {
    content?: string;
    images?: string[];
    model?: string;
    think?: boolean;
  };

  const content = typeof body.content === 'string' ? body.content.trim() : '';
  const images = Array.isArray(body.images)
    ? body.images.filter((img): img is string => typeof img === 'string' && img.length > 0)
    : [];

  if (!content && images.length === 0) {
    res.status(400).json({ error: '메시지 내용 또는 이미지를 입력해 주세요.' });
    return;
  }

  const selectedModel =
    typeof body.model === 'string' && body.model.trim() ? body.model.trim() : chat.model;

  const existingMessages = listMessages(chat.id);
  let nextTitle = chat.title;
  const chatUpdates: { title?: string; model?: string } = {};

  if (existingMessages.length === 0 && (chat.title === '새 대화' || !chat.title.trim())) {
    nextTitle = deriveChatTitle(content || '이미지 질문');
    chatUpdates.title = nextTitle;
  }
  if (selectedModel !== chat.model) {
    chatUpdates.model = selectedModel;
  }
  if (chatUpdates.title || chatUpdates.model) {
    updateChat(chat.id, chatUpdates);
  }

  const userMessage = addMessage({
    chatId: chat.id,
    role: 'user',
    content: content || '이 이미지에 대해 설명해 주세요.',
    images,
  });

  await streamAssistantResponse({
    chatId: chat.id,
    model: selectedModel,
    think: typeof body.think === 'boolean' ? body.think : undefined,
    res,
    extraMeta: {
      userMessage,
      chatTitle: nextTitle,
      model: selectedModel,
    },
  });
});

chatsRouter.post('/:id/regenerate', async (req, res) => {
  const chat = getChat(req.params.id);
  if (!chat) {
    res.status(404).json({ error: '대화를 찾을 수 없습니다.' });
    return;
  }

  const body = (req.body ?? {}) as { model?: string; think?: boolean };
  const selectedModel =
    typeof body.model === 'string' && body.model.trim() ? body.model.trim() : chat.model;

  const history = listMessages(chat.id);
  if (history.length === 0) {
    res.status(400).json({ error: '재생성할 메시지가 없습니다.' });
    return;
  }

  const lastMessage = history[history.length - 1];
  if (lastMessage.role === 'assistant') {
    deleteMessage(lastMessage.id);
  }

  if (selectedModel !== chat.model) {
    updateChat(chat.id, { model: selectedModel });
  }

  await streamAssistantResponse({
    chatId: chat.id,
    model: selectedModel,
    think: typeof body.think === 'boolean' ? body.think : undefined,
    res,
    extraMeta: {
      regenerated: true,
      removedMessageId: lastMessage.role === 'assistant' ? lastMessage.id : null,
      model: selectedModel,
    },
  });
});
