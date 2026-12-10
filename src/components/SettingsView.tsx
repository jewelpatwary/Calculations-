import React, { useState, useRef, useEffect } from 'react';
import { ArrowLeft, MoreVertical, Check, X } from 'lucide-react';
import {
  CalculatorSettings,
  CommaPosition,
  DecimalSetting,
  FontChoice,
  HistoryDateFormat,
  HistoryLimit,
  HistoryTimeFormat,
  NumberFormatStyle,
  NumberSizeChoice,
  NumeralScript,
  OperationsPriority,
  ToolbarButtonKey,
} from '../types';
import { formatHistoryTimestamp } from '../utils/calculator';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsViewProps {
  settings: CalculatorSettings;
  onUpdate: (next: CalculatorSettings) => void;
  onResetDefaults: () => void;
  onBack: () => void;
  onShareApp: () => void;
  onToast: (msg: string) => void;
}

type PickerDialogType =
  | null
  | 'color'
  | 'font'
  | 'appName'
  | 'taskbar'
  | 'commaPosition'
  | 'autoNightTime'
  | 'numbersSize'
  | 'numerals'
  | 'numberFormat'
  | 'decimalPlaces'
  | 'operationsPriority'
  | 'currency'
  | 'historyLimit'
  | 'historyDateTime'
  | 'feedback'
  | 'privacy';

const FONT_OPTIONS: { id: FontChoice; label: string; category: string }[] = [
  { id: 'italic-sans', label: 'Plus Jakarta Sans (Italic)', category: 'Default' },
  { id: 'regular-sans', label: 'Plus Jakarta Sans', category: 'Clean Sans' },
  { id: 'dm-sans', label: 'DM Sans', category: 'Clean Sans' },
  { id: 'outfit', label: 'Outfit', category: 'Geometric' },
  { id: 'poppins', label: 'Poppins', category: 'Viral Sans' },
  { id: 'montserrat', label: 'Montserrat', category: 'Modern' },
  { id: 'urbanist', label: 'Urbanist', category: 'Sleek' },
  { id: 'manrope', label: 'Manrope', category: 'Minimal' },
  { id: 'sora', label: 'Sora', category: 'Tech Sans' },
  { id: 'syne', label: 'Syne', category: 'Artistic' },
  { id: 'bricolage', label: 'Bricolage Grotesque', category: 'Expressive' },
  { id: 'oswald', label: 'Oswald', category: 'Condensed' },
  { id: 'bebas-neue', label: 'Bebas Neue', category: 'Bold Display' },
  { id: 'anton', label: 'Anton', category: 'Heavy Impact' },
  { id: 'playfair', label: 'Playfair Display', category: 'Luxury Serif' },
  { id: 'lora', label: 'Lora', category: 'Editorial Serif' },
  { id: 'fraunces', label: 'Fraunces', category: 'Soft Serif' },
  { id: 'cinzel', label: 'Cinzel', category: 'Classic Roman' },
  { id: 'comfortaa', label: 'Comfortaa', category: 'Rounded' },
  { id: 'fredoka', label: 'Fredoka', category: 'Playful Rounded' },
  { id: 'pacifico', label: 'Pacifico', category: 'Brush Script' },
  { id: 'caveat', label: 'Caveat', category: 'Handwritten' },
  { id: 'orbitron', label: 'Orbitron', category: 'Sci-Fi / Digital' },
  { id: 'silkscreen', label: 'Silkscreen', category: 'Retro Pixel' },
  { id: 'jetbrains-mono', label: 'JetBrains Mono', category: 'Monospace' },
  { id: 'space-mono', label: 'Space Mono', category: 'Monospace' },
  { id: 'fira-code', label: 'Fira Code', category: 'Monospace' },
];

const ACCENT_COLORS = [
  { name: 'Emerald Green', hex: '#43A047' },
  { name: 'Mint Green', hex: '#2E7D32' },
  { name: 'Lime Leaf', hex: '#7CB342' },
  { name: 'Sage Olive', hex: '#689F38' },
  { name: 'Forest Teal', hex: '#00897B' },
  { name: 'Aqua Cyan', hex: '#00ACC1' },
  { name: 'Sky Blue', hex: '#039BE5' },
  { name: 'Ocean Blue', hex: '#1E88E5' },
  { name: 'Cobalt Blue', hex: '#1565C0' },
  { name: 'Indigo', hex: '#3949AB' },
  { name: 'Royal Violet', hex: '#5E35B1' },
  { name: 'Deep Plum', hex: '#8E24AA' },
  { name: 'Orchid Purple', hex: '#AB47BC' },
  { name: 'Magenta', hex: '#C2185B' },
  { name: 'Crimson Rose', hex: '#D81B60' },
  { name: 'Ruby Red', hex: '#E53935' },
  { name: 'Coral Red', hex: '#F4511E' },
  { name: 'Warm Amber', hex: '#EF6C00' },
  { name: 'Golden Ochre', hex: '#F9A825' },
  { name: 'Espresso Brown', hex: '#6D4C41' },
  { name: 'Warm Taupe', hex: '#8D6E63' },
  { name: 'Steel Blue', hex: '#546E7A' },
  { name: 'Graphite', hex: '#455A64' },
  { name: 'Charcoal', hex: '#263238' },
];

const TOOLBAR_LABELS: { key: ToolbarButtonKey; label: string }[] = [
  { key: 'history', label: 'History (Clock)' },
  { key: 'converter', label: 'Unit Converter (Ruler)' },
  { key: 'scientific', label: 'Scientific Mode' },
  { key: 'theme', label: 'Light / Dark Theme' },
  { key: 'settings', label: 'Settings (Gear)' },
];

const CURRENCY_OPTIONS = ['', '$', '€', '£', '¥', '৳', '₹', '₩', 'CHF '];

const ToggleSwitch: React.FC<{
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
}> = ({ checked, onChange, label }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={label}
    onClick={(e) => {
      e.stopPropagation();
      onChange(!checked);
    }}
    className="relative inline-flex items-center w-11 h-7 shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--calc-accent)] rounded-full"
  >
    {/* Track */}
    <span
      className={`w-9 h-3.5 mx-auto rounded-full transition-colors duration-150 ${
        checked
          ? 'bg-[var(--calc-accent)]/45'
          : 'bg-[#BDBDBD] dark:bg-[#4B5563]'
      }`}
    />
    {/* Thumb */}
    <span
      className={`absolute left-0.5 w-5 h-5 rounded-full shadow-md transition-transform duration-150 ${
        checked
          ? 'translate-x-5 bg-[var(--calc-accent)]'
          : 'translate-x-0 bg-[#FAFAFA] dark:bg-[#D1D5DB]'
      }`}
    />
  </button>
);

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  onUpdate,
  onResetDefaults,
  onBack,
  onShareApp,
  onToast,
}) => {
  const [activeDialog, setActiveDialog] = useState<PickerDialogType>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [tempAppName, setTempAppName] = useState(settings.appName);
  const [tempCurrency, setTempCurrency] = useState(settings.currencySymbol);
  const [feedbackText, setFeedbackText] = useState('');
  const [feedbackMode, setFeedbackMode] = useState<'suggestion' | 'problem'>(
    'suggestion'
  );
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    if (menuOpen) document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [menuOpen]);

  const italicClass =
    settings.fontChoice === 'italic-sans' ? 'italic' : '';

  const rowClass =
    'w-full px-4 py-3.5 flex items-center justify-between gap-4 text-left bg-white dark:bg-[#111317] hover:bg-black/[0.025] dark:hover:bg-white/[0.03] active:bg-black/[0.05] transition-colors border-b border-[#E5E7EB] dark:border-[#24282E]';

  const labelClass = `text-[15.5px] text-[#212427] dark:text-[#F1F3F5] ${italicClass}`;
  const subLabelClass = `text-[12px] text-[#7A7E85] dark:text-[#9CA3AF] mt-0.5 ${italicClass}`;

  const sectionHeaderClass = `px-4 py-1.5 text-[13px] font-medium text-[#1B3A1D] dark:text-[#E8F5E9] bg-[var(--calc-accent-soft)] dark:bg-[var(--calc-accent)]/55 ${italicClass}`;

  const toggleToolbarButton = (key: ToolbarButtonKey) => {
    const current = settings.visibleToolbarButtons;
    const exists = current.includes(key);
    if (exists && current.length <= 1) {
      onToast('Keep at least one taskbar button visible');
      return;
    }
    const next = exists
      ? current.filter((k) => k !== key)
      : [...current, key];
    onUpdate({ ...settings, visibleToolbarButtons: next });
  };

  const renderDialog = () => {
    if (!activeDialog) return null;

    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-[1px]"
        onClick={() => setActiveDialog(null)}
        role="dialog"
        aria-modal="true"
      >
        <div
          className="w-full max-w-[360px] bg-white dark:bg-[#1E2228] rounded-xl shadow-2xl border border-black/5 dark:border-white/10 overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Change Color */}
          {activeDialog === 'color' && (
            <>
              <div className="px-5 py-4 border-b border-[#E5E7EB] dark:border-[#2C313A] flex items-center justify-between">
                <h2 className="text-base font-semibold text-[#212427] dark:text-[#F1F3F5]">
                  Change color
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveDialog(null)}
                  className="p-1 text-[#5F6368] dark:text-[#9CA3AF]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="p-5 space-y-4">
                <div className="grid grid-cols-6 gap-2.5">
                  {ACCENT_COLORS.map((c) => {
                    const selected =
                      settings.accentColor.toLowerCase() === c.hex.toLowerCase();
                    return (
                      <button
                        key={c.hex}
                        type="button"
                        onClick={() => {
                          onUpdate({ ...settings, accentColor: c.hex });
                          setActiveDialog(null);
                        }}
                        title={c.name}
                        aria-label={c.name}
                        style={{ backgroundColor: c.hex }}
                        className="h-10 rounded-lg flex items-center justify-center text-white shadow-sm ring-offset-2 dark:ring-offset-[#1E2228] transition-transform active:scale-95 focus-visible:outline-none focus-visible:ring-2"
                      >
                        {selected && <Check className="w-4 h-4" strokeWidth={2.5} />}
                      </button>
                    );
                  })}
                </div>

                {/* Custom Color Picker */}
                <div className="pt-3 border-t border-[#E5E7EB] dark:border-[#2C313A] flex items-center justify-between gap-3">
                  <label
                    htmlFor="custom-accent-picker"
                    className="text-sm font-medium text-[#212427] dark:text-[#F1F3F5]"
                  >
                    Custom color
                  </label>
                  <div className="flex items-center gap-2.5">
                    <span className="calc-numerals text-xs text-[#5F6368] dark:text-[#9CA3AF] uppercase">
                      {settings.accentColor}
                    </span>
                    <input
                      id="custom-accent-picker"
                      type="color"
                      value={settings.accentColor}
                      onChange={(e) =>
                        onUpdate({ ...settings, accentColor: e.target.value })
                      }
                      className="w-9 h-9 rounded-md border border-[#D8DCE0] dark:border-[#343942] bg-transparent cursor-pointer p-0.5"
                    />
                  </div>
                </div>
              </div>
            </>
          )}

          {/* Change Font (27 viral & popular styles) */}
          {activeDialog === 'font' && (
            <div className="flex flex-col max-h-[80vh]">
              <div className="px-5 py-4 border-b border-[#E5E7EB] dark:border-[#2C313A] flex items-center justify-between shrink-0">
                <div>
                  <h2 className="text-base font-semibold text-[#212427] dark:text-[#F1F3F5]">
                    Change font
                  </h2>
                  <p className="text-xs text-[#7A7E85] dark:text-[#9CA3AF]">
                    {FONT_OPTIONS.length} font styles available
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveDialog(null)}
                  className="p-1 text-[#5F6368] dark:text-[#9CA3AF]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="overflow-y-auto divide-y divide-[#ECEEF1] dark:divide-[#2C313A]">
                {FONT_OPTIONS.map((opt) => {
                  const selected = settings.fontChoice === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        onUpdate({ ...settings, fontChoice: opt.id });
                        setActiveDialog(null);
                      }}
                      className={`w-full px-5 py-3 flex items-center justify-between gap-3 text-left hover:bg-black/[0.03] dark:hover:bg-white/[0.04] ${
                        selected ? 'bg-[var(--calc-accent)]/8' : ''
                      }`}
                    >
                      <div className="min-w-0">
                        <div
                          className={`calc-font-${opt.id} text-[16px] text-[#212427] dark:text-[#F1F3F5] truncate`}
                        >
                          {opt.label}
                        </div>
                        <div className="text-[11px] text-[#7A7E85] dark:text-[#9CA3AF] mt-0.5 flex items-center gap-2">
                          <span>{opt.category}</span>
                          <span aria-hidden="true">·</span>
                          <span className={`calc-font-${opt.id} calc-numerals`}>
                            12,345.67
                          </span>
                        </div>
                      </div>
                      {selected && (
                        <Check
                          className="w-4 h-4 text-[var(--calc-accent)] shrink-0"
                          strokeWidth={2.5}
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Change App Name */}
          {activeDialog === 'appName' && (
            <div className="p-5 space-y-4">
              <h2 className="text-base font-semibold text-[#212427] dark:text-[#F1F3F5]">
                Change app name
              </h2>
              <input
                type="text"
                value={tempAppName}
                onChange={(e) => setTempAppName(e.target.value)}
                maxLength={32}
                placeholder="Abc Calculator"
                className="w-full px-3 py-2.5 rounded-lg border border-[#D8DCE0] dark:border-[#343942] bg-[#F8F9FA] dark:bg-[#14171C] text-[#212427] dark:text-[#F1F3F5] focus:outline-none focus:ring-2 focus:ring-[var(--calc-accent)]"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setActiveDialog(null)}
                  className="px-4 py-2 text-sm text-[#5F6368] dark:text-[#9CA3AF] rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const cleaned = tempAppName.trim() || 'Abc Calculator';
                    onUpdate({ ...settings, appName: cleaned });
                    setActiveDialog(null);
                    onToast(`App name updated to "${cleaned}"`);
                  }}
                  className="px-4 py-2 text-sm font-medium text-white bg-[var(--calc-accent)] rounded-lg"
                >
                  Save
                </button>
              </div>
            </div>
          )}

          {/* Manage Task Bar Buttons */}
          {activeDialog === 'taskbar' && (
            <div className="divide-y divide-[#ECEEF1] dark:divide-[#2C313A]">
              <div className="px-5 py-4 flex items-center justify-between">
                <span className="font-semibold text-[#212427] dark:text-[#F1F3F5]">
                  Manage task bar buttons
                </span>
                <button
                  type="button"
                  onClick={() => setActiveDialog(null)}
                  className="text-sm font-medium text-[var(--calc-accent)]"
                >
                  Done
                </button>
              </div>
              {TOOLBAR_LABELS.map((item) => {
                const enabled = settings.visibleToolbarButtons.includes(
                  item.key
                );
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => toggleToolbarButton(item.key)}
                    className="w-full px-5 py-3.5 flex items-center justify-between text-left text-[15px] text-[#212427] dark:text-[#F1F3F5] hover:bg-black/[0.03] dark:hover:bg-white/[0.04]"
                  >
                    <span>{item.label}</span>
                    <span
                      className={`w-5 h-5 rounded flex items-center justify-center border ${
                        enabled
                          ? 'bg-[var(--calc-accent)] border-[var(--calc-accent)] text-white'
                          : 'border-[#C5C8CE] dark:border-[#4B5563]'
                      }`}
                    >
                      {enabled && <Check className="w-3.5 h-3.5" strokeWidth={3} />}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Comma Button Position */}
          {activeDialog === 'commaPosition' && (
            <div className="divide-y divide-[#ECEEF1] dark:divide-[#2C313A]">
              <div className="px-5 py-4 font-semibold text-[#212427] dark:text-[#F1F3F5]">
                Comma button position
              </div>
              {(
                [
                  { id: 'dot', label: 'Dot ( . ) — Standard decimal key' },
                  { id: 'comma', label: 'Comma ( , ) — Decimal comma key' },
                ] as { id: CommaPosition; label: string }[]
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    onUpdate({ ...settings, commaPosition: opt.id });
                    setActiveDialog(null);
                  }}
                  className="w-full px-5 py-3.5 flex items-center justify-between text-left text-[15px] text-[#212427] dark:text-[#F1F3F5] hover:bg-black/[0.03] dark:hover:bg-white/[0.04]"
                >
                  <span>{opt.label}</span>
                  {settings.commaPosition === opt.id && (
                    <Check
                      className="w-4 h-4 text-[var(--calc-accent)]"
                      strokeWidth={2.5}
                    />
                  )}
                </button>
              ))}
            </div>
          )}

          {/* Auto Night Mode Schedule */}
          {activeDialog === 'autoNightTime' && (
            <div className="p-5 space-y-4">
              <h2 className="text-base font-semibold text-[#212427] dark:text-[#F1F3F5]">
                Auto night mode schedule
              </h2>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-[#5F6368] dark:text-[#9CA3AF]">
                    Start time
                  </label>
                  <input
                    type="time"
                    value={settings.autoNightStart}
                    onChange={(e) =>
                      onUpdate({ ...settings, autoNightStart: e.target.value })
                    }
                    className="mt-1 w-full px-3 py-2 rounded-lg border border-[#D8DCE0] dark:border-[#343942] bg-[#F8F9FA] dark:bg-[#14171C] text-[#212427] dark:text-[#F1F3F5]"
                  />
                </div>
                <div>
                  <label className="text-xs text-[#5F6368] dark:text-[#9CA3AF]">
                    End time
                  </label>
                  <input
                    type="time"
                    value={settings.autoNightEnd}
                    onChange={(e) =>
                      onUpdate({ ...settings, autoNightEnd: e.target.value })
                    }
                    className="mt-1 w-full px-3 py-2 rounded-lg border border-[#D8DCE0] dark:border-[#343942] bg-[#F8F9FA] dark:bg-[#14171C] text-[#212427] dark:text-[#F1F3F5]"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onUpdate({ ...settings, autoNightMode: true });
                    setActiveDialog(null);
                  }}
                  className="px-4 py-2 text-sm font-medium text-white bg-[var(--calc-accent)] rounded-lg"
                >
                  Save schedule
                </button>
              </div>
            </div>
          )}

          {/* Numbers Size */}
          {activeDialog === 'numbersSize' && (
            <div className="divide-y divide-[#ECEEF1] dark:divide-[#2C313A]">
              <div className="px-5 py-4 font-semibold text-[#212427] dark:text-[#F1F3F5]">
                Change numbers size
              </div>
              {(
                [
                  { id: 'small', label: 'Small' },
                  { id: 'normal', label: 'Normal (Default)' },
                  { id: 'large', label: 'Large' },
                  { id: 'xlarge', label: 'Extra Large' },
                ] as { id: NumberSizeChoice; label: string }[]
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    onUpdate({ ...settings, numbersSize: opt.id });
                    setActiveDialog(null);
                  }}
                  className="w-full px-5 py-3.5 flex items-center justify-between text-left text-[15px] text-[#212427] dark:text-[#F1F3F5] hover:bg-black/[0.03] dark:hover:bg-white/[0.04]"
                >
                  <span>{opt.label}</span>
                  {settings.numbersSize === opt.id && (
                    <Check
                      className="w-4 h-4 text-[var(--calc-accent)]"
                      strokeWidth={2.5}
                    />
                  )}
                </button>
              ))}
            </div>
          )}

          {/* Change Numerals */}
          {activeDialog === 'numerals' && (
            <div className="divide-y divide-[#ECEEF1] dark:divide-[#2C313A]">
              <div className="px-5 py-4 font-semibold text-[#212427] dark:text-[#F1F3F5]">
                Change numerals
              </div>
              {(
                [
                  { id: 'western', label: 'Western (0 1 2 3 4 5 6 7 8 9)' },
                  { id: 'arabic', label: 'Eastern Arabic (٠ ١ ٢ ٣ ٤ ٥ ٦ ٧ ٨ ٩)' },
                  { id: 'bengali', label: 'Bengali (০ ১ ২ ৩ ৪ ৫ ৬ ৭ ৮ ৯)' },
                  { id: 'devanagari', label: 'Devanagari (० १ २ ३ ४ ५ ६ ७ ८ ९)' },
                ] as { id: NumeralScript; label: string }[]
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    onUpdate({ ...settings, numeralScript: opt.id });
                    setActiveDialog(null);
                  }}
                  className="w-full px-5 py-3.5 flex items-center justify-between text-left text-[15px] text-[#212427] dark:text-[#F1F3F5] hover:bg-black/[0.03] dark:hover:bg-white/[0.04]"
                >
                  <span>{opt.label}</span>
                  {settings.numeralScript === opt.id && (
                    <Check
                      className="w-4 h-4 text-[var(--calc-accent)]"
                      strokeWidth={2.5}
                    />
                  )}
                </button>
              ))}
            </div>
          )}

          {/* Number Format */}
          {activeDialog === 'numberFormat' && (
            <div className="divide-y divide-[#ECEEF1] dark:divide-[#2C313A]">
              <div className="px-5 py-4 font-semibold text-[#212427] dark:text-[#F1F3F5]">
                Number format
              </div>
              {(
                [
                  { id: 'us', label: '1,234,567.89' },
                  { id: 'eu', label: '1.234.567,89' },
                  { id: 'space', label: '1 234 567.89' },
                  { id: 'indian', label: '12,34,567.89' },
                  { id: 'none', label: '1234567.89 (No grouping)' },
                ] as { id: NumberFormatStyle; label: string }[]
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    onUpdate({ ...settings, numberFormat: opt.id });
                    setActiveDialog(null);
                  }}
                  className="w-full px-5 py-3.5 flex items-center justify-between text-left text-[15px] text-[#212427] dark:text-[#F1F3F5] hover:bg-black/[0.03] dark:hover:bg-white/[0.04]"
                >
                  <span className="calc-numerals">{opt.label}</span>
                  {settings.numberFormat === opt.id && (
                    <Check
                      className="w-4 h-4 text-[var(--calc-accent)]"
                      strokeWidth={2.5}
                    />
                  )}
                </button>
              ))}
            </div>
          )}

          {/* Decimal Places */}
          {activeDialog === 'decimalPlaces' && (
            <div className="divide-y divide-[#ECEEF1] dark:divide-[#2C313A]">
              <div className="px-5 py-4 font-semibold text-[#212427] dark:text-[#F1F3F5]">
                Decimal places
              </div>
              {(
                [
                  { id: 'auto', label: 'Auto (Up to 12 digits)' },
                  { id: 2, label: '2 decimal places' },
                  { id: 4, label: '4 decimal places' },
                  { id: 6, label: '6 decimal places' },
                  { id: 8, label: '8 decimal places' },
                  { id: 10, label: '10 decimal places' },
                ] as { id: DecimalSetting; label: string }[]
              ).map((opt) => (
                <button
                  key={String(opt.id)}
                  type="button"
                  onClick={() => {
                    onUpdate({ ...settings, decimalPlaces: opt.id });
                    setActiveDialog(null);
                  }}
                  className="w-full px-5 py-3.5 flex items-center justify-between text-left text-[15px] text-[#212427] dark:text-[#F1F3F5] hover:bg-black/[0.03] dark:hover:bg-white/[0.04]"
                >
                  <span>{opt.label}</span>
                  {settings.decimalPlaces === opt.id && (
                    <Check
                      className="w-4 h-4 text-[var(--calc-accent)]"
                      strokeWidth={2.5}
                    />
                  )}
                </button>
              ))}
            </div>
          )}

          {/* Operations Priority */}
          {activeDialog === 'operationsPriority' && (
            <div className="divide-y divide-[#ECEEF1] dark:divide-[#2C313A]">
              <div className="px-5 py-4 font-semibold text-[#212427] dark:text-[#F1F3F5]">
                Operations priority
              </div>
              {(
                [
                  {
                    id: 'pemdas',
                    label: 'Standard mathematical (PEMDAS)',
                    desc: '2 + 3 × 4 = 14',
                  },
                  {
                    id: 'sequential',
                    label: 'Left to right (Sequential)',
                    desc: '2 + 3 × 4 = 20',
                  },
                ] as { id: OperationsPriority; label: string; desc: string }[]
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    onUpdate({ ...settings, operationsPriority: opt.id });
                    setActiveDialog(null);
                  }}
                  className="w-full px-5 py-3.5 flex items-center justify-between text-left text-[#212427] dark:text-[#F1F3F5] hover:bg-black/[0.03] dark:hover:bg-white/[0.04]"
                >
                  <div>
                    <div className="text-[15px]">{opt.label}</div>
                    <div className="text-xs text-[#7A7E85] dark:text-[#9CA3AF]">
                      {opt.desc}
                    </div>
                  </div>
                  {settings.operationsPriority === opt.id && (
                    <Check
                      className="w-4 h-4 text-[var(--calc-accent)] shrink-0"
                      strokeWidth={2.5}
                    />
                  )}
                </button>
              ))}
            </div>
          )}

          {/* Set Currency Symbol */}
          {activeDialog === 'currency' && (
            <div className="p-5 space-y-4">
              <h2 className="text-base font-semibold text-[#212427] dark:text-[#F1F3F5]">
                Set currency symbol
              </h2>
              <div className="flex flex-wrap gap-2">
                {CURRENCY_OPTIONS.map((sym) => (
                  <button
                    key={sym || 'none'}
                    type="button"
                    onClick={() => setTempCurrency(sym)}
                    className={`px-3 py-1.5 rounded-lg text-sm border transition-colors ${
                      tempCurrency === sym
                        ? 'bg-[var(--calc-accent)] border-[var(--calc-accent)] text-white'
                        : 'border-[#D8DCE0] dark:border-[#343942] text-[#212427] dark:text-[#F1F3F5]'
                    }`}
                  >
                    {sym || 'None'}
                  </button>
                ))}
              </div>
              <input
                type="text"
                value={tempCurrency}
                onChange={(e) => setTempCurrency(e.target.value)}
                maxLength={6}
                placeholder="Custom symbol (e.g. $)"
                className="w-full px-3 py-2 rounded-lg border border-[#D8DCE0] dark:border-[#343942] bg-[#F8F9FA] dark:bg-[#14171C] text-[#212427] dark:text-[#F1F3F5]"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setActiveDialog(null)}
                  className="px-4 py-2 text-sm text-[#5F6368] dark:text-[#9CA3AF]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onUpdate({ ...settings, currencySymbol: tempCurrency });
                    setActiveDialog(null);
                  }}
                  className="px-4 py-2 text-sm font-medium text-white bg-[var(--calc-accent)] rounded-lg"
                >
                  Apply
                </button>
              </div>
            </div>
          )}

          {/* History Items Limit */}
          {activeDialog === 'historyLimit' && (
            <div className="divide-y divide-[#ECEEF1] dark:divide-[#2C313A]">
              <div className="px-5 py-4 font-semibold text-[#212427] dark:text-[#F1F3F5]">
                History items limit
              </div>
              {(
                [
                  { id: 'unlimited', label: 'Unlimited' },
                  { id: 50, label: '50 items' },
                  { id: 100, label: '100 items' },
                  { id: 250, label: '250 items' },
                  { id: 500, label: '500 items' },
                ] as { id: HistoryLimit; label: string }[]
              ).map((opt) => (
                <button
                  key={String(opt.id)}
                  type="button"
                  onClick={() => {
                    onUpdate({ ...settings, historyLimit: opt.id });
                    setActiveDialog(null);
                  }}
                  className="w-full px-5 py-3.5 flex items-center justify-between text-left text-[15px] text-[#212427] dark:text-[#F1F3F5] hover:bg-black/[0.03] dark:hover:bg-white/[0.04]"
                >
                  <span>{opt.label}</span>
                  {settings.historyLimit === opt.id && (
                    <Check
                      className="w-4 h-4 text-[var(--calc-accent)]"
                      strokeWidth={2.5}
                    />
                  )}
                </button>
              ))}
            </div>
          )}

          {/* History Date & Time Format */}
          {activeDialog === 'historyDateTime' && (
            <div className="p-5 space-y-4 max-h-[80vh] overflow-y-auto">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-[#212427] dark:text-[#F1F3F5]">
                  History date & time format
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveDialog(null)}
                  className="p-1 text-[#5F6368] dark:text-[#9CA3AF]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="px-3 py-2.5 rounded-lg bg-[#F8F9FA] dark:bg-[#14171C] border border-[#E5E7EB] dark:border-[#2C313A] text-xs text-[#5F6368] dark:text-[#9CA3AF]">
                Preview:{' '}
                <span className={`text-[#212427] dark:text-[#F1F3F5] font-medium ${italicClass}`}>
                  {formatHistoryTimestamp(
                    Date.now(),
                    settings.historyDateFormat,
                    settings.historyTimeFormat,
                    settings.numeralScript
                  )}
                </span>
              </div>

              <div className="space-y-1.5">
                <div className="text-xs font-semibold text-[#5F6368] dark:text-[#9CA3AF]">
                  Date format
                </div>
                <div className="divide-y divide-[#ECEEF1] dark:divide-[#2C313A] border border-[#E5E7EB] dark:border-[#2C313A] rounded-lg overflow-hidden">
                  {(
                    [
                      { id: 'long', label: '9 December 2026' },
                      { id: 'short', label: '09 Dec 2026' },
                      { id: 'dmy', label: '09/12/2026 (DD/MM/YYYY)' },
                      { id: 'mdy', label: '12/09/2026 (MM/DD/YYYY)' },
                      { id: 'iso', label: '2026-12-09 (YYYY-MM-DD)' },
                    ] as { id: HistoryDateFormat; label: string }[]
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        onUpdate({ ...settings, historyDateFormat: opt.id })
                      }
                      className="w-full px-3.5 py-2.5 flex items-center justify-between text-left text-sm text-[#212427] dark:text-[#F1F3F5] hover:bg-black/[0.03] dark:hover:bg-white/[0.04]"
                    >
                      <span>{opt.label}</span>
                      {settings.historyDateFormat === opt.id && (
                        <Check
                          className="w-4 h-4 text-[var(--calc-accent)]"
                          strokeWidth={2.5}
                        />
                      )}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="text-xs font-semibold text-[#5F6368] dark:text-[#9CA3AF]">
                  Time format
                </div>
                <div className="divide-y divide-[#ECEEF1] dark:divide-[#2C313A] border border-[#E5E7EB] dark:border-[#2C313A] rounded-lg overflow-hidden">
                  {(
                    [
                      { id: '12h', label: '12-hour (1:11 am)' },
                      { id: '24h', label: '24-hour (01:11)' },
                      { id: '12h-sec', label: '12-hour with seconds (1:11:05 am)' },
                      { id: '24h-sec', label: '24-hour with seconds (01:11:05)' },
                    ] as { id: HistoryTimeFormat; label: string }[]
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        onUpdate({ ...settings, historyTimeFormat: opt.id })
                      }
                      className="w-full px-3.5 py-2.5 flex items-center justify-between text-left text-sm text-[#212427] dark:text-[#F1F3F5] hover:bg-black/[0.03] dark:hover:bg-white/[0.04]"
                    >
                      <span>{opt.label}</span>
                      {settings.historyTimeFormat === opt.id && (
                        <Check
                          className="w-4 h-4 text-[var(--calc-accent)]"
                          strokeWidth={2.5}
                        />
                      )}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex justify-end pt-1">
                <button
                  type="button"
                  onClick={() => setActiveDialog(null)}
                  className="px-4 py-2 text-sm font-medium text-white bg-[var(--calc-accent)] rounded-lg"
                >
                  Done
                </button>
              </div>
            </div>
          )}

          {/* Feedback / Report Modal */}
          {activeDialog === 'feedback' && (
            <div className="p-5 space-y-4">
              <h2 className="text-base font-semibold text-[#212427] dark:text-[#F1F3F5]">
                {feedbackMode === 'suggestion'
                  ? 'Send suggestions'
                  : 'Report a problem'}
              </h2>
              <textarea
                rows={4}
                value={feedbackText}
                onChange={(e) => setFeedbackText(e.target.value)}
                placeholder={
                  feedbackMode === 'suggestion'
                    ? 'Describe a feature or improvement...'
                    : 'Describe what happened...'
                }
                className="w-full px-3 py-2 rounded-lg border border-[#D8DCE0] dark:border-[#343942] bg-[#F8F9FA] dark:bg-[#14171C] text-sm text-[#212427] dark:text-[#F1F3F5] focus:outline-none focus:ring-2 focus:ring-[var(--calc-accent)]"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setActiveDialog(null)}
                  className="px-4 py-2 text-sm text-[#5F6368] dark:text-[#9CA3AF]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFeedbackText('');
                    setActiveDialog(null);
                    onToast('Thank you for your feedback');
                  }}
                  className="px-4 py-2 text-sm font-medium text-white bg-[var(--calc-accent)] rounded-lg"
                >
                  Submit
                </button>
              </div>
            </div>
          )}

          {/* Privacy Policy Modal */}
          {activeDialog === 'privacy' && (
            <div className="p-5 space-y-3">
              <h2 className="text-base font-semibold text-[#212427] dark:text-[#F1F3F5]">
                Privacy policy
              </h2>
              <p className="text-sm text-[#5F6368] dark:text-[#9CA3AF] leading-relaxed">
                All calculations, protected history entries, and preferences are
                stored locally in your browser. No calculation data is sent to
                external servers or third-party trackers.
              </p>
              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setActiveDialog(null)}
                  className="px-4 py-2 text-sm font-medium text-white bg-[var(--calc-accent)] rounded-lg"
                >
                  Close
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  };

  const historyLimitText =
    settings.historyLimit === 'unlimited'
      ? 'Unlimited'
      : String(settings.historyLimit);

  return (
    <div className="flex flex-col h-full bg-[#FFFFFF] dark:bg-[#111317] relative">
      {/* Top App Bar */}
      <header className="h-14 shrink-0 px-3 sm:px-4 flex items-center justify-between border-b border-[#E5E7EB] dark:border-[#24282E] bg-[#FFFFFF] dark:bg-[#111317] z-20">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full text-[var(--calc-accent)] hover:bg-black/[0.04] dark:hover:bg-white/[0.06] transition-colors"
          >
            <ArrowLeft className="w-6 h-6" strokeWidth={2} />
          </button>
          <h1 className={`text-[21px] font-normal text-[#212427] dark:text-[#F1F3F5] truncate ${italicClass}`}>
            Settings
          </h1>
        </div>

        <div className="relative" ref={menuRef}>
          <button
            type="button"
            onClick={() => setMenuOpen((p) => !p)}
            aria-label="Settings options"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full text-[var(--calc-accent)] hover:bg-black/[0.04] dark:hover:bg-white/[0.06] transition-colors"
          >
            <MoreVertical className="w-5 h-5" strokeWidth={2} />
          </button>
          {menuOpen && (
            <div className="absolute right-0 top-1 w-48 bg-white dark:bg-[#1E2228] rounded-md shadow-xl border border-black/10 dark:border-white/10 py-1.5 z-40">
              <button
                type="button"
                onClick={() => {
                  onResetDefaults();
                  setMenuOpen(false);
                }}
                className={`w-full px-5 py-3 text-left text-[15px] text-[#212427] dark:text-[#F1F3F5] hover:bg-black/[0.04] dark:hover:bg-white/[0.06] ${italicClass}`}
              >
                Reset to defaults
              </button>
            </div>
          )}
        </div>
      </header>

      {/* Scrollable Settings List */}
      <div className="flex-1 overflow-y-auto">
        {/* Top General / Appearance Rows */}
        <button
          type="button"
          onClick={() => setActiveDialog('color')}
          className={rowClass}
        >
          <span className={labelClass}>Change color</span>
          <span
            className="w-9 h-9 rounded-sm shadow-inner border border-black/10 shrink-0"
            style={{ backgroundColor: settings.accentColor }}
          />
        </button>

        <div
          onClick={() =>
            onUpdate({ ...settings, roundedButtons: !settings.roundedButtons })
          }
          className={`${rowClass} cursor-pointer`}
        >
          <span className={labelClass}>Rounded buttons</span>
          <ToggleSwitch
            checked={settings.roundedButtons}
            onChange={(val) =>
              onUpdate({ ...settings, roundedButtons: val })
            }
            label="Rounded buttons"
          />
        </div>

        <button
          type="button"
          onClick={() => setActiveDialog('font')}
          className={rowClass}
        >
          <div>
            <div className={labelClass}>Change font</div>
            <div className={subLabelClass}>
              {FONT_OPTIONS.find((f) => f.id === settings.fontChoice)?.label ||
                'Plus Jakarta Sans (Italic)'}
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            setTempAppName(settings.appName);
            setActiveDialog('appName');
          }}
          className={rowClass}
        >
          <span className={labelClass}>Change app name</span>
        </button>

        <div
          onClick={() =>
            onUpdate({
              ...settings,
              showMemoryButtons: !settings.showMemoryButtons,
            })
          }
          className={`${rowClass} cursor-pointer`}
        >
          <span className={labelClass}>Show memory buttons</span>
          <ToggleSwitch
            checked={settings.showMemoryButtons}
            onChange={(val) =>
              onUpdate({ ...settings, showMemoryButtons: val })
            }
            label="Show memory buttons"
          />
        </div>

        <div
          onClick={() =>
            onUpdate({
              ...settings,
              enableDoubleZero: !settings.enableDoubleZero,
            })
          }
          className={`${rowClass} cursor-pointer`}
        >
          <span className={labelClass}>Enable double zero</span>
          <ToggleSwitch
            checked={settings.enableDoubleZero}
            onChange={(val) =>
              onUpdate({ ...settings, enableDoubleZero: val })
            }
            label="Enable double zero"
          />
        </div>

        <div
          onClick={() =>
            onUpdate({
              ...settings,
              enableTripleZero: !settings.enableTripleZero,
            })
          }
          className={`${rowClass} cursor-pointer`}
        >
          <span className={labelClass}>Enable triple zero</span>
          <ToggleSwitch
            checked={settings.enableTripleZero}
            onChange={(val) =>
              onUpdate({ ...settings, enableTripleZero: val })
            }
            label="Enable triple zero"
          />
        </div>

        <button
          type="button"
          onClick={() => setActiveDialog('taskbar')}
          className={rowClass}
        >
          <span className={labelClass}>Manage task bar buttons</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveDialog('commaPosition')}
          className={rowClass}
        >
          <span className={labelClass}>Comma button position</span>
        </button>

        <div
          onClick={() => setActiveDialog('autoNightTime')}
          className={`${rowClass} cursor-pointer`}
        >
          <div>
            <div className={labelClass}>Set auto night mode time</div>
            {settings.autoNightMode && (
              <div className={subLabelClass}>
                {settings.autoNightStart} – {settings.autoNightEnd}
              </div>
            )}
          </div>
          <ToggleSwitch
            checked={settings.autoNightMode}
            onChange={(val) =>
              onUpdate({ ...settings, autoNightMode: val })
            }
            label="Set auto night mode time"
          />
        </div>

        <div
          onClick={() =>
            onUpdate({
              ...settings,
              enableFullScreen: !settings.enableFullScreen,
            })
          }
          className={`${rowClass} cursor-pointer`}
        >
          <span className={labelClass}>Enable full screen</span>
          <ToggleSwitch
            checked={settings.enableFullScreen}
            onChange={(val) =>
              onUpdate({ ...settings, enableFullScreen: val })
            }
            label="Enable full screen"
          />
        </div>

        <div
          onClick={() =>
            onUpdate({ ...settings, keepScreenOn: !settings.keepScreenOn })
          }
          className={`${rowClass} cursor-pointer`}
        >
          <span className={labelClass}>Keep screen on</span>
          <ToggleSwitch
            checked={settings.keepScreenOn}
            onChange={(val) =>
              onUpdate({ ...settings, keepScreenOn: val })
            }
            label="Keep screen on"
          />
        </div>

        <div
          onClick={() =>
            onUpdate({
              ...settings,
              embedScientificButtons: !settings.embedScientificButtons,
            })
          }
          className={`${rowClass} cursor-pointer`}
        >
          <span className={labelClass}>Embed scientific buttons</span>
          <ToggleSwitch
            checked={settings.embedScientificButtons}
            onChange={(val) =>
              onUpdate({ ...settings, embedScientificButtons: val })
            }
            label="Embed scientific buttons"
          />
        </div>

        {/* Haptic feedback Section */}
        <div className={sectionHeaderClass}>Haptic feedback</div>

        <div
          onClick={() =>
            onUpdate({
              ...settings,
              soundOnKeyPress: !settings.soundOnKeyPress,
            })
          }
          className={`${rowClass} cursor-pointer`}
        >
          <span className={labelClass}>Sound on key press</span>
          <ToggleSwitch
            checked={settings.soundOnKeyPress}
            onChange={(val) =>
              onUpdate({ ...settings, soundOnKeyPress: val })
            }
            label="Sound on key press"
          />
        </div>

        <div
          onClick={() =>
            onUpdate({
              ...settings,
              vibrateOnKeyPress: !settings.vibrateOnKeyPress,
            })
          }
          className={`${rowClass} cursor-pointer`}
        >
          <span className={labelClass}>Vibrate on key press</span>
          <ToggleSwitch
            checked={settings.vibrateOnKeyPress}
            onChange={(val) =>
              onUpdate({ ...settings, vibrateOnKeyPress: val })
            }
            label="Vibrate on key press"
          />
        </div>

        {/* Numbers Section */}
        <div className={sectionHeaderClass}>Numbers</div>

        <button
          type="button"
          onClick={() => setActiveDialog('numbersSize')}
          className={rowClass}
        >
          <span className={labelClass}>Change numbers size</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveDialog('numerals')}
          className={rowClass}
        >
          <span className={labelClass}>Change numerals</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveDialog('numberFormat')}
          className={rowClass}
        >
          <span className={labelClass}>Number format</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveDialog('decimalPlaces')}
          className={rowClass}
        >
          <span className={labelClass}>Decimal places</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveDialog('operationsPriority')}
          className={rowClass}
        >
          <span className={labelClass}>Operations priority</span>
        </button>

        {/* Other Section */}
        <div className={sectionHeaderClass}>Other</div>

        <button
          type="button"
          onClick={() => {
            setTempCurrency(settings.currencySymbol);
            setActiveDialog('currency');
          }}
          className={rowClass}
        >
          <span className={labelClass}>Set currency symbol</span>
          {settings.currencySymbol && (
            <span className="text-sm font-medium text-[var(--calc-accent)]">
              {settings.currencySymbol}
            </span>
          )}
        </button>

        <div
          onClick={() =>
            onUpdate({
              ...settings,
              useScientificNotation: !settings.useScientificNotation,
            })
          }
          className={`${rowClass} cursor-pointer`}
        >
          <span className={labelClass}>Use scientific notation</span>
          <ToggleSwitch
            checked={settings.useScientificNotation}
            onChange={(val) =>
              onUpdate({ ...settings, useScientificNotation: val })
            }
            label="Use scientific notation"
          />
        </div>

        <div
          onClick={() =>
            onUpdate({
              ...settings,
              repeatCalculation: !settings.repeatCalculation,
            })
          }
          className={`${rowClass} cursor-pointer`}
        >
          <div>
            <div className={labelClass}>Repeat calculation</div>
            <div className={subLabelClass}>
              When equal is pressed more than once
            </div>
          </div>
          <ToggleSwitch
            checked={settings.repeatCalculation}
            onChange={(val) =>
              onUpdate({ ...settings, repeatCalculation: val })
            }
            label="Repeat calculation"
          />
        </div>

        <div
          onClick={() =>
            onUpdate({
              ...settings,
              rememberLastCalculation: !settings.rememberLastCalculation,
            })
          }
          className={`${rowClass} cursor-pointer`}
        >
          <span className={labelClass}>Remember last calculation</span>
          <ToggleSwitch
            checked={settings.rememberLastCalculation}
            onChange={(val) =>
              onUpdate({ ...settings, rememberLastCalculation: val })
            }
            label="Remember last calculation"
          />
        </div>

        <button
          type="button"
          onClick={() => setActiveDialog('historyLimit')}
          className={rowClass}
        >
          <div>
            <div className={labelClass}>
              history items limit : {historyLimitText}
            </div>
            <div className={subLabelClass}>
              the minimum items number imply top loading speed
            </div>
          </div>
        </button>

        <div className="w-full px-4 py-3.5 bg-white dark:bg-[#111317] border-b border-[#E5E7EB] dark:border-[#24282E] space-y-2.5">
          <div className="flex items-center justify-between gap-3">
            <span className={labelClass}>History font size</span>
            <span className="calc-numerals text-xs font-semibold text-[var(--calc-accent)]">
              {settings.historyFontSize}px
            </span>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-[11px] text-[#7A7E85] dark:text-[#9CA3AF] select-none">
              A
            </span>
            <input
              type="range"
              min={12}
              max={32}
              step={1}
              value={settings.historyFontSize}
              aria-label="History font size"
              onChange={(e) =>
                onUpdate({
                  ...settings,
                  historyFontSize: Number(e.target.value),
                })
              }
              style={{
                background: `linear-gradient(to right, var(--calc-accent) ${
                  ((settings.historyFontSize - 12) / (32 - 12)) * 100
                }%, #D1D5DB ${
                  ((settings.historyFontSize - 12) / (32 - 12)) * 100
                }%)`,
              }}
              className="calc-slider flex-1"
            />
            <span className="text-[16px] font-medium text-[#7A7E85] dark:text-[#9CA3AF] select-none">
              A
            </span>
          </div>
          <div
            style={{ fontSize: `${settings.historyFontSize}px` }}
            className={`calc-numerals calc-font-${settings.fontChoice} text-right leading-tight text-[#212427] dark:text-[#F1F3F5] pt-0.5 truncate`}
          >
            1,250<span className="text-[var(--calc-accent)]">+</span>350{' '}
            <span className="text-[var(--calc-accent)]">= 1,600</span>
          </div>
        </div>

        <div
          onClick={() =>
            onUpdate({
              ...settings,
              showHistoryTimestamp: !settings.showHistoryTimestamp,
            })
          }
          className={`${rowClass} cursor-pointer`}
        >
          <div>
            <div className={labelClass}>Show history date & time</div>
            <div className={subLabelClass}>
              {settings.showHistoryTimestamp ? 'On' : 'Off'}
            </div>
          </div>
          <ToggleSwitch
            checked={settings.showHistoryTimestamp}
            onChange={(val) =>
              onUpdate({ ...settings, showHistoryTimestamp: val })
            }
            label="Show history date & time"
          />
        </div>

        <button
          type="button"
          onClick={() => setActiveDialog('historyDateTime')}
          className={rowClass}
        >
          <div>
            <div className={labelClass}>History time & date format</div>
            <div className={subLabelClass}>
              {formatHistoryTimestamp(
                Date.now(),
                settings.historyDateFormat,
                settings.historyTimeFormat,
                settings.numeralScript
              )}
            </div>
          </div>
        </button>

        {/* About Section */}
        <div className={sectionHeaderClass}>About</div>

        <PWAInstallButton
          variant="settings-row"
          rowClass={rowClass}
          labelClass={labelClass}
          subLabelClass={subLabelClass}
        />

        <button type="button" onClick={onShareApp} className={rowClass}>
          <span className={labelClass}>Share App</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setFeedbackMode('suggestion');
            setActiveDialog('feedback');
          }}
          className={rowClass}
        >
          <span className={labelClass}>Send suggestions</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setFeedbackMode('problem');
            setActiveDialog('feedback');
          }}
          className={rowClass}
        >
          <span className={labelClass}>Report a problem</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveDialog('privacy')}
          className={rowClass}
        >
          <span className={labelClass}>Privacy policy</span>
        </button>
      </div>

      {renderDialog()}
    </div>
  );
};
