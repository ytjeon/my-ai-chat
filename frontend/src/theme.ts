import { createTheme } from '@mui/material/styles';
import type { ThemeMode } from './types';

declare module '@mui/material/styles' {
  interface Theme {
    customMode: ThemeMode;
    isRetro: boolean;
  }
  interface ThemeOptions {
    customMode?: ThemeMode;
    isRetro?: boolean;
  }
}

export const RETRO_FONT_STACK =
  '"NeoDunggeunmo Code", "DungGeunMo", "VT323", "D2Coding", "Courier New", monospace';

export function buildTheme(mode: ThemeMode) {
  const isRetro = mode === 'retro';
  const isDark = mode === 'dark';

  if (isRetro) {
    const phosphor = '#33ff33';
    const phosphorBright = '#7dff7d';
    const phosphorDim = '#1fb81f';
    const borderGreen = 'rgba(51, 255, 51, 0.42)';

    return createTheme({
      customMode: 'retro',
      isRetro: true,
      palette: {
        mode: 'dark',
        primary: {
          main: phosphor,
          light: phosphorBright,
          dark: '#1fcc1f',
          contrastText: '#000000',
        },
        secondary: {
          main: '#00cc44',
          contrastText: '#000000',
        },
        success: {
          main: phosphor,
        },
        warning: {
          main: '#b8ff33',
        },
        error: {
          main: '#ff8833',
        },
        background: {
          default: '#000000',
          paper: '#020b02',
        },
        text: {
          primary: phosphor,
          secondary: phosphorDim,
        },
        divider: borderGreen,
        action: {
          hover: 'rgba(51, 255, 51, 0.1)',
          selected: 'rgba(51, 255, 51, 0.18)',
          disabled: 'rgba(51, 255, 51, 0.35)',
          disabledBackground: 'rgba(51, 255, 51, 0.08)',
        },
      },
      typography: {
        fontFamily: RETRO_FONT_STACK,
        h4: { fontWeight: 400, letterSpacing: '0.04em' },
        h6: { fontWeight: 400, letterSpacing: '0.04em' },
        subtitle1: { letterSpacing: '0.03em' },
        subtitle2: { letterSpacing: '0.03em' },
        body1: { letterSpacing: '0.02em', lineHeight: 1.7 },
        body2: { letterSpacing: '0.02em', lineHeight: 1.65 },
        button: { textTransform: 'uppercase', fontWeight: 400, letterSpacing: '0.06em' },
      },
      shape: {
        borderRadius: 0,
      },
      components: {
        MuiCssBaseline: {
          styleOverrides: {
            body: {
              backgroundColor: '#000000',
              color: phosphor,
              textShadow: '0 0 5px rgba(51, 255, 51, 0.35)',
            },
          },
        },
        MuiButton: {
          styleOverrides: {
            root: {
              borderRadius: 0,
              boxShadow: 'none',
              border: `1px solid ${phosphor}`,
              '&:hover': {
                boxShadow: '0 0 10px rgba(51, 255, 51, 0.4)',
              },
            },
            contained: {
              backgroundColor: phosphor,
              color: '#000000',
              textShadow: 'none',
              '&:hover': {
                backgroundColor: phosphorBright,
              },
            },
          },
        },
        MuiIconButton: {
          styleOverrides: {
            root: {
              borderRadius: 0,
              color: phosphor,
              '&:hover': {
                backgroundColor: 'rgba(51, 255, 51, 0.12)',
              },
            },
          },
        },
        MuiToggleButtonGroup: {
          styleOverrides: {
            root: {
              borderRadius: 0,
            },
          },
        },
        MuiToggleButton: {
          styleOverrides: {
            root: {
              borderRadius: 0,
              borderColor: borderGreen,
              color: phosphorDim,
              '&.Mui-selected': {
                backgroundColor: phosphor,
                color: '#000000',
                textShadow: 'none',
                '&:hover': {
                  backgroundColor: phosphorBright,
                },
              },
            },
          },
        },
        MuiPaper: {
          styleOverrides: {
            root: {
              backgroundImage: 'none',
              borderRadius: 0,
            },
          },
        },
        MuiCard: {
          styleOverrides: {
            root: {
              borderRadius: 0,
              borderColor: borderGreen,
            },
          },
        },
        MuiChip: {
          styleOverrides: {
            root: {
              borderRadius: 0,
              fontWeight: 400,
              borderColor: borderGreen,
            },
            filledPrimary: {
              backgroundColor: phosphor,
              color: '#000000',
              textShadow: 'none',
              '& .MuiChip-icon': {
                color: '#000000',
              },
            },
          },
        },
        MuiOutlinedInput: {
          styleOverrides: {
            root: {
              borderRadius: 0,
              '& .MuiOutlinedInput-notchedOutline': {
                borderColor: borderGreen,
              },
              '&:hover .MuiOutlinedInput-notchedOutline': {
                borderColor: phosphor,
              },
              '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
                borderColor: phosphor,
                boxShadow: '0 0 8px rgba(51, 255, 51, 0.35)',
              },
            },
          },
        },
        MuiMenu: {
          styleOverrides: {
            paper: {
              borderRadius: 0,
              border: `1px solid ${phosphor}`,
              backgroundColor: '#000000',
            },
          },
        },
        MuiDialog: {
          styleOverrides: {
            paper: {
              borderRadius: 0,
              border: `1px solid ${phosphor}`,
              backgroundColor: '#010801',
              boxShadow: '0 0 24px rgba(51, 255, 51, 0.25)',
            },
          },
        },
        MuiAlert: {
          styleOverrides: {
            root: {
              borderRadius: 0,
              border: `1px solid ${phosphor}`,
              backgroundColor: '#021202',
              color: phosphor,
            },
          },
        },
        MuiTooltip: {
          styleOverrides: {
            tooltip: {
              borderRadius: 0,
              backgroundColor: '#000000',
              color: phosphor,
              border: `1px solid ${phosphor}`,
              fontFamily: RETRO_FONT_STACK,
            },
          },
        },
      },
    });
  }

  return createTheme({
    customMode: mode,
    isRetro: false,
    palette: {
      mode: isDark ? 'dark' : 'light',
      primary: {
        main: isDark ? '#8ab4f8' : '#1a73e8',
        light: isDark ? '#aecbfa' : '#4285f4',
        dark: isDark ? '#669df6' : '#1557b0',
      },
      secondary: {
        main: isDark ? '#c58af9' : '#7b1fa2',
      },
      background: {
        default: isDark ? '#131314' : '#ffffff',
        paper: isDark ? '#1e1f20' : '#f8fafd',
      },
      text: {
        primary: isDark ? '#e3e3e3' : '#1f1f1f',
        secondary: isDark ? '#9aa0a6' : '#5f6368',
      },
      divider: isDark ? 'rgba(255, 255, 255, 0.09)' : 'rgba(0, 0, 0, 0.08)',
    },
    typography: {
      fontFamily: '"Roboto", "Noto Sans KR", -apple-system, BlinkMacSystemFont, sans-serif',
      h4: { fontWeight: 600, letterSpacing: '-0.02em' },
      h6: { fontWeight: 600, letterSpacing: '-0.01em' },
      button: { textTransform: 'none', fontWeight: 500 },
    },
    shape: {
      borderRadius: 14,
    },
    components: {
      MuiButton: {
        styleOverrides: {
          root: {
            borderRadius: 999,
            boxShadow: 'none',
            '&:hover': {
              boxShadow: 'none',
            },
          },
        },
      },
      MuiPaper: {
        styleOverrides: {
          root: {
            backgroundImage: 'none',
          },
        },
      },
      MuiChip: {
        styleOverrides: {
          root: {
            fontWeight: 500,
          },
        },
      },
      MuiDialog: {
        styleOverrides: {
          paper: {
            borderRadius: 24,
          },
        },
      },
    },
  });
}
