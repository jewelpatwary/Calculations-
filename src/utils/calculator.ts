import {
  AngleUnit,
  DecimalSetting,
  HistoryDateFormat,
  HistoryTimeFormat,
  NumberFormatStyle,
  NumeralScript,
  OperationsPriority,
} from '../types';

export interface ExpressionPart {
  text: string;
  type: 'number' | 'operator' | 'paren' | 'func';
}

const OPERATORS = new Set(['+', '−', '-', '×', '*', '÷', '/', '^', '%']);
const BINARY_OPS = new Set(['+', '−', '-', '×', '*', '÷', '/', '^']);

const NUMERAL_MAPS: Record<NumeralScript, string[] | null> = {
  western: null,
  arabic: ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'],
  bengali: ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'],
  devanagari: ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'],
};

export function localizeDigits(text: string, script: NumeralScript): string {
  const map = NUMERAL_MAPS[script];
  if (!map) return text;
  return text.replace(/[0-9]/g, (d) => map[Number(d)]);
}

export function normalizeExpression(expr: string): string {
  return expr
    .replace(/\*/g, '×')
    .replace(/\//g, '÷')
    .replace(/-/g, '−');
}

function groupIntegerPart(intPart: string, format: NumberFormatStyle): string {
  if (!intPart) return '';
  switch (format) {
    case 'none':
      return intPart;
    case 'us':
      return intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    case 'eu':
      return intPart.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    case 'space':
      return intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
    case 'indian': {
      if (intPart.length <= 3) return intPart;
      const lastThree = intPart.slice(-3);
      const rest = intPart.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',');
      return `${rest},${lastThree}`;
    }
    default:
      return intPart;
  }
}

export function formatNumberString(
  numStr: string,
  numberFormat: NumberFormatStyle,
  script: NumeralScript = 'western'
): string {
  if (!numStr) return '';
  const isNegative = numStr.startsWith('−') || numStr.startsWith('-');
  const clean = isNegative ? numStr.slice(1) : numStr;
  const parts = clean.split('.');
  const intPart = parts[0] || '';
  const formattedInt = groupIntegerPart(intPart, numberFormat);
  const decimalSep = numberFormat === 'eu' ? ',' : '.';

  const sign = isNegative ? numStr[0] : '';
  const combined =
    parts.length > 1
      ? `${sign}${formattedInt}${decimalSep}${parts[1]}`
      : `${sign}${formattedInt}`;
  return localizeDigits(combined, script);
}

export function formatResultNumber(
  value: number,
  decimalPlaces: DecimalSetting,
  numberFormat: NumberFormatStyle,
  options?: {
    useScientificNotation?: boolean;
    script?: NumeralScript;
    currencySymbol?: string;
  }
): string {
  const useSci = options?.useScientificNotation ?? true;
  const script = options?.script ?? 'western';
  const currency = options?.currencySymbol ?? '';

  if (!Number.isFinite(value)) {
    return Number.isNaN(value) ? 'Error' : value > 0 ? '∞' : '-∞';
  }

  const cleaned = Math.abs(value) < 1e-12 ? 0 : value;

  if (
    useSci &&
    (Math.abs(cleaned) >= 1e13 ||
      (Math.abs(cleaned) > 0 && Math.abs(cleaned) < 1e-9))
  ) {
    const sciStr = cleaned
      .toExponential(6)
      .replace(/\.?0+e/, 'e')
      .replace('-', '−');
    return `${currency}${localizeDigits(sciStr, script)}`;
  }

  let fixedStr: string;
  if (decimalPlaces === 'auto') {
    const rounded = Number(cleaned.toPrecision(12));
    fixedStr = rounded.toString();
  } else {
    const factor = Math.pow(10, decimalPlaces);
    const rounded = Math.round((cleaned + Number.EPSILON) * factor) / factor;
    fixedStr = rounded.toString();
  }

  const isNeg = fixedStr.startsWith('-');
  const unsigned = isNeg ? fixedStr.slice(1) : fixedStr;
  const [intPart, decPart] = unsigned.split('.');
  const groupedInt = groupIntegerPart(intPart, numberFormat);
  const decimalSep = numberFormat === 'eu' ? ',' : '.';
  const prefix = `${isNeg ? '−' : ''}${currency}`;
  const rawFormatted =
    decPart !== undefined
      ? `${prefix}${groupedInt}${decimalSep}${decPart}`
      : `${prefix}${groupedInt}`;

  return localizeDigits(rawFormatted, script);
}

export function tokenizeForDisplay(
  rawExpr: string,
  numberFormat: NumberFormatStyle,
  script: NumeralScript = 'western'
): ExpressionPart[] {
  if (!rawExpr) return [];
  const parts: ExpressionPart[] = [];
  let i = 0;

  while (i < rawExpr.length) {
    const ch = rawExpr[i];

    if (/[0-9.]/.test(ch)) {
      let num = '';
      while (i < rawExpr.length && /[0-9.]/.test(rawExpr[i])) {
        num += rawExpr[i];
        i++;
      }
      parts.push({
        text: formatNumberString(num, numberFormat, script),
        type: 'number',
      });
      continue;
    }

    const funcMatch = rawExpr.slice(i).match(/^(sin|cos|tan|log|ln)/);
    if (funcMatch) {
      parts.push({ text: funcMatch[1], type: 'func' });
      i += funcMatch[1].length;
      continue;
    }

    if (ch === '(' || ch === ')') {
      parts.push({ text: ch, type: 'paren' });
      i++;
      continue;
    }

    if (ch === 'π' || ch === 'e' || ch === '√' || ch === '!') {
      parts.push({
        text: ch,
        type: ch === 'π' || ch === 'e' ? 'number' : 'operator',
      });
      i++;
      continue;
    }

    if (OPERATORS.has(ch)) {
      parts.push({ text: ch, type: 'operator' });
      i++;
      continue;
    }

    parts.push({ text: ch, type: 'number' });
    i++;
  }

  return parts;
}

export interface DisplayCharToken {
  text: string;
  type: 'number' | 'operator' | 'paren' | 'func';
  rawStart: number;
  rawEnd: number;
  isSeparator?: boolean;
}

export function tokenizeCharsWithIndices(
  rawExpr: string,
  numberFormat: NumberFormatStyle,
  script: NumeralScript = 'western'
): DisplayCharToken[] {
  if (!rawExpr) return [];
  const tokens: DisplayCharToken[] = [];
  let i = 0;

  while (i < rawExpr.length) {
    const ch = rawExpr[i];

    if (/[0-9.]/.test(ch)) {
      const segStart = i;
      let num = '';
      while (i < rawExpr.length && /[0-9.]/.test(rawExpr[i])) {
        num += rawExpr[i];
        i++;
      }

      const dotIdx = num.indexOf('.');
      const intPart = dotIdx >= 0 ? num.slice(0, dotIdx) : num;
      const decPart = dotIdx >= 0 ? num.slice(dotIdx + 1) : null;
      const groupedInt = groupIntegerPart(intPart, numberFormat);
      const decimalSep = numberFormat === 'eu' ? ',' : '.';

      let rawPtr = segStart;
      for (let k = 0; k < groupedInt.length; k++) {
        const gCh = groupedInt[k];
        if (/[0-9]/.test(gCh)) {
          tokens.push({
            text: localizeDigits(gCh, script),
            type: 'number',
            rawStart: rawPtr,
            rawEnd: rawPtr + 1,
            isSeparator: false,
          });
          rawPtr++;
        } else {
          tokens.push({
            text: gCh,
            type: 'number',
            rawStart: rawPtr,
            rawEnd: rawPtr,
            isSeparator: true,
          });
        }
      }

      if (dotIdx >= 0) {
        tokens.push({
          text: decimalSep,
          type: 'number',
          rawStart: rawPtr,
          rawEnd: rawPtr + 1,
          isSeparator: false,
        });
        rawPtr++;
        if (decPart) {
          for (let dIdx = 0; dIdx < decPart.length; dIdx++) {
            tokens.push({
              text: localizeDigits(decPart[dIdx], script),
              type: 'number',
              rawStart: rawPtr,
              rawEnd: rawPtr + 1,
              isSeparator: false,
            });
            rawPtr++;
          }
        }
      }
      continue;
    }

    const funcMatch = rawExpr.slice(i).match(/^(sin|cos|tan|log|ln)/);
    if (funcMatch) {
      const len = funcMatch[1].length;
      tokens.push({
        text: funcMatch[1],
        type: 'func',
        rawStart: i,
        rawEnd: i + len,
      });
      i += len;
      continue;
    }

    if (ch === '(' || ch === ')') {
      tokens.push({
        text: ch,
        type: 'paren',
        rawStart: i,
        rawEnd: i + 1,
      });
      i++;
      continue;
    }

    if (ch === 'π' || ch === 'e' || ch === '√' || ch === '!') {
      tokens.push({
        text: ch,
        type: ch === 'π' || ch === 'e' ? 'number' : 'operator',
        rawStart: i,
        rawEnd: i + 1,
      });
      i++;
      continue;
    }

    if (OPERATORS.has(ch)) {
      tokens.push({
        text: ch,
        type: 'operator',
        rawStart: i,
        rawEnd: i + 1,
      });
      i++;
      continue;
    }

    tokens.push({
      text: ch,
      type: 'number',
      rawStart: i,
      rawEnd: i + 1,
    });
    i++;
  }

  return tokens;
}

type Token =
  | { kind: 'num'; value: number }
  | { kind: 'op'; value: string }
  | { kind: 'func'; value: string }
  | { kind: 'lparen' }
  | { kind: 'rparen' }
  | { kind: 'percent' }
  | { kind: 'factorial' };

function factorial(n: number): number {
  if (n < 0 || !Number.isInteger(n) || n > 170) return NaN;
  let res = 1;
  for (let i = 2; i <= n; i++) res *= i;
  return res;
}

function tokenizeMath(expr: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;

  while (i < expr.length) {
    const ch = expr[i];
    if (ch === ' ' || ch === ',') {
      i++;
      continue;
    }

    if (/[0-9.]/.test(ch)) {
      let numStr = '';
      let dotCount = 0;
      while (i < expr.length && /[0-9.]/.test(expr[i])) {
        if (expr[i] === '.') dotCount++;
        if (dotCount > 1) throw new Error('Invalid number');
        numStr += expr[i];
        i++;
      }
      if (numStr === '.') throw new Error('Invalid number');
      tokens.push({ kind: 'num', value: parseFloat(numStr) });
      continue;
    }

    const funcMatch = expr.slice(i).match(/^(sin|cos|tan|log|ln)/);
    if (funcMatch) {
      tokens.push({ kind: 'func', value: funcMatch[1] });
      i += funcMatch[1].length;
      continue;
    }

    if (ch === '√') {
      tokens.push({ kind: 'func', value: 'sqrt' });
      i++;
      continue;
    }

    if (ch === 'π') {
      tokens.push({ kind: 'num', value: Math.PI });
      i++;
      continue;
    }

    if (ch === 'e') {
      tokens.push({ kind: 'num', value: Math.E });
      i++;
      continue;
    }

    if (ch === '(') {
      tokens.push({ kind: 'lparen' });
      i++;
      continue;
    }

    if (ch === ')') {
      tokens.push({ kind: 'rparen' });
      i++;
      continue;
    }

    if (ch === '%') {
      tokens.push({ kind: 'percent' });
      i++;
      continue;
    }

    if (ch === '!') {
      tokens.push({ kind: 'factorial' });
      i++;
      continue;
    }

    if (
      ch === '+' ||
      ch === '−' ||
      ch === '-' ||
      ch === '×' ||
      ch === '*' ||
      ch === '÷' ||
      ch === '/' ||
      ch === '^'
    ) {
      const normalized =
        ch === '-' ? '−' : ch === '*' ? '×' : ch === '/' ? '÷' : ch;
      tokens.push({ kind: 'op', value: normalized });
      i++;
      continue;
    }

    throw new Error(`Unexpected character: ${ch}`);
  }

  const expanded: Token[] = [];
  for (let idx = 0; idx < tokens.length; idx++) {
    const curr = tokens[idx];
    const prev = expanded[expanded.length - 1];
    if (prev) {
      const prevEndsValue =
        prev.kind === 'num' ||
        prev.kind === 'rparen' ||
        prev.kind === 'percent' ||
        prev.kind === 'factorial';
      const currStartsValue =
        curr.kind === 'num' || curr.kind === 'lparen' || curr.kind === 'func';
      if (prevEndsValue && currStartsValue) {
        expanded.push({ kind: 'op', value: '×' });
      }
    }
    expanded.push(curr);
  }

  return expanded;
}

export function evaluateExpression(
  rawExpr: string,
  angleUnit: AngleUnit = 'DEG',
  priority: OperationsPriority = 'pemdas'
): number | null {
  if (!rawExpr.trim()) return null;

  let clean = rawExpr.trim();
  while (
    clean.length > 0 &&
    (BINARY_OPS.has(clean[clean.length - 1]) || clean.endsWith('('))
  ) {
    clean = clean.slice(0, -1);
  }
  if (!clean) return null;

  let openCount = 0;
  for (const ch of clean) {
    if (ch === '(') openCount++;
    else if (ch === ')') openCount = Math.max(0, openCount - 1);
  }
  if (openCount > 0) {
    clean += ')'.repeat(openCount);
  }

  try {
    const tokens = tokenizeMath(clean);
    if (tokens.length === 0) return null;

    let pos = 0;
    const peek = () => tokens[pos];
    const consume = () => tokens[pos++];

    const parseExpression = (): number => {
      if (priority === 'sequential') {
        let left = parseUnary();
        while (peek()?.kind === 'op') {
          const op = (consume() as { kind: 'op'; value: string }).value;
          const startPos = pos;
          const right = parseUnary();
          const consumedSlice = tokens.slice(startPos, pos);
          const isDirectPercent =
            (op === '+' || op === '−') &&
            consumedSlice.length >= 2 &&
            consumedSlice[consumedSlice.length - 1].kind === 'percent' &&
            !consumedSlice.some((t) => t.kind === 'op');
          const adjustedRight = isDirectPercent ? left * right : right;

          if (op === '+') left += adjustedRight;
          else if (op === '−') left -= adjustedRight;
          else if (op === '×') left *= adjustedRight;
          else if (op === '÷') left = adjustedRight === 0 ? NaN : left / adjustedRight;
          else if (op === '^') left = Math.pow(left, adjustedRight);
        }
        return left;
      }

      let left = parseTerm();
      while (
        peek()?.kind === 'op' &&
        (peek() as { kind: 'op'; value: string }).value.match(/^[+−]$/)
      ) {
        const op = (consume() as { kind: 'op'; value: string }).value;
        const startPos = pos;
        const right = parseTerm();
        const consumedSlice = tokens.slice(startPos, pos);
        const isDirectPercent =
          consumedSlice.length >= 2 &&
          consumedSlice[consumedSlice.length - 1].kind === 'percent' &&
          !consumedSlice.some((t) => t.kind === 'op');
        const adjustedRight = isDirectPercent ? left * right : right;
        left = op === '+' ? left + adjustedRight : left - adjustedRight;
      }
      return left;
    };

    const parseTerm = (): number => {
      let left = parsePower();
      while (
        peek()?.kind === 'op' &&
        (peek() as { kind: 'op'; value: string }).value.match(/^[×÷]$/)
      ) {
        const op = (consume() as { kind: 'op'; value: string }).value;
        const right = parsePower();
        if (op === '×') {
          left = left * right;
        } else {
          if (right === 0) return NaN;
          left = left / right;
        }
      }
      return left;
    };

    const parsePower = (): number => {
      const base = parseUnary();
      if (
        peek()?.kind === 'op' &&
        (peek() as { kind: 'op'; value: string }).value === '^'
      ) {
        consume();
        const exp = parsePower();
        return Math.pow(base, exp);
      }
      return base;
    };

    const parseUnary = (): number => {
      const t = peek();
      if (t?.kind === 'op' && (t.value === '−' || t.value === '+')) {
        consume();
        const val = parseUnary();
        return t.value === '−' ? -val : val;
      }
      return parsePostfix();
    };

    const parsePostfix = (): number => {
      let val = parsePrimary();
      while (peek()?.kind === 'percent' || peek()?.kind === 'factorial') {
        const t = consume();
        if (t.kind === 'percent') {
          val = val / 100;
        } else {
          val = factorial(val);
        }
      }
      return val;
    };

    const parsePrimary = (): number => {
      const t = peek();
      if (!t) throw new Error('Unexpected end');

      if (t.kind === 'num') {
        consume();
        return t.value;
      }

      if (t.kind === 'lparen') {
        consume();
        const val = parseExpression();
        if (peek()?.kind === 'rparen') consume();
        return val;
      }

      if (t.kind === 'func') {
        consume();
        const arg = parseUnary();
        const toRad = (deg: number) =>
          angleUnit === 'DEG' ? (deg * Math.PI) / 180 : deg;
        switch (t.value) {
          case 'sqrt':
            return arg < 0 ? NaN : Math.sqrt(arg);
          case 'sin':
            return Math.sin(toRad(arg));
          case 'cos':
            return Math.cos(toRad(arg));
          case 'tan':
            return Math.tan(toRad(arg));
          case 'log':
            return arg <= 0 ? NaN : Math.log10(arg);
          case 'ln':
            return arg <= 0 ? NaN : Math.log(arg);
          default:
            return NaN;
        }
      }

      throw new Error('Unexpected token');
    };

    const result = parseExpression();
    if (pos < tokens.length) return null;
    if (Number.isNaN(result)) return NaN;
    return result;
  } catch {
    return null;
  }
}

export function extractTrailingBinaryOperation(rawExpr: string): string | null {
  // Match the final binary operator + operand (e.g. "100+25" -> "+25", "100−10%" -> "−10%")
  const match = rawExpr.match(/([+−×÷^](?:[0-9.]+%?|\([^)]+\)))$/);
  return match ? match[1] : null;
}

export function formatHistoryTimestamp(
  timestamp: number,
  dateFormat: HistoryDateFormat = 'long',
  timeFormat: HistoryTimeFormat = '12h',
  script: NumeralScript = 'western'
): string {
  const d = new Date(timestamp);
  const day = d.getDate();
  const dayPad = String(day).padStart(2, '0');
  const monthNum = String(d.getMonth() + 1).padStart(2, '0');
  const monthLong = d.toLocaleString('en-GB', { month: 'long' });
  const monthShort = d.toLocaleString('en-GB', { month: 'short' });
  const year = d.getFullYear();

  let dateStr: string;
  switch (dateFormat) {
    case 'short':
      dateStr = `${dayPad} ${monthShort} ${year}`;
      break;
    case 'dmy':
      dateStr = `${dayPad}/${monthNum}/${year}`;
      break;
    case 'mdy':
      dateStr = `${monthNum}/${dayPad}/${year}`;
      break;
    case 'iso':
      dateStr = `${year}-${monthNum}-${dayPad}`;
      break;
    case 'long':
    default:
      dateStr = `${day} ${monthLong} ${year}`;
      break;
  }

  const h24 = d.getHours();
  const h24Pad = String(h24).padStart(2, '0');
  const minutes = String(d.getMinutes()).padStart(2, '0');
  const seconds = String(d.getSeconds()).padStart(2, '0');
  const ampm = h24 >= 12 ? 'pm' : 'am';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;

  let timeStr: string;
  switch (timeFormat) {
    case '24h':
      timeStr = `${h24Pad}:${minutes}`;
      break;
    case '12h-sec':
      timeStr = `${h12}:${minutes}:${seconds} ${ampm}`;
      break;
    case '24h-sec':
      timeStr = `${h24Pad}:${minutes}:${seconds}`;
      break;
    case '12h':
    default:
      timeStr = `${h12}:${minutes} ${ampm}`;
      break;
  }

  return localizeDigits(`${dateStr}  ${timeStr}`, script);
}

export function hasOperators(expr: string): boolean {
  return /[+−×÷%^√()]|(sin|cos|tan|log|ln)/.test(expr);
}
