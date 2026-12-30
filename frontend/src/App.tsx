import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Box,
  CssBaseline,
  Snackbar,
  ThemeProvider,
  useMediaQuery,
} from '@mui/material';
import { buildTheme } from './theme';
import { api, streamChatMessage, streamRegenerate } from './api/client';
import type {
  AppSettings,
  ChatRecord,
  HealthStatus,
  MessageRecord,
  OllamaModelInfo,
  ThemeMode,
} from './types';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { ChatArea } from './components/ChatArea';
import { ChatInput } from './components/ChatInput';
import { SettingsDialog } from './components/SettingsDialog';

const DEFAULT_SETTINGS: AppSettings = {
  ollamaUrl: 'http://127.0.0.1:11434',
  defaultModel: 'gemma4',
  systemPrompt: '',
  temperature: 0.7,
  topP: 0.9,
  enableThinking: true,
};

function getInitialThemeMode(): ThemeMode {
  const saved = localStorage.getItem('gemma4-theme-mode');
  if (saved === 'light' || saved === 'dark' || saved === 'retro') return saved;
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export default function App() {
  const [themeMode, setThemeMode] = useState<ThemeMode>(getInitialThemeMode);
  const theme = useMemo(() => buildTheme(themeMode), [themeMode]);
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));

  const [sidebarOpen, setSidebarOpen] = useState(!isMobile);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [models, setModels] = useState<OllamaModelInfo[]>([]);
  const [loadingModels, setLoadingModels] = useState(false);
  const [selectedModel, setSelectedModel] = useState('gemma4');
  const [enableThinking, setEnableThinking] = useState(true);

  const [chats, setChats] = useState<ChatRecord[]>([]);
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [messages, setMessages] = useState<MessageRecord[]>([]);

  const [isStreaming, setIsStreaming] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const [snackbar, setSnackbar] = useState<{ open: boolean; message: string; severity: 'error' | 'info' | 'success' }>({
    open: false,
    message: '',
    severity: 'info',
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-color-scheme', themeMode);
    localStorage.setItem('gemma4-theme-mode', themeMode);
  }, [themeMode]);

  useEffect(() => {
    setSidebarOpen(!isMobile);
  }, [isMobile]);

  const showToast = useCallback((message: string, severity: 'error' | 'info' | 'success' = 'info') => {
    setSnackbar({ open: true, message, severity });
  }, []);

  const refreshOllamaStatus = useCallback(async (pickRecommended = false) => {
    setLoadingModels(true);
    try {
      const [healthRes, modelsRes] = await Promise.all([api.getHealth(), api.getModels()]);
      setHealth(healthRes);
      setModels(modelsRes.models);
      if (pickRecommended && modelsRes.recommendedModel) {
        setSelectedModel(modelsRes.recommendedModel);
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : '서버 상태를 확인하지 못했습니다.', 'error');
    } finally {
      setLoadingModels(false);
    }
  }, [showToast]);

  const loadChats = useCallback(async () => {
    const res = await api.listChats();
    setChats(res.chats);
    return res.chats;
  }, []);

  const loadChatMessages = useCallback(async (chatId: string) => {
    const res = await api.getChat(chatId);
    setActiveChatId(res.chat.id);
    setMessages(res.messages);
    if (res.chat.model) {
      setSelectedModel(res.chat.model);
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const [loadedSettings, loadedChats] = await Promise.all([
          api.getSettings(),
          api.listChats(),
        ]);
        if (!mounted) return;
        setSettings(loadedSettings);
        setEnableThinking(loadedSettings.enableThinking);
        setChats(loadedChats.chats);

        const [healthRes, modelsRes] = await Promise.all([api.getHealth(), api.getModels()]);
        if (!mounted) return;
        setHealth(healthRes);
        setModels(modelsRes.models);

        if (loadedChats.chats.length > 0) {
          const latest = loadedChats.chats[0];
          const detail = await api.getChat(latest.id);
          if (!mounted) return;
          setActiveChatId(detail.chat.id);
          setMessages(detail.messages);
          setSelectedModel(detail.chat.model || modelsRes.recommendedModel || loadedSettings.defaultModel);
        } else {
          setSelectedModel(modelsRes.recommendedModel || loadedSettings.defaultModel);
        }
      } catch (err) {
        if (mounted) {
          showToast(
            err instanceof Error ? err.message : '초기 데이터를 불러오지 못했습니다.',
            'error'
          );
        }
      }
    })();

    return () => {
      mounted = false;
    };
  }, [showToast]);

  const handleNewChat = () => {
    if (isStreaming) {
      abortRef.current?.abort();
    }
    setActiveChatId(null);
    setMessages([]);
    const gemma4 = models.find((m) => m.name.toLowerCase().startsWith('gemma4'));
    if (gemma4) {
      setSelectedModel(gemma4.name);
    }
  };

  const handleSelectChat = async (id: string) => {
    if (id === activeChatId) return;
    if (isStreaming) {
      abortRef.current?.abort();
    }
    try {
      await loadChatMessages(id);
    } catch (err) {
      showToast(err instanceof Error ? err.message : '대화를 불러오지 못했습니다.', 'error');
    }
  };

  const handleRenameChat = async (id: string, title: string) => {
    try {
      const { chat } = await api.updateChat(id, { title });
      setChats((prev) => prev.map((c) => (c.id === id ? { ...c, title: chat.title } : c)));
    } catch (err) {
      showToast(err instanceof Error ? err.message : '이름 변경 실패', 'error');
    }
  };

  const handleDeleteChat = async (id: string) => {
    try {
      await api.deleteChat(id);
      const remaining = chats.filter((c) => c.id !== id);
      setChats(remaining);
      if (activeChatId === id) {
        if (remaining.length > 0) {
          await loadChatMessages(remaining[0].id);
        } else {
          setActiveChatId(null);
          setMessages([]);
        }
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : '대화 삭제 실패', 'error');
    }
  };

  const handleSelectModel = async (model: string) => {
    setSelectedModel(model);
    if (activeChatId) {
      try {
        await api.updateChat(activeChatId, { model });
        setChats((prev) => prev.map((c) => (c.id === activeChatId ? { ...c, model } : c)));
      } catch {
        // ignore non-fatal update failure
      }
    }
  };

  const handleStop = () => {
    abortRef.current?.abort();
  };

  const handleSend = async (content: string, images: string[]) => {
    if (isStreaming) return;

    let chatId = activeChatId;
    if (!chatId) {
      try {
        const created = await api.createChat({ model: selectedModel });
        chatId = created.chat.id;
        setActiveChatId(chatId);
        setChats((prev) => [created.chat, ...prev]);
      } catch (err) {
        showToast(err instanceof Error ? err.message : '새 대화 생성 실패', 'error');
        return;
      }
    }

    const tempUserId = `temp-user-${Date.now()}`;
    const tempAssistantId = `temp-assistant-${Date.now()}`;
    const now = new Date().toISOString();

    const optimisticUser: MessageRecord = {
      id: tempUserId,
      chatId,
      role: 'user',
      content: content || '이 이미지에 대해 설명해 주세요.',
      thinking: null,
      images,
      model: null,
      stats: null,
      createdAt: now,
    };

    const streamingAssistant: MessageRecord = {
      id: tempAssistantId,
      chatId,
      role: 'assistant',
      content: '',
      thinking: '',
      images: [],
      model: selectedModel,
      stats: null,
      createdAt: now,
      isStreaming: true,
    };

    setMessages((prev) => [...prev, optimisticUser, streamingAssistant]);
    setIsStreaming(true);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      await streamChatMessage(
        chatId,
        {
          content,
          images,
          model: selectedModel,
          think: enableThinking,
        },
        {
          onMeta: (meta) => {
            if (meta.userMessage) {
              setMessages((prev) =>
                prev.map((m) => (m.id === tempUserId ? meta.userMessage! : m))
              );
            }
            if (meta.chatTitle) {
              setChats((prev) =>
                prev.map((c) =>
                  c.id === chatId
                    ? { ...c, title: meta.chatTitle!, model: meta.model || c.model }
                    : c
                )
              );
            }
          },
          onThinking: (delta) => {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === tempAssistantId
                  ? { ...m, thinking: (m.thinking ?? '') + delta }
                  : m
              )
            );
          },
          onContent: (delta) => {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === tempAssistantId ? { ...m, content: m.content + delta } : m
              )
            );
          },
          onDone: (assistantMessage) => {
            setMessages((prev) =>
              prev.map((m) => (m.id === tempAssistantId ? assistantMessage : m))
            );
          },
          onError: (errMsg) => {
            showToast(errMsg, 'error');
            setMessages((prev) =>
              prev.map((m) =>
                m.id === tempAssistantId
                  ? {
                      ...m,
                      content:
                        m.content ||
                        `⚠️ 오류가 발생했습니다: ${errMsg}`,
                      isStreaming: false,
                    }
                  : m
              )
            );
          },
        },
        controller.signal
      );
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        setMessages((prev) =>
          prev.map((m) => (m.id === tempAssistantId ? { ...m, isStreaming: false } : m))
        );
      } else {
        const msg = err instanceof Error ? err.message : '메시지 전송 중 오류가 발생했습니다.';
        showToast(msg, 'error');
        setMessages((prev) =>
          prev.map((m) =>
            m.id === tempAssistantId
              ? { ...m, content: m.content || `⚠️ ${msg}`, isStreaming: false }
              : m
          )
        );
      }
    } finally {
      abortRef.current = null;
      setIsStreaming(false);
      setMessages((prev) =>
        prev.map((m) => (m.id === tempAssistantId ? { ...m, isStreaming: false } : m))
      );
      loadChats().catch(() => {});
    }
  };

  const handleRegenerate = async () => {
    if (!activeChatId || isStreaming) return;

    const tempAssistantId = `temp-regen-${Date.now()}`;
    const now = new Date().toISOString();

    setMessages((prev) => {
      const next = [...prev];
      if (next.length > 0 && next[next.length - 1].role === 'assistant') {
        next.pop();
      }
      next.push({
        id: tempAssistantId,
        chatId: activeChatId,
        role: 'assistant',
        content: '',
        thinking: '',
        images: [],
        model: selectedModel,
        stats: null,
        createdAt: now,
        isStreaming: true,
      });
      return next;
    });

    setIsStreaming(true);
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      await streamRegenerate(
        activeChatId,
        { model: selectedModel, think: enableThinking },
        {
          onThinking: (delta) => {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === tempAssistantId
                  ? { ...m, thinking: (m.thinking ?? '') + delta }
                  : m
              )
            );
          },
          onContent: (delta) => {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === tempAssistantId ? { ...m, content: m.content + delta } : m
              )
            );
          },
          onDone: (assistantMessage) => {
            setMessages((prev) =>
              prev.map((m) => (m.id === tempAssistantId ? assistantMessage : m))
            );
          },
          onError: (errMsg) => {
            showToast(errMsg, 'error');
            setMessages((prev) =>
              prev.map((m) =>
                m.id === tempAssistantId
                  ? { ...m, content: m.content || `⚠️ ${errMsg}`, isStreaming: false }
                  : m
              )
            );
          },
        },
        controller.signal
      );
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        setMessages((prev) =>
          prev.map((m) => (m.id === tempAssistantId ? { ...m, isStreaming: false } : m))
        );
      } else {
        showToast(err instanceof Error ? err.message : '재생성 실패', 'error');
      }
    } finally {
      abortRef.current = null;
      setIsStreaming(false);
      setMessages((prev) =>
        prev.map((m) => (m.id === tempAssistantId ? { ...m, isStreaming: false } : m))
      );
      loadChats().catch(() => {});
    }
  };

  const handleSaveSettings = async (nextSettings: AppSettings) => {
    const saved = await api.updateSettings(nextSettings);
    setSettings(saved);
    setEnableThinking(saved.enableThinking);
    showToast('설정이 저장되었습니다.', 'success');
    await refreshOllamaStatus(false);
  };

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Box sx={{ display: 'flex', height: '100vh', overflow: 'hidden', bgcolor: 'background.default' }}>
        <Sidebar
          open={sidebarOpen}
          isMobile={isMobile}
          chats={chats}
          activeChatId={activeChatId}
          ollamaUrl={settings.ollamaUrl}
          onClose={() => setSidebarOpen(false)}
          onNewChat={handleNewChat}
          onSelectChat={handleSelectChat}
          onRenameChat={handleRenameChat}
          onDeleteChat={handleDeleteChat}
        />

        <Box
          sx={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            minWidth: 0,
            height: '100%',
          }}
        >
          <TopBar
            models={models}
            selectedModel={selectedModel}
            health={health}
            enableThinking={enableThinking}
            themeMode={themeMode}
            loadingModels={loadingModels}
            onToggleSidebar={() => setSidebarOpen((prev) => !prev)}
            onSelectModel={handleSelectModel}
            onRefreshModels={() => refreshOllamaStatus(false)}
            onToggleThinking={() => setEnableThinking((prev) => !prev)}
            onOpenSettings={() => setSettingsOpen(true)}
            onChangeTheme={setThemeMode}
          />

          <ChatArea
            messages={messages}
            selectedModel={selectedModel}
            health={health}
            isStreaming={isStreaming}
            onSelectPrompt={(prompt) => handleSend(prompt, [])}
            onRegenerate={handleRegenerate}
          />

          <ChatInput
            isStreaming={isStreaming}
            onSend={handleSend}
            onStop={handleStop}
          />
        </Box>
      </Box>

      <SettingsDialog
        open={settingsOpen}
        settings={settings}
        onClose={() => setSettingsOpen(false)}
        onSave={handleSaveSettings}
      />

      <Snackbar
        open={snackbar.open}
        autoHideDuration={4000}
        onClose={() => setSnackbar((prev) => ({ ...prev, open: false }))}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert
          severity={snackbar.severity}
          variant="filled"
          onClose={() => setSnackbar((prev) => ({ ...prev, open: false }))}
          sx={{ borderRadius: themeMode === 'retro' ? 0 : 3 }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>

      {themeMode === 'retro' && <div className="crt-overlay" aria-hidden="true" />}
    </ThemeProvider>
  );
}
