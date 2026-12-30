import { useEffect, useState } from 'react';
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControlLabel,
  Slider,
  Stack,
  Switch,
  TextField,
  Typography,
  useTheme,
} from '@mui/material';
import type { AppSettings } from '../types';
import { formatRetroMeter } from '../utils/asciiTable';
import { RetroSection } from './RetroFrame';

interface SettingsDialogProps {
  open: boolean;
  settings: AppSettings;
  onClose: () => void;
  onSave: (next: AppSettings) => Promise<void>;
}

export function SettingsDialog({ open, settings, onClose, onSave }: SettingsDialogProps) {
  const theme = useTheme();
  const isRetro = theme.isRetro;
  const [form, setForm] = useState<AppSettings>(settings);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setForm(settings);
    }
  }, [open, settings]);

  const handleSave = async () => {
    setSaving(true);
    try {
      await onSave(form);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle sx={{ fontWeight: isRetro ? 400 : 700 }}>
        {isRetro ? '╔═ ⌜ SYSTEM CONFIG // MU/TH/UR 6000 ⌝ ═╗' : 'Ollama & 모델 설정'}
      </DialogTitle>
      <DialogContent dividers>
        <Stack spacing={isRetro ? 3 : 2.5} sx={{ pt: isRetro ? 1.25 : 0.5 }}>
          <RetroSection title="UPLINK & MODEL" rightLabel="SEC-01">
            <Stack spacing={2.25}>
              <TextField
                label={isRetro ? '▸ OLLAMA HOST URL' : 'Ollama 서버 주소'}
                fullWidth
                value={form.ollamaUrl}
                onChange={(e) => setForm((prev) => ({ ...prev, ollamaUrl: e.target.value }))}
                helperText="Ollama 기본 설치 주소는 http://127.0.0.1:11434 입니다."
              />

              <TextField
                label={isRetro ? '▸ DEFAULT MODEL ID' : '기본 모델 이름'}
                fullWidth
                value={form.defaultModel}
                onChange={(e) => setForm((prev) => ({ ...prev, defaultModel: e.target.value }))}
                helperText="예: gemma4, gemma4:e4b, gemma4:12b 등"
              />

              <TextField
                label={isRetro ? '▸ SYSTEM DIRECTIVE (PROMPT)' : '시스템 프롬프트 (System Prompt)'}
                fullWidth
                multiline
                minRows={3}
                maxRows={6}
                value={form.systemPrompt}
                onChange={(e) => setForm((prev) => ({ ...prev, systemPrompt: e.target.value }))}
                helperText="AI의 역할, 말투, 응답 형식을 지정할 수 있습니다."
              />
            </Stack>
          </RetroSection>

          {!isRetro && <Divider />}

          <RetroSection title="INFERENCE PARAMETERS" rightLabel="SEC-02">
            <Stack spacing={2.25}>
              <Box>
                <Stack direction="row" justifyContent="space-between" alignItems="center">
                  <Typography variant="subtitle2">
                    {isRetro ? '▸ TEMPERATURE' : 'Temperature (창의성)'}
                  </Typography>
                  <Typography variant="body2" color="primary" fontWeight={isRetro ? 400 : 600}>
                    {isRetro
                      ? `⌜${formatRetroMeter(form.temperature, 0, 2, 12)}⌝ ${form.temperature.toFixed(2)}`
                      : form.temperature.toFixed(2)}
                  </Typography>
                </Stack>
                <Slider
                  value={form.temperature}
                  min={0}
                  max={2}
                  step={0.05}
                  onChange={(_, val) =>
                    setForm((prev) => ({
                      ...prev,
                      temperature: Array.isArray(val) ? val[0] : val,
                    }))
                  }
                />
                <Typography variant="caption" color="text.secondary">
                  낮을수록 정확하고 일관된 답변, 높을수록 다양하고 창의적인 답변을 생성합니다.
                </Typography>
              </Box>

              <Box>
                <Stack direction="row" justifyContent="space-between" alignItems="center">
                  <Typography variant="subtitle2">
                    {isRetro ? '▸ TOP-P SAMPLING' : 'Top-P (핵 샘플링)'}
                  </Typography>
                  <Typography variant="body2" color="primary" fontWeight={isRetro ? 400 : 600}>
                    {isRetro
                      ? `⌜${formatRetroMeter(form.topP, 0.1, 1, 12)}⌝ ${form.topP.toFixed(2)}`
                      : form.topP.toFixed(2)}
                  </Typography>
                </Stack>
                <Slider
                  value={form.topP}
                  min={0.1}
                  max={1}
                  step={0.05}
                  onChange={(_, val) =>
                    setForm((prev) => ({ ...prev, topP: Array.isArray(val) ? val[0] : val }))
                  }
                />
              </Box>

              <FormControlLabel
                control={
                  <Switch
                    checked={form.enableThinking}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, enableThinking: e.target.checked }))
                    }
                  />
                }
                label={
                  <Box>
                    <Typography variant="subtitle2">
                      {isRetro
                        ? `▸ COGNITION LOG [${form.enableThinking ? '● ON' : '○ OFF'}]`
                        : '생각 과정 (Thinking) 기본 활성화'}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      Gemma 4의 추론 과정을 접이식 패널로 표시합니다.
                    </Typography>
                  </Box>
                }
              />
            </Stack>
          </RetroSection>
        </Stack>
      </DialogContent>

      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button onClick={onClose} disabled={saving}>
          {isRetro ? '⌜ × CANCEL ⌝' : '취소'}
        </Button>
        <Button variant="contained" onClick={handleSave} disabled={saving}>
          {saving
            ? isRetro
              ? 'SAVING...'
              : '저장 중…'
            : isRetro
              ? '⌜ ↵ COMMIT CONFIG ⌝'
              : '설정 저장'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
