import React, { useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Download,
  MoreVertical,
  Share,
  Smartphone,
} from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const InstallOnPhonePanel: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, isAndroid, install } = usePWAInstall();
  const [showInstructions, setShowInstructions] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);

  const shareUrl = useMemo(() => {
    if (typeof window === 'undefined') return '';
    return window.location.href.split('#')[0];
  }, []);

  const handleInstallClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (!accepted) {
        setShowInstructions(true);
      }
      return;
    }
    setShowInstructions((open) => !open);
  };

  const handleCopyLink = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedUrl(true);
      window.setTimeout(() => setCopiedUrl(false), 2200);
    } catch {
      setCopiedUrl(false);
    }
  };

  return (
    <section aria-label="Install on Phone" className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1 max-w-2xl">
          <h3 className="font-display text-base font-semibold text-slate-900">
            Install on Phone
          </h3>
          <p className="text-sm text-slate-600">
            Add PoolFlow directly to your Android or iPhone home screen for full-screen access and offline support—no app store download needed.
          </p>
        </div>

        {isInstalled ? (
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-teal-700 whitespace-nowrap shrink-0 min-h-[44px]">
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Installed on this device</span>
          </div>
        ) : (
          <button
            type="button"
            onClick={handleInstallClick}
            className="min-h-[44px] px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 active:scale-[0.98]"
          >
            {isInstallable ? (
              <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
            ) : (
              <Smartphone className="w-4 h-4 shrink-0" aria-hidden="true" />
            )}
            <span>
              {isInstallable
                ? 'Install on Phone'
                : showInstructions
                ? 'Hide Install Steps'
                : 'Install on Phone'}
            </span>
          </button>
        )}
      </div>

      {!isInstalled && showInstructions && (
        <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Android Chrome Steps */}
            <div
              className={`rounded-xl border p-4 bg-white space-y-2 ${
                isAndroid ? 'border-sky-300' : 'border-slate-200'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <h4 className="font-display text-sm font-semibold text-slate-900">
                  Android (Chrome)
                </h4>
                {isAndroid && (
                  <span className="text-[11px] font-medium text-sky-700">
                    Your device
                  </span>
                )}
              </div>
              <ol className="space-y-1.5 text-xs leading-relaxed text-slate-600 list-decimal pl-4">
                <li>Open this link in Google Chrome on your Android phone.</li>
                <li>
                  Tap the menu button (
                  <MoreVertical className="inline w-3.5 h-3.5 text-slate-700 -mt-0.5" aria-hidden="true" />
                  ) in the top-right corner.
                </li>
                <li>
                  Tap <strong className="font-semibold text-slate-900">Install app</strong> or{' '}
                  <strong className="font-semibold text-slate-900">Add to Home screen</strong>.
                </li>
                <li>Confirm to launch PoolFlow full-screen like a native app.</li>
              </ol>
            </div>

            {/* iPhone / iPad Safari Steps */}
            <div
              className={`rounded-xl border p-4 bg-white space-y-2 ${
                isIOS ? 'border-sky-300' : 'border-slate-200'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <h4 className="font-display text-sm font-semibold text-slate-900">
                  iPhone / iPad (Safari)
                </h4>
                {isIOS && (
                  <span className="text-[11px] font-medium text-sky-700">
                    Your device
                  </span>
                )}
              </div>
              <ol className="space-y-1.5 text-xs leading-relaxed text-slate-600 list-decimal pl-4">
                <li>Open this link in Safari on your iPhone or iPad.</li>
                <li>
                  Tap the <strong className="font-semibold text-slate-900">Share</strong> button (
                  <Share className="inline w-3.5 h-3.5 text-slate-700 -mt-0.5" aria-hidden="true" />
                  ) in the toolbar.
                </li>
                <li>
                  Scroll down and tap{' '}
                  <strong className="font-semibold text-slate-900">Add to Home Screen</strong>.
                </li>
                <li>Tap <strong className="font-semibold text-slate-900">Add</strong> to place the icon on your screen.</li>
              </ol>
            </div>
          </div>

          {/* Copy Link to send to phone */}
          {shareUrl && (
            <div className="flex flex-col sm:flex-row sm:items-center gap-2 pt-1">
              <div className="flex-1 min-w-0 truncate rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-mono text-slate-600">
                {shareUrl}
              </div>
              <button
                type="button"
                onClick={handleCopyLink}
                className="min-h-[42px] px-4 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800 inline-flex items-center justify-center gap-1.5 shrink-0 whitespace-nowrap"
              >
                {copiedUrl ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-teal-600" aria-hidden="true" />
                    <span>Link Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Copy Link for Phone</span>
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
};
