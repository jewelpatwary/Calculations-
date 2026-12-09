import {
  FontChoice,
  HistoryDateFormat,
  HistoryItem,
  HistoryTimeFormat,
  NumberFormatStyle,
  NumeralScript,
} from '../types';
import { formatHistoryTimestamp, tokenizeForDisplay } from './calculator';

export interface HistoryScreenshotOptions {
  items: HistoryItem[];
  appName: string;
  accentColor: string;
  isDark: boolean;
  numberFormat: NumberFormatStyle;
  numeralScript: NumeralScript;
  fontChoice: FontChoice;
  historyFontSize: number;
  showHistoryTimestamp: boolean;
  historyDateFormat: HistoryDateFormat;
  historyTimeFormat: HistoryTimeFormat;
}

function resolveCanvasFontFamily(fontChoice: FontChoice): string {
  switch (fontChoice) {
    case 'dm-sans':
      return '"DM Sans", sans-serif';
    case 'outfit':
      return '"Outfit", sans-serif';
    case 'poppins':
      return '"Poppins", sans-serif';
    case 'montserrat':
      return '"Montserrat", sans-serif';
    case 'urbanist':
      return '"Urbanist", sans-serif';
    case 'manrope':
      return '"Manrope", sans-serif';
    case 'sora':
      return '"Sora", sans-serif';
    case 'syne':
      return '"Syne", sans-serif';
    case 'bricolage':
      return '"Bricolage Grotesque", sans-serif';
    case 'oswald':
      return '"Oswald", sans-serif';
    case 'bebas-neue':
      return '"Bebas Neue", sans-serif';
    case 'anton':
      return '"Anton", sans-serif';
    case 'playfair':
      return '"Playfair Display", Georgia, serif';
    case 'lora':
    case 'serif':
      return '"Lora", Georgia, serif';
    case 'fraunces':
      return '"Fraunces", Georgia, serif';
    case 'cinzel':
      return '"Cinzel", Georgia, serif';
    case 'comfortaa':
      return '"Comfortaa", sans-serif';
    case 'fredoka':
      return '"Fredoka", sans-serif';
    case 'pacifico':
      return '"Pacifico", cursive';
    case 'caveat':
      return '"Caveat", cursive';
    case 'orbitron':
      return '"Orbitron", sans-serif';
    case 'silkscreen':
      return '"Silkscreen", monospace';
    case 'jetbrains-mono':
    case 'mono':
      return '"JetBrains Mono", monospace';
    case 'space-mono':
      return '"Space Mono", monospace';
    case 'fira-code':
      return '"Fira Code", monospace';
    case 'italic-sans':
    case 'regular-sans':
    default:
      return '"Plus Jakarta Sans", "DM Sans", sans-serif';
  }
}

function wrapExpressionTokens(
  ctx: CanvasRenderingContext2D,
  parts: { text: string; isAccent: boolean }[],
  maxWidth: number
): { text: string; isAccent: boolean }[][] {
  const lines: { text: string; isAccent: boolean }[][] = [[]];
  let currentWidth = 0;

  for (const part of parts) {
    const partWidth = ctx.measureText(part.text).width;
    if (currentWidth + partWidth > maxWidth && currentWidth > 0) {
      // If a single number segment is very long, split by character
      if (partWidth > maxWidth) {
        for (const ch of part.text) {
          const w = ctx.measureText(ch).width;
          if (currentWidth + w > maxWidth && currentWidth > 0) {
            lines.push([]);
            currentWidth = 0;
          }
          lines[lines.length - 1].push({ text: ch, isAccent: part.isAccent });
          currentWidth += w;
        }
        continue;
      }
      lines.push([]);
      currentWidth = 0;
    }
    lines[lines.length - 1].push(part);
    currentWidth += partWidth;
  }

  return lines;
}

export async function generateHistoryScreenshotBlob(
  opts: HistoryScreenshotOptions
): Promise<Blob> {
  const {
    items,
    accentColor,
    isDark,
    numberFormat,
    numeralScript,
    fontChoice,
    historyFontSize,
    showHistoryTimestamp,
    historyDateFormat,
    historyTimeFormat,
  } = opts;

  const dpr = 2;
  const paddingX = 20;
  const paddingY = 6;
  const minCanvasWidth = 240;
  const maxCanvasWidth = 1200;

  const fontFamily = resolveCanvasFontFamily(fontChoice);
  const fontStyle = fontChoice === 'italic-sans' ? 'italic ' : '';
  const exprFontSize = Math.max(12, Math.min(32, historyFontSize));
  const timeFontSize = Math.max(10, Math.round(exprFontSize * 0.58));
  const lineHeight = Math.round(exprFontSize * 1.32);

  // Measure natural content width and layout height using a temporary canvas
  const measureCanvas = document.createElement('canvas');
  const mCtx = measureCanvas.getContext('2d')!;

  const slicedItems = items.slice(0, 40);
  let maxNeededContentWidth = 180;

  const tokenizedRows = slicedItems.map((item) => {
    const rawParts = tokenizeForDisplay(
      item.expression,
      numberFormat,
      numeralScript
    ).map((p) => ({
      text: p.text,
      isAccent:
        p.type === 'operator' || p.type === 'paren' || p.type === 'func',
    }));

    mCtx.font = `${fontStyle}400 ${exprFontSize}px ${fontFamily}`;
    const exprFullWidth = rawParts.reduce(
      (acc, seg) => acc + mCtx.measureText(seg.text).width,
      0
    );
    const resultFullWidth = mCtx.measureText(`= ${item.result}`).width;
    maxNeededContentWidth = Math.max(
      maxNeededContentWidth,
      exprFullWidth,
      resultFullWidth
    );

    if (showHistoryTimestamp || item.protected) {
      mCtx.font = `${fontStyle}400 ${timeFontSize}px ${fontFamily}`;
      const tsWidth = showHistoryTimestamp
        ? mCtx.measureText(
            formatHistoryTimestamp(
              item.createdAt,
              historyDateFormat,
              historyTimeFormat,
              numeralScript
            )
          ).width
        : 0;
      const protWidth = item.protected
        ? mCtx.measureText('Protected').width
        : 0;
      const metaRowWidth =
        tsWidth + protWidth + (tsWidth > 0 && protWidth > 0 ? 16 : 0);
      maxNeededContentWidth = Math.max(maxNeededContentWidth, metaRowWidth);
    }

    return { item, rawParts };
  });

  const width = Math.max(
    minCanvasWidth,
    Math.min(maxCanvasWidth, Math.ceil(maxNeededContentWidth + paddingX * 2 + 4))
  );
  const maxExprWidth = width - paddingX * 2;

  mCtx.font = `${fontStyle}400 ${exprFontSize}px ${fontFamily}`;
  const preparedRows = tokenizedRows.map(({ item, rawParts }) => {
    const lines = wrapExpressionTokens(mCtx, rawParts, maxExprWidth);
    const exprHeight = lines.length * lineHeight;
    const resultHeight = lineHeight + 4;
    const metaHeight =
      showHistoryTimestamp || item.protected ? timeFontSize + 10 : 0;
    const rowHeight = 14 + exprHeight + resultHeight + metaHeight + 12;
    return { item, lines, rowHeight };
  });

  const bodyHeight =
    preparedRows.length > 0
      ? preparedRows.reduce((acc, r) => acc + r.rowHeight, 0)
      : 140;
  const totalHeight = Math.min(2800, paddingY * 2 + bodyHeight);

  const canvas = document.createElement('canvas');
  canvas.width = width * dpr;
  canvas.height = totalHeight * dpr;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(dpr, dpr);

  const bg = isDark ? '#111317' : '#FFFFFF';
  const textPrimary = isDark ? '#F1F3F5' : '#212427';
  const textMuted = isDark ? '#8B929E' : '#5F6368';
  const dividerColor = isDark ? '#262A30' : '#E0E3E7';

  // Background
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, totalHeight);

  let cursorY = paddingY;

  if (preparedRows.length === 0) {
    ctx.font = `${fontStyle}400 16px ${fontFamily}`;
    ctx.fillStyle = textMuted;
    ctx.textBaseline = 'middle';
    const emptyMsg = 'No calculation history';
    const mw = ctx.measureText(emptyMsg).width;
    ctx.fillText(emptyMsg, (width - mw) / 2, totalHeight / 2);
  } else {
    preparedRows.forEach((row, idx) => {
      if (cursorY + row.rowHeight > totalHeight - paddingY + 4) return;

      let y = cursorY + 14;
      ctx.font = `${fontStyle}400 ${exprFontSize}px ${fontFamily}`;
      ctx.textBaseline = 'top';

      // Draw each wrapped expression line right-aligned
      for (const line of row.lines) {
        const lineWidth = line.reduce(
          (acc, seg) => acc + ctx.measureText(seg.text).width,
          0
        );
        let x = width - paddingX - lineWidth;
        for (const seg of line) {
          ctx.fillStyle = seg.isAccent ? accentColor : textPrimary;
          ctx.fillText(seg.text, x, y);
          x += ctx.measureText(seg.text).width;
        }
        y += lineHeight;
      }

      // Draw result right-aligned
      y += 2;
      const resultText = `= ${row.item.result}`;
      ctx.fillStyle = accentColor;
      const resWidth = ctx.measureText(resultText).width;
      ctx.fillText(resultText, width - paddingX - resWidth, y);
      y += lineHeight;

      // Draw timestamp & protected label
      if (showHistoryTimestamp || row.item.protected) {
        y += 4;
        ctx.font = `${fontStyle}400 ${timeFontSize}px ${fontFamily}`;
        if (showHistoryTimestamp) {
          ctx.fillStyle = textMuted;
          const ts = formatHistoryTimestamp(
            row.item.createdAt,
            historyDateFormat,
            historyTimeFormat,
            numeralScript
          );
          ctx.fillText(ts, paddingX, y);
        }
        if (row.item.protected) {
          ctx.fillStyle = accentColor;
          const protLabel = 'Protected';
          const pw = ctx.measureText(protLabel).width;
          ctx.fillText(protLabel, width - paddingX - pw, y);
        }
      }

      cursorY += row.rowHeight;
      if (idx < preparedRows.length - 1) {
        ctx.strokeStyle = dividerColor;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, cursorY - 0.5);
        ctx.lineTo(width, cursorY - 0.5);
        ctx.stroke();
      }
    });
  }

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Failed to generate screenshot'));
    }, 'image/png');
  });
}
