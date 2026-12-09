import React from 'react';
import {
  Clock,
  Ruler,
  Settings,
  Sun,
  Moon,
  Delete,
} from 'lucide-react';
import { EditableExpression, TextSelection } from './EditableExpression';
import { CalculatorSettings } from '../types';
import { localizeDigits } from '../utils/calculator';
import { triggerKeyHaptic } from '../utils/feedback';

interface CalculatorPadProps {
  expression: string;
  selection: TextSelection;
  showCursorHandle: boolean;
  previewResult: string;
  settings: CalculatorSettings;
  isDark: boolean;
  isScientific: boolean;
  memoryValue: number;
  historyActive?: boolean;
  onSelectionChange: (next: TextSelection, showHandle: boolean) => void;
  onDigitOrToken: (token: string) => void;
  onOperator: (op: string) => void;
  onParens: () => void;
  onClear: () => void;
  onBackspace: () => void;
  onEvaluate: () => void;
  onMemoryAction: (action: 'MC' | 'MR' | 'M+' | 'M-') => void;
  onToggleHistory: () => void;
  onOpenConverter: () => void;
  onToggleScientific: () => void;
  onToggleTheme: () => void;
  onOpenSettings: () => void;
  onToggleAngleUnit: () => void;
}

const ScientificBadgeIcon: React.FC<{ active: boolean }> = ({ active }) => (
  <svg
    viewBox="0 0 24 24"
    className={`w-[22px] h-[22px] ${
      active
        ? 'text-[var(--calc-accent)]'
        : 'text-[#5F6368] dark:text-[#9CA3AF]'
    }`}
    fill="none"
    stroke="currentColor"
    strokeWidth="1.6"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <rect x="3" y="3" width="18" height="18" rx="2.5" />
    <path d="M6.5 9.5l1.2 1.8L9.5 7.5h2.3" />
    <path d="M13.5 7.5v4" />
    <path d="M16.2 7.5v4" />
    <path d="M12.6 7.5h4.5" />
    <path d="M7 15.5h3.5M7 14c1.2-1 2.8-.6 3.2.5.4 1.1-.8 2.2-2.2 2.2H7.5c-.6 0-.8-.4-.5-1.2" />
    <path d="M13.5 14.5h3.5M13.5 17h3.5" />
  </svg>
);

export const CalculatorPad: React.FC<CalculatorPadProps> = ({
  expression,
  selection,
  showCursorHandle,
  previewResult,
  settings,
  isDark,
  isScientific,
  memoryValue,
  historyActive = false,
  onSelectionChange,
  onDigitOrToken,
  onOperator,
  onParens,
  onClear,
  onBackspace,
  onEvaluate,
  onMemoryAction,
  onToggleHistory,
  onOpenConverter,
  onToggleScientific,
  onToggleTheme,
  onOpenSettings,
  onToggleAngleUnit,
}) => {
  const {
    fontChoice,
    numbersSize,
    numeralScript,
    numberFormat,
    roundedButtons,
    showMemoryButtons,
    enableDoubleZero,
    enableTripleZero,
    visibleToolbarButtons,
    commaPosition,
    embedScientificButtons,
    soundOnKeyPress,
    vibrateOnKeyPress,
    angleUnit,
  } = settings;

  const fontCls = `calc-font-${fontChoice}`;
  const d = (txt: string) => localizeDigits(txt, numeralScript);

  const sizeMultiplier =
    numbersSize === 'small'
      ? { expr: 'text-[26px] sm:text-[30px]', key: 'text-[22px] sm:text-[24px]', preview: 'text-[18px] sm:text-[20px]' }
      : numbersSize === 'large'
      ? { expr: 'text-[36px] sm:text-[42px]', key: 'text-[31px] sm:text-[34px]', preview: 'text-[25px] sm:text-[28px]' }
      : numbersSize === 'xlarge'
      ? { expr: 'text-[40px] sm:text-[46px]', key: 'text-[34px] sm:text-[38px]', preview: 'text-[27px] sm:text-[30px]' }
      : { expr: 'text-[32px] sm:text-[38px]', key: 'text-[28px] sm:text-[30px]', preview: 'text-[22px] sm:text-[25px]' };

  const exprLength = expression.length;
  const exprSizeClass =
    exprLength > 72
      ? 'text-[15px] sm:text-[17px] leading-snug'
      : exprLength > 52
      ? 'text-[17px] sm:text-[20px] leading-snug'
      : exprLength > 34
      ? 'text-[21px] sm:text-[24px] leading-snug'
      : exprLength > 22
      ? 'text-[25px] sm:text-[30px] leading-snug'
      : `${sizeMultiplier.expr} leading-tight`;

  const withFeedback = (fn: () => void) => () => {
    triggerKeyHaptic(soundOnKeyPress, vibrateOnKeyPress);
    fn();
  };

  const padBtnBase = roundedButtons
    ? 'flex items-center justify-center select-none rounded-2xl border border-[#E5E7EB] dark:border-[#2A2E35] shadow-xs transition-all duration-100 active:scale-[0.96] active:bg-black/[0.06] dark:active:bg-white/[0.08] hover:bg-black/[0.025] dark:hover:bg-white/[0.03] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--calc-accent)]'
    : 'flex items-center justify-center select-none transition-colors duration-100 active:bg-black/[0.06] dark:active:bg-white/[0.08] hover:bg-black/[0.025] dark:hover:bg-white/[0.03] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--calc-accent)] border-r border-b border-[#E5E7EB] dark:border-[#2A2E35]';

  const digitClass = `${padBtnBase} ${sizeMultiplier.key} font-normal text-[#4A4D52] dark:text-[#E5E7EB] bg-[#F8F9FA] dark:bg-[#171A1F] calc-numerals ${fontCls}`;
  const accentOpClass = `${padBtnBase} ${sizeMultiplier.key} font-normal text-[var(--calc-accent)] bg-[#F8F9FA] dark:bg-[#171A1F] calc-numerals ${fontCls}`;

  const decimalLabel = commaPosition === 'comma' ? ',' : '.';

  // Build bottom row cells dynamically based on 00 and 000 toggles
  const bottomLeftCells: { label: string; action: () => void; aria?: string }[] = [
    { label: d('0'), action: withFeedback(() => onDigitOrToken('0')) },
  ];
  if (enableDoubleZero) {
    bottomLeftCells.push({
      label: d('00'),
      action: withFeedback(() => onDigitOrToken('00')),
    });
  }
  if (enableTripleZero) {
    bottomLeftCells.push({
      label: d('000'),
      action: withFeedback(() => onDigitOrToken('000')),
    });
  }
  bottomLeftCells.push({
    label: decimalLabel,
    action: withFeedback(() => onDigitOrToken('.')),
    aria: 'Decimal separator',
  });

  // Determine how bottom row fits in 4 columns cleanly
  const hasBothMultiZero = enableDoubleZero && enableTripleZero;

  const scientificKeys = [
    { label: 'sin', token: 'sin(' },
    { label: 'cos', token: 'cos(' },
    { label: 'tan', token: 'tan(' },
    { label: 'log', token: 'log(' },
    { label: 'ln', token: 'ln(' },
    { label: '√', token: '√(' },
    { label: 'x²', token: '^2' },
    { label: 'xʸ', token: '^' },
    { label: 'π', token: 'π' },
    { label: 'e', token: 'e' },
    { label: '!', token: '!' },
  ];

  return (
    <div className="flex flex-col h-full bg-[#FFFFFF] dark:bg-[#111317] select-none">
      {/* Display Area */}
      <div className="flex-1 min-h-[140px] flex flex-col justify-between px-5 sm:px-7 pt-5 pb-3 bg-[#FFFFFF] dark:bg-[#111317] overflow-hidden">
        <div className="flex-1 min-w-0 w-full flex items-center justify-end overflow-hidden py-1">
          {expression ? (
            <div className={`w-full min-w-0 max-w-full text-right ${exprSizeClass}`}>
              <EditableExpression
                expression={expression}
                selection={selection}
                showCursorHandle={showCursorHandle}
                numberFormat={numberFormat}
                numeralScript={numeralScript}
                fontChoice={fontChoice}
                onSelectionChange={onSelectionChange}
              />
            </div>
          ) : (
            <span
              className={`calc-numerals ${fontCls} text-[34px] sm:text-[40px] text-[#C5C8CE] dark:text-[#3A3F47]`}
            >
              {d('0')}
            </span>
          )}
        </div>

        {/* Live Result Preview */}
        <div className="min-h-[36px] flex items-center justify-between pt-2 gap-3">
          {showMemoryButtons && memoryValue !== 0 ? (
            <span className="text-xs font-medium text-[var(--calc-accent)]">
              M = {d(String(Number(memoryValue.toPrecision(8))))}
            </span>
          ) : (
            <span />
          )}
          {previewResult && (
            <span
              className={`calc-numerals ${fontCls} ${sizeMultiplier.preview} text-[#61656B] dark:text-[#9CA3AF] truncate`}
            >
              {previewResult}
            </span>
          )}
        </div>
      </div>

      {/* Utility Toolbar */}
      <div className="grid grid-cols-4 items-center px-1 py-1.5 bg-[#FFFFFF] dark:bg-[#111317] border-t border-[#ECEDEF] dark:border-[#24282E]">
        <div className="col-span-3 flex items-center justify-around">
          {visibleToolbarButtons.includes('history') && (
            <button
              type="button"
              onClick={onToggleHistory}
              aria-label="Calculation History"
              title="History"
              className={`min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--calc-accent)] ${
                historyActive
                  ? 'text-[var(--calc-accent)] bg-[var(--calc-accent)]/10'
                  : 'text-[#5F6368] dark:text-[#9CA3AF] hover:bg-black/[0.04] dark:hover:bg-white/[0.06]'
              }`}
            >
              <Clock className="w-[21px] h-[21px]" strokeWidth={1.75} />
            </button>
          )}
          {visibleToolbarButtons.includes('converter') && (
            <button
              type="button"
              onClick={onOpenConverter}
              aria-label="Unit Converter"
              title="Unit Converter"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-[#5F6368] dark:text-[#9CA3AF] hover:bg-black/[0.04] dark:hover:bg-white/[0.06] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--calc-accent)]"
            >
              <Ruler className="w-[21px] h-[21px]" strokeWidth={1.75} />
            </button>
          )}
          {visibleToolbarButtons.includes('scientific') && (
            <button
              type="button"
              onClick={onToggleScientific}
              aria-label="Scientific Functions"
              title="Scientific Mode"
              className={`min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--calc-accent)] ${
                isScientific
                  ? 'bg-[var(--calc-accent)]/10'
                  : 'hover:bg-black/[0.04] dark:hover:bg-white/[0.06]'
              }`}
            >
              <ScientificBadgeIcon active={isScientific} />
            </button>
          )}
          {visibleToolbarButtons.includes('theme') && (
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              title={isDark ? 'Light Mode' : 'Dark Mode'}
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-[#5F6368] dark:text-[#9CA3AF] hover:bg-black/[0.04] dark:hover:bg-white/[0.06] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--calc-accent)]"
            >
              {isDark ? (
                <Sun className="w-[21px] h-[21px]" strokeWidth={1.75} />
              ) : (
                <Moon className="w-[21px] h-[21px]" strokeWidth={1.75} />
              )}
            </button>
          )}
          {visibleToolbarButtons.includes('settings') && (
            <button
              type="button"
              onClick={onOpenSettings}
              aria-label="Calculator Settings"
              title="Settings"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-[#5F6368] dark:text-[#9CA3AF] hover:bg-black/[0.04] dark:hover:bg-white/[0.06] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--calc-accent)]"
            >
              <Settings className="w-[21px] h-[21px]" strokeWidth={1.75} />
            </button>
          )}
        </div>

        {/* Backspace */}
        <div className="col-span-1 flex items-center justify-center">
          <button
            type="button"
            onClick={withFeedback(onBackspace)}
            aria-label="Backspace"
            title="Backspace"
            className="min-h-[44px] min-w-[56px] flex items-center justify-center rounded-lg text-[var(--calc-accent)] hover:bg-[var(--calc-accent)]/10 active:scale-95 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--calc-accent)]"
          >
            <Delete className="w-[24px] h-[24px]" strokeWidth={1.75} />
          </button>
        </div>
      </div>

      {/* Optional Memory Buttons Row */}
      {showMemoryButtons && (
        <div className="grid grid-cols-4 border-t border-[#E5E7EB] dark:border-[#2A2E35] bg-[#F4F6F8] dark:bg-[#191D23]">
          {(['MC', 'MR', 'M+', 'M-'] as const).map((memBtn, idx) => (
            <button
              key={memBtn}
              type="button"
              onClick={withFeedback(() => onMemoryAction(memBtn))}
              className={`min-h-[38px] text-xs font-semibold text-[#4A4D52] dark:text-[#D1D5DB] hover:bg-black/[0.04] dark:hover:bg-white/[0.06] ${
                idx < 3 ? 'border-r border-[#E5E7EB] dark:border-[#2A2E35]' : ''
              } ${fontCls}`}
            >
              {memBtn}
            </button>
          ))}
        </div>
      )}

      {/* Collapsible Scientific Row */}
      {isScientific && embedScientificButtons && (
        <div className="grid grid-cols-6 border-t border-[#E5E7EB] dark:border-[#2A2E35] bg-[#F1F3F5] dark:bg-[#1D2127]">
          <button
            type="button"
            onClick={withFeedback(onToggleAngleUnit)}
            className="min-h-[42px] text-xs font-semibold text-[var(--calc-accent)] border-r border-b border-[#E5E7EB] dark:border-[#2A2E35] hover:bg-black/[0.04] dark:hover:bg-white/[0.06]"
          >
            {angleUnit}
          </button>
          {scientificKeys.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={withFeedback(() => onDigitOrToken(item.token))}
              className={`min-h-[42px] text-sm font-medium text-[#374151] dark:text-[#D1D5DB] border-r border-b border-[#E5E7EB] dark:border-[#2A2E35] hover:bg-black/[0.04] dark:hover:bg-white/[0.06] active:bg-black/[0.08] ${fontCls}`}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}

      {/* Non-embedded floating scientific bar when embedScientificButtons is OFF */}
      {isScientific && !embedScientificButtons && (
        <div className="flex items-center gap-1 px-2 py-1.5 overflow-x-auto border-t border-[#E5E7EB] dark:border-[#2A2E35] bg-[#F1F3F5] dark:bg-[#1D2127]">
          <button
            type="button"
            onClick={withFeedback(onToggleAngleUnit)}
            className="px-3 py-1.5 rounded-md text-xs font-semibold text-white bg-[var(--calc-accent)] shrink-0"
          >
            {angleUnit}
          </button>
          {scientificKeys.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={withFeedback(() => onDigitOrToken(item.token))}
              className={`px-3 py-1.5 rounded-md text-sm font-medium bg-white dark:bg-[#262B33] text-[#374151] dark:text-[#D1D5DB] border border-[#E5E7EB] dark:border-[#343A44] shrink-0 ${fontCls}`}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}

      {/* 5x4 Keypad Grid */}
      <div
        className={`flex-[1.25] min-h-[300px] flex flex-col ${
          roundedButtons
            ? 'p-2.5 gap-2 bg-[#FFFFFF] dark:bg-[#111317] border-t border-[#E5E7EB] dark:border-[#2A2E35]'
            : 'border-t border-[#E5E7EB] dark:border-[#2A2E35]'
        }`}
      >
        <div
          className={`grid grid-cols-4 flex-1 ${
            roundedButtons ? 'gap-2' : ''
          }`}
        >
          {/* Row 1 */}
          <button
            type="button"
            onClick={withFeedback(onClear)}
            aria-label="Clear"
            className={`${padBtnBase} ${sizeMultiplier.key} font-normal text-[#EF6C00] dark:text-[#FB8C00] bg-[#F8F9FA] dark:bg-[#171A1F] ${fontCls}`}
          >
            C
          </button>
          <button
            type="button"
            onClick={withFeedback(onParens)}
            aria-label="Parentheses"
            className={accentOpClass}
          >
            ()
          </button>
          <button
            type="button"
            onClick={withFeedback(() => onOperator('%'))}
            aria-label="Percent"
            className={accentOpClass}
          >
            %
          </button>
          <button
            type="button"
            onClick={withFeedback(() => onOperator('÷'))}
            aria-label="Divide"
            className={`${accentOpClass} ${roundedButtons ? '' : 'border-r-0'}`}
          >
            ÷
          </button>

          {/* Row 2 */}
          <button
            type="button"
            onClick={withFeedback(() => onDigitOrToken('7'))}
            className={digitClass}
          >
            {d('7')}
          </button>
          <button
            type="button"
            onClick={withFeedback(() => onDigitOrToken('8'))}
            className={digitClass}
          >
            {d('8')}
          </button>
          <button
            type="button"
            onClick={withFeedback(() => onDigitOrToken('9'))}
            className={digitClass}
          >
            {d('9')}
          </button>
          <button
            type="button"
            onClick={withFeedback(() => onOperator('×'))}
            aria-label="Multiply"
            className={`${accentOpClass} ${roundedButtons ? '' : 'border-r-0'}`}
          >
            ×
          </button>

          {/* Row 3 */}
          <button
            type="button"
            onClick={withFeedback(() => onDigitOrToken('4'))}
            className={digitClass}
          >
            {d('4')}
          </button>
          <button
            type="button"
            onClick={withFeedback(() => onDigitOrToken('5'))}
            className={digitClass}
          >
            {d('5')}
          </button>
          <button
            type="button"
            onClick={withFeedback(() => onDigitOrToken('6'))}
            className={digitClass}
          >
            {d('6')}
          </button>
          <button
            type="button"
            onClick={withFeedback(() => onOperator('−'))}
            aria-label="Subtract"
            className={`${accentOpClass} ${roundedButtons ? '' : 'border-r-0'}`}
          >
            −
          </button>

          {/* Row 4 */}
          <button
            type="button"
            onClick={withFeedback(() => onDigitOrToken('1'))}
            className={digitClass}
          >
            {d('1')}
          </button>
          <button
            type="button"
            onClick={withFeedback(() => onDigitOrToken('2'))}
            className={digitClass}
          >
            {d('2')}
          </button>
          <button
            type="button"
            onClick={withFeedback(() => onDigitOrToken('3'))}
            className={digitClass}
          >
            {d('3')}
          </button>
          <button
            type="button"
            onClick={withFeedback(() => onOperator('+'))}
            aria-label="Add"
            className={`${accentOpClass} ${roundedButtons ? '' : 'border-r-0'}`}
          >
            +
          </button>
        </div>

        {/* Row 5 (adapts cleanly when 00 / 000 are toggled) */}
        <div
          className={`grid h-[20%] min-h-[56px] ${
            hasBothMultiZero
              ? 'grid-cols-5'
              : bottomLeftCells.length === 2
              ? 'grid-cols-[2fr_1fr_1fr]'
              : 'grid-cols-4'
          } ${roundedButtons ? 'gap-2' : ''}`}
        >
          {bottomLeftCells.map((cell) => (
            <button
              key={cell.label}
              type="button"
              aria-label={cell.aria}
              onClick={cell.action}
              className={`${digitClass} ${roundedButtons ? '' : 'border-b-0'}`}
            >
              {cell.label}
            </button>
          ))}
          <button
            type="button"
            onClick={withFeedback(onEvaluate)}
            aria-label="Equals"
            style={{ backgroundColor: 'var(--calc-accent)' }}
            className={`flex items-center justify-center select-none text-white text-[32px] font-normal transition-all duration-100 hover:brightness-95 active:brightness-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white ${
              roundedButtons ? 'rounded-2xl shadow-sm active:scale-[0.96]' : ''
            } ${fontCls}`}
          >
            =
          </button>
        </div>
      </div>
    </div>
  );
};
