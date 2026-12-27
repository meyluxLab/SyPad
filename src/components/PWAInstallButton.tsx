import React, { useState } from 'react';
import { MonitorDown, MoreVertical, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

/**
 * In-app desktop/PWA install button mounted in the top header.
 * - Triggers native browser install dialog directly when `beforeinstallprompt` is ready.
 * - Falls back to a clear Chrome / Edge / iOS guide modal if the browser suppresses
 *   the automatic prompt (e.g., on preview URLs or when already dismissed).
 * - Hides automatically once running inside the installed standalone window.
 */
export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [guideOpen, setGuideOpen] = useState(false);

  if (isInstalled) return null;

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setGuideOpen(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => void handleClick()}
        data-testid="pwa-install-btn"
        title="نصب SyPad روی دسکتاپ ویندوز"
        className="h-9 px-3 rounded-lg border border-sky-200 dark:border-sky-800 bg-sky-50 dark:bg-sky-950/60 text-sky-900 dark:text-sky-200 hover:bg-sky-100 dark:hover:bg-sky-900/70 text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
      >
        <MonitorDown className="w-3.5 h-3.5 shrink-0" />
        <span className="hidden sm:inline">{isInstallable ? 'نصب روی ویندوز' : 'نصب برنامه'}</span>
      </button>

      {guideOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-xs p-4"
          onClick={() => setGuideOpen(false)}
        >
          <div
            data-testid="pwa-install-guide"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-5 shadow-2xl space-y-4 text-right text-slate-800 dark:text-slate-100"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <MonitorDown className="w-5 h-5 text-sky-700 dark:text-sky-400" />
                <h3 className="text-sm font-bold">نصب SyPad به‌صورت نرم‌افزار مستقل روی دسکتاپ</h3>
              </div>
              <button
                type="button"
                onClick={() => setGuideOpen(false)}
                aria-label="بستن راهنما"
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isIOS ? (
              <ol className="space-y-2 text-xs leading-relaxed list-decimal pr-4 text-slate-600 dark:text-slate-300">
                <li>دکمه <strong>Share</strong> را در نوار پایین مرورگر Safari بزنید.</li>
                <li>گزینه <strong>Add to Home Screen</strong> را انتخاب و تأیید کنید.</li>
              </ol>
            ) : (
              <div className="space-y-3 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-1.5">
                  <div className="font-bold text-slate-900 dark:text-white flex items-center gap-1">
                    <span>در مرورگر Google Chrome (مرورگر فعلی شما):</span>
                  </div>
                  <p>
                    ۱. روی سه‌نقطه بالا سمت راست (<MoreVertical className="w-3.5 h-3.5 inline" />) بزنید.
                    <br />
                    ۲. روی گزینه <strong>Cast, save, and share</strong> بروید.
                    <br />
                    ۳. یکی از این دو گزینه را بزنید: <strong>Install page as app…</strong> یا{' '}
                    <strong>Create shortcut…</strong> (و تیک <strong>Open as window</strong> را بزنید).
                  </p>
                </div>

                <div className="p-3 rounded-xl bg-sky-50/70 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-800/60 space-y-1.5">
                  <div className="font-bold text-sky-950 dark:text-sky-200">در مرورگر Microsoft Edge:</div>
                  <p>
                    منوی سه‌نقطه (⋯) ← <strong>Apps</strong> ← <strong>Install this site as an app</strong> را بزنید.
                  </p>
                </div>

                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  نکته: پس از نصب، آیکون <strong>SyPad</strong> روی دسکتاپ و نوار پایین ویندوز قرار می‌گیرد و بدون نوار مرورگر مثل برنامه بومی باز می‌شود.
                </p>
              </div>
            )}

            <button
              type="button"
              onClick={() => setGuideOpen(false)}
              className="w-full h-9 rounded-lg bg-sky-700 hover:bg-sky-800 text-white text-xs font-semibold"
            >
              متوجه شدم
            </button>
          </div>
        </div>
      )}
    </>
  );
};
