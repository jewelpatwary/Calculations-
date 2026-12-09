import React, { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'floating' | 'settings-row';
  rowClass?: string;
  labelClass?: string;
  subLabelClass?: string;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'floating',
  rowClass = '',
  labelClass = '',
  subLabelClass = '',
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [dismissed, setDismissed] = useState(false);
  const [guideMode, setGuideMode] = useState<'ios' | 'browser' | null>(null);

  if (isInstalled) {
    return null;
  }

  const handleInstallClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    if (isIOS) {
      setGuideMode('ios');
      return;
    }
    setGuideMode('browser');
  };

  const renderGuideModal = () => {
    if (!guideMode) return null;
    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        onClick={() => setGuideMode(null)}
      >
        <div
          className="w-full max-w-sm rounded-xl bg-white dark:bg-[#1E2228] p-6 shadow-2xl border border-black/5 dark:border-white/10"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center gap-2.5 text-[#212427] dark:text-[#F1F3F5]">
            <Smartphone className="w-5 h-5 text-[var(--calc-accent)]" />
            <h3 className="text-[17px] font-semibold">
              {guideMode === 'ios'
                ? 'Install on iPhone / iPad'
                : 'Install as Android App'}
            </h3>
          </div>
          {guideMode === 'ios' ? (
            <ol className="mt-3 space-y-2 text-sm text-[#5F6368] dark:text-[#9CA3AF] list-decimal list-inside">
              <li>
                Tap the <strong>Share</strong> button in Safari&apos;s toolbar.
              </li>
              <li>
                Scroll down and tap <strong>Add to Home Screen</strong>.
              </li>
            </ol>
          ) : (
            <ol className="mt-3 space-y-2 text-sm text-[#5F6368] dark:text-[#9CA3AF] list-decimal list-inside">
              <li>
                Open the published app link directly in{' '}
                <strong>Google Chrome</strong> on Android (not inside an
                embedded preview frame).
              </li>
              <li>
                Tap the Chrome menu (<strong>⋮</strong>) and choose{' '}
                <strong>Install app</strong> or{' '}
                <strong>Add to Home screen</strong>.
              </li>
            </ol>
          )}
          <button
            type="button"
            onClick={() => setGuideMode(null)}
            className="mt-5 w-full rounded-lg bg-[var(--calc-accent)] py-2.5 text-sm font-medium text-white hover:brightness-95 transition"
          >
            Got it
          </button>
        </div>
      </div>
    );
  };

  if (variant === 'settings-row') {
    return (
      <>
        <button type="button" onClick={handleInstallClick} className={rowClass}>
          <div>
            <div className={labelClass}>Install app on device</div>
            <div className={subLabelClass}>
              {isInstallable
                ? 'Ready to install as standalone app'
                : isIOS
                ? 'Add to Home Screen via Safari'
                : 'Run offline as an Android / desktop app'}
            </div>
          </div>
          <Download
            className="w-5 h-5 text-[var(--calc-accent)] shrink-0"
            strokeWidth={1.85}
          />
        </button>
        {renderGuideModal()}
      </>
    );
  }

  // Floating variant: only show automatically when the browser prompt is ready or on iOS if not dismissed
  if (dismissed || (!isInstallable && !isIOS)) {
    return null;
  }

  return (
    <>
      <div className="absolute top-3 left-4 z-20 flex items-center gap-1">
        <button
          type="button"
          onClick={handleInstallClick}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--calc-accent)] px-3 py-1.5 text-xs font-medium text-white shadow-sm hover:brightness-95 active:scale-[0.98] transition"
        >
          <Download className="w-3.5 h-3.5" strokeWidth={2} />
          Install App
        </button>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="Dismiss install prompt"
          className="min-h-[28px] min-w-[28px] flex items-center justify-center rounded-lg bg-black/[0.06] dark:bg-white/[0.1] text-[#5F6368] dark:text-[#D1D5DB] hover:bg-black/[0.1] dark:hover:bg-white/[0.16] transition"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
      {renderGuideModal()}
    </>
  );
};
