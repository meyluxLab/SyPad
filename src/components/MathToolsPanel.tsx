import React, { useState } from 'react';
import { BarChart3, Binary, LineChart, Plus, Scale, Sigma, X } from 'lucide-react';
import {
  ALGEBRA_IDENTITIES,
  formatPrimeFactorization,
  gcd,
  lcm,
  sampleLinearPoints,
  toPersianDigits,
  type GraphRecord,
} from '../lib/sypadCore';

export type MathPanelTab = 'numberTheory' | 'graph' | 'algebra';

interface MathToolsPanelProps {
  open: boolean;
  initialTab: MathPanelTab;
  activeColor: string;
  onClose: () => void;
  onInsertGraphCard: (card: Omit<GraphRecord, 'id' | 'x' | 'y'>) => void;
}

/**
 * Floating Grades 7–9 Math Assistant Panel:
 * - Number Theory: GCD / LCM & prime factorization + one-click card insertion
 * - Graphs & Stats: Live linear plot y = ax + b, bar chart & pie chart inserters
 * - Algebra & Equations: Algebraic identity cards, balance scale, & equation step cards
 */
export const MathToolsPanel: React.FC<MathToolsPanelProps> = ({
  open,
  initialTab,
  activeColor,
  onClose,
  onInsertGraphCard,
}) => {
  const [tab, setTab] = useState<MathPanelTab>(initialTab);
  const [numA, setNumA] = useState(24);
  const [numB, setNumB] = useState(36);

  const [slopeA, setSlopeA] = useState(1);
  const [interceptB, setInterceptB] = useState(1);

  const [eqLeft, setEqLeft] = useState('2x + 3');
  const [eqRight, setEqRight] = useState('11');

  React.useEffect(() => {
    setTab(initialTab);
  }, [initialTab, open]);

  if (!open) return null;

  const g = gcd(numA, numB);
  const l = lcm(numA, numB);
  const factA = formatPrimeFactorization(numA);
  const factB = formatPrimeFactorization(numB);

  const linearPts = sampleLinearPoints(slopeA, interceptB, -5, 5);
  const toSvgX = (x: number) => 80 + x * 12;
  const toSvgY = (y: number) => 60 - y * 9.5;
  const eqLabel =
    interceptB === 0
      ? `y = ${slopeA}x`
      : interceptB > 0
      ? `y = ${slopeA}x + ${interceptB}`
      : `y = ${slopeA}x − ${Math.abs(interceptB)}`;

  return (
    <div
      data-testid="math-tools-panel"
      className="fixed top-[186px] left-4 sm:left-[72px] z-40 w-[320px] max-h-[calc(100vh-236px)] overflow-y-auto ui-scroll rounded-2xl border border-slate-200 dark:border-slate-700 bg-white/97 dark:bg-slate-900/97 backdrop-blur-md shadow-xl p-3.5 space-y-3 text-slate-900 dark:text-slate-100"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-bold text-slate-900 dark:text-white">
          ابزارهای هوشمند ریاضی (هفتم تا نهم)
        </span>
        <button
          type="button"
          onClick={onClose}
          aria-label="بستن پنل ریاضی"
          className="p-1 rounded-md text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Category Switch Tabs */}
      <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
        {[
          { id: 'numberTheory' as const, label: 'ب‌م‌م/ک‌م‌م', Icon: Binary },
          { id: 'graph' as const, label: 'نمودار و آمار', Icon: LineChart },
          { id: 'algebra' as const, label: 'جبر و اتحاد', Icon: Sigma },
        ].map(({ id, label, Icon }) => {
          const active = tab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`py-1.5 rounded-lg text-[11px] font-medium flex items-center justify-center gap-1 transition-colors whitespace-nowrap ${
                active
                  ? 'bg-white dark:bg-slate-700 text-sky-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab 1: GCD / LCM & Prime Factorization */}
      {tab === 'numberTheory' && (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <label className="space-y-1">
              <span className="text-[11px] text-slate-500 dark:text-slate-400">عدد اول</span>
              <input
                type="number"
                min={1}
                max={99999}
                value={numA}
                onChange={(e) => setNumA(Math.max(1, Number(e.target.value) || 1))}
                className="w-full h-9 px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-sm tabular-nums focus:outline-none focus:border-sky-600"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] text-slate-500 dark:text-slate-400">عدد دوم</span>
              <input
                type="number"
                min={1}
                max={99999}
                value={numB}
                onChange={(e) => setNumB(Math.max(1, Number(e.target.value) || 1))}
                className="w-full h-9 px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-sm tabular-nums focus:outline-none focus:border-sky-600"
              />
            </label>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 p-3 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-600 dark:text-slate-300">ب‌م‌م (GCD):</span>
              <span className="font-bold font-mono text-sky-700 dark:text-sky-400 tabular-nums">{toPersianDigits(g)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-600 dark:text-slate-300">ک‌م‌م (LCM):</span>
              <span className="font-bold font-mono text-emerald-700 dark:text-emerald-400 tabular-nums">{toPersianDigits(l)}</span>
            </div>
            <div className="pt-2 border-t border-slate-200 dark:border-slate-700 space-y-1 font-mono text-[11px]" dir="ltr">
              <div className="flex justify-between">
                <span className="text-slate-500">{numA} =</span>
                <span className="text-slate-800 dark:text-slate-200 font-semibold">{factA}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">{numB} =</span>
                <span className="text-slate-800 dark:text-slate-200 font-semibold">{factB}</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() =>
              onInsertGraphCard({
                kind: 'gcdLcmCard',
                width: 215,
                height: 112,
                color: activeColor,
                title: `ب‌م‌م و ک‌م‌م (${toPersianDigits(numA)} و ${toPersianDigits(numB)})`,
                lines: [
                  `${numA} = ${factA}`,
                  `${numB} = ${factB}`,
                  `ب‌م‌م = ${toPersianDigits(g)}   |   ک‌م‌م = ${toPersianDigits(l)}`,
                ],
              })
            }
            className="w-full h-9 rounded-lg bg-sky-700 dark:bg-sky-600 hover:bg-sky-800 dark:hover:bg-sky-500 text-white text-xs font-semibold flex items-center justify-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>درج کارت محاسبه روی صفحه</span>
          </button>
        </div>
      )}

      {/* Tab 2: Graphs & Statistics */}
      {tab === 'graph' && (
        <div className="space-y-3">
          <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 p-2">
            <div className="text-center font-mono text-xs font-bold text-sky-700 dark:text-sky-400 mb-1" dir="ltr">
              {eqLabel}
            </div>
            <svg viewBox="0 0 160 120" className="w-full h-[126px]">
              <defs>
                <clipPath id="mini-plot-clip">
                  <rect x="8" y="4" width="144" height="112" />
                </clipPath>
              </defs>
              {/* Grid */}
              {Array.from({ length: 11 }).map((_, i) => {
                const gx = 20 + i * 12;
                return (
                  <line
                    key={`gx-${i}`}
                    x1={gx}
                    y1={4}
                    x2={gx}
                    y2={116}
                    stroke="currentColor"
                    strokeOpacity="0.08"
                    strokeWidth="0.7"
                  />
                );
              })}
              {Array.from({ length: 11 }).map((_, i) => {
                const gy = 12.5 + i * 9.5;
                return (
                  <line
                    key={`gy-${i}`}
                    x1={8}
                    y1={gy}
                    x2={152}
                    y2={gy}
                    stroke="currentColor"
                    strokeOpacity="0.08"
                    strokeWidth="0.7"
                  />
                );
              })}
              {/* Axes */}
              <line x1="8" y1="60" x2="152" y2="60" stroke="currentColor" strokeOpacity="0.55" strokeWidth="1.2" />
              <line x1="80" y1="4" x2="80" y2="116" stroke="currentColor" strokeOpacity="0.55" strokeWidth="1.2" />
              {/* Linear curve */}
              <line
                clipPath="url(#mini-plot-clip)"
                x1={toSvgX(linearPts[0].x)}
                y1={toSvgY(linearPts[0].y)}
                x2={toSvgX(linearPts[1].x)}
                y2={toSvgY(linearPts[1].y)}
                stroke="#0284C7"
                strokeWidth="2.2"
              />
              {/* Y-intercept dot */}
              <circle cx={toSvgX(0)} cy={toSvgY(interceptB)} r="3.2" fill="#DC2626" />
            </svg>
          </div>

          <div className="space-y-2">
            <label className="block space-y-1">
              <div className="flex justify-between text-[11px]">
                <span className="text-slate-600 dark:text-slate-300">شیب خط (a):</span>
                <span className="font-mono font-semibold tabular-nums" dir="ltr">{slopeA}</span>
              </div>
              <input
                type="range"
                min={-4}
                max={4}
                step={0.5}
                value={slopeA}
                onChange={(e) => setSlopeA(Number(e.target.value))}
                className="w-full accent-sky-700"
              />
            </label>
            <label className="block space-y-1">
              <div className="flex justify-between text-[11px]">
                <span className="text-slate-600 dark:text-slate-300">عرض از مبدأ (b):</span>
                <span className="font-mono font-semibold tabular-nums" dir="ltr">{interceptB}</span>
              </div>
              <input
                type="range"
                min={-4}
                max={4}
                step={0.5}
                value={interceptB}
                onChange={(e) => setInterceptB(Number(e.target.value))}
                className="w-full accent-rose-600"
              />
            </label>
          </div>

          <button
            type="button"
            data-testid="insert-linear-plot"
            onClick={() =>
              onInsertGraphCard({
                kind: 'linearPlot',
                width: 220,
                height: 175,
                color: activeColor,
                title: eqLabel,
                a: slopeA,
                b: interceptB,
              })
            }
            className="w-full h-9 rounded-lg bg-sky-700 dark:bg-sky-600 hover:bg-sky-800 dark:hover:bg-sky-500 text-white text-xs font-semibold flex items-center justify-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>درج نمودار خطی روی صفحه</span>
          </button>

          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() =>
                onInsertGraphCard({
                  kind: 'barChart',
                  width: 210,
                  height: 145,
                  color: activeColor,
                  title: 'نمودار ستونی نمونه',
                  values: [
                    { label: 'الف', value: 12, color: '#0284C7' },
                    { label: 'ب', value: 18, color: '#059669' },
                    { label: 'ج', value: 9, color: '#F59E0B' },
                    { label: 'د', value: 15, color: '#7C3AED' },
                  ],
                })
              }
              className="h-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-[11px] font-medium flex items-center justify-center gap-1"
            >
              <BarChart3 className="w-3.5 h-3.5" />
              <span>نمودار ستونی</span>
            </button>
            <button
              type="button"
              onClick={() =>
                onInsertGraphCard({
                  kind: 'pieChart',
                  width: 195,
                  height: 150,
                  color: activeColor,
                  title: 'نمودار دایره‌ای نمونه',
                  values: [
                    { label: 'الف', value: 35, color: '#0284C7' },
                    { label: 'ب', value: 25, color: '#059669' },
                    { label: 'ج', value: 20, color: '#F59E0B' },
                    { label: 'د', value: 20, color: '#EC4899' },
                  ],
                })
              }
              className="h-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-[11px] font-medium flex items-center justify-center gap-1"
            >
              <LineChart className="w-3.5 h-3.5" />
              <span>نمودار دایره‌ای</span>
            </button>
          </div>
        </div>
      )}

      {/* Tab 3: Algebra, Balance Scale & Identities */}
      {tab === 'algebra' && (
        <div className="space-y-3">
          <div className="space-y-1.5">
            <div className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 flex items-center gap-1">
              <Scale className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
              <span>ترازوی تعادل معادله (هفتم)</span>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <input
                type="text"
                dir="ltr"
                value={eqLeft}
                onChange={(e) => setEqLeft(e.target.value)}
                aria-label="سمت چپ معادله"
                className="h-8 px-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-xs text-center focus:outline-none focus:border-sky-600"
              />
              <input
                type="text"
                dir="ltr"
                value={eqRight}
                onChange={(e) => setEqRight(e.target.value)}
                aria-label="سمت راست معادله"
                className="h-8 px-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-xs text-center focus:outline-none focus:border-sky-600"
              />
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                data-testid="insert-balance-scale"
                onClick={() =>
                  onInsertGraphCard({
                    kind: 'balanceScale',
                    width: 240,
                    height: 118,
                    color: '#0369A1',
                    title: 'ترازوی معادله',
                    leftExpr: eqLeft,
                    rightExpr: eqRight,
                  })
                }
                className="h-8 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 text-[11px] font-semibold"
              >
                درج ترازوی تعادل
              </button>
              <button
                type="button"
                onClick={() =>
                  onInsertGraphCard({
                    kind: 'equationCard',
                    width: 220,
                    height: 132,
                    color: activeColor,
                    title: 'مراحل حل معادله',
                    formula: `${eqLeft} = ${eqRight}`,
                  })
                }
                className="h-8 rounded-lg border border-sky-300 dark:border-sky-700 bg-sky-50 dark:bg-sky-950/60 text-sky-900 dark:text-sky-200 text-[11px] font-semibold hover:bg-sky-100"
              >
                کارت حل مرحله‌ای
              </button>
            </div>
          </div>

          <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
            <div className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
              اتحادها و فرمول‌های کلیدی (درج یک‌کلیکی)
            </div>
            <div className="space-y-1.5">
              {ALGEBRA_IDENTITIES.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() =>
                    onInsertGraphCard({
                      kind: 'identityCard',
                      width: 256,
                      height: 70,
                      color: activeColor,
                      title: `${item.title} · ${item.grade}`,
                      formula: item.formula,
                    })
                  }
                  className="w-full p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/60 hover:bg-sky-50 dark:hover:bg-sky-950/40 hover:border-sky-300 dark:hover:border-sky-700 text-right transition-colors"
                >
                  <div className="flex items-center justify-between text-[11px] font-semibold text-slate-800 dark:text-slate-100">
                    <span>{item.title}</span>
                    <span className="text-[10px] font-normal text-slate-400">{item.grade}</span>
                  </div>
                  <div className="font-mono text-xs text-sky-700 dark:text-sky-400 mt-0.5 text-center" dir="ltr">
                    {item.formula}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
