import {
  useRef,
  useState,
  type ChangeEvent,
  type ClipboardEvent,
  type DragEvent,
  type KeyboardEvent,
} from 'react';
import {
  Box,
  IconButton,
  InputBase,
  Paper,
  Stack,
  Tooltip,
  Typography,
  useTheme,
} from '@mui/material';
import SendRoundedIcon from '@mui/icons-material/SendRounded';
import StopRoundedIcon from '@mui/icons-material/StopRounded';
import AddPhotoAlternateRoundedIcon from '@mui/icons-material/AddPhotoAlternateRounded';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';

interface ChatInputProps {
  disabled?: boolean;
  isStreaming: boolean;
  onSend: (content: string, images: string[]) => void;
  onStop: () => void;
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('이미지 읽기 실패'));
    reader.readAsDataURL(file);
  });
}

export function ChatInput({ disabled, isStreaming, onSend, onStop }: ChatInputProps) {
  const theme = useTheme();
  const isRetro = theme.isRetro;
  const [text, setText] = useState('');
  const [images, setImages] = useState<string[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const canSend = !disabled && !isStreaming && (text.trim().length > 0 || images.length > 0);

  const addImageFiles = async (files: FileList | File[]) => {
    const imageFiles = Array.from(files).filter((f) => f.type.startsWith('image/')).slice(0, 4);
    if (imageFiles.length === 0) return;

    const encoded = await Promise.all(imageFiles.map(readFileAsDataUrl));
    setImages((prev) => [...prev, ...encoded].slice(0, 4));
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      await addImageFiles(e.target.files);
      e.target.value = '';
    }
  };

  const handlePaste = async (e: ClipboardEvent<HTMLDivElement>) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    const files: File[] = [];
    for (const item of Array.from(items)) {
      if (item.type.startsWith('image/')) {
        const file = item.getAsFile();
        if (file) files.push(file);
      }
    }
    if (files.length > 0) {
      e.preventDefault();
      await addImageFiles(files);
    }
  };

  const handleDrop = async (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files?.length) {
      await addImageFiles(e.dataTransfer.files);
    }
  };

  const handleSubmit = () => {
    if (!canSend) return;
    const trimmed = text.trim();
    const attached = [...images];
    setText('');
    setImages([]);
    onSend(trimmed, attached);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement | HTMLInputElement>) => {
    // Prevent sending during Korean/CJK IME composition
    if (e.nativeEvent.isComposing || e.keyCode === 229) return;
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  return (
    <Box
      sx={{
        px: { xs: 1.5, sm: 3 },
        pb: { xs: 1.5, sm: 2.5 },
        pt: 1,
        width: '100%',
        maxWidth: 860,
        mx: 'auto',
      }}
    >
      <Paper
        elevation={0}
        onPaste={handlePaste}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        sx={{
          position: 'relative',
          borderRadius: isRetro ? 0 : '26px',
          px: 2,
          py: isRetro ? 1.35 : 1.15,
          pt: isRetro ? 1.8 : 1.15,
          bgcolor: isRetro ? '#000000' : theme.palette.background.paper,
          border: `1.5px solid ${
            isDragging
              ? theme.palette.primary.main
              : isRetro
                ? 'rgba(51, 255, 51, 0.55)'
                : theme.palette.divider
          }`,
          transition: 'border-color 0.2s, box-shadow 0.2s',
          '&:focus-within': {
            borderColor: theme.palette.primary.main,
            boxShadow: isRetro
              ? '0 0 14px rgba(51, 255, 51, 0.35)'
              : theme.palette.mode === 'dark'
                ? '0 0 0 3px rgba(138, 180, 248, 0.14)'
                : '0 0 0 3px rgba(26, 115, 232, 0.12)',
          },
        }}
      >
        {isRetro && (
          <>
            <Typography
              component="span"
              aria-hidden="true"
              sx={{
                position: 'absolute',
                top: -7,
                left: -4,
                lineHeight: 1,
                color: '#7dff7d',
                pointerEvents: 'none',
                userSelect: 'none',
              }}
            >
              ⌜
            </Typography>
            <Typography
              component="span"
              aria-hidden="true"
              sx={{
                position: 'absolute',
                top: -7,
                right: -4,
                lineHeight: 1,
                color: '#7dff7d',
                pointerEvents: 'none',
                userSelect: 'none',
              }}
            >
              ⌝
            </Typography>
            <Typography
              component="span"
              aria-hidden="true"
              sx={{
                position: 'absolute',
                bottom: -7,
                left: -4,
                lineHeight: 1,
                color: '#7dff7d',
                pointerEvents: 'none',
                userSelect: 'none',
              }}
            >
              ⌞
            </Typography>
            <Typography
              component="span"
              aria-hidden="true"
              sx={{
                position: 'absolute',
                bottom: -7,
                right: -4,
                lineHeight: 1,
                color: '#7dff7d',
                pointerEvents: 'none',
                userSelect: 'none',
              }}
            >
              ⌟
            </Typography>
            <Typography
              variant="caption"
              aria-hidden="true"
              sx={{
                position: 'absolute',
                top: -10,
                left: 14,
                px: 0.8,
                bgcolor: '#000000',
                color: '#7dff7d',
                letterSpacing: '0.05em',
                pointerEvents: 'none',
                userSelect: 'none',
              }}
            >
              ┌─ ⌜ COMMAND INPUT ⌝ ─
            </Typography>
          </>
        )}
        {images.length > 0 && (
          <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ mb: 1.25, pt: 0.5 }}>
            {images.map((src, idx) => (
              <Box key={idx} sx={{ position: 'relative', display: 'inline-flex' }}>
                <Box
                  component="img"
                  src={src}
                  alt={`첨부 미리보기 ${idx + 1}`}
                  sx={{
                    width: 64,
                    height: 64,
                    objectFit: 'cover',
                    borderRadius: isRetro ? 0 : 2,
                    border: `1px solid ${theme.palette.divider}`,
                  }}
                />
                <IconButton
                  size="small"
                  onClick={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                  sx={{
                    position: 'absolute',
                    top: -6,
                    right: -6,
                    width: 20,
                    height: 20,
                    bgcolor: 'rgba(0,0,0,0.85)',
                    color: isRetro ? '#33ff33' : '#fff',
                    border: isRetro ? '1px solid #33ff33' : 'none',
                    '&:hover': { bgcolor: '#000' },
                  }}
                >
                  <CloseRoundedIcon sx={{ fontSize: 13 }} />
                </IconButton>
              </Box>
            ))}
          </Stack>
        )}

        <Stack direction="row" alignItems="flex-end" spacing={1}>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            hidden
            onChange={handleFileChange}
          />
          <Tooltip title="이미지 첨부 (Gemma 4 멀티모달)">
            <span>
              <IconButton
                size="medium"
                disabled={isStreaming}
                onClick={() => fileInputRef.current?.click()}
                sx={{ color: isRetro ? '#33ff33' : 'text.secondary', mb: 0.2 }}
              >
                <AddPhotoAlternateRoundedIcon />
              </IconButton>
            </span>
          </Tooltip>

          {isRetro && (
            <Typography
              component="span"
              sx={{
                color: '#33ff33',
                pb: 0.9,
                userSelect: 'none',
                fontSize: '1rem',
              }}
            >
              ▸_
            </Typography>
          )}

          <InputBase
            multiline
            maxRows={6}
            fullWidth
            placeholder={
              isRetro
                ? 'ENTER COMMAND OR QUERY... (SHIFT+ENTER: NEWLINE)'
                : 'Gemma 4에게 무엇이든 물어보세요… (Shift+Enter 줄바꿈)'
            }
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={handleKeyDown}
            sx={{
              py: 0.8,
              fontSize: '0.98rem',
              lineHeight: 1.55,
            }}
          />

          {isStreaming ? (
            <Tooltip title="응답 중지">
              <IconButton
                onClick={onStop}
                sx={{
                  bgcolor: theme.palette.error.main,
                  color: isRetro ? '#000000' : '#fff',
                  mb: 0.2,
                  '&:hover': { bgcolor: theme.palette.error.dark },
                }}
              >
                <StopRoundedIcon />
              </IconButton>
            </Tooltip>
          ) : (
            <Tooltip title="전송 (Enter)">
              <span>
                <IconButton
                  disabled={!canSend}
                  onClick={handleSubmit}
                  sx={{
                    bgcolor: canSend ? theme.palette.primary.main : 'action.disabledBackground',
                    color: canSend ? theme.palette.primary.contrastText : 'action.disabled',
                    mb: 0.2,
                    border: isRetro && canSend ? '1px solid #33ff33' : 'none',
                    '&:hover': {
                      bgcolor: canSend ? theme.palette.primary.dark : 'action.disabledBackground',
                    },
                  }}
                >
                  <SendRoundedIcon />
                </IconButton>
              </span>
            </Tooltip>
          )}
        </Stack>
      </Paper>

      <Typography
        variant="caption"
        color="text.secondary"
        sx={{ display: 'block', textAlign: 'center', mt: 1 }}
      >
        {isRetro
          ? 'LOCAL OLLAMA CORE ACTIVE // ALL SESSION LOGS STORED LOCALLY IN SQLITE'
          : '로컬 Ollama 서버에서 직접 추론되며, 대화 내용은 내 컴퓨터의 SQLite DB에만 저장됩니다.'}
      </Typography>
    </Box>
  );
}
