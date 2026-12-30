import { useEffect, useRef } from 'react';
import {
  Alert,
  AlertTitle,
  Box,
  Card,
  CardActionArea,
  CardContent,
  Grid,
  Stack,
  Typography,
  useTheme,
} from '@mui/material';
import AutoAwesomeRoundedIcon from '@mui/icons-material/AutoAwesomeRounded';
import CodeRoundedIcon from '@mui/icons-material/CodeRounded';
import SummarizeRoundedIcon from '@mui/icons-material/SummarizeRounded';
import LightbulbOutlinedIcon from '@mui/icons-material/LightbulbOutlined';
import TableChartOutlinedIcon from '@mui/icons-material/TableChartOutlined';
import type { HealthStatus, MessageRecord } from '../types';
import { RETRO_FONT_STACK } from '../theme';
import { MessageBubble } from './MessageBubble';

interface ChatAreaProps {
  messages: MessageRecord[];
  selectedModel: string;
  health: HealthStatus | null;
  isStreaming: boolean;
  onSelectPrompt: (prompt: string) => void;
  onRegenerate: () => void;
}

const STARTER_PROMPTS = [
  {
    code: '01',
    icon: <CodeRoundedIcon color="primary" />,
    title: '코드 작성 및 리뷰',
    subtitle: 'TypeScript로 깔끔한 비동기 재시도 함수 만들기',
    prompt: 'TypeScript로 exponential backoff가 적용된 fetch 재시도(retry) 유틸리티 함수를 작성하고 사용 예시를 알려줘.',
  },
  {
    code: '02',
    icon: <TableChartOutlinedIcon color="primary" />,
    title: '비교 표 만들기 (ASCII 표 테스트)',
    subtitle: '로컬 LLM vs 클라우드 LLM 장단점 표 정리',
    prompt: '로컬 LLM(Ollama)과 클라우드 LLM의 차이점을 항목, 로컬 LLM, 클라우드 LLM 3개 컬럼의 마크다운 표로 비교 정리해줘.',
  },
  {
    code: '03',
    icon: <LightbulbOutlinedIcon color="primary" />,
    title: '개념 쉽게 이해하기',
    subtitle: '로컬 LLM 양자화(Quantization)의 원리',
    prompt: 'Ollama에서 사용하는 LLM 양자화(Q4_K_M, Q8_0 등)가 무엇인지 초보자도 이해할 수 있게 비유를 들어 설명해줘.',
  },
  {
    code: '04',
    icon: <SummarizeRoundedIcon color="primary" />,
    title: '글쓰기 & 구조화',
    subtitle: '기술 블로그 아웃라인과 초안 작성',
    prompt: '내 컴퓨터에 Gemma 4와 Ollama를 설치해 개인 AI 어시스턴트를 구축한 경험에 대한 기술 블로그 목차를 만들어줘.',
  },
];

export function ChatArea({
  messages,
  selectedModel,
  health,
  isStreaming,
  onSelectPrompt,
  onRegenerate,
}: ChatAreaProps) {
  const theme = useTheme();
  const isRetro = theme.isRetro;
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const stickToBottomRef = useRef(true);

  const handleScroll = () => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const distanceToBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    stickToBottomRef.current = distanceToBottom < 120;
  };

  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el || !stickToBottomRef.current) return;
    el.scrollTo({ top: el.scrollHeight, behavior: isStreaming ? 'auto' : 'smooth' });
  }, [messages, isStreaming]);

  const lastAssistantId = [...messages].reverse().find((m) => m.role === 'assistant')?.id;
  const modelLabel = (selectedModel || 'gemma4').slice(0, 26);

  return (
    <Box
      ref={scrollContainerRef}
      onScroll={handleScroll}
      sx={{
        flex: 1,
        overflowY: 'auto',
        px: { xs: 2, sm: 3 },
        py: 3,
      }}
    >
      <Box sx={{ maxWidth: 820, mx: 'auto', width: '100%' }}>
        {health && !health.ollama.ok && (
          <Alert severity="warning" sx={{ mb: 3, borderRadius: isRetro ? 0 : 3 }}>
            <AlertTitle sx={{ fontWeight: isRetro ? 400 : 600 }}>
              {isRetro ? '[WARNING] OLLAMA UPLINK OFFLINE' : 'Ollama 서버에 연결되지 않았습니다'}
            </AlertTitle>
            기본 주소(<code>{health.ollama.baseUrl}</code>)에서 Ollama가 실행 중인지 확인해 주세요.
            터미널에서 <code>ollama serve</code> 또는 <code>ollama run gemma4</code>를 실행한 뒤
            상단의 새로고침 아이콘을 눌러주세요.
          </Alert>
        )}

        {messages.length === 0 ? (
          <Box sx={{ pt: { xs: 2, sm: 5 }, pb: 4 }}>
            {isRetro ? (
              <Box
                sx={{
                  mb: 4,
                  p: { xs: 2, sm: 2.75 },
                  border: '1px solid #33ff33',
                  bgcolor: '#000000',
                  boxShadow: 'inset 0 0 24px rgba(51, 255, 51, 0.08), 0 0 12px rgba(51, 255, 51, 0.14)',
                }}
              >
                <Box
                  component="pre"
                  sx={{
                    m: 0,
                    overflowX: 'auto',
                    fontFamily: RETRO_FONT_STACK,
                    fontSize: { xs: '0.8rem', sm: '0.94rem' },
                    lineHeight: 1.5,
                    color: '#33ff33',
                  }}
                >
{`╔════════════════════════════════════════════════════════╗
║  WEYLAND-YUTANI CORP.  ◈  USCSS NOSTROMO TERMINAL      ║
║  ⌜ INTERFACE 2037 ⌝  ──  MU/TH/UR 6000  [LOCAL CORE]   ║
╠════════════════════════════════════════════════════════╣
║  ▸ ACTIVE MODEL : ${modelLabel.padEnd(36, ' ')} ║
║  ▸ DISPLAY MODE : CRT GREEN PHOSPHOR // UNICODE+ASCII  ║
║  ▸ LINK STATUS  : ${(health?.ollama.ok ? '● ONLINE  ▓▓▓▒░' : '○ OFFLINE ░░░░░').padEnd(36, ' ')} ║
╚════════════════════════════════════════════════════════╝`}
                </Box>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 1.75 }}>
                  ▸ 명령을 입력하거나 아래 ⌜ 프리셋 ⌝을 선택하여 대화를 시작하세요.
                </Typography>
              </Box>
            ) : (
              <Stack alignItems="center" textAlign="center" spacing={1.5} sx={{ mb: 5 }}>
                <Box
                  sx={{
                    width: 60,
                    height: 60,
                    borderRadius: 4,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    background:
                      theme.palette.mode === 'dark'
                        ? 'linear-gradient(135deg, #4285f4 0%, #9b72cb 100%)'
                        : 'linear-gradient(135deg, #1a73e8 0%, #8e24aa 100%)',
                    color: '#fff',
                    boxShadow:
                      theme.palette.mode === 'dark'
                        ? '0 8px 28px rgba(66, 133, 244, 0.28)'
                        : '0 8px 24px rgba(26, 115, 232, 0.22)',
                  }}
                >
                  <AutoAwesomeRoundedIcon sx={{ fontSize: 32 }} />
                </Box>

                <Typography variant="h4" sx={{ fontSize: { xs: '1.6rem', sm: '2rem' } }}>
                  안녕하세요, Gemma 4입니다
                </Typography>
                <Typography variant="body1" color="text.secondary" sx={{ maxWidth: 520 }}>
                  로컬 Ollama 모델 <strong>{selectedModel || 'gemma4'}</strong>와 안전하고 빠르게
                  대화해 보세요. 텍스트 질문뿐 아니라 이미지 첨부도 지원합니다.
                </Typography>
              </Stack>
            )}

            <Grid container spacing={2}>
              {STARTER_PROMPTS.map((item) => (
                <Grid key={item.title} size={{ xs: 12, sm: 6 }}>
                  <Card
                    variant="outlined"
                    sx={{
                      height: '100%',
                      borderRadius: isRetro ? 0 : 3.5,
                      bgcolor: theme.palette.background.paper,
                      transition: 'transform 0.15s ease, border-color 0.15s ease, box-shadow 0.15s ease',
                      '&:hover': {
                        transform: isRetro ? 'none' : 'translateY(-2px)',
                        borderColor: theme.palette.primary.main,
                        boxShadow: isRetro ? '0 0 12px rgba(51, 255, 51, 0.28)' : 'none',
                      },
                    }}
                  >
                    <CardActionArea
                      onClick={() => onSelectPrompt(item.prompt)}
                      sx={{ height: '100%', alignItems: 'flex-start', p: 0.5 }}
                    >
                      <CardContent>
                        <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 0.75 }}>
                          {isRetro ? (
                            <Typography variant="subtitle2" color="primary">
                              ⌜{item.code}⌝
                            </Typography>
                          ) : (
                            item.icon
                          )}
                          <Typography
                            variant="subtitle2"
                            sx={{ fontWeight: isRetro ? 400 : 600 }}
                          >
                            {item.title}
                          </Typography>
                        </Stack>
                        <Typography variant="body2" color="text.secondary">
                          {item.subtitle}
                        </Typography>
                      </CardContent>
                    </CardActionArea>
                  </Card>
                </Grid>
              ))}
            </Grid>
          </Box>
        ) : (
          <Box sx={{ pb: 2 }}>
            {messages.map((msg) => (
              <MessageBubble
                key={msg.id}
                message={msg}
                isLastAssistant={msg.id === lastAssistantId}
                isStreamingAny={isStreaming}
                onRegenerate={msg.id === lastAssistantId ? onRegenerate : undefined}
              />
            ))}
          </Box>
        )}
      </Box>
    </Box>
  );
}
