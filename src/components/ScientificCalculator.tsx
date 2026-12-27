import React, { useState } from 'react';
import { Calculator, Copy, Delete, PlusCircle, X } from 'lucide-react';
import { safeEvalScientific, toPersianDigits } from '../lib/sypadCore';

interface ScientificCalculatorProps {
  open: boolean;
  onClose: () => void;
  onInsertResult?: (text: string) => void;
}

const KEYS: { label: string; value: string; kind?: 'op' | 'fn' | 'eq' | 'clear' }[] = [
  { label: 'sin', value: 'sin(', kind: 'fn' },
  { label: 'cos', value: 'cos(', kind: 'fn' },
  { label: 'tan', value: 'tan(', kind: 'fn' },
  { label: 'π', value: 'π', kind: 'fn' },
  { label: '√', value: '√(', kind: 'fn' },
  { label: 'x²', value: '^2', kind: 'fn' },
  { label: 'xʸ', value: '^', kind: 'fn' },
  { label: '|x|', value: 'abs(', kind: 'fn' },
  { label: '(', value: '(', kind: 'fn' },
  { label: ')', value: ')', kind: 'fn' },
  { label: '%', value: '%', kind: 'op' },
  { label: '÷', value: '÷', kind: 'op' },
  { label: '۷', value: '7' },
  { label: '۸', value: '8' },
  { label: '۹', value: '9' },
  { label: '×', value: '×', kind: 'op' },
  { label: '۴', value: '4' },
  { label: '۵', value: '5' },
  { label: '۶', value: '6' },
  { label: '−', value: '-', kind: 'op' },
  { label: '۱', value: '1' },
  { label: '۲', value: '2' },
  { label: '۳', value: '3' },
  { label: '+', value: '+', kind: 'op' },
  { label: 'C', value: 'CLEAR', kind: 'clear' },
  { label: '۰', value: '0' },
  { label: '.', value: '.' },
  { label: '=', value: 'EVAL', kind: 'eq' },
];

/**
 * Isolated floating scientific calculator tailored for Grades 7–9 Iranian math.
 * Zero state lives in App/CanvasStage so typing or evaluating never triggers canvas re-renders.
 */
export const ScientificCalculator: React.FC<ScientificCalculatorProps> = ({
  open,
  onClose,
  onInsertResult,
}) => {
  const [expr, setExpr] = useState('');
  const [result, setResult] = useState<string>('');
  const [history, setHistory] = useState<{ e: string; r: string }[]>([]);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const evaluate = () => {
    const val = safeEvalScientific(expr);
    if (val === null) {
      setError('عبارت نامعتبر');
      return;
    }
    setError(null);
    const out = String(val);
    setResult(out);
    setHistory((prev) => [{ e: expr, r: out }, ...prev.slice(0, 3)]);
  };

  const handleKey = (value: string) => {
    setError(null);
    if (value === 'CLEAR') {
      setExpr('');
      setResult('');
      return;
    }
    if (value === 'EVAL') {
      evaluate();
      return;
    }
    setExpr((prev) => prev + value);
  };

  return (
    <div
      data-testid="scientific-calculator"
      className="fixed bottom-12 left-4 sm:left-[72px] z-40 w-[284px] rounded-2xl border border-slate-200 dark:border-slate-700 bg-white/96 dark:bg-slate-900/96 backdrop-blur-md shadow-xl p-3 space-y-2.5 text-slate-900 dark:text-slate-100"
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5 text-xs font-semibold">
          <Calculator className="w-4 h-4 text-sky-700 dark:text-sky-400" />
          <span>ماشین‌حساب علمی</span>
        </div>
        <div className="flex items-center gap-1">
          <span className="text-[10px] text-slate-400 dark:text-slate-500">درجه (DEG)</span>
          <button
            type="button"
            onClick={onClose}
            aria-label="بستن ماشین‌حساب"
            className="p-1 rounded-md text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Expression & Result Display */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-2.5 space-y-1">
        <div className="flex items-center gap-1">
          <input
            type="text"
            dir="ltr"
            value={expr}
            onChange={(e) => {
              setExpr(e.target.value);
              setError(null);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') evaluate();
            }}
            placeholder="e.g. √(16) + sin(30)"
            aria-label="عبارت ریاضی"
            className="flex-1 bg-transparent text-left font-mono text-sm text-slate-800 dark:text-slate-200 placeholder:text-slate-400 focus:outline-none min-w-0"
          />
          <button
            type="button"
            onClick={() => setExpr((p) => p.slice(0, -1))}
            aria-label="پاک کردن آخرین کاراکتر"
            className="p-1 rounded text-slate-500 hover:bg-slate-200/70 dark:hover:bg-slate-800"
          >
            <Delete className="w-3.5 h-3.5" />
          </button>
        </div>
        <div className="flex items-center justify-between gap-2 min-h-[24px]">
          <div className="flex items-center gap-1">
            {result && onInsertResult && (
              <button
                type="button"
                onClick={() => onInsertResult(`${expr} = ${toPersianDigits(result)}`)}
                title="درج نتیجه روی صفحه"
                className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-sky-100 dark:bg-sky-900/50 text-sky-800 dark:text-sky-200 hover:bg-sky-200 dark:hover:bg-sky-900 flex items-center gap-0.5"
              >
                <PlusCircle className="w-3 h-3" />
                <span>درج</span>
              </button>
            )}
            {result && (
              <button
                type="button"
                onClick={() => void navigator.clipboard?.writeText(result).catch(() => undefined)}
                title="کپی عدد"
                aria-label="کپی نتیجه"
                className="p-0.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              >
                <Copy className="w-3 h-3" />
              </button>
            )}
          </div>
          <div
            dir="ltr"
            data-testid="calc-result"
            className={`font-mono text-lg font-bold tabular-nums leading-none ${
              error ? 'text-rose-600 dark:text-rose-400 text-xs font-sans' : 'text-slate-900 dark:text-white'
            }`}
          >
            {error ?? (result ? result : '0')}
          </div>
        </div>
      </div>

      {/* Keypad */}
      <div className="grid grid-cols-4 gap-1">
        {KEYS.map((k) => {
          const base = 'h-9 rounded-lg text-xs font-semibold transition-colors flex items-center justify-center';
          const cls =
            k.kind === 'eq'
              ? `${base} bg-sky-700 dark:bg-sky-600 hover:bg-sky-800 dark:hover:bg-sky-500 text-white`
              : k.kind === 'clear'
              ? `${base} bg-rose-50 dark:bg-rose-950/60 hover:bg-rose-100 dark:hover:bg-rose-900 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800`
              : k.kind === 'op'
              ? `${base} bg-sky-50 dark:bg-sky-950/50 hover:bg-sky-100 dark:hover:bg-sky-900/70 text-sky-900 dark:text-sky-200 border border-sky-200/70 dark:border-sky-800/70`
              : k.kind === 'fn'
              ? `${base} bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-mono text-[11px]`
              : `${base} bg-white dark:bg-slate-800/60 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 tabular-nums`;
          return (
            <button
              key={k.label}
              type="button"
              onClick={() => handleKey(k.value)}
              className={cls}
            >
              {k.label}
            </button>
          );
        })}
      </div>

      {/* Compact History Tape */}
      {history.length > 0 && (
        <div className="pt-1.5 border-t border-slate-100 dark:border-slate-800 space-y-1">
          {history.map((h, i) => (
            <button
              key={`${h.e}-${i}`}
              type="button"
              onClick={() => {
                setExpr(h.e);
                setResult(h.r);
              }}
              dir="ltr"
              className="w-full flex items-center justify-between text-[11px] font-mono text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white px-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 tabular-nums"
            >
              <span className="truncate">{h.e}</span>
              <span className="font-semibold text-sky-700 dark:text-sky-400 shrink-0 ml-2">= {h.r}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
