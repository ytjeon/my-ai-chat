import { useState } from 'react';
import {
  Avatar,
  Box,
  Chip,
  Collapse,
  IconButton,
  Paper,
  Stack,
  Tooltip,
  Typography,
  useTheme,
} from '@mui/material';
import AutoAwesomeRoundedIcon from '@mui/icons-material/AutoAwesomeRounded';
import TerminalRoundedIcon from '@mui/icons-material/TerminalRounded';
import ContentCopyRoundedIcon from '@mui/icons-material/ContentCopyRounded';
import CheckRoundedIcon from '@mui/icons-material/CheckRounded';
import RefreshRoundedIcon from '@mui/icons-material/RefreshRounded';
import PsychologyRoundedIcon from '@mui/icons-material/PsychologyRounded';
import ExpandMoreRoundedIcon from '@mui/icons-material/ExpandMoreRounded';
import ExpandLessRoundedIcon from '@mui/icons-material/ExpandLessRounded';
import type { MessageRecord } from '../types';
import { MarkdownRenderer } from './MarkdownRenderer';

interface MessageBubbleProps {
  message: MessageRecord;
  isLastAssistant: boolean;
  isStreamingAny: boolean;
  onRegenerate?: () => void;
}

export function MessageBubble({
  message,
  isLastAssistant,
  isStreamingAny,
  onRegenerate,
}: MessageBubbleProps) {
  const theme = useTheme();
  const isRetro = theme.isRetro;
  const [copied, setCopied] = useState(false);
  const [thinkingOpen, setThinkingOpen] = useState(Boolean(message.isStreaming));

  const isUser = message.role === 'user';
  const hasThinking = Boolean(message.thinking && message.thinking.trim().length > 0);
  const isActivelyThinking = Boolean(message.isStreaming && hasThinking && !message.content);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  if (isUser) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'flex-end', mb: 2.5 }}>
        <Box sx={{ maxWidth: { xs: '90%', sm: '78%' } }}>
          {message.images.length > 0 && (
            <Stack
              direction="row"
              spacing={1}
              justifyContent="flex-end"
              flexWrap="wrap"
              useFlexGap
              sx={{ mb: 1 }}
            >
              {message.images.map((src, idx) => (
                <Box
                  key={idx}
                  component="img"
                  src={src}
                  alt={`첨부 이미지 ${idx + 1}`}
                  sx={{
                    maxWidth: 220,
                    maxHeight: 220,
                    borderRadius: isRetro ? 0 : 2.5,
                    objectFit: 'cover',
                    border: `1px solid ${theme.palette.divider}`,
                    filter: isRetro ? 'sepia(100%) hue-rotate(70deg) saturate(260%)' : 'none',
                  }}
                />
              ))}
            </Stack>
          )}
          <Paper
            elevation={0}
            sx={{
              px: 2.25,
              py: 1.4,
              borderRadius: isRetro ? 0 : '20px 20px 6px 20px',
              bgcolor: isRetro
                ? 'rgba(51, 255, 51, 0.08)'
                : theme.palette.mode === 'dark'
                  ? '#282a2c'
                  : '#e8f0fe',
              border: isRetro ? '1px solid #33ff33' : 'none',
              color: theme.palette.text.primary,
            }}
          >
            {isRetro && (
              <Typography
                variant="caption"
                sx={{ display: 'block', color: 'text.secondary', mb: 0.4 }}
              >
                ⌜ OPERATOR ⌝ ▸
              </Typography>
            )}
            <Typography
              variant="body1"
              sx={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word', lineHeight: 1.65 }}
            >
              {message.content}
            </Typography>
          </Paper>
        </Box>
      </Box>
    );
  }

  return (
    <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.75, mb: 3 }}>
      <Avatar
        variant={isRetro ? 'square' : 'circular'}
        sx={{
          width: 34,
          height: 34,
          mt: 0.25,
          background: isRetro
            ? '#000000'
            : theme.palette.mode === 'dark'
              ? 'linear-gradient(135deg, #4285f4 0%, #9b72cb 100%)'
              : 'linear-gradient(135deg, #1a73e8 0%, #8e24aa 100%)',
          border: isRetro ? '1px solid #33ff33' : 'none',
          color: isRetro ? '#33ff33' : '#fff',
          flexShrink: 0,
        }}
      >
        {isRetro ? (
          <TerminalRoundedIcon sx={{ fontSize: 19 }} />
        ) : (
          <AutoAwesomeRoundedIcon sx={{ fontSize: 19 }} />
        )}
      </Avatar>

      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 0.75 }}>
          <Typography variant="subtitle2" sx={{ fontWeight: isRetro ? 400 : 600 }}>
            {isRetro
              ? `◈ MU/TH/UR ▸ ${(message.model || 'GEMMA4').toUpperCase()}`
              : message.model || 'Gemma 4'}
          </Typography>
          {message.isStreaming && (
            <Chip
              size="small"
              label={
                isRetro
                  ? isActivelyThinking
                    ? 'PROCESSING...'
                    : 'TRANSMITTING...'
                  : isActivelyThinking
                    ? '생각 중…'
                    : '답변 생성 중…'
              }
              color="primary"
              variant="outlined"
              sx={{ height: 22, fontSize: '0.72rem' }}
            />
          )}
        </Stack>

        {hasThinking && (
          <Paper
            elevation={0}
            sx={{
              mb: 1.5,
              borderRadius: isRetro ? 0 : 2.5,
              border: `1px solid ${theme.palette.divider}`,
              bgcolor: isRetro
                ? 'rgba(51, 255, 51, 0.04)'
                : theme.palette.mode === 'dark'
                  ? 'rgba(138, 180, 248, 0.06)'
                  : 'rgba(26, 115, 232, 0.04)',
              overflow: 'hidden',
            }}
          >
            <Box
              onClick={() => setThinkingOpen((prev) => !prev)}
              sx={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                px: 1.5,
                py: 0.85,
                cursor: 'pointer',
                userSelect: 'none',
              }}
            >
              <Stack direction="row" alignItems="center" spacing={0.85}>
                <PsychologyRoundedIcon fontSize="small" color="primary" />
                <Typography
                  variant="caption"
                  sx={{ fontWeight: isRetro ? 400 : 600, color: 'text.secondary' }}
                >
                  {isRetro ? '┌─ ⌜ COGNITION LOG // THINKING ⌝' : '생각 과정 (Thinking)'}
                </Typography>
              </Stack>
              {thinkingOpen || isActivelyThinking ? (
                <ExpandLessRoundedIcon fontSize="small" sx={{ color: 'text.secondary' }} />
              ) : (
                <ExpandMoreRoundedIcon fontSize="small" sx={{ color: 'text.secondary' }} />
              )}
            </Box>
            <Collapse in={thinkingOpen || isActivelyThinking}>
              <Box
                sx={{
                  px: 1.75,
                  pb: 1.5,
                  pt: 0.25,
                  borderTop: `1px solid ${theme.palette.divider}`,
                  color: 'text.secondary',
                  fontSize: '0.86rem',
                  lineHeight: 1.65,
                  whiteSpace: 'pre-wrap',
                  wordBreak: 'break-word',
                  maxHeight: 320,
                  overflowY: 'auto',
                }}
              >
                {message.thinking}
              </Box>
            </Collapse>
          </Paper>
        )}

        <Box sx={{ fontSize: '0.96rem', color: 'text.primary' }}>
          {message.content ? (
            <MarkdownRenderer content={message.content} />
          ) : message.isStreaming && !hasThinking ? (
            <Typography variant="body2" color="text.secondary">
              {isRetro ? 'AWAITING CORE RESPONSE...' : '모델이 응답을 준비하고 있습니다…'}
            </Typography>
          ) : null}
          {message.isStreaming && <span className="streaming-cursor" />}
        </Box>

        {!message.isStreaming && (
          <Stack
            direction="row"
            alignItems="center"
            spacing={0.5}
            flexWrap="wrap"
            useFlexGap
            sx={{ mt: 1 }}
          >
            <Tooltip title={copied ? '복사됨!' : '답변 복사'}>
              <IconButton size="small" onClick={handleCopy} sx={{ color: 'text.secondary' }}>
                {copied ? (
                  <CheckRoundedIcon fontSize="small" color="success" />
                ) : (
                  <ContentCopyRoundedIcon fontSize="small" />
                )}
              </IconButton>
            </Tooltip>

            {isLastAssistant && onRegenerate && (
              <Tooltip title="답변 다시 생성">
                <span>
                  <IconButton
                    size="small"
                    disabled={isStreamingAny}
                    onClick={onRegenerate}
                    sx={{ color: 'text.secondary' }}
                  >
                    <RefreshRoundedIcon fontSize="small" />
                  </IconButton>
                </span>
              </Tooltip>
            )}

            {message.stats?.tokensPerSec && (
              <Typography variant="caption" color="text.secondary" sx={{ ml: 1 }}>
                {message.stats.tokensPerSec} tok/s
                {message.stats.evalCount ? ` · ${message.stats.evalCount} tokens` : ''}
              </Typography>
            )}
          </Stack>
        )}
      </Box>
    </Box>
  );
}
