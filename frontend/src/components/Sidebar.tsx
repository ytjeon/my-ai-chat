import { useMemo, useState } from 'react';
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  Drawer,
  IconButton,
  InputAdornment,
  List,
  ListItem,
  ListItemButton,
  ListItemText,
  Stack,
  TextField,
  Tooltip,
  Typography,
  useTheme,
} from '@mui/material';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import ChatBubbleOutlineRoundedIcon from '@mui/icons-material/ChatBubbleOutlineRounded';
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import AutoAwesomeRoundedIcon from '@mui/icons-material/AutoAwesomeRounded';
import TerminalRoundedIcon from '@mui/icons-material/TerminalRounded';
import type { ChatRecord } from '../types';

export const SIDEBAR_WIDTH = 280;

interface SidebarProps {
  open: boolean;
  isMobile: boolean;
  chats: ChatRecord[];
  activeChatId: string | null;
  ollamaUrl: string;
  onClose: () => void;
  onNewChat: () => void;
  onSelectChat: (id: string) => void;
  onRenameChat: (id: string, title: string) => void;
  onDeleteChat: (id: string) => void;
}

export function Sidebar({
  open,
  isMobile,
  chats,
  activeChatId,
  ollamaUrl,
  onClose,
  onNewChat,
  onSelectChat,
  onRenameChat,
  onDeleteChat,
}: SidebarProps) {
  const theme = useTheme();
  const isRetro = theme.isRetro;
  const [search, setSearch] = useState('');
  const [editingChat, setEditingChat] = useState<ChatRecord | null>(null);
  const [renameText, setRenameText] = useState('');

  const filteredChats = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return chats;
    return chats.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        (c.lastMessage ?? '').toLowerCase().includes(q) ||
        c.model.toLowerCase().includes(q)
    );
  }, [chats, search]);

  const handleOpenRename = (chat: ChatRecord) => {
    setEditingChat(chat);
    setRenameText(chat.title);
  };

  const handleConfirmRename = () => {
    if (editingChat && renameText.trim()) {
      onRenameChat(editingChat.id, renameText.trim());
    }
    setEditingChat(null);
  };

  const drawerContent = (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        width: SIDEBAR_WIDTH,
        bgcolor: 'background.paper',
      }}
    >
      <Box sx={{ px: 2, pt: 2, pb: 1.5 }}>
        <Stack direction="row" alignItems="center" spacing={1.2} sx={{ mb: 2 }}>
          <Box
            sx={{
              width: 32,
              height: 32,
              borderRadius: isRetro ? 0 : 2,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: isRetro
                ? '#000000'
                : theme.palette.mode === 'dark'
                  ? 'linear-gradient(135deg, #4285f4 0%, #9b72cb 100%)'
                  : 'linear-gradient(135deg, #1a73e8 0%, #8e24aa 100%)',
              border: isRetro ? '1px solid #33ff33' : 'none',
              color: isRetro ? '#33ff33' : '#fff',
              boxShadow: isRetro ? '0 0 8px rgba(51, 255, 51, 0.35)' : 'none',
            }}
          >
            {isRetro ? (
              <TerminalRoundedIcon sx={{ fontSize: 18 }} />
            ) : (
              <AutoAwesomeRoundedIcon sx={{ fontSize: 18 }} />
            )}
          </Box>
          <Box>
            <Typography
              variant="subtitle1"
              sx={{ fontWeight: isRetro ? 400 : 700, lineHeight: 1.2 }}
            >
              {isRetro ? '⌜ MU/TH/UR 6000 ⌝' : 'Gemma 4 Chat'}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {isRetro ? 'INTERFACE 2037 // GEMMA 4' : 'Local Ollama Studio'}
            </Typography>
          </Box>
        </Stack>

        <Button
          fullWidth
          variant="contained"
          startIcon={isRetro ? undefined : <AddRoundedIcon />}
          onClick={() => {
            onNewChat();
            if (isMobile) onClose();
          }}
          sx={{ py: 1 }}
        >
          {isRetro ? '⌜ + NEW SESSION ⌝' : '새 대화 시작'}
        </Button>

        <TextField
          fullWidth
          size="small"
          placeholder={isRetro ? 'SEARCH LOGS...' : '대화 검색…'}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          sx={{
            mt: 1.5,
            '& .MuiOutlinedInput-root': {
              borderRadius: isRetro ? 0 : 999,
              fontSize: '0.86rem',
            },
          }}
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <SearchRoundedIcon fontSize="small" sx={{ color: 'text.secondary' }} />
                </InputAdornment>
              ),
            },
          }}
        />
      </Box>

      <Divider />

      <Box sx={{ flex: 1, overflowY: 'auto', px: 1, py: 1 }}>
        {filteredChats.length === 0 ? (
          <Box sx={{ textAlign: 'center', py: 5, px: 2 }}>
            <Typography variant="body2" color="text.secondary">
              {search
                ? isRetro
                  ? 'NO MATCHING LOGS.'
                  : '검색 결과가 없습니다.'
                : isRetro
                  ? 'NO SAVED SESSIONS.'
                  : '저장된 대화가 없습니다.'}
            </Typography>
          </Box>
        ) : (
          <List disablePadding>
            {filteredChats.map((chat) => {
              const selected = chat.id === activeChatId;
              return (
                <ListItem
                  key={chat.id}
                  disablePadding
                  sx={{
                    mb: 0.4,
                    '&:hover .chat-actions': { opacity: 1 },
                  }}
                  secondaryAction={
                    <Stack
                      direction="row"
                      spacing={0.25}
                      className="chat-actions"
                      sx={{
                        opacity: { xs: 1, sm: selected ? 1 : 0 },
                        transition: 'opacity 0.15s',
                      }}
                    >
                      <Tooltip title="이름 변경">
                        <IconButton
                          size="small"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleOpenRename(chat);
                          }}
                        >
                          <EditOutlinedIcon sx={{ fontSize: 16 }} />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="삭제">
                        <IconButton
                          size="small"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteChat(chat.id);
                          }}
                        >
                          <DeleteOutlineRoundedIcon sx={{ fontSize: 16 }} />
                        </IconButton>
                      </Tooltip>
                    </Stack>
                  }
                >
                  <ListItemButton
                    selected={selected}
                    onClick={() => {
                      onSelectChat(chat.id);
                      if (isMobile) onClose();
                    }}
                    sx={{
                      borderRadius: isRetro ? 0 : 2.5,
                      pr: 7.5,
                      py: 0.9,
                      border: isRetro
                        ? selected
                          ? '1px solid #33ff33'
                          : '1px solid transparent'
                        : 'none',
                      '&.Mui-selected': {
                        bgcolor: isRetro
                          ? 'rgba(51, 255, 51, 0.14)'
                          : theme.palette.mode === 'dark'
                            ? 'rgba(138, 180, 248, 0.16)'
                            : 'rgba(26, 115, 232, 0.12)',
                        '&:hover': {
                          bgcolor: isRetro
                            ? 'rgba(51, 255, 51, 0.2)'
                            : theme.palette.mode === 'dark'
                              ? 'rgba(138, 180, 248, 0.22)'
                              : 'rgba(26, 115, 232, 0.16)',
                        },
                      },
                    }}
                  >
                    {isRetro ? (
                      <Typography
                        component="span"
                        sx={{ mr: 1, color: selected ? '#7dff7d' : 'text.secondary', flexShrink: 0 }}
                      >
                        {selected ? '▸' : '▪'}
                      </Typography>
                    ) : (
                      <ChatBubbleOutlineRoundedIcon
                        sx={{ fontSize: 16, mr: 1.25, color: 'text.secondary', flexShrink: 0 }}
                      />
                    )}
                    <ListItemText
                      primary={chat.title}
                      secondary={chat.model}
                      slotProps={{
                        primary: {
                          noWrap: true,
                          fontSize: '0.88rem',
                          fontWeight: isRetro ? 400 : selected ? 600 : 400,
                        },
                        secondary: {
                          noWrap: true,
                          fontSize: '0.72rem',
                        },
                      }}
                    />
                  </ListItemButton>
                </ListItem>
              );
            })}
          </List>
        )}
      </Box>

      <Divider />
      <Box sx={{ px: 2, py: 1.25 }}>
        <Typography variant="caption" color="text.secondary" noWrap display="block">
          {isRetro ? `HOST: ${ollamaUrl}` : `Ollama: ${ollamaUrl}`}
        </Typography>
      </Box>
    </Box>
  );

  return (
    <>
      <Drawer
        variant={isMobile ? 'temporary' : 'persistent'}
        open={open}
        onClose={onClose}
        sx={{
          width: !isMobile && open ? SIDEBAR_WIDTH : 0,
          flexShrink: 0,
          transition: 'width 0.2s ease',
          '& .MuiDrawer-paper': {
            width: SIDEBAR_WIDTH,
            borderRight: `1px solid ${theme.palette.divider}`,
          },
        }}
      >
        {drawerContent}
      </Drawer>

      <Dialog open={Boolean(editingChat)} onClose={() => setEditingChat(null)} fullWidth maxWidth="xs">
        <DialogTitle>
          {isRetro ? '┌─ ⌜ RENAME SESSION ⌝ ─┐' : '대화 이름 변경'}
        </DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            fullWidth
            margin="dense"
            label={isRetro ? '▸ SESSION TITLE' : '대화 제목'}
            value={renameText}
            onChange={(e) => setRenameText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
                handleConfirmRename();
              }
            }}
          />
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setEditingChat(null)}>
            {isRetro ? '⌜ × CANCEL ⌝' : '취소'}
          </Button>
          <Button variant="contained" onClick={handleConfirmRename}>
            {isRetro ? '⌜ ↵ SAVE ⌝' : '저장'}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
