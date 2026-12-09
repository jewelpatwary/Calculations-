import React, { useEffect } from 'react';
import { Copy, Share2, FilePenLine, Trash2, Lock, Unlock } from 'lucide-react';
import {
  FontChoice,
  HistoryItem,
  NumberFormatStyle,
  NumeralScript,
} from '../types';
import { formatNumberString } from '../utils/calculator';

interface HistoryActionModalProps {
  item: HistoryItem | null;
  numberFormat: NumberFormatStyle;
  numeralScript: NumeralScript;
  fontChoice: FontChoice;
  onClose: () => void;
  onCopy: (item: HistoryItem) => void;
  onShare: (item: HistoryItem) => void;
  onEdit: (item: HistoryItem) => void;
  onDelete: (item: HistoryItem) => void;
  onToggleProtect: (item: HistoryItem) => void;
}

export const HistoryActionModal: React.FC<HistoryActionModalProps> = ({
  item,
  numberFormat,
  numeralScript,
  fontChoice,
  onClose,
  onCopy,
  onShare,
  onEdit,
  onDelete,
  onToggleProtect,
}) => {
  useEffect(() => {
    if (!item) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [item, onClose]);

  if (!item) return null;

  const italicClass = fontChoice === 'italic-sans' ? 'italic' : '';

  const formattedHeader = item.expression.replace(/[0-9.]+/g, (num) =>
    formatNumberString(num, numberFormat, numeralScript)
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-5 bg-black/45 backdrop-blur-[1px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Calculation actions"
    >
      <div
        className="w-full max-w-[360px] flex flex-col gap-3"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-white dark:bg-[#1E2228] rounded-xl shadow-2xl overflow-hidden border border-black/5 dark:border-white/10">
          <div className="px-6 pt-5 pb-4 border-b border-[#E5E7EB] dark:border-[#2C313A]">
            <p
              className={`calc-numerals calc-font-${fontChoice} text-[20px] text-[#212427] dark:text-[#F1F3F5] truncate`}
              title={formattedHeader}
            >
              {formattedHeader}
            </p>
          </div>

          <div className="divide-y divide-[#ECEEF1] dark:divide-[#2C313A]">
            <button
              type="button"
              onClick={() => onCopy(item)}
              className="w-full flex items-center gap-4 px-6 py-4 text-left text-[17px] text-[#2B2E33] dark:text-[#E5E7EB] hover:bg-black/[0.03] dark:hover:bg-white/[0.04] active:bg-black/[0.06] transition-colors"
            >
              <Copy className="w-5 h-5 text-[#4B5563] dark:text-[#9CA3AF] shrink-0" strokeWidth={1.75} />
              <span className={italicClass}>Copy</span>
            </button>

            <button
              type="button"
              onClick={() => onShare(item)}
              className="w-full flex items-center gap-4 px-6 py-4 text-left text-[17px] text-[#2B2E33] dark:text-[#E5E7EB] hover:bg-black/[0.03] dark:hover:bg-white/[0.04] active:bg-black/[0.06] transition-colors"
            >
              <Share2 className="w-5 h-5 text-[#4B5563] dark:text-[#9CA3AF] shrink-0" strokeWidth={1.75} />
              <span className={italicClass}>Share</span>
            </button>

            <button
              type="button"
              onClick={() => onEdit(item)}
              className="w-full flex items-center gap-4 px-6 py-4 text-left text-[17px] text-[#2B2E33] dark:text-[#E5E7EB] hover:bg-black/[0.03] dark:hover:bg-white/[0.04] active:bg-black/[0.06] transition-colors"
            >
              <FilePenLine className="w-5 h-5 text-[#4B5563] dark:text-[#9CA3AF] shrink-0" strokeWidth={1.75} />
              <span className={italicClass}>Edit</span>
            </button>

            <button
              type="button"
              onClick={() => onDelete(item)}
              className="w-full flex items-center gap-4 px-6 py-4 text-left text-[17px] text-[#2B2E33] dark:text-[#E5E7EB] hover:bg-black/[0.03] dark:hover:bg-white/[0.04] active:bg-black/[0.06] transition-colors"
            >
              <Trash2 className="w-5 h-5 text-[#4B5563] dark:text-[#9CA3AF] shrink-0" strokeWidth={1.75} />
              <span className={italicClass}>
                {item.protected ? 'Delete (Protected)' : 'Delete'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onToggleProtect(item)}
              className="w-full flex items-center gap-4 px-6 py-4 text-left text-[17px] text-[#2B2E33] dark:text-[#E5E7EB] hover:bg-black/[0.03] dark:hover:bg-white/[0.04] active:bg-black/[0.06] transition-colors"
            >
              {item.protected ? (
                <Unlock className="w-5 h-5 text-[var(--calc-accent)] shrink-0" strokeWidth={1.75} />
              ) : (
                <Lock className="w-5 h-5 text-[#4B5563] dark:text-[#9CA3AF] shrink-0" strokeWidth={1.75} />
              )}
              <span className={italicClass}>
                {item.protected ? 'Unprotect' : 'Protect'}
              </span>
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className={`w-full py-3.5 bg-white dark:bg-[#1E2228] hover:bg-gray-50 dark:hover:bg-[#252A32] active:scale-[0.99] rounded-xl shadow-xl text-center text-[14px] font-medium tracking-wider text-[#2B2E33] dark:text-[#E5E7EB] border border-black/5 dark:border-white/10 transition-all ${italicClass}`}
        >
          CANCEL
        </button>
      </div>
    </div>
  );
};
