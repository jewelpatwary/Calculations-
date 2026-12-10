import { useState, useEffect, useCallback, useRef } from 'react';
import {
  CalculatorSettings,
  HistoryItem,
  SortOrder,
} from './types';
import {
  evaluateExpression,
  extractTrailingBinaryOperation,
  formatResultNumber,
  hasOperators,
  normalizeExpression,
} from './utils/calculator';
import { CalculatorPad } from './components/CalculatorPad';
import { TextSelection } from './components/EditableExpression';
import { HistoryView } from './components/HistoryView';
import { HistoryActionModal } from './components/HistoryActionModal';
import { ConverterModal } from './components/ConverterModal';
import { SettingsView } from './components/SettingsView';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineIndicator } from './components/OfflineIndicator';

const STORAGE_KEYS = {
  HISTORY: 'ledgercalc_history_v1',
  SETTINGS: 'ledgercalc_settings_v2',
  THEME: 'ledgercalc_theme_v1',
  SORT: 'ledgercalc_sort_v1',
  LAST_EXPR: 'ledgercalc_last_expr_v1',
  MEMORY: 'ledgercalc_memory_v1',
};

const DEFAULT_SETTINGS: CalculatorSettings = {
  accentColor: '#43A047',
  roundedButtons: false,
  fontChoice: 'italic-sans',
  appName: 'Abc Calculator',
  showMemoryButtons: false,
  enableDoubleZero: true,
  enableTripleZero: false,
  visibleToolbarButtons: ['history', 'converter', 'scientific', 'theme', 'settings'],
  commaPosition: 'dot',
  autoNightMode: false,
  autoNightStart: '19:00',
  autoNightEnd: '07:00',
  enableFullScreen: true,
  keepScreenOn: true,
  embedScientificButtons: true,
  soundOnKeyPress: false,
  vibrateOnKeyPress: false,
  numbersSize: 'normal',
  numeralScript: 'western',
  numberFormat: 'us',
  decimalPlaces: 2,
  operationsPriority: 'pemdas',
  currencySymbol: '',
  useScientificNotation: true,
  repeatCalculation: true,
  rememberLastCalculation: true,
  historyLimit: 'unlimited',
  historyFontSize: 19,
  showHistoryTimestamp: true,
  historyDateFormat: 'long',
  historyTimeFormat: '12h',
  angleUnit: 'DEG',
};

const BINARY_OPS = new Set(['+', '−', '×', '÷', '^']);

function lightenHex(hex: string, amount = 0.35): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return '#76C179';
  const num = parseInt(clean, 16);
  const r = Math.min(255, Math.round(((num >> 16) & 255) + (255 - ((num >> 16) & 255)) * amount));
  const g = Math.min(255, Math.round(((num >> 8) & 255) + (255 - ((num >> 8) & 255)) * amount));
  const b = Math.min(255, Math.round((num & 255) + (255 - (num & 255)) * amount));
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

function isTimeInNightWindow(start: string, end: string): boolean {
  const now = new Date();
  const currMins = now.getHours() * 60 + now.getMinutes();
  const [sh, sm] = start.split(':').map(Number);
  const [eh, em] = end.split(':').map(Number);
  if (Number.isNaN(sh) || Number.isNaN(eh)) return false;
  const startMins = sh * 60 + (sm || 0);
  const endMins = eh * 60 + (em || 0);
  if (startMins <= endMins) {
    return currMins >= startMins && currMins < endMins;
  }
  return currMins >= startMins || currMins < endMins;
}

export default function App() {
  const [settings, setSettings] = useState<CalculatorSettings>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.SETTINGS);
      if (!saved) return DEFAULT_SETTINGS;
      const parsed = JSON.parse(saved) as Partial<CalculatorSettings>;
      const merged = { ...DEFAULT_SETTINGS, ...parsed };
      if (typeof merged.historyFontSize !== 'number') {
        const legacyMap: Record<string, number> = {
          small: 15,
          normal: 19,
          large: 23,
          xlarge: 27,
        };
        merged.historyFontSize =
          legacyMap[String(merged.historyFontSize)] ?? 19;
      }
      if (!parsed.appName || parsed.appName === 'LedgerCalc') {
        merged.appName = 'Abc Calculator';
      }
      return merged;
    } catch {
      return DEFAULT_SETTINGS;
    }
  });

  const [exprState, setExprState] = useState<{
    text: string;
    selection: TextSelection;
  }>(() => {
    let initial = '';
    try {
      const savedSettings = localStorage.getItem(STORAGE_KEYS.SETTINGS);
      const parsed = savedSettings
        ? (JSON.parse(savedSettings) as Partial<CalculatorSettings>)
        : {};
      const shouldRemember = parsed.rememberLastCalculation ?? true;
      if (shouldRemember) {
        initial = localStorage.getItem(STORAGE_KEYS.LAST_EXPR) || '';
      }
    } catch {
      initial = '';
    }
    return {
      text: initial,
      selection: { start: initial.length, end: initial.length },
    };
  });

  const expression = exprState.text;
  const selection = exprState.selection;

  const [showCursorHandle, setShowCursorHandle] = useState<boolean>(false);
  const [justEvaluated, setJustEvaluated] = useState<boolean>(false);
  const [lastRepeatOp, setLastRepeatOp] = useState<string | null>(null);
  const selectionAnchorRef = useRef<number>(expression.length);

  const [memoryValue, setMemoryValue] = useState<number>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.MEMORY);
      const n = saved ? parseFloat(saved) : 0;
      return Number.isFinite(n) ? n : 0;
    } catch {
      return 0;
    }
  });

  const [history, setHistory] = useState<HistoryItem[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.HISTORY);
      return saved ? (JSON.parse(saved) as HistoryItem[]) : [];
    } catch {
      return [];
    }
  });

  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.THEME) === 'dark';
    } catch {
      return false;
    }
  });

  const [sortOrder, setSortOrder] = useState<SortOrder>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.SORT);
      return saved === 'oldest' ? 'oldest' : 'newest';
    } catch {
      return 'newest';
    }
  });

  const [mobileScreen, setMobileScreen] = useState<'calc' | 'history' | 'settings'>('calc');
  const [desktopSideView, setDesktopSideView] = useState<'history' | 'settings'>('history');
  const [desktopSideOpen, setDesktopSideOpen] = useState<boolean>(true);
  const [isScientific, setIsScientific] = useState<boolean>(false);
  const [converterOpen, setConverterOpen] = useState<boolean>(false);
  const [activeActionItem, setActiveActionItem] = useState<HistoryItem | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const wakeLockRef = useRef<{ release: () => Promise<void> } | null>(null);

  // Sync accent CSS variables, document title & Android status bar theme-color
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--calc-accent', settings.accentColor);
    root.style.setProperty('--calc-accent-soft', lightenHex(settings.accentColor, 0.36));
    document.title = settings.appName || 'Abc Calculator';
    const themeMeta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    if (themeMeta) {
      themeMeta.content = isDark ? '#111317' : settings.accentColor;
    }
  }, [settings.accentColor, settings.appName, isDark]);

  // Sync dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(STORAGE_KEYS.THEME, isDark ? 'dark' : 'light');
    } catch {
      // ignore
    }
  }, [isDark]);

  // Auto night mode schedule
  useEffect(() => {
    if (!settings.autoNightMode) return;
    const applyNightSchedule = () => {
      setIsDark(isTimeInNightWindow(settings.autoNightStart, settings.autoNightEnd));
    };
    applyNightSchedule();
    const interval = setInterval(applyNightSchedule, 30_000);
    return () => clearInterval(interval);
  }, [settings.autoNightMode, settings.autoNightStart, settings.autoNightEnd]);

  // Screen wake lock when keepScreenOn is enabled
  useEffect(() => {
    let cancelled = false;
    const manageWakeLock = async () => {
      const nav = navigator as unknown as {
        wakeLock?: { request: (type: 'screen') => Promise<{ release: () => Promise<void> }> };
      };
      if (!nav.wakeLock) return;
      if (settings.keepScreenOn && document.visibilityState === 'visible') {
        try {
          const lock = await nav.wakeLock.request('screen');
          if (!cancelled) wakeLockRef.current = lock;
          else void lock.release();
        } catch {
          // Wake lock unavailable or denied
        }
      } else if (wakeLockRef.current) {
        try {
          await wakeLockRef.current.release();
        } catch {
          // ignore
        }
        wakeLockRef.current = null;
      }
    };
    void manageWakeLock();
    return () => {
      cancelled = true;
    };
  }, [settings.keepScreenOn]);

  // Persist history, settings, sort, memory, and last expression
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(history));
    } catch {
      // ignore
    }
  }, [history]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
    } catch {
      // ignore
    }
  }, [settings]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.SORT, sortOrder);
    } catch {
      // ignore
    }
  }, [sortOrder]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.MEMORY, String(memoryValue));
    } catch {
      // ignore
    }
  }, [memoryValue]);

  useEffect(() => {
    try {
      if (settings.rememberLastCalculation) {
        localStorage.setItem(STORAGE_KEYS.LAST_EXPR, expression);
      } else {
        localStorage.removeItem(STORAGE_KEYS.LAST_EXPR);
      }
    } catch {
      // ignore
    }
  }, [expression, settings.rememberLastCalculation]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2200);
    return () => clearTimeout(t);
  }, [toast]);

  const handleUpdateSettings = (next: CalculatorSettings) => {
    // Handle browser fullscreen toggle cleanly on user gesture
    if (next.enableFullScreen !== settings.enableFullScreen) {
      if (next.enableFullScreen) {
        if (document.documentElement.requestFullscreen && !document.fullscreenElement) {
          void document.documentElement.requestFullscreen().catch(() => {});
        }
      } else if (document.exitFullscreen && document.fullscreenElement) {
        void document.exitFullscreen().catch(() => {});
      }
    }

    // Apply history limit trim immediately if tightened
    if (next.historyLimit !== 'unlimited' && history.length > next.historyLimit) {
      const limit = next.historyLimit;
      setHistory((prev) => {
        const protectedItems = prev.filter((i) => i.protected);
        const unprotected = prev.filter((i) => !i.protected);
        const allowedUnprotected = Math.max(0, limit - protectedItems.length);
        const keptUnprotected = unprotected.slice(0, allowedUnprotected);
        return [...protectedItems, ...keptUnprotected].sort(
          (a, b) => b.createdAt - a.createdAt
        );
      });
    }

    setSettings(next);
  };

  // Live preview calculation
  const liveRawValue = evaluateExpression(
    expression,
    settings.angleUnit,
    settings.operationsPriority
  );

  const previewResult =
    !justEvaluated &&
    expression.trim().length > 0 &&
    hasOperators(expression) &&
    liveRawValue !== null
      ? formatResultNumber(
          liveRawValue,
          settings.decimalPlaces,
          settings.numberFormat,
          {
            useScientificNotation: settings.useScientificNotation,
            script: settings.numeralScript,
            currencySymbol: settings.currencySymbol,
          }
        )
      : '';

  const handleSelectionChange = useCallback(
    (next: TextSelection, showHandle: boolean) => {
      setExprState((prev) => {
        const len = prev.text.length;
        const start = Math.max(0, Math.min(next.start, len));
        const end = Math.max(start, Math.min(next.end, len));
        selectionAnchorRef.current = start;
        return { text: prev.text, selection: { start, end } };
      });
      setShowCursorHandle(showHandle);
      if (justEvaluated) {
        setJustEvaluated(false);
      }
    },
    [justEvaluated]
  );

  const handleDigitOrToken = useCallback(
    (token: string) => {
      const isFunctionOrConst =
        token.endsWith('(') || token === 'π' || token === 'e';
      const isDigitOrDot = /^[0-9.]+$/.test(token);

      setLastRepeatOp(null);
      setExprState((prev) => {
        let base = prev.text;
        let s = Math.max(0, Math.min(prev.selection.start, base.length));
        let e = Math.max(s, Math.min(prev.selection.end, base.length));

        if (justEvaluated && (isDigitOrDot || isFunctionOrConst)) {
          base = '';
          s = 0;
          e = 0;
        }

        const before = base.slice(0, s);
        const after = base.slice(e);

        const insertAt = (ins: string, trimBeforeCount = 0) => {
          const trimmedBefore =
            trimBeforeCount > 0 ? before.slice(0, -trimBeforeCount) : before;
          const nextText = trimmedBefore + ins + after;
          const nextPos = trimmedBefore.length + ins.length;
          selectionAnchorRef.current = nextPos;
          return { text: nextText, selection: { start: nextPos, end: nextPos } };
        };

        if (token === '.') {
          const segBefore = (before.match(/[0-9.]*$/) || [''])[0];
          const segAfter = (after.match(/^[0-9.]*/) || [''])[0];
          if ((segBefore + segAfter).includes('.')) return prev;
          if (!/[0-9]$/.test(before)) return insertAt('0.');
          return insertAt('.');
        }

        if (token === '00' || token === '000') {
          const segBefore = (before.match(/[0-9.]*$/) || [''])[0];
          const segAfter = (after.match(/^[0-9.]*/) || [''])[0];
          if (!segBefore && !segAfter) return insertAt('0');
          if (segBefore === '0' && !segAfter.startsWith('.')) return prev;
          return insertAt(token);
        }

        if (token === '0') {
          const segBefore = (before.match(/[0-9.]*$/) || [''])[0];
          if (segBefore === '0') return prev;
          return insertAt('0');
        }

        if (/^[1-9]$/.test(token)) {
          const segBefore = (before.match(/[0-9.]*$/) || [''])[0];
          if (segBefore === '0') {
            return insertAt(token, 1);
          }
          return insertAt(token);
        }

        return insertAt(token);
      });

      if (justEvaluated) {
        setJustEvaluated(false);
        setShowCursorHandle(false);
      }
    },
    [justEvaluated]
  );

  const handleOperator = useCallback((op: string) => {
    setJustEvaluated(false);
    setLastRepeatOp(null);
    setExprState((prev) => {
      const base = prev.text;
      const s = Math.max(0, Math.min(prev.selection.start, base.length));
      const e = Math.max(s, Math.min(prev.selection.end, base.length));
      const before = base.slice(0, s);
      const after = base.slice(e);

      if (!base) {
        if (op === '−') {
          selectionAnchorRef.current = 1;
          return { text: '−', selection: { start: 1, end: 1 } };
        }
        return prev;
      }

      if (op === '%') {
        const lastBefore = before[before.length - 1];
        if (lastBefore && /[0-9)πe!]/.test(lastBefore)) {
          const nextPos = s + 1;
          selectionAnchorRef.current = nextPos;
          return {
            text: before + '%' + after,
            selection: { start: nextPos, end: nextPos },
          };
        }
        return prev;
      }

      if (s < e) {
        if (!before && op !== '−') return prev;
        const nextPos = s + 1;
        selectionAnchorRef.current = nextPos;
        return {
          text: before + op + after,
          selection: { start: nextPos, end: nextPos },
        };
      }

      if (s === 0) {
        if (op === '−' && !(after && BINARY_OPS.has(after[0]))) {
          selectionAnchorRef.current = 1;
          return { text: '−' + after, selection: { start: 1, end: 1 } };
        }
        return prev;
      }

      const prevChar = before[before.length - 1];
      if (BINARY_OPS.has(prevChar)) {
        if (before === '−') return prev;
        selectionAnchorRef.current = s;
        return {
          text: before.slice(0, -1) + op + after,
          selection: { start: s, end: s },
        };
      }
      if (prevChar === '(') {
        if (op === '−') {
          const nextPos = s + 1;
          selectionAnchorRef.current = nextPos;
          return {
            text: before + '−' + after,
            selection: { start: nextPos, end: nextPos },
          };
        }
        return prev;
      }

      const nextPos = s + 1;
      selectionAnchorRef.current = nextPos;
      return {
        text: before + op + after,
        selection: { start: nextPos, end: nextPos },
      };
    });
  }, []);

  const handleParens = useCallback(() => {
    setLastRepeatOp(null);
    setExprState((prev) => {
      if (justEvaluated) {
        selectionAnchorRef.current = 1;
        return { text: '(', selection: { start: 1, end: 1 } };
      }
      const base = prev.text;
      const s = Math.max(0, Math.min(prev.selection.start, base.length));
      const e = Math.max(s, Math.min(prev.selection.end, base.length));
      const before = base.slice(0, s);
      const after = base.slice(e);

      let openCount = 0;
      for (const ch of before) {
        if (ch === '(') openCount++;
        else if (ch === ')') openCount = Math.max(0, openCount - 1);
      }
      const last = before[before.length - 1];
      const paren = openCount > 0 && last && /[0-9)%!πe]/.test(last) ? ')' : '(';
      const nextPos = s + 1;
      selectionAnchorRef.current = nextPos;
      return {
        text: before + paren + after,
        selection: { start: nextPos, end: nextPos },
      };
    });
    if (justEvaluated) {
      setJustEvaluated(false);
      setShowCursorHandle(false);
    }
  }, [justEvaluated]);

  const handleClear = useCallback(() => {
    selectionAnchorRef.current = 0;
    setExprState({ text: '', selection: { start: 0, end: 0 } });
    setShowCursorHandle(false);
    setJustEvaluated(false);
    setLastRepeatOp(null);
  }, []);

  const handleBackspace = useCallback(() => {
    setJustEvaluated(false);
    setLastRepeatOp(null);
    setExprState((prev) => {
      const base = prev.text;
      if (!base) return prev;
      const s = Math.max(0, Math.min(prev.selection.start, base.length));
      const e = Math.max(s, Math.min(prev.selection.end, base.length));

      if (s < e) {
        selectionAnchorRef.current = s;
        return {
          text: base.slice(0, s) + base.slice(e),
          selection: { start: s, end: s },
        };
      }

      if (s === 0) return prev;

      const before = base.slice(0, s);
      const after = base.slice(s);
      const funcSuffix = before.match(/(sin\(|cos\(|tan\(|log\(|ln\(|√\()$/);
      const delLen = funcSuffix ? funcSuffix[1].length : 1;
      const nextPos = s - delLen;
      selectionAnchorRef.current = nextPos;
      return {
        text: before.slice(0, -delLen) + after,
        selection: { start: nextPos, end: nextPos },
      };
    });
  }, []);

  const handleForwardDelete = useCallback(() => {
    setJustEvaluated(false);
    setLastRepeatOp(null);
    setExprState((prev) => {
      const base = prev.text;
      if (!base) return prev;
      const s = Math.max(0, Math.min(prev.selection.start, base.length));
      const e = Math.max(s, Math.min(prev.selection.end, base.length));

      if (s < e) {
        selectionAnchorRef.current = s;
        return {
          text: base.slice(0, s) + base.slice(e),
          selection: { start: s, end: s },
        };
      }

      if (s >= base.length) return prev;

      const before = base.slice(0, s);
      const after = base.slice(s);
      const funcPrefix = after.match(/^(sin\(|cos\(|tan\(|log\(|ln\(|√\()/);
      const delLen = funcPrefix ? funcPrefix[1].length : 1;
      selectionAnchorRef.current = s;
      return {
        text: before + after.slice(delLen),
        selection: { start: s, end: s },
      };
    });
  }, []);

  const pushHistoryEntry = useCallback(
    (expr: string, val: number) => {
      const formatted = formatResultNumber(
        val,
        settings.decimalPlaces,
        settings.numberFormat,
        {
          useScientificNotation: settings.useScientificNotation,
          script: settings.numeralScript,
          currencySymbol: settings.currencySymbol,
        }
      );

      const newItem: HistoryItem = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        expression: expr,
        result: formatted,
        rawResult: val,
        createdAt: Date.now(),
        protected: false,
      };

      setHistory((prev) => {
        const next = [newItem, ...prev];
        if (settings.historyLimit !== 'unlimited' && next.length > settings.historyLimit) {
          const protectedItems = next.filter((i) => i.protected);
          const unprotected = next.filter((i) => !i.protected);
          const allowedUnprotected = Math.max(0, settings.historyLimit - protectedItems.length);
          return [...protectedItems, ...unprotected.slice(0, allowedUnprotected)].sort(
            (a, b) => b.createdAt - a.createdAt
          );
        }
        return next;
      });
    },
    [
      settings.decimalPlaces,
      settings.numberFormat,
      settings.useScientificNotation,
      settings.numeralScript,
      settings.currencySymbol,
      settings.historyLimit,
    ]
  );

  const handleEvaluate = useCallback(() => {
    if (!expression.trim()) return;

    // Handle repeat calculation when = is pressed again
    if (justEvaluated && settings.repeatCalculation && lastRepeatOp) {
      const repeatedExpr = `${expression}${lastRepeatOp}`;
      const val = evaluateExpression(
        repeatedExpr,
        settings.angleUnit,
        settings.operationsPriority
      );
      if (val === null || !Number.isFinite(val)) return;

      pushHistoryEntry(repeatedExpr, val);
      const plainResult = formatResultNumber(val, settings.decimalPlaces, 'none', {
        useScientificNotation: false,
      }).replace('−', '-');
      const nextText = plainResult.startsWith('-')
        ? '−' + plainResult.slice(1)
        : plainResult;
      selectionAnchorRef.current = nextText.length;
      setExprState({
        text: nextText,
        selection: { start: nextText.length, end: nextText.length },
      });
      setShowCursorHandle(false);
      setJustEvaluated(true);
      return;
    }

    const val = evaluateExpression(
      expression,
      settings.angleUnit,
      settings.operationsPriority
    );
    if (val === null) return;

    if (!Number.isFinite(val)) {
      showToast('Cannot divide by zero or invalid domain');
      return;
    }

    const trailingOp = extractTrailingBinaryOperation(expression);
    if (hasOperators(expression)) {
      pushHistoryEntry(expression, val);
    }

    const plainResult = formatResultNumber(val, settings.decimalPlaces, 'none', {
      useScientificNotation: false,
    }).replace('−', '-');

    const nextText = plainResult.startsWith('-')
      ? '−' + plainResult.slice(1)
      : plainResult;
    selectionAnchorRef.current = nextText.length;
    setExprState({
      text: nextText,
      selection: { start: nextText.length, end: nextText.length },
    });
    setShowCursorHandle(false);
    setJustEvaluated(true);
    setLastRepeatOp(trailingOp);
  }, [
    expression,
    justEvaluated,
    settings.repeatCalculation,
    settings.angleUnit,
    settings.operationsPriority,
    settings.decimalPlaces,
    lastRepeatOp,
    pushHistoryEntry,
    showToast,
  ]);

  const handleMemoryAction = useCallback(
    (action: 'MC' | 'MR' | 'M+' | 'M-') => {
      if (action === 'MC') {
        setMemoryValue(0);
        showToast('Memory cleared');
        return;
      }
      if (action === 'MR') {
        const memStr =
          memoryValue < 0
            ? `−${Math.abs(memoryValue)}`
            : String(memoryValue);
        setExprState((prev) => {
          if (justEvaluated || !prev.text) {
            selectionAnchorRef.current = memStr.length;
            return {
              text: memStr,
              selection: { start: memStr.length, end: memStr.length },
            };
          }
          const s = Math.max(0, Math.min(prev.selection.start, prev.text.length));
          const e = Math.max(s, Math.min(prev.selection.end, prev.text.length));
          const nextPos = s + memStr.length;
          selectionAnchorRef.current = nextPos;
          return {
            text: prev.text.slice(0, s) + memStr + prev.text.slice(e),
            selection: { start: nextPos, end: nextPos },
          };
        });
        setJustEvaluated(false);
        return;
      }
      const currentVal = evaluateExpression(
        expression,
        settings.angleUnit,
        settings.operationsPriority
      );
      if (currentVal === null || !Number.isFinite(currentVal)) return;
      if (action === 'M+') {
        setMemoryValue((m) => m + currentVal);
        showToast('Added to memory');
      } else {
        setMemoryValue((m) => m - currentVal);
        showToast('Subtracted from memory');
      }
    },
    [
      expression,
      justEvaluated,
      memoryValue,
      settings.angleUnit,
      settings.operationsPriority,
      showToast,
    ]
  );

  // Keyboard support
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        converterOpen ||
        activeActionItem ||
        mobileScreen === 'settings' ||
        (window.innerWidth >= 1024 && desktopSideOpen && desktopSideView === 'settings')
      ) {
        return;
      }

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        setExprState((prev) => {
          selectionAnchorRef.current = 0;
          return {
            text: prev.text,
            selection: { start: 0, end: prev.text.length },
          };
        });
        setShowCursorHandle(true);
        if (justEvaluated) setJustEvaluated(false);
        return;
      }

      if (e.metaKey || e.ctrlKey || e.altKey) return;

      const key = e.key;
      if (/^[0-9]$/.test(key)) {
        e.preventDefault();
        handleDigitOrToken(key);
      } else if (key === '.') {
        e.preventDefault();
        handleDigitOrToken('.');
      } else if (key === '+') {
        e.preventDefault();
        handleOperator('+');
      } else if (key === '-') {
        e.preventDefault();
        handleOperator('−');
      } else if (key === '*') {
        e.preventDefault();
        handleOperator('×');
      } else if (key === '/') {
        e.preventDefault();
        handleOperator('÷');
      } else if (key === '%') {
        e.preventDefault();
        handleOperator('%');
      } else if (key === '^') {
        e.preventDefault();
        handleOperator('^');
      } else if (key === '(' || key === ')') {
        e.preventDefault();
        handleDigitOrToken(key);
      } else if (key === 'Enter' || key === '=') {
        e.preventDefault();
        handleEvaluate();
      } else if (key === 'Backspace') {
        e.preventDefault();
        handleBackspace();
      } else if (key === 'Delete') {
        e.preventDefault();
        handleForwardDelete();
      } else if (key === 'Escape') {
        e.preventDefault();
        handleClear();
      } else if (
        key === 'ArrowLeft' ||
        key === 'ArrowRight' ||
        key === 'Home' ||
        key === 'End'
      ) {
        e.preventDefault();
        setExprState((prev) => {
          const len = prev.text.length;
          if (len === 0) return prev;
          const { start, end } = prev.selection;
          if (!e.shiftKey) {
            let nextPos = start;
            if (key === 'ArrowLeft') {
              nextPos = start < end ? start : Math.max(0, start - 1);
            } else if (key === 'ArrowRight') {
              nextPos = start < end ? end : Math.min(len, end + 1);
            } else if (key === 'Home') {
              nextPos = 0;
            } else {
              nextPos = len;
            }
            selectionAnchorRef.current = nextPos;
            return { text: prev.text, selection: { start: nextPos, end: nextPos } };
          } else {
            const anchor =
              start === end
                ? start
                : Math.max(0, Math.min(selectionAnchorRef.current, len));
            const focus = anchor === start ? end : start;
            let nextFocus = focus;
            if (key === 'ArrowLeft') nextFocus = Math.max(0, focus - 1);
            else if (key === 'ArrowRight') nextFocus = Math.min(len, focus + 1);
            else if (key === 'Home') nextFocus = 0;
            else nextFocus = len;
            selectionAnchorRef.current = anchor;
            return {
              text: prev.text,
              selection: {
                start: Math.min(anchor, nextFocus),
                end: Math.max(anchor, nextFocus),
              },
            };
          }
        });
        setShowCursorHandle(true);
        if (justEvaluated) setJustEvaluated(false);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    converterOpen,
    activeActionItem,
    mobileScreen,
    desktopSideOpen,
    desktopSideView,
    justEvaluated,
    handleDigitOrToken,
    handleOperator,
    handleEvaluate,
    handleBackspace,
    handleForwardDelete,
    handleClear,
  ]);

  const handleToggleHistory = () => {
    if (window.innerWidth < 1024) {
      setMobileScreen((prev) => (prev === 'history' ? 'calc' : 'history'));
    } else {
      if (desktopSideOpen && desktopSideView === 'history') {
        setDesktopSideOpen(false);
      } else {
        setDesktopSideView('history');
        setDesktopSideOpen(true);
      }
    }
  };

  const handleOpenSettings = () => {
    if (window.innerWidth < 1024) {
      setMobileScreen('settings');
    } else {
      setDesktopSideView('settings');
      setDesktopSideOpen(true);
    }
  };

  const handleCopyItem = async (item: HistoryItem) => {
    const text = `${normalizeExpression(item.expression)} = ${item.result}`;
    try {
      await navigator.clipboard.writeText(text);
      showToast('Copied to clipboard');
    } catch {
      showToast('Unable to copy');
    }
    setActiveActionItem(null);
  };

  const handleShareItem = async (item: HistoryItem) => {
    const text = `${normalizeExpression(item.expression)} = ${item.result}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: settings.appName, text });
      } catch {
        // user cancelled
      }
    } else {
      try {
        await navigator.clipboard.writeText(text);
        showToast('Calculation copied for sharing');
      } catch {
        showToast('Unable to share');
      }
    }
    setActiveActionItem(null);
  };

  const handleShareApp = async () => {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title: settings.appName, url });
      } catch {
        // cancelled
      }
    } else {
      try {
        await navigator.clipboard.writeText(url);
        showToast('App link copied to clipboard');
      } catch {
        showToast('Unable to copy link');
      }
    }
  };

  const handleEditItem = (item: HistoryItem) => {
    selectionAnchorRef.current = item.expression.length;
    setExprState({
      text: item.expression,
      selection: { start: item.expression.length, end: item.expression.length },
    });
    setShowCursorHandle(true);
    setJustEvaluated(false);
    setLastRepeatOp(null);
    setActiveActionItem(null);
    setMobileScreen('calc');
  };

  const handleDeleteItem = (item: HistoryItem) => {
    if (item.protected) {
      showToast('Unprotect item before deleting');
      return;
    }
    setHistory((prev) => prev.filter((h) => h.id !== item.id));
    setActiveActionItem(null);
    showToast('Calculation deleted');
  };

  const handleToggleProtectItem = (item: HistoryItem) => {
    const nextProtected = !item.protected;
    setHistory((prev) =>
      prev.map((h) =>
        h.id === item.id ? { ...h, protected: nextProtected } : h
      )
    );
    setActiveActionItem(null);
    showToast(nextProtected ? 'Calculation protected' : 'Protection removed');
  };

  const handleDeleteSelected = (ids: string[]) => {
    const idSet = new Set(ids);
    setHistory((prev) => prev.filter((h) => h.protected || !idSet.has(h.id)));
    showToast(`Deleted ${ids.length} ${ids.length === 1 ? 'item' : 'items'}`);
  };

  const handleDeleteAll = () => {
    const protectedItems = history.filter((h) => h.protected);
    setHistory(protectedItems);
    if (protectedItems.length > 0) {
      showToast(`Cleared history (${protectedItems.length} protected kept)`);
    } else {
      showToast('History cleared');
    }
  };

  const handleUseHistoryResult = (item: HistoryItem) => {
    const plain = formatResultNumber(item.rawResult, settings.decimalPlaces, 'none', {
      useScientificNotation: false,
    }).replace('−', '-');
    const nextText = plain.startsWith('-') ? '−' + plain.slice(1) : plain;
    selectionAnchorRef.current = nextText.length;
    setExprState({
      text: nextText,
      selection: { start: nextText.length, end: nextText.length },
    });
    setShowCursorHandle(false);
    setJustEvaluated(true);
    setLastRepeatOp(null);
    setMobileScreen('calc');
  };

  const handleMultiCalculate = (combinedExpr: string, rawVal: number) => {
    if (!Number.isFinite(rawVal)) {
      showToast('Invalid calculation result');
      return;
    }
    pushHistoryEntry(combinedExpr, rawVal);
    const plain = formatResultNumber(rawVal, settings.decimalPlaces, 'none', {
      useScientificNotation: false,
    }).replace('−', '-');
    const nextText = plain.startsWith('-') ? '−' + plain.slice(1) : plain;
    selectionAnchorRef.current = nextText.length;
    setExprState({
      text: nextText,
      selection: { start: nextText.length, end: nextText.length },
    });
    setShowCursorHandle(false);
    setJustEvaluated(true);
    setLastRepeatOp(null);
    setMobileScreen('calc');
    showToast('Multi-result calculation added');
  };

  const handleApplyConverterValue = (valStr: string) => {
    const normalized = valStr.startsWith('-') ? '−' + valStr.slice(1) : valStr;
    selectionAnchorRef.current = normalized.length;
    setExprState({
      text: normalized,
      selection: { start: normalized.length, end: normalized.length },
    });
    setShowCursorHandle(false);
    setJustEvaluated(true);
    setLastRepeatOp(null);
  };

  const handleResetDefaults = () => {
    setSettings(DEFAULT_SETTINGS);
    showToast('Settings reset to defaults');
  };

  return (
    <div className="h-dvh w-full bg-[#F3F4F6] dark:bg-[#0B0D10] text-[#212427] dark:text-[#F1F3F5] overflow-hidden">
      <div
        className={`h-full w-full max-w-[1440px] mx-auto bg-white dark:bg-[#111317] lg:border-x lg:border-[#E5E7EB] lg:dark:border-[#24282E] grid grid-cols-1 ${
          desktopSideOpen ? 'lg:grid-cols-12' : 'lg:grid-cols-1'
        }`}
      >
        {/* Calculator Pane */}
        <main
          className={`relative h-full min-h-0 flex flex-col ${
            mobileScreen !== 'calc' ? 'hidden lg:flex' : 'flex'
          } ${
            desktopSideOpen
              ? 'lg:col-span-7 lg:border-r lg:border-[#E5E7EB] lg:dark:border-[#24282E]'
              : 'lg:max-w-[760px] lg:w-full lg:mx-auto lg:border-x lg:border-[#E5E7EB] lg:dark:border-[#24282E]'
          }`}
        >
          <PWAInstallButton variant="floating" />
          <CalculatorPad
            expression={expression}
            selection={selection}
            showCursorHandle={showCursorHandle}
            previewResult={previewResult}
            settings={settings}
            isDark={isDark}
            isScientific={isScientific}
            memoryValue={memoryValue}
            historyActive={desktopSideOpen && desktopSideView === 'history'}
            onSelectionChange={handleSelectionChange}
            onDigitOrToken={handleDigitOrToken}
            onOperator={handleOperator}
            onParens={handleParens}
            onClear={handleClear}
            onBackspace={handleBackspace}
            onEvaluate={handleEvaluate}
            onMemoryAction={handleMemoryAction}
            onToggleHistory={handleToggleHistory}
            onOpenConverter={() => setConverterOpen(true)}
            onToggleScientific={() => setIsScientific((s) => !s)}
            onToggleTheme={() => setIsDark((d) => !d)}
            onOpenSettings={handleOpenSettings}
            onToggleAngleUnit={() =>
              setSettings((s) => ({
                ...s,
                angleUnit: s.angleUnit === 'DEG' ? 'RAD' : 'DEG',
              }))
            }
          />
        </main>

        {/* Right Side Pane: History or Settings */}
        <aside
          className={`h-full min-h-0 flex-col ${
            mobileScreen === 'calc' ? 'hidden' : 'flex'
          } ${desktopSideOpen ? 'lg:flex lg:col-span-5' : 'lg:hidden'}`}
        >
          {mobileScreen === 'settings' ||
          (mobileScreen === 'calc' && desktopSideView === 'settings') ? (
            <SettingsView
              settings={settings}
              onUpdate={handleUpdateSettings}
              onResetDefaults={handleResetDefaults}
              onBack={() => {
                if (window.innerWidth < 1024) {
                  setMobileScreen('calc');
                } else {
                  setDesktopSideView('history');
                }
              }}
              onShareApp={handleShareApp}
              onToast={showToast}
            />
          ) : (
            <HistoryView
              items={history}
              sortOrder={sortOrder}
              appName={settings.appName}
              accentColor={settings.accentColor}
              isDark={isDark}
              numberFormat={settings.numberFormat}
              decimalPlaces={settings.decimalPlaces}
              useScientificNotation={settings.useScientificNotation}
              currencySymbol={settings.currencySymbol}
              numeralScript={settings.numeralScript}
              fontChoice={settings.fontChoice}
              historyFontSize={settings.historyFontSize}
              showHistoryTimestamp={settings.showHistoryTimestamp}
              historyDateFormat={settings.historyDateFormat}
              historyTimeFormat={settings.historyTimeFormat}
              showBackButton={mobileScreen === 'history'}
              onBack={() => setMobileScreen('calc')}
              onToggleSort={() =>
                setSortOrder((s) => (s === 'newest' ? 'oldest' : 'newest'))
              }
              onDeleteSelected={handleDeleteSelected}
              onDeleteAll={handleDeleteAll}
              onOpenItemActions={(item) => setActiveActionItem(item)}
              onUseResult={handleUseHistoryResult}
              onMultiCalculate={handleMultiCalculate}
              onToast={showToast}
            />
          )}
        </aside>
      </div>

      {/* History Row Action Modal */}
      <HistoryActionModal
        item={activeActionItem}
        numberFormat={settings.numberFormat}
        numeralScript={settings.numeralScript}
        fontChoice={settings.fontChoice}
        onClose={() => setActiveActionItem(null)}
        onCopy={handleCopyItem}
        onShare={handleShareItem}
        onEdit={handleEditItem}
        onDelete={handleDeleteItem}
        onToggleProtect={handleToggleProtectItem}
      />

      {/* Unit Converter Modal */}
      {converterOpen && (
        <ConverterModal
          open={converterOpen}
          initialValue={liveRawValue}
          decimalPlaces={settings.decimalPlaces}
          numberFormat={settings.numberFormat}
          numeralScript={settings.numeralScript}
          onClose={() => setConverterOpen(false)}
          onApplyToCalculator={handleApplyConverterValue}
        />
      )}

      <OfflineIndicator />

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[60] px-4 py-2 rounded-lg bg-[#212427] dark:bg-[#F1F3F5] text-white dark:text-[#111317] text-xs font-medium shadow-lg pointer-events-none"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
