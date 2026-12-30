import {
  AppBar,
  Box,
  Chip,
  FormControl,
  IconButton,
  MenuItem,
  Select,
  Stack,
  ToggleButton,
  ToggleButtonGroup,
  Toolbar,
  Tooltip,
  Typography,
  useTheme,
  type SelectChangeEvent,
} from '@mui/material';
import MenuRoundedIcon from '@mui/icons-material/MenuRounded';
import SettingsRoundedIcon from '@mui/icons-material/SettingsRounded';
import DarkModeRoundedIcon from '@mui/icons-material/DarkModeRounded';
import LightModeRoundedIcon from '@mui/icons-material/LightModeRounded';
import TerminalRoundedIcon from '@mui/icons-material/TerminalRounded';
import RefreshRoundedIcon from '@mui/icons-material/RefreshRounded';
import PsychologyRoundedIcon from '@mui/icons-material/PsychologyRounded';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import ErrorOutlineRoundedIcon from '@mui/icons-material/ErrorOutlineRounded';
import type { HealthStatus, OllamaModelInfo, ThemeMode } from '../types';

interface TopBarProps {
  models: OllamaModelInfo[];
  selectedModel: string;
  health: HealthStatus | null;
  enableThinking: boolean;
  themeMode: ThemeMode;
  loadingModels: boolean;
  onToggleSidebar: () => void;
  onSelectModel: (model: string) => void;
  onRefreshModels: () => void;
  onToggleThinking: () => void;
  onOpenSettings: () => void;
  onChangeTheme: (mode: ThemeMode) => void;
}

function formatBytes(bytes: number): string {
  if (!bytes) return '';
  const gb = bytes / (1024 ** 3);
  return gb >= 1 ? `${gb.toFixed(1)} GB` : `${Math.round(bytes / (1024 ** 2))} MB`;
}

export function TopBar({
  models,
  selectedModel,
  health,
  enableThinking,
  themeMode,
  loadingModels,
  onToggleSidebar,
  onSelectModel,
  onRefreshModels,
  onToggleThinking,
  onOpenSettings,
  onChangeTheme,
}: TopBarProps) {
  const theme = useTheme();
  const isRetro = theme.isRetro;
  const ollamaOk = health?.ollama.ok ?? false;

  const modelOptions =
    models.some((m) => m.name === selectedModel) || !selectedModel
      ? models
      : [{ name: selectedModel, size: 0, modifiedAt: '' }, ...models];

  const handleModelChange = (e: SelectChangeEvent<string>) => {
    onSelectModel(e.target.value);
  };

  return (
    <AppBar
      position="static"
      color="transparent"
      elevation={0}
      sx={{
        borderBottom: `1px solid ${theme.palette.divider}`,
        bgcolor: theme.palette.background.default,
      }}
    >
      <Toolbar sx={{ gap: 1, minHeight: { xs: 58, sm: 64 } }}>
        <Tooltip title="사이드바 열기/닫기">
          <IconButton edge="start" onClick={onToggleSidebar}>
            <MenuRoundedIcon />
          </IconButton>
        </Tooltip>

        <Stack direction="row" alignItems="center" spacing={0.75} sx={{ minWidth: 0 }}>
          <FormControl size="small" sx={{ minWidth: { xs: 135, sm: 205 } }}>
            <Select
              value={selectedModel}
              onChange={handleModelChange}
              displayEmpty
              sx={{
                borderRadius: isRetro ? 0 : 999,
                fontSize: '0.88rem',
                fontWeight: isRetro ? 400 : 500,
                '& .MuiSelect-select': {
                  py: 0.75,
                  px: 1.75,
                },
              }}
            >
              {modelOptions.length === 0 ? (
                <MenuItem value="gemma4">gemma4 (기본)</MenuItem>
              ) : (
                modelOptions.map((m) => (
                  <MenuItem key={m.name} value={m.name}>
                    <Stack
                      direction="row"
                      alignItems="center"
                      justifyContent="space-between"
                      spacing={1.5}
                      sx={{ width: '100%' }}
                    >
                      <Typography variant="body2" sx={{ fontWeight: isRetro ? 400 : 500 }}>
                        {m.name}
                      </Typography>
                      {(m.parameterSize || m.size > 0) && (
                        <Typography variant="caption" color="text.secondary">
                          {[m.parameterSize, formatBytes(m.size)].filter(Boolean).join(' · ')}
                        </Typography>
                      )}
                    </Stack>
                  </MenuItem>
                ))
              )}
            </Select>
          </FormControl>

          <Tooltip title="Ollama 모델 목록 새로고침">
            <span>
              <IconButton size="small" onClick={onRefreshModels} disabled={loadingModels}>
                <RefreshRoundedIcon fontSize="small" />
              </IconButton>
            </span>
          </Tooltip>
        </Stack>

        <Tooltip title="Gemma 4 추론(생각 과정) 모드 켜기/끄기">
          <Chip
            icon={<PsychologyRoundedIcon />}
            label={isRetro ? '⌜ THINKING ⌝' : '생각 과정'}
            size="small"
            clickable
            color={enableThinking ? 'primary' : 'default'}
            variant={enableThinking ? 'filled' : 'outlined'}
            onClick={onToggleThinking}
            sx={{ display: { xs: 'none', sm: 'inline-flex' } }}
          />
        </Tooltip>

        <Box sx={{ flex: 1 }} />

        <Tooltip
          title={
            ollamaOk
              ? `Ollama v${health?.ollama.version ?? ''} 연결됨 (${health?.ollama.baseUrl})`
              : `Ollama 미연결: ${health?.ollama.error ?? 'localhost:11434 응답 없음'} (클릭하여 재확인)`
          }
        >
          <Chip
            size="small"
            clickable
            onClick={onRefreshModels}
            icon={
              ollamaOk ? (
                <CheckCircleRoundedIcon sx={{ fontSize: 16 }} />
              ) : (
                <ErrorOutlineRoundedIcon sx={{ fontSize: 16 }} />
              )
            }
            label={
              isRetro
                ? ollamaOk
                  ? '● LINK: ONLINE'
                  : '○ LINK: OFFLINE'
                : ollamaOk
                  ? 'Ollama 연결됨'
                  : 'Ollama 미연결'
            }
            color={ollamaOk ? 'success' : 'warning'}
            variant="outlined"
            sx={{ display: { xs: 'none', lg: 'inline-flex' } }}
          />
        </Tooltip>

        <ToggleButtonGroup
          size="small"
          exclusive
          value={themeMode}
          onChange={(_, nextMode: ThemeMode | null) => {
            if (nextMode) onChangeTheme(nextMode);
          }}
          aria-label="화면 테마 선택"
          sx={{
            '& .MuiToggleButton-root': {
              px: { xs: 0.9, sm: 1.15 },
              py: 0.55,
              borderRadius: isRetro ? 0 : undefined,
            },
          }}
        >
          <ToggleButton value="light" aria-label="라이트 모드">
            <Tooltip title="라이트 모드">
              <LightModeRoundedIcon sx={{ fontSize: 18 }} />
            </Tooltip>
          </ToggleButton>
          <ToggleButton value="dark" aria-label="다크 모드">
            <Tooltip title="다크 모드">
              <DarkModeRoundedIcon sx={{ fontSize: 18 }} />
            </Tooltip>
          </ToggleButton>
          <ToggleButton value="retro" aria-label="레트로 CRT 모드">
            <Tooltip title="레트로 CRT 모드 (Alien Display)">
              <TerminalRoundedIcon sx={{ fontSize: 18 }} />
            </Tooltip>
          </ToggleButton>
        </ToggleButtonGroup>

        <Tooltip title="모델 및 시스템 설정">
          <IconButton onClick={onOpenSettings}>
            <SettingsRoundedIcon />
          </IconButton>
        </Tooltip>
      </Toolbar>
    </AppBar>
  );
}
