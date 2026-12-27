import React, { useMemo, useState } from 'react';
import { Check, Copy, Download, FileCode2, FolderOpen } from 'lucide-react';
import { WINDOWS_PROJECT_FILES } from '../windowsProject/manifest';
import { downloadWindowsProjectZip } from '../windowsProject/downloadZip';

const PHASES = [
  { id: 1, title: 'نمایش PDF با PDFium', note: 'کش LRU حداکثر ۱۰ صفحه' },
  { id: 2, title: 'موتور قلم و تست Surface Book 2', note: 'تفکیک Wet/Dry و پاک‌کن انتهای قلم' },
  { id: 3, title: 'پاک‌کن، هایلایتر و Undo/Redo', note: 'پشته فرمان برداری سبک' },
  { id: 4, title: 'ابزارهای ریاضی و تخته لحظه‌ای', note: 'خط‌کش، نقاله، گونیا، لیزر، پرده پاسخ' },
  { id: 5, title: 'مدیریت صفحات و زوم', note: 'نوار بندانگشتی و پیش‌بارگذاری' },
  { id: 6, title: 'ذخیره‌سازی .tpad و خروجی PDF', note: 'نوشتن اتمی + برداری PdfSharpCore' },
  { id: 7, title: 'حالت OBS (F11) و بهینه‌سازی', note: 'آماده ضبط پایدار بدون لگ' },
];

function groupName(filePath: string): string {
  const parts = filePath.split('/');
  if (parts.length <= 3) return 'SyPad.App';
  return parts[2];
}

interface WindowsProjectViewProps {
  onBack?: () => void;
}

export const WindowsProjectView: React.FC<WindowsProjectViewProps> = ({ onBack }) => {
  const [selectedPath, setSelectedPath] = useState<string>(
    WINDOWS_PROJECT_FILES.find((f) => f.path.endsWith('InkSurfaceControl.xaml.cs'))?.path ??
      WINDOWS_PROJECT_FILES[0]?.path ??
      '',
  );
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [downloadDone, setDownloadDone] = useState(false);

  const grouped = useMemo(() => {
    const map = new Map<string, typeof WINDOWS_PROJECT_FILES>();
    for (const file of WINDOWS_PROJECT_FILES) {
      const group = file.path.includes('src/SyPad.App/') ? groupName(file.path) : 'ریشه پروژه';
      if (!map.has(group)) map.set(group, []);
      map.get(group)!.push(file);
    }
    return Array.from(map.entries());
  }, []);

  const selectedFile = WINDOWS_PROJECT_FILES.find((f) => f.path === selectedPath) ?? WINDOWS_PROJECT_FILES[0];

  const handleCopy = async () => {
    if (!selectedFile) return;
    try {
      await navigator.clipboard.writeText(selectedFile.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failure in restricted iframes
    }
  };

  const handleDownload = async () => {
    setDownloading(true);
    setDownloadDone(false);
    try {
      await downloadWindowsProjectZip();
      setDownloadDone(true);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="flex-1 overflow-auto ui-scroll bg-[#EEF2F6] dark:bg-[#0B1120] transition-colors">
      <div className="max-w-[1320px] mx-auto px-6 py-6 flex flex-col gap-6">
        {/* Header Summary */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="space-y-2 max-w-3xl">
            <div className="flex items-center gap-3">
              {onBack && (
                <button
                  type="button"
                  onClick={onBack}
                  className="px-3 py-1 text-xs font-medium text-sky-800 dark:text-sky-200 bg-sky-50 dark:bg-sky-900/50 hover:bg-sky-100 dark:hover:bg-sky-900/80 border border-sky-200 dark:border-sky-700 rounded-lg whitespace-nowrap"
                >
                  بازگشت به بوم تدریس
                </button>
              )}
              <h1 className="text-lg font-bold text-slate-900 dark:text-white">
                فایل‌های ساخت نسخه مستقل ویندوزی <span dir="ltr" className="inline-block">(SyPad.exe)</span>
              </h1>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              این محیط روی لینوکس اجرا می‌شود و نمی‌تواند مستقیم فایل <span className="font-mono" dir="ltr">.exe</span> بسازد؛
              به همین دلیل دو راه بدون دردسر دارید: (۱) همین بوم را در <strong>Microsoft Edge</strong> با گزینه{' '}
              <strong>Install this site as an app</strong> مثل یک نرم‌افزار مستقل روی دسکتاپ نصب کنید (بدون نیاز به هیچ ابزار اضافی)، یا (۲) فایل ZIP زیر را روی یک مخزن رایگان GitHub قرار دهید تا فایل{' '}
              <span className="font-mono" dir="ltr">.github/workflows/build-windows.yml</span> به‌صورت خودکار یک تک‌فایل اجرایی کاملاً مستقل{' '}
              <span className="font-mono" dir="ltr">SyPad.exe</span> بسازد.
            </p>
          </div>
          <div className="flex flex-col items-stretch sm:items-end gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleDownload}
              disabled={downloading}
              data-testid="download-windows-zip"
              className="flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-sky-700 dark:bg-sky-600 hover:bg-sky-800 dark:hover:bg-sky-500 rounded-lg transition-colors whitespace-nowrap disabled:opacity-60"
            >
              <Download className="w-4 h-4" />
              <span>{downloading ? 'در حال بسته‌بندی…' : 'دانلود SyPad-Windows.zip'}</span>
            </button>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {downloadDone ? 'فایل ZIP با موفقیت دانلود شد.' : 'شامل build-windows.yml و build.ps1'}
            </span>
          </div>
        </div>

        {/* File Explorer + Code Viewer */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden grid grid-cols-1 lg:grid-cols-[290px_1fr] min-h-[500px]">
          {/* Tree */}
          <aside className="border-b lg:border-b-0 lg:border-l border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/90 p-3 max-h-[560px] overflow-auto ui-scroll">
            <div className="px-2 pb-2 text-xs font-semibold text-slate-500 dark:text-slate-400">ساختار ماژول‌های پروژه</div>
            <div className="space-y-3">
              {grouped.map(([group, files]) => (
                <div key={group}>
                  <div className="flex items-center gap-1.5 px-2 py-1 text-xs font-semibold text-slate-700 dark:text-slate-200">
                    <FolderOpen className="w-3.5 h-3.5 text-sky-700 dark:text-sky-400 shrink-0" />
                    <span>{group}</span>
                  </div>
                  <div className="space-y-0.5 mt-0.5">
                    {files.map((file) => {
                      const fileName = file.path.split('/').pop() ?? file.path;
                      const active = file.path === selectedFile?.path;
                      return (
                        <button
                          key={file.path}
                          type="button"
                          onClick={() => setSelectedPath(file.path)}
                          className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-md text-right text-xs transition-colors ${
                            active
                              ? 'bg-sky-100 dark:bg-sky-900/50 text-sky-900 dark:text-sky-200 font-semibold'
                              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
                          }`}
                        >
                          <FileCode2 className="w-3.5 h-3.5 shrink-0 opacity-75" />
                          <span className="truncate font-mono" dir="ltr">
                            {fileName}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </aside>

          {/* Code Viewer */}
          <section className="flex flex-col min-w-0 bg-slate-950">
            <div className="flex items-center justify-between gap-4 px-4 py-2.5 bg-slate-900 border-b border-slate-800">
              <span className="font-mono text-xs text-slate-200 truncate" dir="ltr">
                {selectedFile?.path}
              </span>
              <button
                type="button"
                onClick={handleCopy}
                className="flex items-center gap-1.5 px-3 py-1 text-xs font-medium text-slate-200 bg-slate-800 hover:bg-slate-700 rounded-md transition-colors whitespace-nowrap shrink-0"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'کپی شد' : 'کپی کد'}</span>
              </button>
            </div>
            <pre
              dir="ltr"
              className="flex-1 p-4 text-[12px] leading-6 font-mono text-slate-100 overflow-auto max-h-[510px] code-scroll text-left"
            >
              <code>{selectedFile?.content}</code>
            </pre>
          </section>
        </div>

        {/* 7-Phase Surface Book 2 Build Roadmap */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white mb-4">
            چک‌لیست تست و اجرا روی Surface Book 2 (هفت مرحله)
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {PHASES.map((phase) => (
              <div key={phase.id} className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-800/60">
                <div className="text-xs font-medium text-sky-700 dark:text-sky-400 tabular-nums mb-1">
                  مرحله {phase.id}
                </div>
                <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">{phase.title}</div>
                <div className="text-xs text-slate-600 dark:text-slate-400 mt-1">{phase.note}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
