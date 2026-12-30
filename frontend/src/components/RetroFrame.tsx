import type { ReactNode } from 'react';
import { Box, Typography, useTheme, type SxProps, type Theme } from '@mui/material';
import { RETRO_FONT_STACK } from '../theme';

interface RetroCornerBoxProps {
  title?: string;
  rightLabel?: string;
  children: ReactNode;
  sx?: SxProps<Theme>;
}

/**
 * Renders a Unicode corner-bracketed (⌜ ⌝ ⌞ ⌟) & box-drawing form/section container in Retro Mode.
 * In Light/Dark modes it simply renders children directly without extra chrome.
 */
export function RetroSection({ title, rightLabel, children, sx }: RetroCornerBoxProps) {
  const theme = useTheme();
  if (!theme.isRetro) {
    return <Box sx={sx}>{children}</Box>;
  }

  return (
    <Box
      sx={[
        {
          position: 'relative',
          border: '1px solid rgba(51, 255, 51, 0.45)',
          bgcolor: 'rgba(51, 255, 51, 0.03)',
          p: 2,
          pt: title ? 2.4 : 2,
        },
        ...(Array.isArray(sx) ? sx : sx ? [sx] : []),
      ]}
    >
      {/* Unicode Corner Brackets ⌜ ⌝ ⌞ ⌟ */}
      <Typography
        component="span"
        aria-hidden="true"
        sx={{
          position: 'absolute',
          top: -7,
          left: -4,
          lineHeight: 1,
          fontSize: '1.05rem',
          color: '#7dff7d',
          fontFamily: RETRO_FONT_STACK,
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
          fontSize: '1.05rem',
          color: '#7dff7d',
          fontFamily: RETRO_FONT_STACK,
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
          fontSize: '1.05rem',
          color: '#7dff7d',
          fontFamily: RETRO_FONT_STACK,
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
          fontSize: '1.05rem',
          color: '#7dff7d',
          fontFamily: RETRO_FONT_STACK,
          pointerEvents: 'none',
          userSelect: 'none',
        }}
      >
        ⌟
      </Typography>

      {title && (
        <Box
          sx={{
            position: 'absolute',
            top: -11,
            left: 14,
            right: 14,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            pointerEvents: 'none',
          }}
        >
          <Typography
            variant="caption"
            sx={{
              px: 0.9,
              bgcolor: '#010801',
              color: '#7dff7d',
              fontFamily: RETRO_FONT_STACK,
              letterSpacing: '0.06em',
            }}
          >
            ┌─ ⌜ {title} ⌝ ─
          </Typography>
          {rightLabel && (
            <Typography
              variant="caption"
              sx={{
                px: 0.75,
                bgcolor: '#010801',
                color: '#1fb81f',
                fontFamily: RETRO_FONT_STACK,
              }}
            >
              {rightLabel}
            </Typography>
          )}
        </Box>
      )}

      {children}
    </Box>
  );
}
