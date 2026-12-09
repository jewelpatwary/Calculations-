import React, { useState } from 'react';
import { X, ArrowUpDown, ArrowRight } from 'lucide-react';
import { UNIT_CATEGORIES, convertUnitValue } from '../utils/converters';
import { formatResultNumber } from '../utils/calculator';
import { DecimalSetting, NumberFormatStyle, NumeralScript } from '../types';

interface ConverterModalProps {
  open: boolean;
  initialValue?: number | null;
  decimalPlaces: DecimalSetting;
  numberFormat: NumberFormatStyle;
  numeralScript: NumeralScript;
  onClose: () => void;
  onApplyToCalculator: (valueStr: string) => void;
}

export const ConverterModal: React.FC<ConverterModalProps> = ({
  open,
  initialValue,
  decimalPlaces,
  numberFormat,
  numeralScript,
  onClose,
  onApplyToCalculator,
}) => {
  const [categoryIndex, setCategoryIndex] = useState(0);
  const category = UNIT_CATEGORIES[categoryIndex];
  const [fromId, setFromId] = useState(category.units[0].id);
  const [toId, setToId] = useState(category.units[1].id);
  const [inputValue, setInputValue] = useState(() =>
    initialValue !== null &&
    initialValue !== undefined &&
    Number.isFinite(initialValue)
      ? String(initialValue)
      : '1'
  );

  if (!open) return null;

  const fromUnit =
    category.units.find((u) => u.id === fromId) || category.units[0];
  const toUnit =
    category.units.find((u) => u.id === toId) || category.units[1];

  const numericInput = parseFloat(inputValue);
  const converted = Number.isFinite(numericInput)
    ? convertUnitValue(numericInput, fromUnit, toUnit)
    : 0;
  const formattedOutput = formatResultNumber(
    converted,
    decimalPlaces,
    numberFormat,
    { script: numeralScript }
  );
  const rawOutputForCalc = formatResultNumber(converted, decimalPlaces, 'none').replace(
    '−',
    '-'
  );

  const handleCategoryChange = (idx: number) => {
    setCategoryIndex(idx);
    const nextCat = UNIT_CATEGORIES[idx];
    setFromId(nextCat.units[0].id);
    setToId(nextCat.units[1].id);
  };

  const handleSwap = () => {
    setFromId(toUnit.id);
    setToId(fromUnit.id);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-[1px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Unit Converter"
    >
      <div
        className="w-full max-w-[420px] bg-white dark:bg-[#1E2228] rounded-xl shadow-2xl border border-black/5 dark:border-white/10 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#E5E7EB] dark:border-[#2C313A]">
          <h2 className="text-lg font-semibold text-[#212427] dark:text-[#F1F3F5]">
            Unit Converter
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close converter"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full text-[#5F6368] dark:text-[#9CA3AF] hover:bg-black/[0.04] dark:hover:bg-white/[0.06]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Category Tabs */}
        <div className="flex items-center gap-1 px-4 pt-3 pb-2 overflow-x-auto border-b border-[#ECEDEF] dark:border-[#2C313A]">
          {UNIT_CATEGORIES.map((cat, idx) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => handleCategoryChange(idx)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors ${
                idx === categoryIndex
                  ? 'bg-[var(--calc-accent)] text-white'
                  : 'text-[#5F6368] dark:text-[#9CA3AF] hover:bg-black/[0.04] dark:hover:bg-white/[0.06]'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Converter Body */}
        <div className="p-5 space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[#5F6368] dark:text-[#9CA3AF]">
              From
            </label>
            <div className="flex gap-2">
              <input
                type="number"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                className="flex-1 min-w-0 px-3 py-2.5 text-lg calc-numerals rounded-lg border border-[#D8DCE0] dark:border-[#343942] bg-[#F8F9FA] dark:bg-[#14171C] text-[#212427] dark:text-[#F1F3F5] focus:outline-none focus:ring-2 focus:ring-[var(--calc-accent)]"
                placeholder="0"
              />
              <select
                value={fromUnit.id}
                onChange={(e) => setFromId(e.target.value)}
                className="px-3 py-2.5 text-sm rounded-lg border border-[#D8DCE0] dark:border-[#343942] bg-[#F8F9FA] dark:bg-[#14171C] text-[#212427] dark:text-[#F1F3F5] focus:outline-none focus:ring-2 focus:ring-[var(--calc-accent)]"
              >
                {category.units.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.label} ({u.symbol})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex justify-center">
            <button
              type="button"
              onClick={handleSwap}
              aria-label="Swap units"
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full border border-[#E5E7EB] dark:border-[#343942] text-[var(--calc-accent)] hover:bg-[var(--calc-accent)]/10 transition-colors"
            >
              <ArrowUpDown className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[#5F6368] dark:text-[#9CA3AF]">
              To
            </label>
            <div className="flex gap-2">
              <div className="flex-1 min-w-0 px-3 py-2.5 text-lg calc-numerals font-medium rounded-lg border border-[#D8DCE0] dark:border-[#343942] bg-[#F8F9FA] dark:bg-[#14171C] text-[var(--calc-accent)] truncate">
                {formattedOutput}
              </div>
              <select
                value={toUnit.id}
                onChange={(e) => setToId(e.target.value)}
                className="px-3 py-2.5 text-sm rounded-lg border border-[#D8DCE0] dark:border-[#343942] bg-[#F8F9FA] dark:bg-[#14171C] text-[#212427] dark:text-[#F1F3F5] focus:outline-none focus:ring-2 focus:ring-[var(--calc-accent)]"
              >
                {category.units.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.label} ({u.symbol})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              onApplyToCalculator(rawOutputForCalc);
              onClose();
            }}
            className="w-full mt-2 py-2.5 px-4 bg-[var(--calc-accent)] hover:brightness-95 text-white text-sm font-medium rounded-lg flex items-center justify-center gap-2 transition-all"
          >
            <span>Use {formattedOutput} in Calculator</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
