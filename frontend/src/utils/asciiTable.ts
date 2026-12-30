export type CellAlign = 'left' | 'center' | 'right';
export type TableBorderStyle = 'unicode' | 'ascii';

export interface AsciiTableData {
  headers: string[];
  rows: string[][];
  alignments: CellAlign[];
}

interface BorderCharset {
  topLeft: string;
  topMid: string;
  topRight: string;
  topH: string;
  headerLeft: string;
  headerMid: string;
  headerRight: string;
  headerH: string;
  rowLeft: string;
  rowMid: string;
  rowRight: string;
  rowH: string;
  bottomLeft: string;
  bottomMid: string;
  bottomRight: string;
  bottomH: string;
  v: string;
}

const UNICODE_CHARSET: BorderCharset = {
  topLeft: '┌',
  topMid: '┬',
  topRight: '┐',
  topH: '─',
  headerLeft: '╞',
  headerMid: '╪',
  headerRight: '╡',
  headerH: '═',
  rowLeft: '├',
  rowMid: '┼',
  rowRight: '┤',
  rowH: '─',
  bottomLeft: '└',
  bottomMid: '┴',
  bottomRight: '┘',
  bottomH: '─',
  v: '│',
};

const ASCII_CHARSET: BorderCharset = {
  topLeft: '+',
  topMid: '+',
  topRight: '+',
  topH: '-',
  headerLeft: '+',
  headerMid: '+',
  headerRight: '+',
  headerH: '=',
  rowLeft: '+',
  rowMid: '+',
  rowRight: '+',
  rowH: '-',
  bottomLeft: '+',
  bottomMid: '+',
  bottomRight: '+',
  bottomH: '-',
  v: '|',
};

/**
 * Estimates fixed-width terminal column width for a single Unicode code point.
 * Matches NeoDunggeunmo Code 2:1 fullwidth (Hangul/CJK) to halfwidth (ASCII/Box-Drawing) metrics.
 */
function charDisplayWidth(codePoint: number): number {
  if (
    codePoint === 0 ||
    (codePoint >= 0x0300 && codePoint <= 0x036f) ||
    codePoint === 0x200d ||
    (codePoint >= 0xfe00 && codePoint <= 0xfe0f)
  ) {
    return 0;
  }

  // Box Drawing (U+2500..U+257F) and Block Elements (U+2580..U+259F) are halfwidth (1 col) in NeoDunggeunmo Code
  if (codePoint >= 0x2500 && codePoint <= 0x259f) {
    return 1;
  }

  if (
    (codePoint >= 0x1100 && codePoint <= 0x115f) ||
    (codePoint >= 0x2329 && codePoint <= 0x232a) ||
    (codePoint >= 0x2e80 && codePoint <= 0x303e) ||
    (codePoint >= 0x3040 && codePoint <= 0xa4cf) ||
    (codePoint >= 0xac00 && codePoint <= 0xd7a3) ||
    (codePoint >= 0xf900 && codePoint <= 0xfaff) ||
    (codePoint >= 0xfe10 && codePoint <= 0xfe19) ||
    (codePoint >= 0xfe30 && codePoint <= 0xfe6f) ||
    (codePoint >= 0xff00 && codePoint <= 0xff60) ||
    (codePoint >= 0xffe0 && codePoint <= 0xffe6) ||
    codePoint >= 0x1f000
  ) {
    return 2;
  }

  return 1;
}

export function stringDisplayWidth(text: string): number {
  let width = 0;
  for (const ch of text) {
    const cp = ch.codePointAt(0) ?? 0;
    width += charDisplayWidth(cp);
  }
  return width;
}

function wrapCell(text: string, maxWidth: number): string[] {
  const normalized = text.replace(/\r\n/g, '\n').trim();
  if (!normalized) return [''];

  const paragraphs = normalized.split('\n');
  const lines: string[] = [];

  for (const para of paragraphs) {
    if (!para) {
      lines.push('');
      continue;
    }
    let current = '';
    let currentWidth = 0;

    for (const ch of para) {
      const w = charDisplayWidth(ch.codePointAt(0) ?? 0);
      if (currentWidth + w > maxWidth && current.length > 0) {
        lines.push(current.trimEnd());
        current = ch === ' ' ? '' : ch;
        currentWidth = ch === ' ' ? 0 : w;
      } else {
        current += ch;
        currentWidth += w;
      }
    }
    if (current.length > 0 || lines.length === 0) {
      lines.push(current.trimEnd());
    }
  }

  return lines.length > 0 ? lines : [''];
}

function padCell(text: string, targetWidth: number, align: CellAlign): string {
  const w = stringDisplayWidth(text);
  const diff = Math.max(0, targetWidth - w);

  if (align === 'right') {
    return ' '.repeat(diff) + text;
  }
  if (align === 'center') {
    const left = Math.floor(diff / 2);
    const right = diff - left;
    return ' '.repeat(left) + text + ' '.repeat(right);
  }
  return text + ' '.repeat(diff);
}

/**
 * Formats parsed table data into an aligned Unicode box-drawing (default) or ASCII grid:
 * ┌──────┬──────┐
 * │ Col1 │ Col2 │
 * ╞══════╪══════╡
 * │ Val1 │ Val2 │
 * └──────┴──────┘
 */
export function formatAsciiTable(
  data: AsciiTableData,
  options: { maxColWidth?: number; style?: TableBorderStyle } = {}
): string {
  const maxColWidth = options.maxColWidth ?? 42;
  const charset = (options.style ?? 'unicode') === 'unicode' ? UNICODE_CHARSET : ASCII_CHARSET;

  const colCount = Math.max(
    data.headers.length,
    ...data.rows.map((r) => r.length),
    0
  );
  if (colCount === 0) return '';

  const normalizeRow = (row: string[]): string[] =>
    Array.from({ length: colCount }, (_, idx) => (row[idx] ?? '').trim());

  const headerRow = data.headers.length > 0 ? normalizeRow(data.headers) : null;
  const bodyRows = data.rows.map(normalizeRow);
  const alignments: CellAlign[] = Array.from(
    { length: colCount },
    (_, idx) => data.alignments[idx] ?? 'left'
  );

  const colWidths = Array.from({ length: colCount }, () => 3);
  const allRows = headerRow ? [headerRow, ...bodyRows] : bodyRows;

  for (const row of allRows) {
    row.forEach((cell, idx) => {
      const wrapped = wrapCell(cell, maxColWidth);
      for (const line of wrapped) {
        colWidths[idx] = Math.min(maxColWidth, Math.max(colWidths[idx], stringDisplayWidth(line)));
      }
    });
  }

  const makeRule = (left: string, mid: string, right: string, fill: string) =>
    left + colWidths.map((w) => fill.repeat(w + 2)).join(mid) + right;

  const renderRow = (row: string[]): string[] => {
    const wrappedCols = row.map((cell, idx) => wrapCell(cell, colWidths[idx]));
    const maxLines = Math.max(...wrappedCols.map((lines) => lines.length), 1);
    const rendered: string[] = [];

    for (let lineIdx = 0; lineIdx < maxLines; lineIdx++) {
      const cells = wrappedCols.map((lines, colIdx) => {
        const line = lines[lineIdx] ?? '';
        return ` ${padCell(line, colWidths[colIdx], alignments[colIdx])} `;
      });
      rendered.push(charset.v + cells.join(charset.v) + charset.v);
    }

    return rendered;
  };

  const output: string[] = [];
  const topBorder = makeRule(charset.topLeft, charset.topMid, charset.topRight, charset.topH);
  const headerBorder = makeRule(
    charset.headerLeft,
    charset.headerMid,
    charset.headerRight,
    charset.headerH
  );
  const rowBorder = makeRule(charset.rowLeft, charset.rowMid, charset.rowRight, charset.rowH);
  const bottomBorder = makeRule(
    charset.bottomLeft,
    charset.bottomMid,
    charset.bottomRight,
    charset.bottomH
  );

  output.push(topBorder);

  if (headerRow) {
    output.push(...renderRow(headerRow));
    output.push(headerBorder);
  }

  bodyRows.forEach((row, idx) => {
    output.push(...renderRow(row));
    if (idx < bodyRows.length - 1) {
      output.push(rowBorder);
    }
  });

  output.push(bottomBorder);
  return output.join('\n');
}

/**
 * Generates a retro Unicode progress/meter bar for form sliders (e.g. ▓▓▓▓▓▓░░░░).
 */
export function formatRetroMeter(value: number, min: number, max: number, segments = 16): string {
  const ratio = max > min ? Math.min(1, Math.max(0, (value - min) / (max - min))) : 0;
  const filled = Math.round(ratio * segments);
  return '▓'.repeat(filled) + '░'.repeat(segments - filled);
}
