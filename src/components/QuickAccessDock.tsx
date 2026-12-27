import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Calculator,
  Check,
  Circle,
  Compass,
  Eraser,
  EyeOff,
  Flashlight,
  Focus,
  Grid3X3,
  GripHorizontal,
  GripVertical,
  Hand,
  Highlighter,
  ListOrdered,
  Minus,
  MousePointer2,
  PenTool,
  Plus,
  Pointer,
  Presentation,
  Redo2,
  RotateCcw,
  Ruler,
  Search,
  SlidersHorizontal,
  Square,
  StickyNote,
  Timer,
  Triangle,
  Type,
  Undo2,
  Wand2,
  X,
} from 'lucide-react';
import type { DrawingTool, SpotlightMode } from '../lib/sypadCore';
import {
  clampDockPosition,
  DEFAULT_QUICK_DOCK_ITEMS,
  moveDockItemId,
  QUICK_DOCK_CATALOG,
  sanitizeDockItems,
  toggleDockItemId,
  type DockPosition,
  type QuickDockItemId,
  type QuickDockOrientation,
} from '../lib/quickDock';

const POS_STORAGE_KEY = 'sypad_dock_pos_v1';
const ITEMS_STORAGE_KEY = 'sypad_dock_items_v1';
const ORIENT_STORAGE_KEY = 'sypad_dock_orient_v1';

const GROUP_LABELS: Record<'core' | 'draw' | 'teach' | 'tools', string> = {
  core: 'ابزارهای پرمصرف',
  draw: 'رسم و یادداشت',
  teach: 'ابزارهای تدریس',
  tools: 'ابزارهای کمکی',
};

interface QuickAccessDockProps {
  activeTool: DrawingTool;
  touchScrollMode: boolean;
  showGrid: boolean;
  showRuler: boolean;
  showProtractor: boolean;
  showSetSquare: boolean;
  spotlightMode: SpotlightMode;
  timerOpen: boolean;
  calcOpen: boolean;
  searchOpen: boolean;
  autoShape: boolean;
  palmRejection: boolean;
  canUndo: boolean;
  canRedo: boolean;
  onSelectTool: (tool: DrawingTool) => void;
  onOpenScratchpad: () => void;
  onToggleTouchScroll: () => void;
  onToggleGrid: () => void;
  onToggleRuler: () => void;
  onToggleProtractor: () => void;
  onToggleSetSquare: () => void;
  onCycleSpotlight: () => void;
  onToggleTimer: () => void;
  onToggleCalc: () => void;
  onToggleSearch: () => void;
  onToggleAutoShape: () => void;
  onTogglePalmRejection: () => void;
  onUndo: () => void;
  onRedo: () => void;
}

function defaultDockPosition(): DockPosition {
  if (typeof window === 'undefined') return { x: 14, y: 200 };
  return { x: 14, y: Math.max(124, Math.round(window.innerHeight * 0.5 - 190)) };
}

/**
 * Draggable, customizable floating quick-access dock.
 * Users can drag it anywhere in the viewport, flip between vertical/horizontal,
 * and add/remove/reorder any favorite tools with persistent localStorage state.
 */
export const QuickAccessDock: React.FC<QuickAccessDockProps> = ({
  activeTool,
  touchScrollMode,
  showGrid,
  showRuler,
  showProtractor,
  showSetSquare,
  spotlightMode,
  timerOpen,
  calcOpen,
  searchOpen,
  autoShape,
  palmRejection,
  canUndo,
  canRedo,
  onSelectTool,
  onOpenScratchpad,
  onToggleTouchScroll,
  onToggleGrid,
  onToggleRuler,
  onToggleProtractor,
  onToggleSetSquare,
  onCycleSpotlight,
  onToggleTimer,
  onToggleCalc,
  onToggleSearch,
  onToggleAutoShape,
  onTogglePalmRejection,
  onUndo,
  onRedo,
}) => {
  const [pos, setPos] = useState<DockPosition>(() => {
    try {
      const raw = localStorage.getItem(POS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (typeof parsed?.x === 'number' && typeof parsed?.y === 'number') {
          return { x: parsed.x, y: parsed.y };
        }
      }
    } catch {
      // Ignore storage failures
    }
    return defaultDockPosition();
  });

  const [items, setItems] = useState<QuickDockItemId[]>(() => {
    try {
      const raw = localStorage.getItem(ITEMS_STORAGE_KEY);
      if (raw) return sanitizeDockItems(JSON.parse(raw));
    } catch {
      // Ignore storage failures
    }
    return [...DEFAULT_QUICK_DOCK_ITEMS];
  });

  const [orientation, setOrientation] = useState<QuickDockOrientation>(() => {
    try {
      const raw = localStorage.getItem(ORIENT_STORAGE_KEY);
      if (raw === 'horizontal' || raw === 'vertical') return raw;
    } catch {
      // Ignore storage failures
    }
    return 'vertical';
  });

  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [dragging, setDragging] = useState(false);

  const dockRef = useRef<HTMLElement | null>(null);
  const popoverRef = useRef<HTMLDivElement | null>(null);
  const dragStateRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(null);

  // Keep dock inside viewport on mount, resize, or orientation/items change
  useEffect(() => {
    const reclamp = () => {
      const el = dockRef.current;
      const w = el ? el.offsetWidth : 52;
      const h = el ? el.offsetHeight : 340;
      setPos((prev) => clampDockPosition(prev, w, h, window.innerWidth, window.innerHeight));
    };
    reclamp();
    window.addEventListener('resize', reclamp);
    return () => window.removeEventListener('resize', reclamp);
  }, [orientation, items.length]);

  useEffect(() => {
    try {
      localStorage.setItem(POS_STORAGE_KEY, JSON.stringify(pos));
    } catch {
      // Ignore storage failures
    }
  }, [pos]);

  useEffect(() => {
    try {
      localStorage.setItem(ITEMS_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage failures
    }
  }, [items]);

  useEffect(() => {
    try {
      localStorage.setItem(ORIENT_STORAGE_KEY, orientation);
    } catch {
      // Ignore storage failures
    }
  }, [orientation]);

  useEffect(() => {
    if (!customizeOpen) return;
    const onOutside = (e: MouseEvent) => {
      if (
        popoverRef.current &&
        !popoverRef.current.contains(e.target as Node) &&
        dockRef.current &&
        !dockRef.current.contains(e.target as Node)
      ) {
        setCustomizeOpen(false);
      }
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setCustomizeOpen(false);
    };
    window.addEventListener('mousedown', onOutside);
    window.addEventListener('keydown', onEsc);
    return () => {
      window.removeEventListener('mousedown', onOutside);
      window.removeEventListener('keydown', onEsc);
    };
  }, [customizeOpen]);

  const handleDragPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStateRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: pos.x,
      origY: pos.y,
    };
    setDragging(true);
  };

  const handleDragPointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const st = dragStateRef.current;
    if (!st) return;
    e.stopPropagation();
    const el = dockRef.current;
    const w = el ? el.offsetWidth : 52;
    const h = el ? el.offsetHeight : 340;
    const next = clampDockPosition(
      {
        x: st.origX + (e.clientX - st.startX),
        y: st.origY + (e.clientY - st.startY),
      },
      w,
      h,
      window.innerWidth,
      window.innerHeight,
    );
    setPos(next);
  };

  const handleDragPointerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!dragStateRef.current) return;
    e.stopPropagation();
    dragStateRef.current = null;
    setDragging(false);
  };

  const getItemConfig = (id: QuickDockItemId) => {
    switch (id) {
      case 'pen':
        return { label: 'قلم', shortcut: 'P', Icon: PenTool, active: activeTool === 'pen', onClick: () => onSelectTool('pen'), testId: 'quick-tool-pen', tone: 'sky' as const };
      case 'highlighter':
        return { label: 'هایلایتر', shortcut: 'H', Icon: Highlighter, active: activeTool === 'highlighter', onClick: () => onSelectTool('highlighter'), testId: 'quick-tool-highlighter', tone: 'sky' as const };
      case 'eraser':
        return { label: 'پاک‌کن', shortcut: 'E', Icon: Eraser, active: activeTool === 'eraser', onClick: () => onSelectTool('eraser'), testId: 'quick-tool-eraser', tone: 'sky' as const };
      case 'select':
        return { label: 'انتخاب و جابه‌جایی', shortcut: 'V', Icon: MousePointer2, active: activeTool === 'select', onClick: () => onSelectTool('select'), testId: 'quick-tool-select', tone: 'sky' as const };
      case 'blink':
        return { label: 'دورخط چشمک‌زن', shortcut: 'K', Icon: Focus, active: activeTool === 'blink', onClick: () => onSelectTool('blink'), testId: 'quick-tool-blink', tone: 'sky' as const };
      case 'laser':
        return { label: 'نشانگر لیزری', shortcut: 'L', Icon: Pointer, active: activeTool === 'laser', onClick: () => onSelectTool('laser'), testId: 'quick-tool-laser', tone: 'sky' as const };
      case 'scratchpad':
        return { label: 'تخته لحظه‌ای / سیاه', shortcut: 'B', Icon: Presentation, active: false, onClick: onOpenScratchpad, testId: 'quick-dock-scratchpad', tone: 'board' as const };
      case 'touchScroll':
        return {
          label: touchScrollMode ? 'اسکرول با انگشت: روشن' : 'اسکرول با انگشت: خاموش',
          Icon: Hand,
          active: touchScrollMode,
          onClick: onToggleTouchScroll,
          testId: 'touch-scroll-toggle',
          tone: 'emerald' as const,
        };
      case 'text':
        return { label: 'متن', Icon: Type, active: activeTool === 'text', onClick: () => onSelectTool('text'), tone: 'sky' as const };
      case 'note':
        return { label: 'یادداشت', Icon: StickyNote, active: activeTool === 'note', onClick: () => onSelectTool('note'), tone: 'sky' as const };
      case 'mask':
        return { label: 'پرده پاسخ', Icon: EyeOff, active: activeTool === 'mask', onClick: () => onSelectTool('mask'), tone: 'sky' as const };
      case 'step':
        return { label: 'شماره‌گذار مراحل', Icon: ListOrdered, active: activeTool === 'step', onClick: () => onSelectTool('step'), tone: 'sky' as const };
      case 'line':
        return { label: 'خط راست', Icon: Minus, active: activeTool === 'line', onClick: () => onSelectTool('line'), tone: 'sky' as const };
      case 'arrow':
        return { label: 'فلش', Icon: ArrowRight, active: activeTool === 'arrow', onClick: () => onSelectTool('arrow'), tone: 'sky' as const };
      case 'rect':
        return { label: 'مستطیل', Icon: Square, active: activeTool === 'rect', onClick: () => onSelectTool('rect'), tone: 'sky' as const };
      case 'ellipse':
        return { label: 'دایره / بیضی', Icon: Circle, active: activeTool === 'ellipse', onClick: () => onSelectTool('ellipse'), tone: 'sky' as const };
      case 'triangle':
        return { label: 'مثلث', Icon: Triangle, active: activeTool === 'triangle', onClick: () => onSelectTool('triangle'), tone: 'sky' as const };
      case 'grid':
        return { label: 'خط‌کشی شطرنجی', shortcut: 'G', Icon: Grid3X3, active: showGrid, onClick: onToggleGrid, tone: 'sky' as const };
      case 'ruler':
        return { label: 'خط‌کش', Icon: Ruler, active: showRuler, onClick: onToggleRuler, tone: 'sky' as const };
      case 'protractor':
        return { label: 'نقاله', Icon: Compass, active: showProtractor, onClick: onToggleProtractor, tone: 'sky' as const };
      case 'setSquare':
        return { label: 'گونیا', Icon: Triangle, active: showSetSquare, onClick: onToggleSetSquare, tone: 'sky' as const };
      case 'spotlight':
        return { label: 'نورافکن تمرکز', Icon: Flashlight, active: spotlightMode !== 'off', onClick: onCycleSpotlight, tone: 'amber' as const };
      case 'timer':
        return { label: 'تایمر حل تمرین', Icon: Timer, active: timerOpen, onClick: onToggleTimer, tone: 'sky' as const };
      case 'calc':
        return { label: 'ماشین‌حساب علمی', Icon: Calculator, active: calcOpen, onClick: onToggleCalc, tone: 'sky' as const };
      case 'search':
        return { label: 'جست‌وجو در PDF', shortcut: 'Ctrl+F', Icon: Search, active: searchOpen, onClick: onToggleSearch, tone: 'sky' as const };
      case 'undo':
        return { label: 'بازگشت', shortcut: 'Ctrl+Z', Icon: Undo2, active: false, disabled: !canUndo, onClick: onUndo, tone: 'sky' as const };
      case 'redo':
        return { label: 'انجام مجدد', shortcut: 'Ctrl+Y', Icon: Redo2, active: false, disabled: !canRedo, onClick: onRedo, tone: 'sky' as const };
      case 'autoShape':
        return { label: 'تشخیص خودکار شکل', Icon: Wand2, active: autoShape, onClick: onToggleAutoShape, tone: 'emerald' as const };
      case 'palmRejection':
        return { label: 'رد کف دست', Icon: Hand, active: palmRejection, onClick: onTogglePalmRejection, tone: 'emerald' as const };
    }
  };

  // Place customize popover intelligently inside viewport without covering the dock itself
  const popoverStyle: React.CSSProperties = {};
  if (typeof window !== 'undefined') {
    const isHorizMode = orientation === 'horizontal';
    const openRight = pos.x < window.innerWidth / 2;
    const openBelow = pos.y < window.innerHeight / 2;
    if (isHorizMode) {
      const clampedLeft = Math.max(12, Math.min(pos.x, window.innerWidth - 320));
      popoverStyle.left = clampedLeft;
      if (openBelow) {
        popoverStyle.top = Math.min(window.innerHeight - 430, pos.y + 60);
      } else {
        popoverStyle.bottom = Math.min(window.innerHeight - 12, window.innerHeight - pos.y + 12);
      }
    } else {
      popoverStyle.left = openRight ? pos.x + 60 : undefined;
      popoverStyle.right = openRight ? undefined : Math.max(12, window.innerWidth - pos.x + 12);
      popoverStyle.top = openBelow ? Math.max(12, Math.min(pos.y, window.innerHeight - 430)) : undefined;
      popoverStyle.bottom = openBelow ? undefined : Math.max(12, Math.min(window.innerHeight - pos.y - 44, window.innerHeight - 430));
    }
  }

  const isHoriz = orientation === 'horizontal';

  return (
    <>
      <aside
        ref={dockRef}
        data-testid="quick-access-dock"
        data-orientation={orientation}
        aria-label="نوار دسترسی سریع قابل جابه‌جایی"
        style={{ left: pos.x, top: pos.y }}
        className={`fixed z-30 flex ${
          isHoriz ? 'flex-row' : 'flex-col'
        } items-center gap-1 p-1.5 rounded-2xl bg-white/94 dark:bg-slate-900/94 backdrop-blur-md border ${
          dragging
            ? 'border-sky-500 shadow-2xl scale-[1.02]'
            : 'border-slate-200 dark:border-slate-700 shadow-lg'
        } transition-shadow select-none max-w-[calc(100vw-16px)] max-h-[calc(100vh-16px)] overflow-auto ui-scroll`}
      >
        {/* Drag Handle */}
        <button
          type="button"
          data-testid="quick-dock-drag-handle"
          aria-label="جابه‌جایی نوار دسترسی سریع"
          title="بگیرید و به هر جای صفحه منتقل کنید"
          onPointerDown={handleDragPointerDown}
          onPointerMove={handleDragPointerMove}
          onPointerUp={handleDragPointerUp}
          onPointerCancel={handleDragPointerUp}
          className={`${
            isHoriz ? 'w-5 h-8' : 'w-8 h-5'
          } rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-grab active:cursor-grabbing touch-none shrink-0`}
        >
          {isHoriz ? <GripVertical className="w-3.5 h-3.5" /> : <GripHorizontal className="w-3.5 h-3.5" />}
        </button>

        {/* Pinned Tool Buttons */}
        {items.map((id) => {
          const cfg = getItemConfig(id);
          const { Icon } = cfg;
          let cls =
            'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white';
          if (cfg.tone === 'board') {
            cls = 'bg-slate-800 dark:bg-slate-700 text-amber-300 hover:bg-slate-900 dark:hover:bg-slate-600 shadow-xs';
          } else if (cfg.active) {
            if (cfg.tone === 'emerald') cls = 'bg-emerald-600 text-white shadow-sm';
            else if (cfg.tone === 'amber') cls = 'bg-amber-500 text-slate-950 shadow-sm';
            else cls = 'bg-sky-700 dark:bg-sky-600 text-white shadow-sm';
          }
          return (
            <button
              key={id}
              type="button"
              data-testid={cfg.testId ?? `quick-item-${id}`}
              disabled={cfg.disabled}
              aria-label={cfg.shortcut ? `${cfg.label} (${cfg.shortcut})` : cfg.label}
              aria-pressed={cfg.active}
              title={cfg.shortcut ? `${cfg.label} (${cfg.shortcut})` : cfg.label}
              onClick={cfg.onClick}
              className={`w-9 h-9 rounded-xl flex items-center justify-center transition-colors disabled:opacity-35 shrink-0 ${cls}`}
            >
              <Icon className="w-4 h-4" />
            </button>
          );
        })}

        <div className={`${isHoriz ? 'w-px h-6 mx-0.5' : 'w-6 h-px my-0.5'} bg-slate-200 dark:bg-slate-700 shrink-0`} />

        {/* Customize Dock Button */}
        <button
          type="button"
          data-testid="quick-dock-customize-btn"
          aria-label="شخصی‌سازی نوار دسترسی سریع"
          aria-expanded={customizeOpen}
          title="افزودن، حذف یا تغییر جهت ابزارهای نوار"
          onClick={() => setCustomizeOpen((v) => !v)}
          className={`w-8 h-8 rounded-xl flex items-center justify-center transition-colors shrink-0 ${
            customizeOpen
              ? 'bg-sky-100 dark:bg-sky-900/60 text-sky-800 dark:text-sky-200'
              : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          {customizeOpen ? <X className="w-3.5 h-3.5" /> : <SlidersHorizontal className="w-3.5 h-3.5" />}
        </button>
      </aside>

      {/* Customization Popover */}
      {customizeOpen && (
        <div
          ref={popoverRef}
          data-testid="quick-dock-customize-popover"
          style={popoverStyle}
          className="fixed z-50 w-[304px] max-h-[420px] overflow-y-auto ui-scroll rounded-2xl border border-slate-200 dark:border-slate-700 bg-white/98 dark:bg-slate-900/98 backdrop-blur-md shadow-2xl p-3.5 space-y-3 text-right text-slate-900 dark:text-slate-100"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold">شخصی‌سازی دسترسی سریع</span>
            <button
              type="button"
              onClick={() => setCustomizeOpen(false)}
              aria-label="بستن"
              className="p-1 rounded-md text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Orientation & Reset Controls */}
          <div className="flex items-center gap-1.5">
            <div className="flex-1 grid grid-cols-2 gap-1 bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg text-[11px]">
              <button
                type="button"
                data-testid="dock-orient-vertical"
                onClick={() => setOrientation('vertical')}
                className={`py-1 rounded font-medium ${
                  orientation === 'vertical'
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                عمودی
              </button>
              <button
                type="button"
                data-testid="dock-orient-horizontal"
                onClick={() => setOrientation('horizontal')}
                className={`py-1 rounded font-medium ${
                  orientation === 'horizontal'
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                افقی
              </button>
            </div>
            <button
              type="button"
              data-testid="dock-reset-btn"
              onClick={() => {
                setItems([...DEFAULT_QUICK_DOCK_ITEMS]);
                setOrientation('vertical');
                setPos(defaultDockPosition());
              }}
              title="بازنشانی جایگاه و ابزارها"
              className="h-7 px-2 rounded-lg border border-slate-200 dark:border-slate-700 text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1 shrink-0"
            >
              <RotateCcw className="w-3 h-3" />
              <span>بازنشانی</span>
            </button>
          </div>

          {/* Current Pinned Items (Reorder / Quick Remove) */}
          <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
            <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              ابزارهای فعلی نوار ({items.length})
            </div>
            <div className="space-y-1 max-h-36 overflow-y-auto ui-scroll pl-0.5">
              {items.map((id, idx) => {
                const meta = QUICK_DOCK_CATALOG.find((m) => m.id === id);
                if (!meta) return null;
                return (
                  <div
                    key={id}
                    className="flex items-center justify-between gap-1.5 px-2 py-1 rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700/70 text-[11px]"
                  >
                    <span className="truncate font-medium">{meta.label}</span>
                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => setItems((prev) => moveDockItemId(prev, id, 'up'))}
                        aria-label="بالا"
                        className="p-0.5 rounded hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-30"
                      >
                        <ArrowUp className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === items.length - 1}
                        onClick={() => setItems((prev) => moveDockItemId(prev, id, 'down'))}
                        aria-label="پایین"
                        className="p-0.5 rounded hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-30"
                      >
                        <ArrowDown className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        disabled={items.length <= 1}
                        data-testid={`dock-remove-${id}`}
                        onClick={() => setItems((prev) => toggleDockItemId(prev, id))}
                        aria-label={`حذف ${meta.label}`}
                        className="p-0.5 rounded text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/60 disabled:opacity-30"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Add / Remove Catalog */}
          <div className="space-y-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
            {(['core', 'draw', 'teach', 'tools'] as const).map((group) => (
              <div key={group} className="space-y-1">
                <div className="text-[10px] font-semibold text-slate-400 dark:text-slate-500">
                  {GROUP_LABELS[group]}
                </div>
                <div className="flex flex-wrap gap-1">
                  {QUICK_DOCK_CATALOG.filter((m) => m.group === group).map((meta) => {
                    const pinned = items.includes(meta.id);
                    return (
                      <button
                        key={meta.id}
                        type="button"
                        data-testid={`dock-toggle-${meta.id}`}
                        aria-pressed={pinned}
                        onClick={() => setItems((prev) => toggleDockItemId(prev, meta.id))}
                        className={`h-6 px-2 rounded-md border text-[10px] font-medium flex items-center gap-1 transition-colors ${
                          pinned
                            ? 'bg-sky-700 border-sky-700 text-white'
                            : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-sky-400'
                        }`}
                      >
                        {pinned ? <Check className="w-2.5 h-2.5" /> : <Plus className="w-2.5 h-2.5" />}
                        <span>{meta.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  );
};
