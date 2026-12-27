/**
 * Pure registry and geometry helpers for the draggable, customizable Quick Access Dock.
 * Kept framework-free so layout clamping and item customization logic are unit-testable.
 */

export type QuickDockItemId =
  | 'pen'
  | 'highlighter'
  | 'eraser'
  | 'select'
  | 'blink'
  | 'laser'
  | 'scratchpad'
  | 'touchScroll'
  | 'text'
  | 'note'
  | 'mask'
  | 'step'
  | 'line'
  | 'arrow'
  | 'rect'
  | 'ellipse'
  | 'triangle'
  | 'grid'
  | 'ruler'
  | 'protractor'
  | 'setSquare'
  | 'spotlight'
  | 'timer'
  | 'calc'
  | 'search'
  | 'undo'
  | 'redo'
  | 'autoShape'
  | 'palmRejection';

export type QuickDockOrientation = 'vertical' | 'horizontal';

export interface QuickDockItemMeta {
  id: QuickDockItemId;
  label: string;
  shortcut?: string;
  group: 'core' | 'draw' | 'teach' | 'tools';
}

export const QUICK_DOCK_CATALOG: QuickDockItemMeta[] = [
  { id: 'pen', label: 'قلم', shortcut: 'P', group: 'core' },
  { id: 'highlighter', label: 'هایلایتر', shortcut: 'H', group: 'core' },
  { id: 'eraser', label: 'پاک‌کن', shortcut: 'E', group: 'core' },
  { id: 'select', label: 'انتخاب و جابه‌جایی', shortcut: 'V', group: 'core' },
  { id: 'blink', label: 'دورخط چشمک‌زن', shortcut: 'K', group: 'core' },
  { id: 'laser', label: 'نشانگر لیزری', shortcut: 'L', group: 'core' },
  { id: 'scratchpad', label: 'تخته لحظه‌ای / سیاه', shortcut: 'B', group: 'core' },
  { id: 'touchScroll', label: 'اسکرول با انگشت', group: 'core' },

  { id: 'text', label: 'متن', group: 'draw' },
  { id: 'note', label: 'یادداشت', group: 'draw' },
  { id: 'line', label: 'خط راست', group: 'draw' },
  { id: 'arrow', label: 'فلش', group: 'draw' },
  { id: 'rect', label: 'مستطیل', group: 'draw' },
  { id: 'ellipse', label: 'دایره / بیضی', group: 'draw' },
  { id: 'triangle', label: 'مثلث', group: 'draw' },

  { id: 'mask', label: 'پرده پاسخ', group: 'teach' },
  { id: 'step', label: 'شماره‌گذار مراحل', group: 'teach' },
  { id: 'spotlight', label: 'نورافکن تمرکز', group: 'teach' },
  { id: 'timer', label: 'تایمر حل تمرین', group: 'teach' },
  { id: 'grid', label: 'خط‌کشی شطرنجی', shortcut: 'G', group: 'teach' },
  { id: 'ruler', label: 'خط‌کش', group: 'teach' },
  { id: 'protractor', label: 'نقاله', group: 'teach' },
  { id: 'setSquare', label: 'گونیا', group: 'teach' },

  { id: 'undo', label: 'بازگشت', shortcut: 'Ctrl+Z', group: 'tools' },
  { id: 'redo', label: 'انجام مجدد', shortcut: 'Ctrl+Y', group: 'tools' },
  { id: 'calc', label: 'ماشین‌حساب علمی', group: 'tools' },
  { id: 'search', label: 'جست‌وجو در PDF', shortcut: 'Ctrl+F', group: 'tools' },
  { id: 'autoShape', label: 'تشخیص خودکار شکل', group: 'tools' },
  { id: 'palmRejection', label: 'رد کف دست', group: 'tools' },
];

export const DEFAULT_QUICK_DOCK_ITEMS: QuickDockItemId[] = [
  'pen',
  'highlighter',
  'eraser',
  'select',
  'blink',
  'laser',
  'scratchpad',
  'touchScroll',
];

const VALID_IDS = new Set<string>(QUICK_DOCK_CATALOG.map((i) => i.id));

export interface DockPosition {
  x: number;
  y: number;
}

export function clampDockPosition(
  pos: DockPosition,
  dockWidth: number,
  dockHeight: number,
  viewportWidth: number,
  viewportHeight: number,
  margin = 8,
): DockPosition {
  const maxX = Math.max(margin, viewportWidth - dockWidth - margin);
  const maxY = Math.max(margin, viewportHeight - dockHeight - margin);
  return {
    x: Math.round(Math.min(maxX, Math.max(margin, pos.x))),
    y: Math.round(Math.min(maxY, Math.max(margin, pos.y))),
  };
}

export function toggleDockItemId(current: QuickDockItemId[], id: QuickDockItemId): QuickDockItemId[] {
  if (current.includes(id)) {
    // Always keep at least 1 tool pinned so the dock cannot become empty/lost
    if (current.length <= 1) return current;
    return current.filter((item) => item !== id);
  }
  return [...current, id];
}

export function moveDockItemId(
  current: QuickDockItemId[],
  id: QuickDockItemId,
  direction: 'up' | 'down',
): QuickDockItemId[] {
  const idx = current.indexOf(id);
  if (idx === -1) return current;
  const target = direction === 'up' ? idx - 1 : idx + 1;
  if (target < 0 || target >= current.length) return current;
  const next = [...current];
  const [moved] = next.splice(idx, 1);
  next.splice(target, 0, moved);
  return next;
}

export function sanitizeDockItems(raw: unknown): QuickDockItemId[] {
  if (!Array.isArray(raw)) return [...DEFAULT_QUICK_DOCK_ITEMS];
  const seen = new Set<QuickDockItemId>();
  const valid: QuickDockItemId[] = [];
  for (const entry of raw) {
    if (typeof entry === 'string' && VALID_IDS.has(entry) && !seen.has(entry as QuickDockItemId)) {
      seen.add(entry as QuickDockItemId);
      valid.push(entry as QuickDockItemId);
    }
  }
  return valid.length > 0 ? valid : [...DEFAULT_QUICK_DOCK_ITEMS];
}
