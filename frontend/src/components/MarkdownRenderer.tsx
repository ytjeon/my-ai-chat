import { Children, isValidElement, useState, type ReactNode } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeHighlight from 'rehype-highlight';
import { Box, Button, IconButton, Stack, Tooltip, Typography, useTheme } from '@mui/material';
import ContentCopyRoundedIcon from '@mui/icons-material/ContentCopyRounded';
import CheckRoundedIcon from '@mui/icons-material/CheckRounded';
import { RETRO_FONT_STACK } from '../theme';
import {
  formatAsciiTable,
  type AsciiTableData,
  type CellAlign,
  type TableBorderStyle,
} from '../utils/asciiTable';

interface MarkdownRendererProps {
  content: string;
}

function extractText(node: ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(extractText).join('');
  if (node && typeof node === 'object' && 'props' in node) {
    const props = (node as { props?: { children?: ReactNode } }).props;
    return extractText(props?.children);
  }
  return '';
}

function extractAlign(props: Record<string, unknown>): CellAlign {
  const styleAlign = (props.style as { textAlign?: string } | undefined)?.textAlign;
  const raw = styleAlign ?? (typeof props.align === 'string' ? props.align : undefined);
  if (raw === 'center' || raw === 'right') return raw;
  return 'left';
}

function parseTableChildren(children: ReactNode): AsciiTableData {
  const headers: string[] = [];
  const rows: string[][] = [];
  const alignments: CellAlign[] = [];

  const visitRow = (tr: ReactNode, inHead: boolean) => {
    if (!isValidElement<{ children?: ReactNode }>(tr)) return;
    const cells: string[] = [];
    const rowAligns: CellAlign[] = [];

    Children.forEach(tr.props.children, (cell) => {
      if (!isValidElement<Record<string, unknown>>(cell)) return;
      const tag = typeof cell.type === 'string' ? cell.type.toLowerCase() : '';
      if (tag === 'th' || tag === 'td') {
        cells.push(extractText(cell.props.children as ReactNode).replace(/\s+/g, ' ').trim());
        rowAligns.push(extractAlign(cell.props));
      }
    });

    if (cells.length === 0) return;

    if (inHead && headers.length === 0) {
      headers.push(...cells);
      alignments.push(...rowAligns);
    } else {
      if (alignments.length === 0) {
        alignments.push(...rowAligns);
      }
      rows.push(cells);
    }
  };

  const walk = (node: ReactNode, inHead: boolean) => {
    Children.forEach(node, (child) => {
      if (!isValidElement<{ children?: ReactNode }>(child)) return;
      const tag = typeof child.type === 'string' ? child.type.toLowerCase() : '';
      if (tag === 'thead') {
        walk(child.props.children, true);
      } else if (tag === 'tbody' || tag === 'tfoot') {
        walk(child.props.children, false);
      } else if (tag === 'tr') {
        visitRow(child, inHead);
      } else if (child.props.children) {
        walk(child.props.children, inHead);
      }
    });
  };

  walk(children, false);
  return { headers, rows, alignments };
}

function AsciiTableBlock({ children }: { children?: ReactNode }) {
  const [copied, setCopied] = useState(false);
  const [borderStyle, setBorderStyle] = useState<TableBorderStyle>('unicode');
  const parsed = parseTableChildren(children);
  const formatted = formatAsciiTable(parsed, { style: borderStyle });

  if (!formatted) {
    return <table>{children}</table>;
  }

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(formatted);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <Box
      sx={{
        position: 'relative',
        my: 1.75,
        border: '1px solid rgba(51, 255, 51, 0.55)',
        bgcolor: '#000000',
        boxShadow: 'inset 0 0 14px rgba(51, 255, 51, 0.08)',
      }}
    >
      <Typography
        component="span"
        aria-hidden="true"
        sx={{
          position: 'absolute',
          top: -7,
          left: -4,
          lineHeight: 1,
          color: '#7dff7d',
          fontFamily: RETRO_FONT_STACK,
          pointerEvents: 'none',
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
          fontFamily: RETRO_FONT_STACK,
          pointerEvents: 'none',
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
          fontFamily: RETRO_FONT_STACK,
          pointerEvents: 'none',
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
          fontFamily: RETRO_FONT_STACK,
          pointerEvents: 'none',
        }}
      >
        ⌟
      </Typography>
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          px: 1.5,
          py: 0.5,
          borderBottom: '1px solid rgba(51, 255, 51, 0.35)',
          bgcolor: 'rgba(51, 255, 51, 0.08)',
        }}
      >
        <Typography
          variant="caption"
          sx={{
            fontFamily: RETRO_FONT_STACK,
            color: '#7dff7d',
            letterSpacing: '0.06em',
          }}
        >
          ┌─ ⌜ DATA TABLE :: {borderStyle === 'unicode' ? 'UNICODE 괘선' : 'ASCII'} ⌝
        </Typography>
        <Stack direction="row" alignItems="center" spacing={0.5}>
          <Button
            size="small"
            variant="text"
            onClick={() =>
              setBorderStyle((prev) => (prev === 'unicode' ? 'ascii' : 'unicode'))
            }
            sx={{
              minWidth: 0,
              px: 0.9,
              py: 0.15,
              fontSize: '0.72rem',
              lineHeight: 1.3,
              border: '1px solid rgba(51, 255, 51, 0.45)',
              color: '#33ff33',
              fontFamily: RETRO_FONT_STACK,
            }}
          >
            {borderStyle === 'unicode' ? '┌─┐ UNICODE' : '+-+ ASCII'}
          </Button>
          <Tooltip title={copied ? '복사됨!' : '표 텍스트 복사'}>
            <IconButton size="small" onClick={handleCopy} sx={{ color: '#33ff33' }}>
              {copied ? (
                <CheckRoundedIcon fontSize="inherit" />
              ) : (
                <ContentCopyRoundedIcon fontSize="inherit" />
              )}
            </IconButton>
          </Tooltip>
        </Stack>
      </Box>
      <Box
        component="pre"
        sx={{
          m: 0,
          p: 1.5,
          overflowX: 'auto',
          fontFamily: RETRO_FONT_STACK,
          fontSize: '0.92rem',
          lineHeight: 1.4,
          color: '#33ff33',
          whiteSpace: 'pre',
          letterSpacing: 0,
        }}
      >
        {formatted}
      </Box>
    </Box>
  );
}

function CodeBlock({
  className,
  children,
}: {
  className?: string;
  children?: ReactNode;
}) {
  const theme = useTheme();
  const isRetro = theme.isRetro;
  const [copied, setCopied] = useState(false);
  const match = /language-([\w-]+)/.exec(className || '');
  const language = match?.[1] ?? 'text';
  const rawCode = extractText(children).replace(/\n$/, '');

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(rawCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <Box
      sx={{
        my: 1.5,
        borderRadius: isRetro ? 0 : 2.5,
        overflow: 'hidden',
        border: `1px solid ${theme.palette.divider}`,
        bgcolor: isRetro
          ? '#000000'
          : theme.palette.mode === 'dark'
            ? '#1a1b1e'
            : '#f4f6f9',
      }}
    >
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          px: 1.75,
          py: 0.65,
          borderBottom: `1px solid ${theme.palette.divider}`,
          bgcolor: isRetro
            ? 'rgba(51, 255, 51, 0.08)'
            : theme.palette.mode === 'dark'
              ? 'rgba(255,255,255,0.03)'
              : 'rgba(0,0,0,0.03)',
        }}
      >
        <Typography
          variant="caption"
          sx={{
            fontFamily: isRetro ? RETRO_FONT_STACK : '"JetBrains Mono", monospace',
            color: isRetro ? '#33ff33' : 'text.secondary',
            fontWeight: 500,
            textTransform: isRetro ? 'uppercase' : 'lowercase',
          }}
        >
          {isRetro ? `┌─ ⌜ CODE :: ${language} ⌝` : language}
        </Typography>
        <Tooltip title={copied ? '복사됨!' : '코드 복사'}>
          <IconButton
            size="small"
            onClick={handleCopy}
            sx={{ color: isRetro ? '#33ff33' : 'text.secondary' }}
          >
            {copied ? (
              <CheckRoundedIcon fontSize="inherit" color="success" />
            ) : (
              <ContentCopyRoundedIcon fontSize="inherit" />
            )}
          </IconButton>
        </Tooltip>
      </Box>
      <Box
        component="pre"
        sx={{
          m: 0,
          p: 1.75,
          overflowX: 'auto',
          fontFamily: isRetro ? RETRO_FONT_STACK : '"JetBrains Mono", monospace',
          fontSize: isRetro ? '0.92rem' : '0.85rem',
          lineHeight: 1.6,
        }}
      >
        <code className={className}>{children}</code>
      </Box>
    </Box>
  );
}

export function MarkdownRenderer({ content }: MarkdownRendererProps) {
  const theme = useTheme();
  const isRetro = theme.isRetro;

  return (
    <Box
      sx={{
        '& p': { mt: 0, mb: 1.25, lineHeight: 1.72, wordBreak: 'break-word' },
        '& p:last-child': { mb: 0 },
        '& h1, & h2, & h3, & h4': {
          mt: 2.2,
          mb: 1,
          fontWeight: isRetro ? 400 : 600,
          lineHeight: 1.35,
          ...(isRetro
            ? {
                color: '#7dff7d',
                borderBottom: '1px dashed rgba(51, 255, 51, 0.35)',
                pb: 0.4,
              }
            : {}),
        },
        '& h1': { fontSize: '1.35rem' },
        '& h2': { fontSize: '1.18rem' },
        '& h3': { fontSize: '1.05rem' },
        '& ul, & ol': { pl: 2.75, my: 1 },
        '& li': { mb: 0.45, lineHeight: 1.65 },
        '& blockquote': {
          m: 0,
          my: 1.25,
          pl: 2,
          borderLeft: `3px solid ${theme.palette.primary.main}`,
          color: theme.palette.text.secondary,
        },
        '& a': {
          color: theme.palette.primary.main,
          textDecoration: isRetro ? 'underline' : 'none',
          '&:hover': { textDecoration: 'underline' },
        },
        '& hr': {
          border: 0,
          borderTop: isRetro
            ? '1px dashed rgba(51, 255, 51, 0.5)'
            : `1px solid ${theme.palette.divider}`,
          my: 2,
        },
        '& table': {
          width: '100%',
          borderCollapse: 'collapse',
          my: 1.5,
          fontSize: '0.9rem',
          display: 'block',
          overflowX: 'auto',
        },
        '& th, & td': {
          border: `1px solid ${theme.palette.divider}`,
          px: 1.4,
          py: 0.85,
          textAlign: 'left',
        },
        '& th': {
          bgcolor: theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.03)',
          fontWeight: 600,
        },
        '& :not(pre) > code': {
          px: 0.7,
          py: 0.2,
          borderRadius: isRetro ? 0 : 1,
          fontSize: isRetro ? '0.92em' : '0.84em',
          fontFamily: isRetro ? RETRO_FONT_STACK : '"JetBrains Mono", monospace',
          bgcolor: isRetro
            ? 'rgba(51, 255, 51, 0.14)'
            : theme.palette.mode === 'dark'
              ? 'rgba(255,255,255,0.09)'
              : 'rgba(0,0,0,0.06)',
          ...(isRetro ? { border: '1px solid rgba(51, 255, 51, 0.35)' } : {}),
        },
      }}
    >
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeHighlight]}
        components={{
          table({ children }) {
            if (isRetro) {
              return <AsciiTableBlock>{children}</AsciiTableBlock>;
            }
            return <table>{children}</table>;
          },
          pre({ children }) {
            return <>{children}</>;
          },
          code({ className, children, ...props }) {
            const isBlock = Boolean(className) || String(children).includes('\n');
            if (isBlock) {
              return <CodeBlock className={className}>{children}</CodeBlock>;
            }
            return (
              <code className={className} {...props}>
                {children}
              </code>
            );
          },
        }}
      >
        {content}
      </ReactMarkdown>
    </Box>
  );
}
