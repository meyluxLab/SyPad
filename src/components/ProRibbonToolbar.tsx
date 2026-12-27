import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  Binary,
  Box,
  Calculator,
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
  LineChart,
  ListOrdered,
  Magnet,
  Maximize2,
  MessageSquareText,
  Minus,
  MousePointer2,
  Move,
  Palette,
  PenTool,
  Plus,
  Pointer,
  Presentation,
  Radio,
  Redo2,
  Ruler,
  Scale,
  Search,
  Share2,
  Sigma,
  Sparkles,
  Square,
  Stamp,
  StickyNote,
  Timer,
  Triangle,
  Type,
  Undo2,
  Wand2,
} from 'lucide-react';
import {
  BLINK_PALETTES,
  BLINK_SPEEDS,
  BLINK_STYLES,
  MATH_STAMPS,
  TEACHING_COLOR_PALETTE,
  toPersianDigits,
  type BlinkPalette,
  type BlinkSpeed,
  type BlinkStyle,
  type DrawingTool,
  type SpotlightMode,
  type StampKind,
} from '../lib/sypadCore';
import { SOLID_3D_KINDS } from '../lib/solids3d';
import { SolidMiniIcon } from './SolidMiniIcon';
import type { MathPanelTab } from './MathToolsPanel';

export type RibbonTab = 'write' | 'teach' | 'geometry' | 'smart' | 'math' | 'algebra' | 'graphs';

const RIBBON_TABS: { id: RibbonTab; label: string }[] = [
  { id: 'write', label: 'نوشتن و انتخاب' },
  { id: 'teach', label: 'تدریس' },
  { id: 'geometry', label: 'هندسه و حجم' },
  { id: 'smart', label: 'هوشمند' },
  { id: 'math', label: 'ریاضیات' },
  { id: 'algebra', label: 'جبر و معادله' },
  { id: 'graphs', label: 'محور و نمودار' },
];

const QUICK_COLORS = ['#0F172A', '#0369A1', '#DC2626', '#059669', '#D97706', '#7C3AED', '#FACC15'];

interface ProRibbonToolbarProps {
  activeTool: DrawingTool;
  activeColor: string;
  activeThickness: number;
  customColors: string[];
  palmRejection: boolean;
  touchScrollMode: boolean;
  smartHighlighter: boolean;
  autoShape: boolean;
  snapToGrid: boolean;
  blinkStyle: BlinkStyle;
  blinkPalette: BlinkPalette;
  blinkSpeed: BlinkSpeed;
  blinkAutoShape: boolean;
  selectedStamp: StampKind;
  spotlightMode: SpotlightMode;
  timerOpen: boolean;
  calcOpen: boolean;
  searchOpen: boolean;
  mathPanelOpen: boolean;
  obsPanelOpen: boolean;
  showGrid: boolean;
  showRuler: boolean;
  showProtractor: boolean;
  showSetSquare: boolean;
  canUndo: boolean;
  canRedo: boolean;
  onSelectTool: (tool: DrawingTool) => void;
  onSelectStamp: (stamp: StampKind) => void;
  onSelectColor: (color: string) => void;
  onAddCustomColor: (color: string) => void;
  onSelectThickness: (t: number) => void;
  onTogglePalmRejection: () => void;
  onToggleTouchScroll: () => void;
  onToggleSmartHighlighter: () => void;
  onToggleAutoShape: () => void;
  onToggleSnapToGrid: () => void;
  onSelectBlinkStyle: (style: BlinkStyle) => void;
  onSelectBlinkPalette: (palette: BlinkPalette) => void;
  onSelectBlinkSpeed: (speed: BlinkSpeed) => void;
  onToggleBlinkAutoShape: () => void;
  onToggleGrid: () => void;
  onToggleRuler: () => void;
  onToggleProtractor: () => void;
  onToggleSetSquare: () => void;
  onCycleSpotlight: () => void;
  onToggleTimer: () => void;
  onToggleCalc: () => void;
  onToggleSearch: () => void;
  onToggleObsPanel: () => void;
  onOpenMathPanel: (tab: MathPanelTab) => void;
  onOpenScratchpad: () => void;
  onExportShadSlide: () => void;
  onInsertQuickIdentity: (title: string, formula: string) => void;
  onInsertBalanceScale: () => void;
  onInsertEquationCard: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onEnterObsMode: () => void;
}

export const ProRibbonToolbar: React.FC<ProRibbonToolbarProps> = ({
  activeTool,
  activeColor,
  activeThickness,
  customColors,
  palmRejection,
  touchScrollMode,
  smartHighlighter,
  autoShape,
  snapToGrid,
  blinkStyle,
  blinkPalette,
  blinkSpeed,
  blinkAutoShape,
  selectedStamp,
  spotlightMode,
  timerOpen,
  calcOpen,
  searchOpen,
  mathPanelOpen,
  obsPanelOpen,
  showGrid,
  showRuler,
  showProtractor,
  showSetSquare,
  canUndo,
  canRedo,
  onSelectTool,
  onSelectStamp,
  onSelectColor,
  onAddCustomColor,
  onSelectThickness,
  onTogglePalmRejection,
  onToggleTouchScroll,
  onToggleSmartHighlighter,
  onToggleAutoShape,
  onToggleSnapToGrid,
  onSelectBlinkStyle,
  onSelectBlinkPalette,
  onSelectBlinkSpeed,
  onToggleBlinkAutoShape,
  onToggleGrid,
  onToggleRuler,
  onToggleProtractor,
  onToggleSetSquare,
  onCycleSpotlight,
  onToggleTimer,
  onToggleCalc,
  onToggleSearch,
  onToggleObsPanel,
  onOpenMathPanel,
  onOpenScratchpad,
  onExportShadSlide,
  onInsertQuickIdentity,
  onInsertBalanceScale,
  onInsertEquationCard,
  onUndo,
  onRedo,
  onEnterObsMode,
}) => {
  const [ribbonTab, setRibbonTab] = useState<RibbonTab | null>(null);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [blinkOpen, setBlinkOpen] = useState(false);
  const [solidsOpen, setSolidsOpen] = useState(false);
  const [stampsOpen, setStampsOpen] = useState(false);
  const [pickerColor, setPickerColor] = useState(activeColor);

  const paletteWrapRef = useRef<HTMLDivElement | null>(null);
  const blinkWrapRef = useRef<HTMLDivElement | null>(null);
  const solidsWrapRef = useRef<HTMLDivElement | null>(null);
  const stampsWrapRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => setPickerColor(activeColor), [activeColor]);

  useEffect(() => {
    if (!paletteOpen && !blinkOpen && !solidsOpen && !stampsOpen) return;
    const onOutside = (e: MouseEvent) => {
      if (paletteOpen && paletteWrapRef.current && !paletteWrapRef.current.contains(e.target as Node)) setPaletteOpen(false);
      if (blinkOpen && blinkWrapRef.current && !blinkWrapRef.current.contains(e.target as Node)) setBlinkOpen(false);
      if (solidsOpen && solidsWrapRef.current && !solidsWrapRef.current.contains(e.target as Node)) setSolidsOpen(false);
      if (stampsOpen && stampsWrapRef.current && !stampsWrapRef.current.contains(e.target as Node)) setStampsOpen(false);
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPaletteOpen(false);
        setBlinkOpen(false);
        setSolidsOpen(false);
        setStampsOpen(false);
      }
    };
    window.addEventListener('mousedown', onOutside);
    window.addEventListener('keydown', onEsc);
    return () => {
      window.removeEventListener('mousedown', onOutside);
      window.removeEventListener('keydown', onEsc);
    };
  }, [paletteOpen, blinkOpen, solidsOpen, stampsOpen]);

  const ribbonBtn = (
    active: boolean,
    label: string,
    Icon: React.FC<{ className?: string }>,
    onClick: () => void,
    options?: { shortcut?: string; testId?: string; tone?: 'default' | 'indigo' | 'amber' | 'emerald' },
  ) => {
    const tone = options?.tone ?? 'default';
    let cls =
      'bg-transparent border-transparent text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800';
    if (active) {
      if (tone === 'indigo') cls = 'bg-indigo-600 dark:bg-indigo-500 border-indigo-600 text-white shadow-xs';
      else if (tone === 'amber') cls = 'bg-amber-500 border-amber-500 text-slate-950 shadow-xs';
      else if (tone === 'emerald') cls = 'bg-emerald-600 border-emerald-600 text-white shadow-xs';
      else cls = 'bg-sky-700 dark:bg-sky-600 border-sky-700 dark:border-sky-500 text-white shadow-xs';
    } else if (tone === 'indigo') {
      cls = 'bg-indigo-50/80 dark:bg-indigo-950/40 border-indigo-200 dark:border-indigo-800/80 text-indigo-900 dark:text-indigo-200 hover:bg-indigo-100 dark:hover:bg-indigo-900/60';
    } else if (tone === 'amber') {
      cls = 'bg-amber-50/80 dark:bg-amber-950/35 border-amber-200 dark:border-amber-800/80 text-amber-900 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-900/50';
    }
    return (
      <button
        type="button"
        data-testid={options?.testId}
        title={options?.shortcut ? `${label} (${options.shortcut})` : label}
        aria-pressed={active}
        onClick={onClick}
        className={`h-8 px-2.5 rounded-lg border flex items-center gap-1.5 text-xs font-medium duration-75 transition-colors whitespace-nowrap shrink-0 ${cls}`}
      >
        <Icon className="w-3.5 h-3.5 shrink-0" />
        <span>{label}</span>
      </button>
    );
  };

  const renderSwatchGrid = (swatches: typeof TEACHING_COLOR_PALETTE) => (
    <div className="flex flex-wrap gap-1.5">
      {swatches.map((c) => {
        const active = activeColor.toLowerCase() === c.hex.toLowerCase();
        return (
          <button
            key={c.hex}
            type="button"
            title={c.label}
            aria-label={c.label}
            onClick={() => {
              onSelectColor(c.hex);
              setPaletteOpen(false);
            }}
            className={`w-6 h-6 rounded-full border-2 shrink-0 ${
              active
                ? 'border-slate-900 dark:border-white scale-110 ring-2 ring-sky-300'
                : 'border-white dark:border-slate-800 ring-1 ring-slate-300 dark:ring-slate-600'
            }`}
            style={{ backgroundColor: c.hex }}
          />
        );
      })}
    </div>
  );

  const colorCluster = (
    <div className="flex items-center gap-1 shrink-0 relative" ref={paletteWrapRef}>
      {QUICK_COLORS.map((hex) => {
        const active = activeColor.toLowerCase() === hex.toLowerCase();
        return (
          <button
            key={hex}
            type="button"
            aria-label={`رنگ ${hex}`}
            aria-pressed={active}
            onClick={() => onSelectColor(hex)}
            className={`w-5 h-5 rounded-full border-2 transition-transform shrink-0 ${
              active
                ? 'border-slate-900 dark:border-white scale-110'
                : 'border-white dark:border-slate-800 ring-1 ring-slate-300 dark:ring-slate-600'
            }`}
            style={{ backgroundColor: hex }}
          />
        );
      })}
      <button
        type="button"
        onClick={() => setPaletteOpen((v) => !v)}
        data-testid="open-color-palette"
        aria-expanded={paletteOpen}
        title="پالت کامل رنگ‌ها و رنگ دلخواه"
        className="h-8 px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center gap-1 text-[11px] font-medium whitespace-nowrap shrink-0"
      >
        <span className="w-3 h-3 rounded-full ring-1 ring-slate-300 dark:ring-slate-500" style={{ backgroundColor: activeColor }} />
        <Palette className="w-3.5 h-3.5" />
      </button>

      {paletteOpen && (
        <div
          data-testid="color-palette-popover"
          className="absolute top-full mt-1.5 left-0 z-50 w-[300px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl p-3 space-y-2.5 text-right"
        >
          <div className="space-y-1">
            <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">جوهر کلاسیک</div>
            {renderSwatchGrid(TEACHING_COLOR_PALETTE.filter((c) => c.group === 'ink'))}
          </div>
          <div className="space-y-1">
            <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">رنگ‌های تدریس</div>
            {renderSwatchGrid(TEACHING_COLOR_PALETTE.filter((c) => c.group === 'accent'))}
          </div>
          <div className="space-y-1">
            <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">ماژیک هایلایتر</div>
            {renderSwatchGrid(TEACHING_COLOR_PALETTE.filter((c) => c.group === 'highlighter'))}
          </div>
          {customColors.length > 0 && (
            <div className="space-y-1">
              <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">رنگ‌های ذخیره‌شده</div>
              <div className="flex flex-wrap gap-1.5">
                {customColors.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => {
                      onSelectColor(hex);
                      setPaletteOpen(false);
                    }}
                    className="w-6 h-6 rounded-full border-2 border-white dark:border-slate-800 ring-1 ring-slate-300 dark:ring-slate-600"
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>
            </div>
          )}
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
            <input
              type="color"
              value={pickerColor}
              onChange={(e) => setPickerColor(e.target.value)}
              className="w-8 h-8 rounded cursor-pointer border border-slate-200 dark:border-slate-700 bg-transparent p-0"
            />
            <span className="font-mono text-[11px] text-slate-500" dir="ltr">{pickerColor}</span>
            <button
              type="button"
              onClick={() => {
                onAddCustomColor(pickerColor);
                onSelectColor(pickerColor);
                setPaletteOpen(false);
              }}
              className="px-2.5 py-1 text-xs font-semibold text-white bg-sky-700 hover:bg-sky-800 rounded-lg"
            >
              افزودن
            </button>
          </div>
        </div>
      )}
    </div>
  );

  // Widened sliding thickness picker for effortless Surface Pen adjustment
  const thicknessSlider = (
    <div
      data-testid="thickness-slider-wrap"
      className="h-8 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 flex items-center gap-2.5 shrink-0"
    >
      <span className="text-[11px] font-medium text-slate-600 dark:text-slate-300 whitespace-nowrap">ضخامت</span>
      <input
        type="range"
        min={1}
        max={24}
        step={0.5}
        value={activeThickness}
        data-testid="thickness-slider"
        aria-label="ضخامت کشویی قلم"
        onChange={(e) => onSelectThickness(Number(e.target.value))}
        className="w-40 sm:w-52 accent-sky-700 dark:accent-sky-500 cursor-pointer h-2"
      />
      <span className="w-5 h-5 flex items-center justify-center shrink-0">
        <span
          className="rounded-full block transition-all duration-75"
          style={{
            width: Math.max(4, Math.min(18, activeThickness * 0.9)),
            height: Math.max(4, Math.min(18, activeThickness * 0.9)),
            backgroundColor: activeColor,
          }}
        />
      </span>
      <span className="text-[11px] font-mono font-semibold text-slate-700 dark:text-slate-200 tabular-nums w-8 text-center" dir="ltr">
        {activeThickness.toFixed(1)}
      </span>
    </div>
  );

  return (
    <div
      data-testid="teaching-toolbar"
      className="relative bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 shrink-0 transition-colors"
    >
      {/* Row 1: Category Ribbon Tabs + Always-Visible Global Controls */}
      <div
        className={`px-3 ${
          ribbonTab ? 'border-b border-slate-100 dark:border-slate-800/80' : ''
        } flex items-center justify-between gap-2 overflow-x-auto ui-scroll`}
      >
        <nav className="flex items-center gap-0.5 shrink-0" aria-label="دسته‌های ابزار SyPad Pro">
          {RIBBON_TABS.map((t) => {
            const active = ribbonTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                data-testid={`ribbon-tab-${t.id}`}
                aria-selected={active}
                aria-expanded={active}
                onClick={() => {
                  setRibbonTab((prev) => (prev === t.id ? null : t.id));
                  setPaletteOpen(false);
                  setBlinkOpen(false);
                  setSolidsOpen(false);
                  setStampsOpen(false);
                }}
                className={`relative h-9 px-3 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                  active
                    ? 'border-sky-700 dark:border-sky-400 text-sky-900 dark:text-white bg-sky-50/50 dark:bg-sky-950/30'
                    : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-1 shrink-0 py-1">
          <button
            type="button"
            onClick={onUndo}
            disabled={!canUndo}
            aria-label="بازگشت"
            title="بازگشت (Ctrl+Z)"
            className="h-7 w-7 rounded-md flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onRedo}
            disabled={!canRedo}
            aria-label="انجام مجدد"
            title="انجام مجدد (Ctrl+Y)"
            className="h-7 w-7 rounded-md flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>
          <div className="w-px h-4 bg-slate-200 dark:bg-slate-700 mx-0.5" />
          <button
            type="button"
            onClick={onOpenScratchpad}
            data-testid="quick-scratchpad-btn"
            title="باز کردن تخته سیاه / شطرنجی لحظه‌ای (B)"
            className="h-7 px-2.5 rounded-md bg-slate-800 dark:bg-slate-700 text-amber-300 hover:bg-slate-900 dark:hover:bg-slate-600 text-[11px] font-semibold flex items-center gap-1 whitespace-nowrap"
          >
            <Presentation className="w-3.5 h-3.5" />
            <span>تخته</span>
          </button>
          <button
            type="button"
            onClick={onToggleSearch}
            data-testid="search-toggle"
            aria-pressed={searchOpen}
            title="جست‌وجو در PDF (Ctrl+F)"
            className={`h-7 px-2 rounded-md text-[11px] font-medium flex items-center gap-1 whitespace-nowrap ${
              searchOpen
                ? 'bg-sky-100 dark:bg-sky-900/60 text-sky-900 dark:text-sky-100'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Search className="w-3.5 h-3.5" />
            <span className="hidden lg:inline">جست‌وجو</span>
          </button>
          <button
            type="button"
            onClick={onToggleCalc}
            data-testid="calc-toggle"
            aria-pressed={calcOpen}
            title="ماشین‌حساب علمی"
            className={`h-7 px-2 rounded-md text-[11px] font-medium flex items-center gap-1 whitespace-nowrap ${
              calcOpen
                ? 'bg-sky-100 dark:bg-sky-900/60 text-sky-900 dark:text-sky-100'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Calculator className="w-3.5 h-3.5" />
            <span className="hidden lg:inline">ماشین‌حساب</span>
          </button>
          <button
            type="button"
            onClick={onEnterObsMode}
            data-testid="obs-mode-btn"
            title="حالت تمام‌صفحه ضبط OBS (F11)"
            className="h-7 px-2 rounded-md border border-slate-200 dark:border-slate-700 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1 whitespace-nowrap"
          >
            <Maximize2 className="w-3 h-3" />
            <span>OBS</span>
          </button>
        </div>
      </div>

      {/* Row 2: Active Category Deck (collapsed by default to maximize canvas area) */}
      {ribbonTab !== null && (
      <div
        data-testid="ribbon-drawer"
        className="px-3 py-1.5 min-h-[46px] flex flex-wrap items-center gap-1.5 bg-slate-50/50 dark:bg-slate-900/70"
      >
        {ribbonTab === 'write' && (
          <>
            {ribbonBtn(activeTool === 'select', 'انتخاب و جابه‌جایی', MousePointer2, () => onSelectTool('select'), { shortcut: 'V', testId: 'tool-select' })}
            {ribbonBtn(activeTool === 'pen', 'قلم', PenTool, () => onSelectTool('pen'), { shortcut: 'P' })}
            {ribbonBtn(activeTool === 'highlighter', 'هایلایتر', Highlighter, () => onSelectTool('highlighter'), { shortcut: 'H' })}
            {ribbonBtn(activeTool === 'eraser', 'پاک‌کن', Eraser, () => onSelectTool('eraser'), { shortcut: 'E' })}
            {ribbonBtn(activeTool === 'blink', 'چشمک‌زن', Focus, () => onSelectTool('blink'), { shortcut: 'K' })}
            <div className="w-px h-5 bg-slate-200 dark:bg-slate-700 mx-0.5 hidden sm:block" />
            {ribbonBtn(activeTool === 'text', 'متن', Type, () => onSelectTool('text'))}
            {ribbonBtn(activeTool === 'note', 'یادداشت', StickyNote, () => onSelectTool('note'), { testId: 'tool-note' })}
            {ribbonBtn(activeTool === 'caption', 'زیرنویس', MessageSquareText, () => onSelectTool('caption'), { testId: 'tool-caption' })}
            <div className="w-px h-5 bg-slate-200 dark:bg-slate-700 mx-0.5 hidden sm:block" />
            {thicknessSlider}
            {colorCluster}
          </>
        )}

        {ribbonTab === 'teach' && (
          <>
            {ribbonBtn(activeTool === 'laser', 'نشانگر لیزری', Pointer, () => onSelectTool('laser'), { shortcut: 'L' })}
            {ribbonBtn(activeTool === 'mask', 'پرده پاسخ', EyeOff, () => onSelectTool('mask'))}
            {ribbonBtn(activeTool === 'step', 'شماره‌گذار مراحل', ListOrdered, () => onSelectTool('step'), { testId: 'tool-step' })}
            {ribbonBtn(spotlightMode !== 'off', spotlightMode === 'band' ? 'نورافکن: نواری' : spotlightMode === 'circle' ? 'نورافکن: دایره' : 'نورافکن تمرکز', Flashlight, onCycleSpotlight, { testId: 'spotlight-toggle', tone: 'amber' })}
            {ribbonBtn(timerOpen, 'تایمر حل تمرین', Timer, onToggleTimer, { testId: 'timer-toggle' })}
            {ribbonBtn(activeTool === 'blink', 'دورخط چشمک‌زن', Focus, () => onSelectTool('blink'), { shortcut: 'K' })}
            <div className="w-px h-5 bg-slate-200 dark:bg-slate-700 mx-0.5 hidden sm:block" />
            {ribbonBtn(false, 'تخته لحظه‌ای (B)', Presentation, onOpenScratchpad)}
            {ribbonBtn(obsPanelOpen, 'کنترل OBS Studio', Radio, onToggleObsPanel, { testId: 'obs-panel-toggle', tone: 'emerald' })}
            {ribbonBtn(false, 'اسلاید خلاصه شاد', Share2, onExportShadSlide, { tone: 'indigo' })}

            {/* Colorful Blink Settings Popover */}
            <div className="relative shrink-0" ref={blinkWrapRef}>
              <button
                type="button"
                onClick={() => setBlinkOpen((v) => !v)}
                data-testid="blink-options-trigger"
                className="h-8 px-2.5 rounded-lg border border-fuchsia-300 dark:border-fuchsia-700 bg-fuchsia-50 dark:bg-fuchsia-950/50 text-fuchsia-900 dark:text-fuchsia-200 text-xs font-medium flex items-center gap-1.5 whitespace-nowrap"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>تنظیمات چشمک‌زن</span>
              </button>
              {blinkOpen && (
                <div
                  data-testid="blink-options-popover"
                  className="absolute top-full mt-1.5 right-0 z-50 w-[290px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl p-3 space-y-2.5 text-right"
                >
                  <div className="grid grid-cols-2 gap-1.5">
                    {BLINK_STYLES.map((st) => (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => onSelectBlinkStyle(st.id)}
                        className={`p-1.5 rounded-lg border text-right text-[11px] font-medium ${
                          blinkStyle === st.id
                            ? 'bg-sky-50 dark:bg-sky-900/50 border-sky-500 text-sky-950 dark:text-white'
                            : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {st.label}
                      </button>
                    ))}
                  </div>
                  {blinkStyle !== 'solid' && (
                    <div className="grid grid-cols-3 gap-1.5">
                      {(Object.keys(BLINK_PALETTES) as BlinkPalette[]).map((pk) => (
                        <button
                          key={pk}
                          type="button"
                          onClick={() => onSelectBlinkPalette(pk)}
                          className={`p-1.5 rounded-lg border text-[10px] font-medium ${
                            blinkPalette === pk ? 'border-slate-900 dark:border-sky-400' : 'border-slate-200 dark:border-slate-700'
                          }`}
                        >
                          <div className="h-2 w-full rounded-full mb-1" style={{ background: `linear-gradient(90deg, ${BLINK_PALETTES[pk].colors.join(', ')})` }} />
                          {BLINK_PALETTES[pk].label}
                        </button>
                      ))}
                    </div>
                  )}
                  <div className="grid grid-cols-3 gap-1 bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg">
                    {(Object.keys(BLINK_SPEEDS) as BlinkSpeed[]).map((spd) => (
                      <button
                        key={spd}
                        type="button"
                        onClick={() => onSelectBlinkSpeed(spd)}
                        className={`py-1 rounded text-[11px] font-medium ${
                          blinkSpeed === spd ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs' : 'text-slate-500'
                        }`}
                      >
                        {BLINK_SPEEDS[spd].label}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={onToggleBlinkAutoShape}
                    className={`w-full px-2.5 py-1.5 rounded-lg border text-[11px] font-medium flex justify-between ${
                      blinkAutoShape ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-300 dark:border-emerald-700 text-emerald-900 dark:text-emerald-200' : 'border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <span>تبدیل حلقه دستی به بیضی صاف</span>
                    <span>{blinkAutoShape ? 'روشن' : 'خاموش'}</span>
                  </button>
                </div>
              )}
            </div>
          </>
        )}

        {ribbonTab === 'geometry' && (
          <>
            {ribbonBtn(activeTool === 'line', 'خط', Minus, () => onSelectTool('line'))}
            {ribbonBtn(activeTool === 'arrow', 'فلش', ArrowRight, () => onSelectTool('arrow'))}
            {ribbonBtn(activeTool === 'rect', 'مستطیل', Square, () => onSelectTool('rect'))}
            {ribbonBtn(activeTool === 'ellipse', 'دایره', Circle, () => onSelectTool('ellipse'))}
            {ribbonBtn(activeTool === 'triangle', 'مثلث', Triangle, () => onSelectTool('triangle'))}
            {ribbonBtn(activeTool === 'rightTriangle', 'قائم‌الزاویه', Triangle, () => onSelectTool('rightTriangle'))}
            {ribbonBtn(activeTool === 'parallelogram', 'متوازی‌الاضلاع', Square, () => onSelectTool('parallelogram'))}
            {ribbonBtn(activeTool === 'trapezoid', 'ذوزنقه', Square, () => onSelectTool('trapezoid'))}

            {/* 3D Geometric Solids Popover */}
            <div className="relative shrink-0" ref={solidsWrapRef}>
              <button
                type="button"
                onClick={() => setSolidsOpen((v) => !v)}
                data-testid="solids-popover-trigger"
                className="h-8 px-2.5 rounded-lg border border-indigo-200 dark:border-indigo-700 bg-indigo-50/90 dark:bg-indigo-950/50 text-indigo-900 dark:text-indigo-200 hover:bg-indigo-100 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap"
              >
                <Box className="w-3.5 h-3.5" />
                <span>حجم‌های سه‌بعدی (۷)</span>
              </button>
              {solidsOpen && (
                <div
                  data-testid="solids-popover"
                  className="absolute top-full mt-1.5 right-0 z-50 w-[308px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl p-3 space-y-2 text-right"
                >
                  <div className="text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                    حجم‌های هندسی (فصل ششم)
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {SOLID_3D_KINDS.map((solid) => (
                      <button
                        key={solid.kind}
                        type="button"
                        data-testid={`solid-btn-${solid.kind}`}
                        onClick={() => {
                          onSelectTool(solid.kind);
                          setSolidsOpen(false);
                        }}
                        className={`p-2 rounded-lg border flex items-center gap-2 text-right ${
                          activeTool === solid.kind
                            ? 'bg-indigo-50 dark:bg-indigo-950/70 border-indigo-500 text-indigo-950 dark:text-indigo-100'
                            : 'bg-slate-50/70 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        <SolidMiniIcon kind={solid.kind} className="w-7 h-7 shrink-0 text-indigo-600 dark:text-indigo-400" />
                        <div className="min-w-0">
                          <div className="text-[11px] font-semibold truncate">{solid.label}</div>
                          <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400" dir="ltr">{solid.formula}</div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="w-px h-5 bg-slate-200 dark:bg-slate-700 mx-0.5 hidden sm:block" />
            {ribbonBtn(showRuler, 'خط‌کش', Ruler, onToggleRuler)}
            {ribbonBtn(showProtractor, 'نقاله', Compass, onToggleProtractor)}
            {ribbonBtn(showSetSquare, 'گونیا', Triangle, onToggleSetSquare)}
          </>
        )}

            {ribbonTab === 'smart' && (
          <>
            {ribbonBtn(touchScrollMode, `اسکرول با انگشت: ${touchScrollMode ? 'روشن' : 'خاموش'}`, Hand, onToggleTouchScroll, { testId: 'smart-touch-scroll', tone: 'emerald' })}
            {ribbonBtn(autoShape, `تشخیص خودکار شکل: ${autoShape ? 'روشن' : 'خاموش'}`, Wand2, onToggleAutoShape, { testId: 'autoshape-toggle', tone: 'emerald' })}
            {ribbonBtn(smartHighlighter, `هایلایتر صاف‌شونده هوشمند: ${smartHighlighter ? 'روشن' : 'خاموش'}`, Highlighter, onToggleSmartHighlighter)}
            {ribbonBtn(snapToGrid, `چسبیدن به شطرنجی: ${snapToGrid ? 'روشن' : 'خاموش'}`, Magnet, onToggleSnapToGrid)}
            {ribbonBtn(showGrid, `خط‌کشی شطرنجی: ${showGrid ? 'روشن' : 'خاموش'}`, Grid3X3, onToggleGrid, { shortcut: 'G' })}
            {ribbonBtn(palmRejection, `رد کف دست: ${palmRejection ? 'فعال' : 'غیرفعال'}`, Hand, onTogglePalmRejection)}
            <span className="text-[11px] text-slate-500 dark:text-slate-400 mr-2 hidden xl:inline">
              چرخاندن انتهای قلم Surface به‌صورت خودکار پاک‌کن را فعال می‌کند.
            </span>
          </>
        )}

        {ribbonTab === 'math' && (
          <>
            {ribbonBtn(calcOpen, 'ماشین‌حساب علمی', Calculator, onToggleCalc)}
            {ribbonBtn(mathPanelOpen, 'ب‌م‌م، ک‌م‌م و تجزیه', Binary, () => onOpenMathPanel('numberTheory'), { testId: 'open-gcd-panel', tone: 'indigo' })}

            {/* Full 12 Math & Geometry Stamps Popover */}
            <div className="relative shrink-0" ref={stampsWrapRef}>
              <button
                type="button"
                onClick={() => setStampsOpen((v) => !v)}
                data-testid="stamps-popover-trigger"
                className="h-8 px-2.5 rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50/90 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap"
              >
                <Stamp className="w-3.5 h-3.5" />
                <span>مهرها و نمادها ({toPersianDigits(MATH_STAMPS.length)})</span>
              </button>
              {stampsOpen && (
                <div
                  data-testid="stamps-popover"
                  className="absolute top-full mt-1.5 right-0 z-50 w-[308px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl p-3 space-y-2 text-right"
                >
                  <div className="grid grid-cols-2 gap-1.5">
                    {MATH_STAMPS.map((st) => (
                      <button
                        key={st.kind}
                        type="button"
                        data-testid={`stamp-btn-${st.kind}`}
                        onClick={() => {
                          onSelectStamp(st.kind);
                          onSelectTool('stamp');
                          setStampsOpen(false);
                        }}
                        className={`px-2 py-1.5 rounded-lg border flex items-center gap-2 text-right ${
                          activeTool === 'stamp' && selectedStamp === st.kind
                            ? 'bg-amber-50 dark:bg-amber-950/60 border-amber-500'
                            : 'bg-slate-50/70 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        <span className="text-xs font-bold min-w-[26px] text-center" style={{ color: st.defaultColor }}>{st.glyph}</span>
                        <span className="text-[11px] font-medium truncate">{st.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {ribbonBtn(activeTool === 'stamp' && selectedStamp === 'fraction', 'قالب کسر', Plus, () => {
              onSelectStamp('fraction');
              onSelectTool('stamp');
            })}
            {ribbonBtn(activeTool === 'stamp' && selectedStamp === 'sqrt', 'رادیکال', Sigma, () => {
              onSelectStamp('sqrt');
              onSelectTool('stamp');
            })}
            {ribbonBtn(activeTool === 'stamp' && selectedStamp === 'power', 'توان', Sparkles, () => {
              onSelectStamp('power');
              onSelectTool('stamp');
            })}
          </>
        )}

        {ribbonTab === 'algebra' && (
          <>
            {ribbonBtn(false, 'ترازوی تعادل معادله', Scale, onInsertBalanceScale, { tone: 'amber', testId: 'quick-balance-scale' })}
            {ribbonBtn(false, 'کارت حل مرحله‌ای معادله', Sigma, onInsertEquationCard)}
            {ribbonBtn(false, '(a + b)²', Sigma, () => onInsertQuickIdentity('مربع دو جمله‌ای', '(a + b)² = a² + 2ab + b²'))}
            {ribbonBtn(false, '(a − b)²', Sigma, () => onInsertQuickIdentity('مربع تفریق', '(a − b)² = a² − 2ab + b²'))}
            {ribbonBtn(false, 'اتحاد مزدوج', Sigma, () => onInsertQuickIdentity('اتحاد مزدوج', '(a + b)(a − b) = a² − b²'))}
            {ribbonBtn(false, 'جمله مشترک', Sigma, () => onInsertQuickIdentity('جمله مشترک', '(x + a)(x + b) = x² + (a+b)x + ab'))}
            {ribbonBtn(false, 'فیثاغورس', Triangle, () => onInsertQuickIdentity('رابطه فیثاغورس', 'c² = a² + b²'))}
            {ribbonBtn(mathPanelOpen, 'پنل کامل جبر و اتحادها', Plus, () => onOpenMathPanel('algebra'), { tone: 'indigo' })}
          </>
        )}

        {ribbonTab === 'graphs' && (
          <>
            {ribbonBtn(activeTool === 'numberLine', 'محور اعداد صحیح', Minus, () => onSelectTool('numberLine'))}
            {ribbonBtn(activeTool === 'coordinateAxis', 'دستگاه مختصات', Move, () => onSelectTool('coordinateAxis'))}
            {ribbonBtn(activeTool === 'stamp' && selectedStamp === 'numberLine10', 'مهر محور ۵- تا ۵+', ArrowRight, () => {
              onSelectStamp('numberLine10');
              onSelectTool('stamp');
            })}
            <div className="w-px h-5 bg-slate-200 dark:bg-slate-700 mx-0.5 hidden sm:block" />
            {ribbonBtn(mathPanelOpen, 'رسم نمودار خطی y = ax + b', LineChart, () => onOpenMathPanel('graph'), { tone: 'indigo', testId: 'open-graph-panel' })}
            {ribbonBtn(false, 'نمودار ستونی و دایره‌ای', BarChart3, () => onOpenMathPanel('graph'))}
            {ribbonBtn(showGrid, 'صفحه شطرنجی', Grid3X3, onToggleGrid, { shortcut: 'G' })}
          </>
        )}

        <button
          type="button"
          data-testid="ribbon-collapse-btn"
          onClick={() => setRibbonTab(null)}
          aria-label="بستن نوار ابزار"
          title="بستن کشوی ابزار برای فضای بیشتر"
          className="mr-auto h-7 w-7 rounded-md flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-800 shrink-0"
        >
          <ChevronUp className="w-4 h-4" />
        </button>
      </div>
      )}
    </div>
  );
};
