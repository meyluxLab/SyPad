import React from 'react';
import { FilePlus2, FileUp, History, Moon, Sun } from 'lucide-react';
import { SyPadLogo } from './SyPadLogo';
import { ObsStartBar } from './ObsStartBar';
import { toPersianDigits } from '../lib/sypadCore';
import type { ObsStudioController } from '../hooks/useObsStudio';

interface StartScreenProps {
  obs: ObsStudioController;
  isDark: boolean;
  onToggleDark: () => void;
  hasPreviousSession: boolean;
  previousSessionTitle?: string;
  previousSessionPages?: number;
  onOpenPdf: () => void;
  onContinuePrevious: () => void;
  onNewBlankSheet: () => void;
}

/**
 * Clean, studio-grade entry screen shown on startup and whenever all tabs are closed.
 * Presents the 3 requested entry actions directly with zero clutter.
 */
export const StartScreen: React.FC<StartScreenProps> = ({
  obs,
  isDark,
  onToggleDark,
  hasPreviousSession,
  previousSessionTitle,
  previousSessionPages,
  onOpenPdf,
  onContinuePrevious,
  onNewBlankSheet,
}) => {
  return (
    <div
      data-testid="start-screen"
      className="h-full w-full flex flex-col bg-[#EEF2F6] dark:bg-[#0B1120] text-slate-900 dark:text-slate-100 transition-colors"
    >
      {/* Minimal Header */}
      <header className="h-16 px-6 flex items-center justify-between shrink-0">
        <SyPadLogo />
        <button
          type="button"
          onClick={onToggleDark}
          data-testid="start-theme-toggle"
          aria-label={isDark ? 'تغییر به تم روشن' : 'تغییر به تم تیره'}
          title={isDark ? 'تم روشن' : 'تم تیره'}
          className="h-9 w-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-amber-300 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center justify-center transition-colors shadow-2xs"
        >
          {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>
      </header>

      {/* Focused Center Stage */}
      <main className="flex-1 flex flex-col items-center justify-center px-6 py-4 overflow-y-auto ui-scroll">
        <div className="w-full max-w-3xl space-y-6 text-center">
          <div className="space-y-3">
            <h1 className="flex flex-wrap items-baseline justify-center gap-x-2.5 gap-y-1 text-2xl sm:text-4xl font-black tracking-tight text-slate-900 dark:text-white leading-tight">
              <span className="bg-gradient-to-l from-slate-900 via-slate-800 to-sky-900 dark:from-white dark:via-slate-100 dark:to-sky-200 bg-clip-text text-transparent">
                خوش آمدید به استودیو تدریس
              </span>
              <span
                dir="ltr"
                data-testid="start-hero-sypad"
                className="font-sypad inline-flex items-baseline gap-0 text-[1.28em] leading-none drop-shadow-2xs pr-2"
              >
                <span className="text-slate-950 dark:text-white">Sy</span>
                <span className="sypad-pad-gradient bg-gradient-to-l from-sky-600 via-sky-500 to-indigo-600 dark:from-sky-400 dark:to-indigo-400 bg-clip-text text-transparent">
                  Pad
                </span>
              </span>
            </h1>
            <div className="mx-auto h-1 w-24 rounded-full bg-gradient-to-l from-sky-600 via-sky-400 to-indigo-600 opacity-85" />
            <p className="text-sm font-medium text-slate-600 dark:text-slate-300 max-w-md mx-auto leading-relaxed">
              برای شروع کلاس، یکی از سه گزینه زیر را انتخاب کنید
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-right">
            {/* 1. Open PDF */}
            <button
              type="button"
              onClick={onOpenPdf}
              data-testid="start-open-pdf"
              className="group p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-sky-500 dark:hover:border-sky-500 hover:shadow-lg transition-all flex flex-col items-start gap-4 text-right focus:outline-none focus:ring-2 focus:ring-sky-500/40"
            >
              <span className="w-12 h-12 rounded-xl bg-sky-700 dark:bg-sky-600 text-white flex items-center justify-center shadow-sm transition-transform group-hover:scale-105">
                <FileUp className="w-6 h-6" />
              </span>
              <div className="space-y-1.5">
                <div className="text-base font-bold text-slate-900 dark:text-white">
                  باز کردن فایل PDF
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  انتخاب جزوه یا کتاب درسی از کامپیوتر برای تدریس و حاشیه‌نویسی
                </p>
              </div>
            </button>

            {/* 2. Continue Previous Session */}
            <button
              type="button"
              onClick={onContinuePrevious}
              data-testid="start-continue-prev"
              className="group p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-emerald-500 dark:hover:border-emerald-500 hover:shadow-lg transition-all flex flex-col items-start gap-4 text-right focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
            >
              <span className="w-12 h-12 rounded-xl bg-emerald-600 dark:bg-emerald-500 text-white flex items-center justify-center shadow-sm transition-transform group-hover:scale-105">
                <History className="w-6 h-6" />
              </span>
              <div className="space-y-1.5">
                <div className="text-base font-bold text-slate-900 dark:text-white">
                  ادامه از فایل قبلی
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed line-clamp-2">
                  {hasPreviousSession && previousSessionTitle
                    ? `${previousSessionTitle}${previousSessionPages ? ` (${toPersianDigits(previousSessionPages)} صفحه)` : ''}`
                    : 'باز کردن جزوه نمونه ریاضی هفتم آماده تدریس'}
                </p>
              </div>
            </button>

            {/* 3. New Blank Sheet */}
            <button
              type="button"
              onClick={onNewBlankSheet}
              data-testid="start-new-blank"
              className="group p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-indigo-500 dark:hover:border-indigo-500 hover:shadow-lg transition-all flex flex-col items-start gap-4 text-right focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
            >
              <span className="w-12 h-12 rounded-xl bg-indigo-600 dark:bg-indigo-500 text-white flex items-center justify-center shadow-sm transition-transform group-hover:scale-105">
                <FilePlus2 className="w-6 h-6" />
              </span>
              <div className="space-y-1.5">
                <div className="text-base font-bold text-slate-900 dark:text-white">
                  برگه سفید جدید
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  شروع یک تخته سفید تازه و تمیز برای نوشتن، رسم شکل و حل تمرین
                </p>
              </div>
            </button>
          </div>

          {/* Direct OBS Studio Recording & Slide Controls on Start Screen */}
          <ObsStartBar obs={obs} />
        </div>
      </main>

      {/* Instructor / Brand Logo Footer (prominent size, clean in Light & Dark modes) */}
      <footer className="px-6 pt-1 pb-4 flex items-center justify-center shrink-0">
        <div
          data-testid="start-brand-logo"
          className="inline-flex items-center justify-center transition-colors dark:bg-white dark:px-6 dark:py-2.5 dark:rounded-2xl dark:shadow-xl dark:ring-1 dark:ring-white/10"
        >
          <img
            src="/assets/aistudio/logo_de1a7ee8.png"
            alt="مهدی مطلوبی — دبیر و مدرس فیزیک، ریاضیات، هوش مصنوعی و الکترونیک"
            className="h-32 sm:h-40 w-auto object-contain mix-blend-multiply dark:mix-blend-normal select-none pointer-events-none"
          />
        </div>
      </footer>
    </div>
  );
};
