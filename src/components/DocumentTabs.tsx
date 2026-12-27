import React from 'react';
import { FileText, Plus, X } from 'lucide-react';

export interface DocTabItem {
  id: string;
  title: string;
  isUploadedPdf: boolean;
}

interface DocumentTabsProps {
  tabs: DocTabItem[];
  activeTabId: string;
  onSelectTab: (id: string) => void;
  onCloseTab: (id: string) => void;
  onNewBlankTab: () => void;
}

/**
 * Multi-document tab strip allowing the teacher to open, switch, and close ALL tabs
 * (including the very first/last tab, which cleanly returns to the Start Screen).
 */
export const DocumentTabs: React.FC<DocumentTabsProps> = ({
  tabs,
  activeTabId,
  onSelectTab,
  onCloseTab,
  onNewBlankTab,
}) => {
  return (
    <div
      data-testid="document-tabs"
      role="tablist"
      aria-label="تب‌های جزوه‌های باز"
      className="h-9 px-3 bg-slate-100 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 flex items-center gap-1 overflow-x-auto ui-scroll shrink-0"
    >
      {tabs.map((tab) => {
        const active = tab.id === activeTabId;
        return (
          <div
            key={tab.id}
            className={`group h-7.5 pr-2.5 pl-1 rounded-t-lg flex items-center gap-1.5 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 border border-b-0 ${
              active
                ? 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-sky-900 dark:text-sky-100'
                : 'bg-transparent border-transparent text-slate-600 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-800/70'
            }`}
          >
            <button
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onSelectTab(tab.id)}
              className="flex items-center gap-1.5 focus:outline-none max-w-[230px]"
            >
              <FileText className="w-3 h-3 shrink-0 opacity-70" />
              <span className="truncate">
                {tab.title.includes('SyPad')
                  ? tab.title.split(/(SyPad)/g).map((part, idx) =>
                      part === 'SyPad' ? (
                        <span
                          key={idx}
                          className="font-sypad text-[13.5px] leading-none inline-block pl-0.5 pr-[0.24em] mr-0.5"
                          dir="ltr"
                        >
                          SyPad
                        </span>
                      ) : (
                        <React.Fragment key={idx}>{part}</React.Fragment>
                      )
                    )
                  : tab.title}
              </span>
            </button>
            <button
              type="button"
              data-testid={`close-tab-${tab.id}`}
              onClick={() => onCloseTab(tab.id)}
              aria-label={`بستن تب ${tab.title}`}
              title={`بستن تب ${tab.title}`}
              className="p-0.5 rounded hover:bg-rose-100 dark:hover:bg-rose-900/60 text-slate-400 hover:text-rose-700 dark:hover:text-rose-300 transition-colors"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        );
      })}
      <button
        type="button"
        onClick={onNewBlankTab}
        title="باز کردن برگه سفید جدید"
        aria-label="تب جدید"
        data-testid="new-doc-tab"
        className="h-7 px-2 rounded-md text-slate-500 dark:text-slate-400 hover:bg-slate-200/80 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white flex items-center gap-1 text-[11px] font-medium shrink-0"
      >
        <Plus className="w-3.5 h-3.5" />
        <span className="hidden sm:inline">برگه جدید</span>
      </button>
    </div>
  );
};
