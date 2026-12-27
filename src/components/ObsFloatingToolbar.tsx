import React from 'react';
import {
  ArrowRight,
  Calculator,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Circle,
  Compass,
  Eraser,
  EyeOff,
  Flashlight,
  Focus,
  Grid3X3,
  Hand,
  Highlighter,
  Minimize2,
  Minus,
  Moon,
  MousePointer2,
  PenTool,
  Pointer,
  Presentation,
  Redo2,
  Ruler,
  Sparkles,
  Square,
  Sun,
  Timer,
  Triangle,
  Type,
  Undo2,
  Wand2,
  Wrench,
} from 'lucide-react';
import {
  BLINK_PALETTES,
  BLINK_STYLES,
  toPersianDigits,
  type BlinkPalette,
  type BlinkStyle,
  type DrawingTool,
  type SpotlightMode,
} from '../lib/sypadCore';
import { SOLID_3D_KINDS } from '../lib/solids3d';
import { SolidMiniIcon } from './SolidMiniIcon';

const OBS_COLORS = [
  '#0F172A',
  '#0369A1',
  '#DC2626',
  '#EA580C',
  '#059669',
  '#7C3AED',
  '#DB2777',
  '#FACC15',
];

interface ObsFloatingToolbarProps {
  open: boolean;
  onToggleOpen: () => void;
  activeTool: DrawingTool;
  activeColor: string;
  activeThickness: number;
  blinkStyle: BlinkStyle;
  blinkPalette: BlinkPalette;
  isDark: boolean;
  onToggleDark: () => void;
  showGrid: boolean;
  showRuler: boolean;
  showProtractor: boolean;
  showSetSquare: boolean;
  palmRejection: boolean;
  touchScrollMode: boolean;
  autoShape: boolean;
  spotlightMode: SpotlightMode;
  timerOpen: boolean;
  calcOpen: boolean;
  canUndo: boolean;
  canRedo: boolean;
  currentPage: number;
  totalPages: number;
  onSelectTool: (tool: DrawingTool) => void;
  onSelectColor: (color: string) => void;
  onSelectThickness: (t: number) => void;
  onCycleBlinkStyle: () => void;
  onToggleGrid: () => void;
  onToggleRuler: () => void;
  onToggleProtractor: () => void;
  onToggleSetSquare: () => void;
  onTogglePalmRejection: () => void;
  onToggleTouchScroll: () => void;
  onToggleAutoShape: () => void;
  onCycleSpotlight: () => void;
  onToggleTimer: () => void;
  onToggleCalc: () => void;
  onOpenScratchpad: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onPrevPage: () => void;
  onNextPage: () => void;
  onExitObsMode: () => void;
}

const TOOL_ITEMS: { id: DrawingTool; label: string; Icon: React.FC<{ className?: string }> }[] = [
  { id: 'select', label: 'انتخاب', Icon: MousePointer2 },
  { id: 'pen', label: 'قلم', Icon: PenTool },
  { id: 'highlighter', label: 'هایلایتر', Icon: Highlighter },
  { id: 'eraser', label: 'پاک‌کن', Icon: Eraser },
  { id: 'laser', label: 'لیزر', Icon: Pointer },
  { id: 'blink', label: 'چشمک‌زن', Icon: Focus },
  { id: 'mask', label: 'پرده', Icon: EyeOff },
  { id: 'text', label: 'متن', Icon: Type },
  { id: 'line', label: 'خط', Icon: Minus },
  { id: 'arrow', label: 'فلش', Icon: ArrowRight },
  { id: 'rect', label: 'مستطیل', Icon: Square },
  { id: 'ellipse', label: 'دایره', Icon: Circle },
];

export const ObsFloatingToolbar: React.FC<ObsFloatingToolbarProps> = ({
  open,
  onToggleOpen,
  activeTool,
  activeColor,
  activeThickness,
  blinkStyle,
  blinkPalette,
  isDark,
  onToggleDark,
  showGrid,
  showRuler,
  showProtractor,
  showSetSquare,
  palmRejection,
  touchScrollMode,
  autoShape,
  spotlightMode,
  timerOpen,
  calcOpen,
  canUndo,
  canRedo,
  currentPage,
  totalPages,
  onSelectTool,
  onSelectColor,
  onSelectThickness,
  onCycleBlinkStyle,
  onToggleGrid,
  onToggleRuler,
  onToggleProtractor,
  onToggleSetSquare,
  onTogglePalmRejection,
  onToggleTouchScroll,
  onToggleAutoShape,
  onCycleSpotlight,
  onToggleTimer,
  onToggleCalc,
  onOpenScratchpad,
  onUndo,
  onRedo,
  onPrevPage,
  onNextPage,
  onExitObsMode,
}) => {
  const activeBlinkLabel = BLINK_STYLES.find((s) => s.id === blinkStyle)?.label ?? 'رنگین‌کمان';

  return (
    <div className="fixed top-3 left-3 z-40 flex flex-col items-end gap-2">
      {/* Compact Top Control Bar */}
      <div className="flex items-center gap-1.5 p-1.5 bg-white/92 dark:bg-slate-900/92 backdrop-blur-md border border-slate-300/90 dark:border-slate-700 rounded-xl shadow-md">
        <button
          type="button"
          onClick={onToggleOpen}
          aria-expanded={open}
          aria-label={open ? 'بستن جعبه ابزار تمام‌صفحه' : 'باز کردن جعبه ابزار تمام‌صفحه'}
          data-testid="obs-tools-toggle"
          className={`flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap ${
            open
              ? 'bg-sky-50 dark:bg-sky-900/50 border-sky-400 dark:border-sky-500 text-sky-900 dark:text-sky-100'
              : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-700'
          }`}
        >
          <span
            className="w-2.5 h-2.5 rounded-full shrink-0 ring-1 ring-slate-300 dark:ring-slate-600"
            style={{
              background:
                activeTool === 'blink' && blinkStyle !== 'solid'
                  ? `linear-gradient(135deg, ${BLINK_PALETTES[blinkPalette].colors.join(', ')})`
                  : activeColor,
            }}
          />
          <Wrench className="w-3.5 h-3.5 shrink-0" />
          <span>ابزارها</span>
          {open ? <ChevronUp className="w-3.5 h-3.5 shrink-0" /> : <ChevronDown className="w-3.5 h-3.5 shrink-0" />}
        </button>

        <button
          type="button"
          onClick={onToggleDark}
          aria-label={isDark ? 'تم روشن' : 'تم تیره'}
          className="h-8 w-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-amber-300 hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center justify-center shrink-0"
        >
          {isDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
        </button>

        <button
          type="button"
          onClick={onOpenScratchpad}
          className="px-2.5 py-1.5 text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg whitespace-nowrap"
        >
          تخته (B)
        </button>

        <button
          type="button"
          onClick={onExitObsMode}
          className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-white bg-sky-700 dark:bg-sky-600 hover:bg-sky-800 dark:hover:bg-sky-500 rounded-lg whitespace-nowrap"
        >
          <Minimize2 className="w-3.5 h-3.5" />
          <span>خروج (F11)</span>
        </button>
      </div>

      {/* Expandable Floating Toolbox Drawer (auto-collapses as soon as teacher starts drawing) */}
      {open && (
        <div
          data-testid="obs-tools-drawer"
          className="w-[300px] bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-slate-300 dark:border-slate-700 rounded-2xl shadow-xl p-3 space-y-3 text-right"
        >
          {/* Drawing Tools Grid */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">ابزارهای تدریس</span>
              <span className="text-[10px] text-slate-400 dark:text-slate-500">با شروع نوشتن خودکار بسته می‌شود</span>
            </div>
            <div className="grid grid-cols-4 gap-1">
              {TOOL_ITEMS.map(({ id, label, Icon }) => {
                const active = activeTool === id;
                return (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onSelectTool(id)}
                    className={`h-11 rounded-lg flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium border transition-colors ${
                      active
                        ? 'bg-sky-700 dark:bg-sky-600 border-sky-700 dark:border-sky-500 text-white shadow-xs'
                        : 'bg-slate-50/80 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span className="leading-none">{label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3D Solids Quick Row */}
          <div className="space-y-1">
            <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">حجم‌های هندسی</span>
            <div className="grid grid-cols-7 gap-1">
              {SOLID_3D_KINDS.map((s) => {
                const active = activeTool === s.kind;
                return (
                  <button
                    key={s.kind}
                    type="button"
                    title={s.label}
                    aria-label={s.label}
                    aria-pressed={active}
                    onClick={() => onSelectTool(s.kind)}
                    className={`h-9 rounded-lg border flex items-center justify-center transition-colors ${
                      active
                        ? 'bg-indigo-600 border-indigo-600 text-white'
                        : 'bg-indigo-50/60 dark:bg-indigo-950/40 border-indigo-200 dark:border-indigo-800/70 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900/60'
                    }`}
                  >
                    <SolidMiniIcon kind={s.kind} className="w-5 h-5" />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Blink Quick Mode Toggle */}
          {activeTool === 'blink' && (
            <button
              type="button"
              onClick={onCycleBlinkStyle}
              className="w-full px-2.5 py-1.5 rounded-lg border border-fuchsia-300 dark:border-fuchsia-600/70 bg-fuchsia-50 dark:bg-fuchsia-950/60 text-fuchsia-950 dark:text-fuchsia-200 text-[11px] font-semibold flex items-center justify-between"
            >
              <span className="flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-fuchsia-600 dark:text-fuchsia-400" />
                <span>حالت چشمک‌زن: {activeBlinkLabel}</span>
              </span>
              <span className="text-[10px] font-normal text-fuchsia-700 dark:text-fuchsia-300">تغییر حالت</span>
            </button>
          )}

          {/* Colors & Thickness */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-1.5">
              {OBS_COLORS.map((hex) => {
                const active = activeColor.toLowerCase() === hex.toLowerCase();
                return (
                  <button
                    key={hex}
                    type="button"
                    aria-label={`رنگ ${hex}`}
                    onClick={() => onSelectColor(hex)}
                    className={`w-6 h-6 rounded-full border-2 transition-transform shrink-0 ${
                      active ? 'border-slate-900 dark:border-white scale-110' : 'border-white dark:border-slate-800 ring-1 ring-slate-300 dark:ring-slate-600'
                    }`}
                    style={{ backgroundColor: hex }}
                  />
                );
              })}
            </div>

            <div className="h-8 px-2 bg-slate-100 dark:bg-slate-800 rounded-lg flex items-center gap-2">
              <span className="text-[10px] text-slate-500 dark:text-slate-400">ضخامت</span>
              <input
                type="range"
                min={1}
                max={24}
                step={0.5}
                value={activeThickness}
                aria-label="ضخامت قلم"
                onChange={(e) => onSelectThickness(Number(e.target.value))}
                className="flex-1 accent-sky-700 dark:accent-sky-500 cursor-pointer"
              />
              <span className="text-[10px] font-mono tabular-nums text-slate-700 dark:text-slate-200 w-7 text-center" dir="ltr">
                {activeThickness.toFixed(1)}
              </span>
            </div>
          </div>

          {/* Math & Canvas Helpers */}
          <div className="grid grid-cols-3 gap-1 pt-1 border-t border-slate-100 dark:border-slate-800">
            {[
              { active: showRuler, label: 'خط‌کش', Icon: Ruler, onClick: onToggleRuler },
              { active: showProtractor, label: 'نقاله', Icon: Compass, onClick: onToggleProtractor },
              { active: showSetSquare, label: 'گونیا', Icon: Triangle, onClick: onToggleSetSquare },
              { active: showGrid, label: 'شطرنجی', Icon: Grid3X3, onClick: onToggleGrid },
              { active: touchScrollMode, label: 'اسکرول انگشت', Icon: Hand, onClick: onToggleTouchScroll },
              { active: palmRejection, label: 'کف دست', Icon: Hand, onClick: onTogglePalmRejection },
              { active: autoShape, label: 'تشخیص شکل', Icon: Wand2, onClick: onToggleAutoShape },
              { active: spotlightMode !== 'off', label: 'نورافکن', Icon: Flashlight, onClick: onCycleSpotlight },
              { active: timerOpen, label: 'تایمر', Icon: Timer, onClick: onToggleTimer },
              { active: calcOpen, label: 'ماشین‌حساب', Icon: Calculator, onClick: onToggleCalc },
            ].map((item) => (
              <button
                key={item.label}
                type="button"
                aria-pressed={item.active}
                onClick={item.onClick}
                title={item.label}
                className={`h-10 rounded-lg flex flex-col items-center justify-center gap-0.5 text-[9px] font-medium border transition-colors ${
                  item.active
                    ? 'bg-sky-100 dark:bg-sky-900/60 border-sky-300 dark:border-sky-600 text-sky-900 dark:text-sky-200'
                    : 'bg-white dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                <item.Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{item.label}</span>
              </button>
            ))}
          </div>

          {/* History & Page Navigation */}
          <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={onUndo}
                disabled={!canUndo}
                aria-label="بازگشت"
                className="h-8 w-8 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35"
              >
                <Undo2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={onRedo}
                disabled={!canRedo}
                aria-label="انجام مجدد"
                className="h-8 w-8 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35"
              >
                <Redo2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={onOpenScratchpad}
                title="تخته لحظه‌ای"
                className="h-8 px-2 rounded-lg border border-sky-200 dark:border-sky-700/70 bg-sky-50 dark:bg-sky-900/40 text-sky-900 dark:text-sky-200 text-[11px] font-medium flex items-center gap-1 hover:bg-sky-100 dark:hover:bg-sky-900/70"
              >
                <Presentation className="w-3.5 h-3.5" />
                <span>تخته</span>
              </button>
            </div>

            <div className="flex items-center gap-1 text-[11px] text-slate-700 dark:text-slate-200 tabular-nums">
              <button
                type="button"
                onClick={onPrevPage}
                disabled={currentPage === 0}
                aria-label="صفحه قبلی"
                className="h-7 w-7 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center disabled:opacity-35"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
              <span className="font-medium whitespace-nowrap">
                {toPersianDigits(currentPage + 1)}/{toPersianDigits(totalPages)}
              </span>
              <button
                type="button"
                onClick={onNextPage}
                disabled={currentPage >= totalPages - 1}
                aria-label="صفحه بعدی"
                className="h-7 w-7 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center disabled:opacity-35"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
