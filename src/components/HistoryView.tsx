import React, { useState, useRef, useEffect } from 'react';
import {
  ArrowLeft,
  MoreVertical,
  Lock,
  Check,
  Trash2,
  Camera,
  Calculator,
  Share2,
  Download,
  Copy,
  X,
} from 'lucide-react';
import {
  DecimalSetting,
  FontChoice,
  HistoryDateFormat,
  HistoryItem,
  HistoryTimeFormat,
  NumberFormatStyle,
  NumeralScript,
  SortOrder,
} from '../types';
import { ColoredExpression } from './ColoredExpression';
import { formatHistoryTimestamp, formatResultNumber } from '../utils/calculator';
import { generateHistoryScreenshotBlob } from '../utils/historyScreenshot';

type MultiOp = 'add' | 'sub' | 'mul' | 'avg';

interface HistoryViewProps {
  items: HistoryItem[];
  sortOrder: SortOrder;
  appName: string;
  accentColor: string;
  isDark: boolean;
  numberFormat: NumberFormatStyle;
  decimalPlaces: DecimalSetting;
  useScientificNotation: boolean;
  currencySymbol: string;
  numeralScript: NumeralScript;
  fontChoice: FontChoice;
  historyFontSize: number;
  showHistoryTimestamp: boolean;
  historyDateFormat: HistoryDateFormat;
  historyTimeFormat: HistoryTimeFormat;
  showBackButton?: boolean;
  onBack?: () => void;
  onToggleSort: () => void;
  onDeleteSelected: (ids: string[]) => void;
  onDeleteAll: () => void;
  onOpenItemActions: (item: HistoryItem) => void;
  onUseResult: (item: HistoryItem) => void;
  onMultiCalculate: (expression: string, rawResult: number) => void;
  onToast: (msg: string) => void;
}

export const HistoryView: React.FC<HistoryViewProps> = ({
  items,
  sortOrder,
  appName,
  accentColor,
  isDark,
  numberFormat,
  decimalPlaces,
  useScientificNotation,
  currencySymbol,
  numeralScript,
  fontChoice,
  historyFontSize,
  showHistoryTimestamp,
  historyDateFormat,
  historyTimeFormat,
  showBackButton = true,
  onBack,
  onToggleSort,
  onDeleteSelected,
  onDeleteAll,
  onOpenItemActions,
  onUseResult,
  onMultiCalculate,
  onToast,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [mode, setMode] = useState<'normal' | 'delete' | 'multiCalc'>('normal');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [multiOp, setMultiOp] = useState<MultiOp>('add');
  const [confirmDeleteAll, setConfirmDeleteAll] = useState(false);

  const [ssPreviewUrl, setSsPreviewUrl] = useState<string | null>(null);
  const [ssBlob, setSsBlob] = useState<Blob | null>(null);
  const [isGeneratingSs, setIsGeneratingSs] = useState(false);

  const menuRef = useRef<HTMLDivElement>(null);

  const italicClass = fontChoice === 'italic-sans' ? 'italic' : '';
  const clampedFontSize = Math.max(12, Math.min(32, historyFontSize || 19));
  const timeFontSize = Math.max(10, Math.round(clampedFontSize * 0.58));

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    if (menuOpen) {
      document.addEventListener('mousedown', handleOutside);
    }
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [menuOpen]);

  useEffect(() => {
    return () => {
      if (ssPreviewUrl) {
        URL.revokeObjectURL(ssPreviewUrl);
      }
    };
  }, [ssPreviewUrl]);

  const sortedItems = [...items].sort((a, b) =>
    sortOrder === 'newest' ? b.createdAt - a.createdAt : a.createdAt - b.createdAt
  );

  const toggleSelectId = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleConfirmBatchDelete = () => {
    if (selectedIds.length > 0) {
      onDeleteSelected(selectedIds);
    }
    setSelectedIds([]);
    setMode('normal');
  };

  const selectedItemsForCalc = selectedIds
    .map((id) => items.find((i) => i.id === id))
    .filter((i): i is HistoryItem => Boolean(i));

  const computeMultiResult = (): { expr: string; value: number } | null => {
    if (selectedItemsForCalc.length === 0) return null;
    const nums = selectedItemsForCalc.map((i) => i.rawResult);
    const numTokens = nums.map((n) => {
      const cleaned = formatResultNumber(n, decimalPlaces, 'none', {
        useScientificNotation: false,
      }).replace('−', '-');
      const token = cleaned.startsWith('-') ? `(−${cleaned.slice(1)})` : cleaned;
      return token;
    });

    if (multiOp === 'add') {
      const val = nums.reduce((a, b) => a + b, 0);
      return { expr: numTokens.join('+'), value: val };
    }
    if (multiOp === 'sub') {
      const val = nums.slice(1).reduce((a, b) => a - b, nums[0]);
      return { expr: numTokens.join('−'), value: val };
    }
    if (multiOp === 'mul') {
      const val = nums.reduce((a, b) => a * b, 1);
      return { expr: numTokens.join('×'), value: val };
    }
    const sum = nums.reduce((a, b) => a + b, 0);
    const val = sum / nums.length;
    const expr =
      nums.length === 1
        ? numTokens[0]
        : `(${numTokens.join('+')})÷${nums.length}`;
    return { expr, value: val };
  };

  const multiCalcPreview = mode === 'multiCalc' ? computeMultiResult() : null;

  const formattedMultiResult = multiCalcPreview
    ? formatResultNumber(
        multiCalcPreview.value,
        decimalPlaces,
        numberFormat,
        {
          useScientificNotation,
          script: numeralScript,
          currencySymbol,
        }
      )
    : '';

  const handleOpenScreenshot = async () => {
    setMenuOpen(false);
    setIsGeneratingSs(true);
    try {
      const targetItems =
        mode !== 'normal' && selectedItemsForCalc.length > 0
          ? selectedItemsForCalc
          : sortedItems;

      const blob = await generateHistoryScreenshotBlob({
        items: targetItems,
        appName,
        accentColor,
        isDark,
        numberFormat,
        numeralScript,
        fontChoice,
        historyFontSize: clampedFontSize,
        showHistoryTimestamp,
        historyDateFormat,
        historyTimeFormat,
      });

      if (ssPreviewUrl) URL.revokeObjectURL(ssPreviewUrl);
      const url = URL.createObjectURL(blob);
      setSsBlob(blob);
      setSsPreviewUrl(url);
    } catch {
      onToast('Could not generate screenshot');
    } finally {
      setIsGeneratingSs(false);
    }
  };

  const closeScreenshotModal = () => {
    if (ssPreviewUrl) URL.revokeObjectURL(ssPreviewUrl);
    setSsPreviewUrl(null);
    setSsBlob(null);
  };

  const handleDownloadSs = () => {
    if (!ssPreviewUrl) return;
    const a = document.createElement('a');
    a.href = ssPreviewUrl;
    a.download = `calculator-history-${new Date().toISOString().slice(0, 10)}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    onToast('Screenshot downloaded');
  };

  const handleCopySsImage = async () => {
    if (!ssBlob) return;
    try {
      if (navigator.clipboard && typeof ClipboardItem !== 'undefined') {
        await navigator.clipboard.write([
          new ClipboardItem({ 'image/png': ssBlob }),
        ]);
        onToast('Screenshot copied to clipboard');
        return;
      }
    } catch {
      // Fallback below
    }
    handleDownloadSs();
  };

  const handleShareSs = async () => {
    if (!ssBlob) return;
    const file = new File([ssBlob], 'calculator-history.png', {
      type: 'image/png',
    });
    if (
      navigator.share &&
      navigator.canShare &&
      navigator.canShare({ files: [file] })
    ) {
      try {
        await navigator.share({
          title: `${appName} History`,
          files: [file],
        });
        return;
      } catch {
        // User cancelled or share failed; don't overwrite with error toast if cancelled
        return;
      }
    }
    await handleCopySsImage();
  };

  const protectedCount = items.filter((i) => i.protected).length;

  return (
    <div className="flex flex-col h-full bg-[#FFFFFF] dark:bg-[#111317] relative">
      {/* Top App Bar */}
      <header className="h-14 shrink-0 px-3 sm:px-4 flex items-center justify-between border-b border-[#E5E7EB] dark:border-[#24282E] bg-[#FFFFFF] dark:bg-[#111317] z-20">
        <div className="flex items-center gap-2 min-w-0">
          {showBackButton && onBack && (
            <button
              type="button"
              onClick={onBack}
              aria-label="Back to Calculator"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full text-[var(--calc-accent)] hover:bg-black/[0.04] dark:hover:bg-white/[0.06] transition-colors"
            >
              <ArrowLeft className="w-6 h-6" strokeWidth={2} />
            </button>
          )}
          <h1
            className={`text-[21px] font-normal text-[#212427] dark:text-[#F1F3F5] truncate ${italicClass} ${
              !showBackButton ? 'pl-2' : ''
            }`}
          >
            {mode === 'delete'
              ? `${selectedIds.length} selected`
              : mode === 'multiCalc'
              ? `Multi Calc (${selectedIds.length})`
              : 'History'}
          </h1>
        </div>

        {/* Right Controls */}
        {mode !== 'normal' ? (
          <div className="flex items-center gap-1.5">
            {mode === 'multiCalc' && items.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  if (selectedIds.length === sortedItems.length) {
                    setSelectedIds([]);
                  } else {
                    setSelectedIds(sortedItems.map((i) => i.id));
                  }
                }}
                className="px-2.5 py-1.5 text-xs font-medium text-[var(--calc-accent)] hover:bg-[var(--calc-accent)]/10 rounded-lg"
              >
                {selectedIds.length === sortedItems.length ? 'None' : 'All'}
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setMode('normal');
                setSelectedIds([]);
              }}
              className="px-2.5 py-1.5 text-sm font-medium text-[#5F6368] dark:text-[#9CA3AF] hover:bg-black/[0.04] dark:hover:bg-white/[0.06] rounded-lg"
            >
              Cancel
            </button>
            {mode === 'delete' && (
              <button
                type="button"
                disabled={selectedIds.length === 0}
                onClick={handleConfirmBatchDelete}
                className="px-3 py-1.5 text-sm font-medium text-white bg-[#EF6C00] disabled:opacity-40 rounded-lg flex items-center gap-1.5"
              >
                <Trash2 className="w-4 h-4" />
                Delete
              </button>
            )}
          </div>
        ) : (
          <div className="flex items-center gap-0.5">
            <button
              type="button"
              disabled={items.length === 0}
              onClick={() => {
                setMode('multiCalc');
                setSelectedIds([]);
              }}
              aria-label="Calculate multiple results"
              title="Multi-result calculate"
              className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-full text-[var(--calc-accent)] hover:bg-black/[0.04] dark:hover:bg-white/[0.06] disabled:opacity-35 transition-colors"
            >
              <Calculator className="w-[19px] h-[19px]" strokeWidth={2} />
            </button>

            <button
              type="button"
              disabled={isGeneratingSs}
              onClick={handleOpenScreenshot}
              aria-label="Share history screenshot"
              title="Share Screenshot (SS)"
              className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-full text-[var(--calc-accent)] hover:bg-black/[0.04] dark:hover:bg-white/[0.06] disabled:opacity-40 transition-colors"
            >
              <Camera className="w-[19px] h-[19px]" strokeWidth={2} />
            </button>

            <div className="relative" ref={menuRef}>
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                aria-label="History options"
                className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-full text-[var(--calc-accent)] hover:bg-black/[0.04] dark:hover:bg-white/[0.06] transition-colors"
              >
                <MoreVertical className="w-5 h-5" strokeWidth={2} />
              </button>

              {menuOpen && (
                <div className="absolute right-0 top-1 w-52 bg-white dark:bg-[#1E2228] rounded-md shadow-xl border border-black/10 dark:border-white/10 py-1.5 z-40">
                  <button
                    type="button"
                    onClick={() => {
                      onToggleSort();
                      setMenuOpen(false);
                    }}
                    className={`w-full px-5 py-3 text-left text-[15px] text-[#212427] dark:text-[#F1F3F5] hover:bg-black/[0.04] dark:hover:bg-white/[0.06] flex items-center justify-between ${italicClass}`}
                  >
                    <span>Sort</span>
                    <span className="text-xs text-[var(--calc-accent)] not-italic font-medium">
                      {sortOrder === 'newest' ? 'Newest' : 'Oldest'}
                    </span>
                  </button>
                  <button
                    type="button"
                    disabled={items.length === 0}
                    onClick={() => {
                      setMode('multiCalc');
                      setSelectedIds([]);
                      setMenuOpen(false);
                    }}
                    className={`w-full px-5 py-3 text-left text-[15px] text-[#212427] dark:text-[#F1F3F5] hover:bg-black/[0.04] dark:hover:bg-white/[0.06] disabled:opacity-40 ${italicClass}`}
                  >
                    Multi calculate
                  </button>
                  <button
                    type="button"
                    onClick={handleOpenScreenshot}
                    className={`w-full px-5 py-3 text-left text-[15px] text-[#212427] dark:text-[#F1F3F5] hover:bg-black/[0.04] dark:hover:bg-white/[0.06] ${italicClass}`}
                  >
                    Share screenshot (SS)
                  </button>
                  <button
                    type="button"
                    disabled={items.length === 0}
                    onClick={() => {
                      setMode('delete');
                      setSelectedIds([]);
                      setMenuOpen(false);
                    }}
                    className={`w-full px-5 py-3 text-left text-[15px] text-[#212427] dark:text-[#F1F3F5] hover:bg-black/[0.04] dark:hover:bg-white/[0.06] disabled:opacity-40 ${italicClass}`}
                  >
                    Delete
                  </button>
                  <button
                    type="button"
                    disabled={items.length === 0}
                    onClick={() => {
                      setConfirmDeleteAll(true);
                      setMenuOpen(false);
                    }}
                    className={`w-full px-5 py-3 text-left text-[15px] text-[#212427] dark:text-[#F1F3F5] hover:bg-black/[0.04] dark:hover:bg-white/[0.06] disabled:opacity-40 ${italicClass}`}
                  >
                    Delete all
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </header>

      {/* History List */}
      <div className="flex-1 overflow-y-auto">
        {sortedItems.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center px-6 py-12 text-center">
            <p className={`text-[16px] text-[#61656B] dark:text-[#9CA3AF] ${italicClass}`}>
              No calculation history yet
            </p>
            <p className="text-xs text-[#9AA0A6] dark:text-[#6B7280] mt-1.5">
              Completed calculations will appear here automatically.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-[#D8DCE0] dark:divide-[#262A30]">
            {sortedItems.map((item) => {
              const isSelected = selectedIds.includes(item.id);
              const selectionOrder = isSelected
                ? selectedIds.indexOf(item.id) + 1
                : 0;
              const isDisabledForDelete = mode === 'delete' && item.protected;

              return (
                <li
                  key={item.id}
                  onClick={() => {
                    if (mode === 'delete') {
                      if (!item.protected) toggleSelectId(item.id);
                    } else if (mode === 'multiCalc') {
                      toggleSelectId(item.id);
                    } else {
                      onUseResult(item);
                    }
                  }}
                  className={`group relative px-3 sm:px-4 pt-3 pb-2 transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[var(--calc-accent)]/10 dark:bg-[var(--calc-accent)]/15'
                      : 'hover:bg-black/[0.02] dark:hover:bg-white/[0.02]'
                  }`}
                >
                  <div className="flex items-start gap-2">
                    <div className="shrink-0 flex flex-col items-center pt-1">
                      {mode !== 'normal' ? (
                        <button
                          type="button"
                          disabled={Boolean(isDisabledForDelete)}
                          onClick={(e) => {
                            e.stopPropagation();
                            if (!isDisabledForDelete) toggleSelectId(item.id);
                          }}
                          aria-label={
                            isDisabledForDelete
                              ? 'Protected item'
                              : 'Select calculation'
                          }
                          className={`w-9 h-9 flex items-center justify-center rounded-lg border text-xs font-semibold transition-colors ${
                            isDisabledForDelete
                              ? 'border-transparent text-[var(--calc-accent)] opacity-60 cursor-not-allowed'
                              : isSelected
                              ? 'bg-[var(--calc-accent)] border-[var(--calc-accent)] text-white'
                              : 'border-[#C5C8CE] dark:border-[#3A3F47] text-transparent'
                          }`}
                        >
                          {isDisabledForDelete ? (
                            <Lock className="w-4 h-4" />
                          ) : mode === 'multiCalc' && isSelected ? (
                            <span>{selectionOrder}</span>
                          ) : (
                            <Check className="w-4 h-4" strokeWidth={2.5} />
                          )}
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onOpenItemActions(item);
                          }}
                          aria-label="Calculation actions"
                          className="min-w-[36px] min-h-[36px] -ml-1 flex items-center justify-center rounded-full text-[#3C4043] dark:text-[#9CA3AF] hover:bg-black/[0.05] dark:hover:bg-white/[0.07] transition-colors"
                        >
                          <MoreVertical className="w-5 h-5" strokeWidth={2} />
                        </button>
                      )}
                    </div>

                    <div className="flex-1 min-w-0 text-right pr-1">
                      <div
                        style={{ fontSize: `${clampedFontSize}px` }}
                        className="leading-snug"
                      >
                        <ColoredExpression
                          expression={item.expression}
                          numberFormat={numberFormat}
                          numeralScript={numeralScript}
                          fontChoice={fontChoice}
                        />
                      </div>
                      <div
                        style={{ fontSize: `${clampedFontSize}px` }}
                        className={`calc-numerals calc-font-${fontChoice} leading-snug text-[var(--calc-accent)] mt-0.5`}
                      >
                        = {item.result}
                      </div>
                    </div>
                  </div>

                  {(showHistoryTimestamp || item.protected) && (
                    <div className="flex items-center justify-between mt-1 pl-1">
                      {showHistoryTimestamp ? (
                        <span
                          style={{ fontSize: `${timeFontSize}px` }}
                          className={`text-[#3C4043] dark:text-[#8B929E] ${italicClass}`}
                        >
                          {formatHistoryTimestamp(
                            item.createdAt,
                            historyDateFormat,
                            historyTimeFormat,
                            numeralScript
                          )}
                        </span>
                      ) : (
                        <span />
                      )}
                      {item.protected && (
                        <span
                          className="inline-flex items-center gap-1 text-[11px] text-[var(--calc-accent)]"
                          title="Protected from Delete All"
                        >
                          <Lock className="w-3 h-3" strokeWidth={2} />
                          <span>Protected</span>
                        </span>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Multi-Result Calculation Sticky Bottom Panel */}
      {mode === 'multiCalc' && (
        <div className="shrink-0 border-t border-[#E5E7EB] dark:border-[#24282E] bg-[#F8F9FA] dark:bg-[#171A1F] p-3.5 space-y-3 z-20">
          <div className="grid grid-cols-4 gap-1.5 p-1 rounded-lg bg-[#E9ECEF] dark:bg-[#111317]">
            {(
              [
                { id: 'add', label: '+ Sum' },
                { id: 'sub', label: '− Sub' },
                { id: 'mul', label: '× Mul' },
                { id: 'avg', label: '÷ Avg' },
              ] as { id: MultiOp; label: string }[]
            ).map((op) => (
              <button
                key={op.id}
                type="button"
                onClick={() => setMultiOp(op.id)}
                className={`py-1.5 text-xs font-semibold rounded-md transition-colors ${
                  multiOp === op.id
                    ? 'bg-[var(--calc-accent)] text-white shadow-xs'
                    : 'text-[#5F6368] dark:text-[#9CA3AF] hover:text-[#212427] dark:hover:text-white'
                }`}
              >
                {op.label}
              </button>
            ))}
          </div>

          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-[11px] text-[#5F6368] dark:text-[#9CA3AF]">
                {selectedItemsForCalc.length === 0
                  ? 'Tap history items to select'
                  : `${selectedItemsForCalc.length} ${
                      selectedItemsForCalc.length === 1 ? 'result' : 'results'
                    } selected`}
              </div>
              <div
                className={`calc-numerals calc-font-${fontChoice} text-lg font-medium text-[var(--calc-accent)] truncate`}
              >
                {multiCalcPreview ? `= ${formattedMultiResult}` : '—'}
              </div>
            </div>

            <button
              type="button"
              disabled={!multiCalcPreview}
              onClick={() => {
                if (!multiCalcPreview) return;
                onMultiCalculate(multiCalcPreview.expr, multiCalcPreview.value);
                setSelectedIds([]);
                setMode('normal');
              }}
              className="px-4 py-2.5 rounded-lg bg-[var(--calc-accent)] hover:brightness-95 disabled:opacity-40 text-white text-sm font-medium shrink-0 transition-all"
            >
              Calculate
            </button>
          </div>
        </div>
      )}

      {/* Share Screenshot (SS) Preview Modal */}
      {ssPreviewUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-[1px]"
          onClick={closeScreenshotModal}
          role="dialog"
          aria-modal="true"
          aria-label="Share history screenshot"
        >
          <div
            className="w-full max-w-[540px] max-h-[90vh] flex flex-col bg-white dark:bg-[#1E2228] rounded-xl shadow-2xl border border-black/10 dark:border-white/10 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3.5 border-b border-[#E5E7EB] dark:border-[#2C313A] flex items-center justify-between shrink-0">
              <h2 className="text-base font-semibold text-[#212427] dark:text-[#F1F3F5]">
                History Screenshot (SS)
              </h2>
              <button
                type="button"
                onClick={closeScreenshotModal}
                aria-label="Close screenshot preview"
                className="p-1 text-[#5F6368] dark:text-[#9CA3AF]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-auto p-4 bg-[#F1F3F5] dark:bg-[#121418] flex justify-center">
              <img
                src={ssPreviewUrl}
                alt="History screenshot preview"
                className="max-w-full h-auto rounded-lg shadow-md border border-black/10 dark:border-white/10 self-start"
              />
            </div>

            <div className="p-3.5 border-t border-[#E5E7EB] dark:border-[#2C313A] grid grid-cols-3 gap-2 shrink-0 bg-white dark:bg-[#1E2228]">
              <button
                type="button"
                onClick={handleCopySsImage}
                className="py-2.5 px-2 rounded-lg border border-[#D8DCE0] dark:border-[#343942] text-xs font-medium text-[#212427] dark:text-[#F1F3F5] hover:bg-black/[0.04] dark:hover:bg-white/[0.05] flex items-center justify-center gap-1.5"
              >
                <Copy className="w-4 h-4" />
                <span>Copy</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadSs}
                className="py-2.5 px-2 rounded-lg border border-[#D8DCE0] dark:border-[#343942] text-xs font-medium text-[#212427] dark:text-[#F1F3F5] hover:bg-black/[0.04] dark:hover:bg-white/[0.05] flex items-center justify-center gap-1.5"
              >
                <Download className="w-4 h-4" />
                <span>Save PNG</span>
              </button>
              <button
                type="button"
                onClick={handleShareSs}
                className="py-2.5 px-2 rounded-lg bg-[var(--calc-accent)] hover:brightness-95 text-white text-xs font-medium flex items-center justify-center gap-1.5"
              >
                <Share2 className="w-4 h-4" />
                <span>Share SS</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete All Confirmation Dialog */}
      {confirmDeleteAll && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-5 bg-black/45 backdrop-blur-[1px]"
          onClick={() => setConfirmDeleteAll(false)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="w-full max-w-[340px] bg-white dark:bg-[#1E2228] rounded-xl shadow-2xl p-5 border border-black/5 dark:border-white/10"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-lg font-semibold text-[#212427] dark:text-[#F1F3F5]">
              Delete all history?
            </h2>
            <p className="text-sm text-[#5F6368] dark:text-[#9CA3AF] mt-2 leading-relaxed">
              {protectedCount > 0
                ? `All unprotected entries will be removed. ${protectedCount} protected ${
                    protectedCount === 1 ? 'item' : 'items'
                  } will be kept safe.`
                : 'This will permanently clear all saved calculations.'}
            </p>
            <div className="flex items-center justify-end gap-2 mt-5">
              <button
                type="button"
                onClick={() => setConfirmDeleteAll(false)}
                className="px-4 py-2 text-sm font-medium text-[#5F6368] dark:text-[#9CA3AF] hover:bg-black/[0.04] dark:hover:bg-white/[0.06] rounded-lg"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteAll();
                  setConfirmDeleteAll(false);
                }}
                className="px-4 py-2 text-sm font-medium text-white bg-[#EF6C00] hover:bg-[#E65100] rounded-lg"
              >
                Delete all
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
