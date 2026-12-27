import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  GripHorizontal,
  GripVertical,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { TEACHING_COLOR_PALETTE } from '../lib/sypadCore';
import {
  addQuickColor,
  DEFAULT_QUICK_BAR_COLORS,
  getColorLabel,
  sanitizeQuickColors,
  toggleQuickColor,
} from '../lib/quickColors';
import {
  clampDockPosition,
  type DockPosition,
  type QuickDockOrientation,
} from '../lib/quickDock';

const COLORS_STORAGE_KEY = 'sypad_quick_colors_v1';
const POS_STORAGE_KEY = 'sypad_color_dock_pos_v1';
const ORIENT_STORAGE_KEY = 'sypad_color_dock_orient_v1';

interface QuickColorBarProps {
  activeColor: string;
  customColors: string[];
  onSelectColor: (hex: string) => void;
  onAddCustomColor: (hex: string) => void;
}

const GROUPS: { id: 'ink' | 'accent' | 'highlighter'; label: string }[] = [
  { id: 'ink', label: 'جوهر کلاسیک' },
  { id: 'accent', label: 'رنگ‌های تدریس' },
  { id: 'highlighter', label: 'ماژیک هایلایتر' },
];

function defaultColorDockPosition(): DockPosition {
  // Rests cleanly inside the empty left portion of the document tabs strip on initial load
  return { x: 14, y: 59 };
}

/**
 * Freely draggable, customizable Quick Color Access Bar.
 * Starts docked in the empty left half of the document tabs strip and can be
 * dragged anywhere on screen (horizontally or vertically) with Surface Pen, touch, or mouse.
 */
export const QuickColorBar: React.FC<QuickColorBarProps> = ({
  activeColor,
  customColors,
  onSelectColor,
  onAddCustomColor,
}) => {
  const [barColors, setBarColors] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(COLORS_STORAGE_KEY);
      if (raw) return sanitizeQuickColors(JSON.parse(raw));
    } catch {
      // Ignore storage errors
    }
    return [...DEFAULT_QUICK_BAR_COLORS];
  });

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
      // Ignore storage errors
    }
    return defaultColorDockPosition();
  });

  const [orientation, setOrientation] = useState<QuickDockOrientation>(() => {
    try {
      const raw = localStorage.getItem(ORIENT_STORAGE_KEY);
      if (raw === 'horizontal' || raw === 'vertical') return raw;
    } catch {
      // Ignore storage errors
    }
    return 'horizontal';
  });

  const [open, setOpen] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [pickerHex, setPickerHex] = useState(activeColor);

  const barRef = useRef<HTMLDivElement | null>(null);
  const popoverRef = useRef<HTMLDivElement | null>(null);
  const dragStateRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(null);

  useEffect(() => {
    setPickerHex(activeColor);
  }, [activeColor]);

  // Keep inside viewport on mount, resize, or layout changes
  useEffect(() => {
    const reclamp = () => {
      const el = barRef.current;
      const w = el ? el.offsetWidth : 340;
      const h = el ? el.offsetHeight : 32;
      setPos((prev) => clampDockPosition(prev, w, h, window.innerWidth, window.innerHeight, 6));
    };
    reclamp();
    window.addEventListener('resize', reclamp);
    return () => window.removeEventListener('resize', reclamp);
  }, [orientation, barColors.length]);

  useEffect(() => {
    try {
      localStorage.setItem(COLORS_STORAGE_KEY, JSON.stringify(barColors));
    } catch {
      // Ignore storage errors
    }
  }, [barColors]);

  useEffect(() => {
    try {
      localStorage.setItem(POS_STORAGE_KEY, JSON.stringify(pos));
    } catch {
      // Ignore storage errors
    }
  }, [pos]);

  useEffect(() => {
    try {
      localStorage.setItem(ORIENT_STORAGE_KEY, orientation);
    } catch {
      // Ignore storage errors
    }
  }, [orientation]);

  useEffect(() => {
    if (!open) return;
    const onOutside = (e: MouseEvent) => {
      if (
        popoverRef.current &&
        !popoverRef.current.contains(e.target as Node) &&
        barRef.current &&
        !barRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('mousedown', onOutside);
    window.addEventListener('keydown', onEsc);
    return () => {
      window.removeEventListener('mousedown', onOutside);
      window.removeEventListener('keydown', onEsc);
    };
  }, [open]);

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
    const el = barRef.current;
    const w = el ? el.offsetWidth : 340;
    const h = el ? el.offsetHeight : 32;
    const next = clampDockPosition(
      {
        x: st.origX + (e.clientX - st.startX),
        y: st.origY + (e.clientY - st.startY),
      },
      w,
      h,
      window.innerWidth,
      window.innerHeight,
      6,
    );
    setPos(next);
  };

  const handleDragPointerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!dragStateRef.current) return;
    e.stopPropagation();
    dragStateRef.current = null;
    setDragging(false);
  };

  const handleAddCustom = () => {
    const norm = pickerHex.toUpperCase();
    onAddCustomColor(norm);
    onSelectColor(norm);
    setBarColors((prev) => addQuickColor(prev, norm));
  };

  const isHoriz = orientation === 'horizontal';

  // Smart popover placement that never covers the color bar itself or clips off-screen
  const popoverStyle: React.CSSProperties = {};
  if (typeof window !== 'undefined') {
    const openBelow = pos.y < window.innerHeight / 2;
    const openRight = pos.x < window.innerWidth / 2;
    if (isHoriz) {
      popoverStyle.left = Math.max(12, Math.min(Math.max(72, pos.x), window.innerWidth - 324));
      if (openBelow) {
        popoverStyle.top = Math.min(window.innerHeight - 420, pos.y + 42);
      } else {
        popoverStyle.bottom = Math.min(window.innerHeight - 12, window.innerHeight - pos.y + 10);
      }
    } else {
      popoverStyle.left = openRight ? pos.x + 48 : undefined;
      popoverStyle.right = openRight ? undefined : Math.max(12, window.innerWidth - pos.x + 12);
      popoverStyle.top = openBelow ? Math.max(12, Math.min(pos.y, window.innerHeight - 420)) : undefined;
      popoverStyle.bottom = openBelow ? undefined : Math.max(12, Math.min(window.innerHeight - pos.y - 40, window.innerHeight - 420));
    }
  }

  return (
    <>
      <div
        ref={barRef}
        data-testid="quick-color-bar"
        data-orientation={orientation}
        aria-label="نوار دسترسی سریع رنگ‌ها (قابل جابه‌جایی)"
        style={{ left: pos.x, top: pos.y }}
        className={`fixed z-35 flex ${
          isHoriz ? 'flex-row h-[30px]' : 'flex-col'
        } items-center gap-1 px-1.5 py-0.5 rounded-xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border ${
          dragging
            ? 'border-sky-500 shadow-2xl scale-[1.02]'
            : 'border-slate-200 dark:border-slate-700 shadow-sm'
        } transition-shadow select-none max-w-[calc(100vw-16px)] max-h-[calc(100vh-16px)]`}
      >
        {/* Drag Handle */}
        <button
          type="button"
          data-testid="quick-color-drag-handle"
          aria-label="جابه‌جایی نوار رنگ‌ها"
          title="بگیرید و نوار رنگ‌ها را به هر جا منتقل کنید"
          onPointerDown={handleDragPointerDown}
          onPointerMove={handleDragPointerMove}
          onPointerUp={handleDragPointerUp}
          onPointerCancel={handleDragPointerUp}
          className={`${
            isHoriz ? 'w-4 h-5' : 'w-5 h-4'
          } rounded flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-grab active:cursor-grabbing touch-none shrink-0`}
        >
          {isHoriz ? <GripVertical className="w-3 h-3" /> : <GripHorizontal className="w-3 h-3" />}
        </button>

        {/* Direct color swatches */}
        <div
          className={`flex ${
            isHoriz ? 'flex-row max-w-[44vw] overflow-x-auto' : 'flex-col max-h-[55vh] overflow-y-auto'
          } items-center gap-1.5 ui-scroll py-1 px-1`}
        >
          {barColors.map((hex) => {
            const active = activeColor.toLowerCase() === hex.toLowerCase();
            const label = getColorLabel(hex);
            return (
              <button
                key={hex}
                type="button"
                data-testid={`quick-color-${hex.replace('#', '')}`}
                onClick={() => onSelectColor(hex)}
                title={label}
                aria-label={`انتخاب رنگ ${label}`}
                aria-pressed={active}
                className={`w-4 h-4 rounded-full shrink-0 transition-transform ${
                  active
                    ? 'scale-115 ring-2 ring-sky-600 dark:ring-sky-400 ring-offset-1 ring-offset-white dark:ring-offset-slate-900'
                    : 'ring-1 ring-slate-400/50 dark:ring-slate-600 hover:scale-110'
                }`}
                style={{ backgroundColor: hex }}
              />
            );
          })}
        </div>

        {/* Customize (add / remove / orientation) trigger */}
        <button
          type="button"
          data-testid="quick-colors-customize-btn"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-label="افزودن یا حذف رنگ‌های نوار سریع"
          title="مدیریت رنگ‌ها و تغییر جهت نوار"
          className={`h-5.5 px-1.5 rounded-md border flex items-center gap-1 text-[10px] font-medium transition-colors shrink-0 ${
            open
              ? 'bg-sky-100 dark:bg-sky-900/60 border-sky-400 text-sky-900 dark:text-sky-100'
              : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
          }`}
        >
          <SlidersHorizontal className="w-2.5 h-2.5" />
          {isHoriz && <span className="hidden lg:inline">رنگ‌ها</span>}
        </button>
      </div>

      {/* Customization Popover */}
      {open && (
        <div
          ref={popoverRef}
          data-testid="quick-colors-popover"
          style={popoverStyle}
          className="fixed z-50 w-[312px] max-h-[calc(100vh-110px)] overflow-y-auto ui-scroll rounded-2xl border border-slate-200 dark:border-slate-700 bg-white/98 dark:bg-slate-900/98 backdrop-blur-md shadow-2xl p-3.5 space-y-3 text-right text-slate-900 dark:text-slate-100"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold">نوار دسترسی سریع رنگ‌ها</span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                data-testid="quick-colors-reset-btn"
                onClick={() => {
                  setBarColors([...DEFAULT_QUICK_BAR_COLORS]);
                  setOrientation('horizontal');
                  setPos(defaultColorDockPosition());
                }}
                title="بازنشانی جایگاه، جهت و رنگ‌های پیش‌فرض"
                className="h-6 px-2 rounded-md border border-slate-200 dark:border-slate-700 text-[10px] font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1"
              >
                <RotateCcw className="w-2.5 h-2.5" />
                <span>بازنشانی</span>
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="بستن"
                className="p-1 rounded-md text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Orientation Toggle */}
          <div className="grid grid-cols-2 gap-1 bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg text-[11px]">
            <button
              type="button"
              data-testid="color-bar-orient-horizontal"
              onClick={() => setOrientation('horizontal')}
              className={`py-1 rounded font-medium ${
                orientation === 'horizontal'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              افقی
            </button>
            <button
              type="button"
              data-testid="color-bar-orient-vertical"
              onClick={() => setOrientation('vertical')}
              className={`py-1 rounded font-medium ${
                orientation === 'vertical'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              عمودی
            </button>
          </div>

          <p className="text-[10px] text-slate-500 dark:text-slate-400">
            برای افزودن یا حذف هر رنگ از نوار، روی آن کلیک کنید.
          </p>

          {/* 3 Palette Categories */}
          {GROUPS.map((g) => (
            <div key={g.id} className="space-y-1.5">
              <div className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">{g.label}</div>
              <div className="flex flex-wrap gap-1.5">
                {TEACHING_COLOR_PALETTE.filter((s) => s.group === g.id).map((swatch) => {
                  const pinned = barColors.some((c) => c.toUpperCase() === swatch.hex.toUpperCase());
                  return (
                    <button
                      key={swatch.hex}
                      type="button"
                      data-testid={`quick-color-toggle-${swatch.hex.replace('#', '')}`}
                      aria-pressed={pinned}
                      title={`${swatch.label} — ${pinned ? 'حذف از نوار' : 'افزودن به نوار'}`}
                      onClick={() => setBarColors((prev) => toggleQuickColor(prev, swatch.hex))}
                      className={`h-7 px-2 rounded-lg border text-[10px] font-medium flex items-center gap-1.5 transition-colors ${
                        pinned
                          ? 'border-sky-500 bg-sky-50 dark:bg-sky-950/50 text-sky-950 dark:text-sky-100'
                          : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:border-slate-400'
                      }`}
                    >
                      <span
                        className="w-3.5 h-3.5 rounded-full ring-1 ring-black/15 shrink-0 flex items-center justify-center"
                        style={{ backgroundColor: swatch.hex }}
                      >
                        {pinned && (
                          <Check
                            className={`w-2.5 h-2.5 ${
                              g.id === 'highlighter' ? 'text-slate-900' : 'text-white'
                            }`}
                          />
                        )}
                      </span>
                      <span>{swatch.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}

          {/* Saved Custom Colors */}
          {customColors.length > 0 && (
            <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
              <div className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">رنگ‌های دلخواه ذخیره‌شده</div>
              <div className="flex flex-wrap gap-1.5">
                {customColors.map((hex) => {
                  const pinned = barColors.some((c) => c.toUpperCase() === hex.toUpperCase());
                  return (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => setBarColors((prev) => toggleQuickColor(prev, hex))}
                      className={`h-6.5 px-2 rounded-lg border text-[10px] font-mono flex items-center gap-1 ${
                        pinned
                          ? 'border-sky-500 bg-sky-50 dark:bg-sky-950/50'
                          : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800'
                      }`}
                    >
                      <span className="w-3 h-3 rounded-full ring-1 ring-black/15" style={{ backgroundColor: hex }} />
                      <span dir="ltr">{hex}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Add New Custom Color */}
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
            <input
              type="color"
              value={pickerHex}
              onChange={(e) => setPickerHex(e.target.value)}
              aria-label="انتخاب رنگ دلخواه"
              className="w-8 h-8 rounded cursor-pointer border border-slate-200 dark:border-slate-700 bg-transparent p-0"
            />
            <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400" dir="ltr">
              {pickerHex.toUpperCase()}
            </span>
            <button
              type="button"
              data-testid="quick-color-add-custom"
              onClick={handleAddCustom}
              className="h-7 px-2.5 rounded-lg bg-sky-700 hover:bg-sky-800 text-white text-[11px] font-semibold flex items-center gap-1"
            >
              <Plus className="w-3 h-3" />
              <span>افزودن به نوار</span>
            </button>
          </div>
        </div>
      )}
    </>
  );
};
