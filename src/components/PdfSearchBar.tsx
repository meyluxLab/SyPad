import React, { useState } from 'react';
import { ChevronDown, ChevronUp, Search, X } from 'lucide-react';
import { toPersianDigits } from '../lib/sypadCore';

export interface SearchMatch {
  pageIndex: number;
  snippet: string;
}

interface PdfSearchBarProps {
  open: boolean;
  onSearch: (query: string) => Promise<SearchMatch[]> | SearchMatch[];
  onJumpToPage: (pageIndex: number) => void;
  onClose: () => void;
}

/**
 * Lightweight Ctrl+F PDF/Worksheet text search bar.
 */
export const PdfSearchBar: React.FC<PdfSearchBarProps> = ({
  open,
  onSearch,
  onJumpToPage,
  onClose,
}) => {
  const [query, setQuery] = useState('');
  const [matches, setMatches] = useState<SearchMatch[]>([]);
  const [activeIdx, setActiveIdx] = useState(0);
  const [searching, setSearching] = useState(false);

  if (!open) return null;

  const runSearch = async (nextQuery: string) => {
    setQuery(nextQuery);
    const trimmed = nextQuery.trim();
    if (!trimmed) {
      setMatches([]);
      setActiveIdx(0);
      return;
    }
    setSearching(true);
    try {
      const found = await onSearch(trimmed);
      setMatches(found);
      setActiveIdx(0);
      if (found.length > 0) onJumpToPage(found[0].pageIndex);
    } finally {
      setSearching(false);
    }
  };

  const stepMatch = (dir: 1 | -1) => {
    if (matches.length === 0) return;
    const next = (activeIdx + dir + matches.length) % matches.length;
    setActiveIdx(next);
    onJumpToPage(matches[next].pageIndex);
  };

  return (
    <div
      data-testid="pdf-search-bar"
      className="fixed top-[176px] left-1/2 -translate-x-1/2 z-50 w-[340px] max-w-[92vw] rounded-xl border border-slate-300 dark:border-slate-700 bg-white/98 dark:bg-slate-900/98 backdrop-blur-md shadow-xl px-2.5 py-2 flex items-center gap-1.5 text-slate-900 dark:text-slate-100"
    >
      <Search className="w-4 h-4 text-slate-400 shrink-0" />
      <input
        type="text"
        autoFocus
        value={query}
        onChange={(e) => void runSearch(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') stepMatch(e.shiftKey ? -1 : 1);
          if (e.key === 'Escape') onClose();
        }}
        placeholder="جست‌وجو در جزوه (مثلاً: زاویه، محور)…"
        aria-label="جست‌وجو در متن PDF"
        className="flex-1 bg-transparent text-xs focus:outline-none min-w-0 placeholder:text-slate-400"
      />
      {query.trim() && (
        <span className="text-[11px] tabular-nums text-slate-500 dark:text-slate-400 whitespace-nowrap shrink-0">
          {searching
            ? '…'
            : matches.length === 0
            ? 'یافت نشد'
            : `${toPersianDigits(activeIdx + 1)} از ${toPersianDigits(matches.length)}`}
        </span>
      )}
      <button
        type="button"
        disabled={matches.length === 0}
        onClick={() => stepMatch(-1)}
        aria-label="نتیجه قبلی"
        className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35"
      >
        <ChevronUp className="w-3.5 h-3.5" />
      </button>
      <button
        type="button"
        disabled={matches.length === 0}
        onClick={() => stepMatch(1)}
        aria-label="نتیجه بعدی"
        className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35"
      >
        <ChevronDown className="w-3.5 h-3.5" />
      </button>
      <button
        type="button"
        onClick={onClose}
        aria-label="بستن جست‌وجو"
        className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
};
