export type SolidTool =
  | 'cube'
  | 'cuboid'
  | 'cylinder'
  | 'cone'
  | 'sphere'
  | 'pyramid'
  | 'triangularPrism';

export type ShapeKind =
  | 'line'
  | 'arrow'
  | 'rect'
  | 'ellipse'
  | 'triangle'
  | 'rightTriangle'
  | 'parallelogram'
  | 'trapezoid'
  | 'numberLine'
  | 'coordinateAxis'
  | SolidTool;

export type StampKind =
  | 'check'
  | 'cross'
  | 'star'
  | 'important'
  | 'question'
  | 'rightAngle'
  | 'parallel'
  | 'congruent'
  | 'fraction'
  | 'sqrt'
  | 'power'
  | 'numberLine10';

export type SpotlightMode = 'off' | 'circle' | 'band';

export type DrawingTool =
  | 'select'
  | 'pen'
  | 'thickPen'
  | 'highlighter'
  | 'eraser'
  | 'laser'
  | 'blink'
  | ShapeKind
  | 'text'
  | 'note'
  | 'caption'
  | 'step'
  | 'mask'
  | 'stamp';

export type ScratchpadMode = 'hidden' | 'blank' | 'grid' | 'lined';

export interface StrokePoint {
  x: number;
  y: number;
  pressure: number;
}

export type BlinkStyle = 'rainbow' | 'chase' | 'neon' | 'solid';
export type BlinkPalette = 'vivid' | 'sunset' | 'ocean';
export type BlinkSpeed = 'slow' | 'normal' | 'fast';

export interface StrokeRecord {
  id: string;
  tool: 'pen' | 'thickPen' | 'highlighter' | 'blink';
  color: string;
  thicknessPt: number;
  opacity: number;
  blink?: boolean;
  blinkStyle?: BlinkStyle;
  blinkPalette?: BlinkPalette;
  blinkSpeed?: BlinkSpeed;
  points: StrokePoint[];
}

export interface ShapeRecord {
  id: string;
  kind: ShapeKind;
  color: string;
  thicknessPt: number;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
}

export interface StampRecord {
  id: string;
  kind: StampKind;
  color: string;
  x: number;
  y: number;
  scale?: number;
}

export const MATH_STAMPS: { kind: StampKind; label: string; glyph: string; defaultColor: string }[] = [
  { kind: 'check', label: 'تیک صحیح', glyph: '✓', defaultColor: '#059669' },
  { kind: 'cross', label: 'ضربدر غلط', glyph: '✗', defaultColor: '#DC2626' },
  { kind: 'important', label: 'نکته امتحانی', glyph: '★ نکته مهم', defaultColor: '#D97706' },
  { kind: 'star', label: 'آفرین / ستاره', glyph: '★', defaultColor: '#EAB308' },
  { kind: 'question', label: 'سؤال مهم', glyph: '؟', defaultColor: '#7C3AED' },
  { kind: 'rightAngle', label: 'زاویه ۹۰°', glyph: '∟', defaultColor: '#0369A1' },
  { kind: 'parallel', label: 'خطوط موازی', glyph: '∥', defaultColor: '#0284C7' },
  { kind: 'congruent', label: 'ضلع مساوی', glyph: '≅', defaultColor: '#059669' },
  { kind: 'fraction', label: 'قالب کسر', glyph: '□/□', defaultColor: '#0F172A' },
  { kind: 'sqrt', label: 'رادیکال', glyph: '√□', defaultColor: '#0369A1' },
  { kind: 'power', label: 'توان', glyph: 'aⁿ', defaultColor: '#7C3AED' },
  { kind: 'numberLine10', label: 'محور ۵- تا ۵+', glyph: '←•→', defaultColor: '#0369A1' },
];

export interface TextRecord {
  id: string;
  content: string;
  color: string;
  fontSizePt: number;
  x: number;
  y: number;
}

export interface NoteRecord {
  id: string;
  variant: 'sticky' | 'caption';
  text: string;
  x: number;
  y: number;
  width: number;
  bgColor: string;
  textColor: string;
}

export interface StepMarkerRecord {
  id: string;
  step: number;
  x: number;
  y: number;
  color: string;
}

export type GraphCardKind =
  | 'linearPlot'
  | 'barChart'
  | 'pieChart'
  | 'balanceScale'
  | 'equationCard'
  | 'identityCard'
  | 'gcdLcmCard';

export interface GraphRecord {
  id: string;
  kind: GraphCardKind;
  x: number;
  y: number;
  width: number;
  height: number;
  color: string;
  title: string;
  // Optional structured payloads per kind
  a?: number;
  b?: number;
  values?: { label: string; value: number; color: string }[];
  leftExpr?: string;
  rightExpr?: string;
  formula?: string;
  lines?: string[];
}

export interface MaskRecord {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  revealed: boolean;
}

export interface PageAnnotations {
  strokes: StrokeRecord[];
  shapes: ShapeRecord[];
  texts: TextRecord[];
  masks: MaskRecord[];
  stamps?: StampRecord[];
  notes?: NoteRecord[];
  steps?: StepMarkerRecord[];
  graphs?: GraphRecord[];
}

export interface SyPadProject {
  formatVersion: string;
  title: string;
  updatedAtIso: string;
  pageCount: number;
  lastPageIndex: number;
  zoom: number;
  palmRejection: boolean;
  pages: Record<number, PageAnnotations>;
}

export interface ColorSwatch {
  hex: string;
  label: string;
  group: 'ink' | 'accent' | 'highlighter';
}

export const TEACHING_COLOR_PALETTE: ColorSwatch[] = [
  // Classic crisp inks
  { hex: '#0F172A', label: 'مشکی سرمه‌ای', group: 'ink' },
  { hex: '#334155', label: 'خاکستری تیره', group: 'ink' },
  { hex: '#475569', label: 'مدادی', group: 'ink' },
  { hex: '#78350F', label: 'قهوه‌ای تیره', group: 'ink' },
  { hex: '#1E3A8A', label: 'لاجوردی', group: 'ink' },
  { hex: '#14532D', label: 'سبز جنگلی', group: 'ink' },
  // Vivid teaching accents
  { hex: '#0369A1', label: 'آبی', group: 'accent' },
  { hex: '#0284C7', label: 'آبی آسمانی', group: 'accent' },
  { hex: '#DC2626', label: 'قرمز', group: 'accent' },
  { hex: '#EA580C', label: 'نارنجی', group: 'accent' },
  { hex: '#059669', label: 'سبز زمردی', group: 'accent' },
  { hex: '#7C3AED', label: 'بنفش', group: 'accent' },
  { hex: '#DB2777', label: 'سرخابی', group: 'accent' },
  { hex: '#0D9488', label: 'فیروزه‌ای', group: 'accent' },
  // Bright marker / highlighter shades
  { hex: '#FACC15', label: 'زرد نئون', group: 'highlighter' },
  { hex: '#4ADE80', label: 'سبز ماژیکی', group: 'highlighter' },
  { hex: '#38BDF8', label: 'آبی ماژیکی', group: 'highlighter' },
  { hex: '#FB7185', label: 'صورتی ماژیکی', group: 'highlighter' },
  { hex: '#C084FC', label: 'یاسی ماژیکی', group: 'highlighter' },
  { hex: '#FB923C', label: 'هلویی ماژیکی', group: 'highlighter' },
];

export const BLINK_STYLES: { id: BlinkStyle; label: string; hint: string }[] = [
  { id: 'rainbow', label: 'رنگین‌کمان', hint: 'تغییر رنگ پیوسته و چشمک‌زن' },
  { id: 'chase', label: 'دورگرد نوری', hint: 'چرخش نور رنگارنگ دور پاسخ' },
  { id: 'neon', label: 'نئون دو‌رنگ', hint: 'هاله درخشان با رنگ‌های متضاد' },
  { id: 'solid', label: 'تک‌رنگ', hint: 'چشمک ساده با رنگ انتخابی قلم' },
];

export const BLINK_PALETTES: Record<BlinkPalette, { label: string; colors: string[] }> = {
  vivid: {
    label: 'شاد',
    colors: ['#EF4444', '#F59E0B', '#10B981', '#0EA5E9', '#8B5CF6', '#EC4899'],
  },
  sunset: {
    label: 'آتشین',
    colors: ['#E11D48', '#F97316', '#FACC15', '#D946EF'],
  },
  ocean: {
    label: 'اقیانوس',
    colors: ['#06B6D4', '#0284C7', '#6366F1', '#10B981'],
  },
};

export const BLINK_SPEEDS: Record<BlinkSpeed, { label: string; durationSec: number }> = {
  slow: { label: 'آرام', durationSec: 2.1 },
  normal: { label: 'معمولی', durationSec: 1.25 },
  fast: { label: 'تند', durationSec: 0.72 },
};

export function getBlinkColors(stroke: Pick<StrokeRecord, 'color' | 'blinkStyle' | 'blinkPalette'>): string[] {
  const style = stroke.blinkStyle ?? 'rainbow';
  if (style === 'solid') return [stroke.color];
  const palette = stroke.blinkPalette ?? 'vivid';
  return BLINK_PALETTES[palette]?.colors ?? BLINK_PALETTES.vivid.colors;
}

export function getBlinkDurationSec(speed?: BlinkSpeed): number {
  return BLINK_SPEEDS[speed ?? 'normal']?.durationSec ?? 1.25;
}

export function computeBlinkPathLength(points: StrokePoint[]): number {
  let len = 0;
  for (let i = 1; i < points.length; i++) {
    len += Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
  }
  return len;
}

/**
 * If a teacher draws a rough closed circle/oval around an answer, snaps it into
 * a crisp, balanced 37-point closed ellipse so orbiting colorful halos look studio-grade.
 * Open lines, underlines, brackets, or arrows are returned untouched.
 */
export function beautifyBlinkLoop(points: StrokePoint[]): {
  points: StrokePoint[];
  beautified: boolean;
} {
  if (points.length < 6) return { points, beautified: false };

  let minX = Number.POSITIVE_INFINITY;
  let maxX = Number.NEGATIVE_INFINITY;
  let minY = Number.POSITIVE_INFINITY;
  let maxY = Number.NEGATIVE_INFINITY;
  for (const p of points) {
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
  }

  const width = maxX - minX;
  const height = maxY - minY;
  const diag = Math.hypot(width, height);
  if (width < 16 || height < 14 || diag < 24) return { points, beautified: false };

  const start = points[0];
  const end = points[points.length - 1];
  const closeGap = Math.hypot(end.x - start.x, end.y - start.y);
  const pathLen = computeBlinkPathLength(points);

  // Must look like a mostly closed loop wrapping an area
  if (closeGap > Math.max(24, diag * 0.42) || pathLen < diag * 1.45) {
    return { points, beautified: false };
  }

  const cx = (minX + maxX) * 0.5;
  const cy = (minY + maxY) * 0.5;
  const rx = width * 0.52;
  const ry = height * 0.52;
  const steps = 36;
  const ellipse: StrokePoint[] = [];
  for (let i = 0; i <= steps; i++) {
    const theta = (i / steps) * Math.PI * 2;
    ellipse.push({
      x: cx + rx * Math.cos(theta),
      y: cy + ry * Math.sin(theta),
      pressure: 0.6,
    });
  }
  return { points: ellipse, beautified: true };
}

export const BASE_PDF_SCALE = 96 / 72; // 1.3333...
export const DEFAULT_PAGE_WIDTH_PT = 595.28; // A4 width
export const DEFAULT_PAGE_HEIGHT_PT = 440; // Landscape teaching slide aspect (ideal for OBS 16:9 / Shad)

/**
 * Automatically snaps near-straight highlighter gestures into crisp textbook bands:
 * - Near-horizontal strokes (<= 14 deg) snap to a flat line at average Y (text-line highlight).
 * - Near-vertical strokes (>= 76 deg) snap to a vertical line at average X.
 * - Straight diagonals with small wobble snap to a clean segment from start to end.
 * Intentional curves/circles are preserved untouched.
 */
export function straightenHighlighterStroke(points: StrokePoint[]): {
  points: StrokePoint[];
  straightened: boolean;
} {
  if (points.length < 3) return { points, straightened: false };

  const first = points[0];
  const last = points[points.length - 1];
  const dx = last.x - first.x;
  const dy = last.y - first.y;
  const chordLen = Math.hypot(dx, dy);

  if (chordLen < 18) return { points, straightened: false };

  let maxDeviation = 0;
  let sumX = 0;
  let sumY = 0;
  for (const p of points) {
    sumX += p.x;
    sumY += p.y;
    const d = distancePointToSegment(p.x, p.y, first.x, first.y, last.x, last.y);
    if (d > maxDeviation) maxDeviation = d;
  }

  // Tolerance allows natural hand drift while rejecting circles/boxes.
  const maxAllowedDeviation = Math.max(10, Math.min(22, chordLen * 0.14));
  if (maxDeviation > maxAllowedDeviation) {
    return { points, straightened: false };
  }

  const avgX = sumX / points.length;
  const avgY = sumY / points.length;
  const avgPressure = 0.55;
  const absAngleDeg = (Math.atan2(Math.abs(dy), Math.abs(dx)) * 180) / Math.PI;

  if (absAngleDeg <= 14) {
    return {
      points: [
        { x: first.x, y: avgY, pressure: avgPressure },
        { x: last.x, y: avgY, pressure: avgPressure },
      ],
      straightened: true,
    };
  }

  if (absAngleDeg >= 76) {
    return {
      points: [
        { x: avgX, y: first.y, pressure: avgPressure },
        { x: avgX, y: last.y, pressure: avgPressure },
      ],
      straightened: true,
    };
  }

  return {
    points: [
      { x: first.x, y: first.y, pressure: avgPressure },
      { x: last.x, y: last.y, pressure: avgPressure },
    ],
    straightened: true,
  };
}

/**
 * Bounding box of a single horizontal text line stored in PDF point space (top-left origin).
 */
export interface TextLineBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * Matches a highlighter gesture against extracted PDF/worksheet text line boxes.
 * When the stroke crosses a text line, it snaps vertically to the line center AND
 * adjusts the highlighter thickness to match the exact line height (with clean padding).
 */
export function snapHighlighterToTextLine(
  points: StrokePoint[],
  textBoxes: TextLineBox[],
  fallbackThicknessPt: number,
): {
  points: StrokePoint[];
  thicknessPt: number;
  snappedToText: boolean;
  straightened: boolean;
} {
  if (points.length < 2) {
    return { points, thicknessPt: fallbackThicknessPt, snappedToText: false, straightened: false };
  }

  const first = points[0];
  const last = points[points.length - 1];
  const dx = last.x - first.x;
  const dy = last.y - first.y;
  const chordLen = Math.hypot(dx, dy);
  const absAngleDeg = (Math.atan2(Math.abs(dy), Math.abs(dx)) * 180) / Math.PI;

  // Only snap to horizontal text lines for roughly horizontal strokes
  if (textBoxes.length > 0 && chordLen >= 16 && absAngleDeg <= 18) {
    const minX = Math.min(first.x, last.x);
    const maxX = Math.max(first.x, last.x);
    const avgY = points.reduce((acc, p) => acc + p.y, 0) / points.length;

    let bestBox: TextLineBox | null = null;
    let bestScore = Number.POSITIVE_INFINITY;

    for (const box of textBoxes) {
      const overlapX = Math.min(maxX, box.x + box.width) - Math.max(minX, box.x);
      if (overlapX < -8) continue; // stroke does not horizontally touch this line

      const centerY = box.y + box.height * 0.5;
      const distY = Math.abs(avgY - centerY);
      const toleranceY = Math.max(box.height * 0.9, 14);
      if (distY <= toleranceY && distY < bestScore) {
        bestScore = distY;
        bestBox = box;
      }
    }

    if (bestBox) {
      const centerY = bestBox.y + bestBox.height * 0.5;
      const matchedThickness = Math.max(8, Math.min(44, Math.round(bestBox.height * 1.16 * 10) / 10));
      return {
        points: [
          { x: first.x, y: centerY, pressure: 0.55 },
          { x: last.x, y: centerY, pressure: 0.55 },
        ],
        thicknessPt: matchedThickness,
        snappedToText: true,
        straightened: true,
      };
    }
  }

  const straight = straightenHighlighterStroke(points);
  return {
    points: straight.points,
    thicknessPt: fallbackThicknessPt,
    snappedToText: false,
    straightened: straight.straightened,
  };
}

export function createEmptyPage(): PageAnnotations {
  return { strokes: [], shapes: [], texts: [], masks: [], stamps: [], notes: [], steps: [], graphs: [] };
}

export function createDefaultProject(title = 'جزوه ریاضی هفتم — نمونه SyPad', pageCount = 3): SyPadProject {
  return {
    formatVersion: '1.0',
    title,
    updatedAtIso: new Date().toISOString(),
    pageCount,
    lastPageIndex: 0,
    zoom: 1,
    palmRejection: true,
    pages: {},
  };
}

export function screenToPdf(
  screenX: number,
  screenY: number,
  zoom: number,
): { x: number; y: number } {
  const factor = Math.max(0.1, zoom) * BASE_PDF_SCALE;
  return { x: screenX / factor, y: screenY / factor };
}

export function pdfToScreen(
  pdfX: number,
  pdfY: number,
  zoom: number,
): { x: number; y: number } {
  const factor = Math.max(0.1, zoom) * BASE_PDF_SCALE;
  return { x: pdfX * factor, y: pdfY * factor };
}

export function distancePointToSegment(
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number,
): number {
  const dx = bx - ax;
  const dy = by - ay;
  const lenSq = dx * dx + dy * dy;
  if (lenSq <= 1e-6) {
    return Math.hypot(px - ax, py - ay);
  }
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lenSq));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

export function hitTestStroke(
  stroke: StrokeRecord,
  pdfX: number,
  pdfY: number,
  radiusPt = 10,
): boolean {
  if (stroke.points.length === 0) return false;
  if (stroke.points.length === 1) {
    return Math.hypot(pdfX - stroke.points[0].x, pdfY - stroke.points[0].y) <= radiusPt + stroke.thicknessPt * 0.5;
  }
  for (let i = 1; i < stroke.points.length; i++) {
    const a = stroke.points[i - 1];
    const b = stroke.points[i];
    if (distancePointToSegment(pdfX, pdfY, a.x, a.y, b.x, b.y) <= radiusPt + stroke.thicknessPt * 0.5) {
      return true;
    }
  }
  return false;
}

export function hitTestShape(
  shape: ShapeRecord,
  pdfX: number,
  pdfY: number,
  radiusPt = 10,
): boolean {
  if (shape.kind === 'line' || shape.kind === 'arrow' || shape.kind === 'numberLine') {
    return distancePointToSegment(pdfX, pdfY, shape.startX, shape.startY, shape.endX, shape.endY) <= radiusPt + shape.thicknessPt;
  }
  const minX = Math.min(shape.startX, shape.endX) - radiusPt;
  const maxX = Math.max(shape.startX, shape.endX) + radiusPt;
  const minY = Math.min(shape.startY, shape.endY) - radiusPt;
  const maxY = Math.max(shape.startY, shape.endY) + radiusPt;
  return pdfX >= minX && pdfX <= maxX && pdfY >= minY && pdfY <= maxY;
}

export function isShapeTool(tool: DrawingTool): tool is ShapeKind {
  return (
    tool === 'line' ||
    tool === 'arrow' ||
    tool === 'rect' ||
    tool === 'ellipse' ||
    tool === 'triangle' ||
    tool === 'rightTriangle' ||
    tool === 'parallelogram' ||
    tool === 'trapezoid' ||
    tool === 'numberLine' ||
    tool === 'coordinateAxis' ||
    tool === 'cube' ||
    tool === 'cuboid' ||
    tool === 'cylinder' ||
    tool === 'cone' ||
    tool === 'sphere' ||
    tool === 'pyramid' ||
    tool === 'triangularPrism'
  );
}

/**
 * Pure, zero-lag geometric shape recognizer executed ONLY once on pointer-up when enabled.
 * Detects crisp lines, circles/ellipses, triangles, and rectangles without altering normal
 * Persian handwriting or short math numerals.
 */
export function recognizeHandDrawnShape(
  points: StrokePoint[],
  color: string,
  thicknessPt: number,
): ShapeRecord | null {
  if (points.length < 4) return null;

  let minX = Number.POSITIVE_INFINITY;
  let maxX = Number.NEGATIVE_INFINITY;
  let minY = Number.POSITIVE_INFINITY;
  let maxY = Number.NEGATIVE_INFINITY;
  for (const p of points) {
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
  }

  const width = maxX - minX;
  const height = maxY - minY;
  const diag = Math.hypot(width, height);
  if (diag < 32) return null; // Ignore tiny letters/digits like ۵, ه, ۰

  const start = points[0];
  const end = points[points.length - 1];
  const chord = Math.hypot(end.x - start.x, end.y - start.y);
  const pathLen = computeBlinkPathLength(points);

  // 1. Straight line (open, tight deviation from chord)
  if (chord >= 36 && pathLen <= chord * 1.12) {
    let maxDev = 0;
    for (const p of points) {
      const d = distancePointToSegment(p.x, p.y, start.x, start.y, end.x, end.y);
      if (d > maxDev) maxDev = d;
    }
    if (maxDev <= Math.max(8, chord * 0.085)) {
      return {
        id: `sh-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        kind: 'line',
        color,
        thicknessPt,
        startX: start.x,
        startY: start.y,
        endX: end.x,
        endY: end.y,
      };
    }
  }

  // Remaining shapes require a mostly closed loop
  const closeGap = chord;
  if (closeGap > Math.max(26, diag * 0.36) || pathLen < diag * 1.55) {
    return null;
  }

  // Simplify closed polyline via radial/turning-angle corner counting
  const simplified: StrokePoint[] = [points[0]];
  const stepDist = Math.max(6, diag * 0.06);
  for (let i = 1; i < points.length; i++) {
    const prev = simplified[simplified.length - 1];
    if (Math.hypot(points[i].x - prev.x, points[i].y - prev.y) >= stepDist) {
      simplified.push(points[i]);
    }
  }

  const corners: StrokePoint[] = [];
  if (simplified.length >= 6) {
    const n = simplified.length;
    const minCornerGap = Math.max(14, diag * 0.14);
    for (let i = 0; i < n; i++) {
      const prev = simplified[(i - 2 + n) % n];
      const curr = simplified[i];
      const next = simplified[(i + 2) % n];
      const v1x = curr.x - prev.x;
      const v1y = curr.y - prev.y;
      const v2x = next.x - curr.x;
      const v2y = next.y - curr.y;
      const l1 = Math.hypot(v1x, v1y);
      const l2 = Math.hypot(v2x, v2y);
      if (l1 < 1e-3 || l2 < 1e-3) continue;
      const cosA = Math.max(-1, Math.min(1, (v1x * v2x + v1y * v2y) / (l1 * l2)));
      const turnDeg = (Math.acos(cosA) * 180) / Math.PI;
      if (turnDeg >= 52) {
        const last = corners[corners.length - 1];
        if (!last || Math.hypot(curr.x - last.x, curr.y - last.y) >= minCornerGap) {
          corners.push(curr);
        }
      }
    }
    if (corners.length > 1 && Math.hypot(corners[0].x - corners[corners.length - 1].x, corners[0].y - corners[corners.length - 1].y) < minCornerGap) {
      corners.pop();
    }
  }

  // 2. Circle / Ellipse check: distances from bounding box center to normalized points are nearly constant
  const cx = (minX + maxX) * 0.5;
  const cy = (minY + maxY) * 0.5;
  const rx = Math.max(1, width * 0.5);
  const ry = Math.max(1, height * 0.5);
  let errSum = 0;
  for (const p of points) {
    const normR = Math.hypot((p.x - cx) / rx, (p.y - cy) / ry);
    errSum += Math.abs(normR - 1);
  }
  const avgRadialErr = errSum / points.length;

  // Box fill ratio helps distinguish rectangles from ellipses & triangles
  const boxRatio = Math.min(width, height) / Math.max(width, height);
  if (avgRadialErr <= 0.145 && boxRatio >= 0.35 && corners.length <= 2) {
    return {
      id: `sh-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      kind: 'ellipse',
      color,
      thicknessPt,
      startX: minX,
      startY: minY,
      endX: maxX,
      endY: maxY,
    };
  }

  // 3. Triangle (3 sharp corners)
  if (corners.length === 3 && width >= 22 && height >= 20) {
    return {
      id: `sh-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      kind: 'triangle',
      color,
      thicknessPt,
      startX: minX,
      startY: minY,
      endX: maxX,
      endY: maxY,
    };
  }

  // 4. Rectangle / Square (4 corners and perimeter close to box perimeter)
  const boxPerimeter = 2 * (width + height);
  if (corners.length >= 4 && corners.length <= 5 && Math.abs(pathLen - boxPerimeter) <= boxPerimeter * 0.25) {
    return {
      id: `sh-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      kind: 'rect',
      color,
      thicknessPt,
      startX: minX,
      startY: minY,
      endX: maxX,
      endY: maxY,
    };
  }

  return null;
}

export function normalizeRect(
  startX: number,
  startY: number,
  endX: number,
  endY: number,
): { x: number; y: number; width: number; height: number } {
  return {
    x: Math.min(startX, endX),
    y: Math.min(startY, endY),
    width: Math.abs(endX - startX),
    height: Math.abs(endY - startY),
  };
}

export function clampZoom(zoom: number): number {
  return Math.round(Math.max(0.5, Math.min(2.2, zoom)) * 100) / 100;
}

export function countAnnotations(page?: PageAnnotations): number {
  if (!page) return 0;
  return (
    page.strokes.length +
    page.shapes.length +
    page.texts.length +
    page.masks.length +
    (page.stamps?.length ?? 0) +
    (page.notes?.length ?? 0) +
    (page.steps?.length ?? 0) +
    (page.graphs?.length ?? 0)
  );
}

export function toPersianDigits(value: number | string): string {
  const digits = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
  return String(value).replace(/\d/g, (d) => digits[Number(d)]);
}

export function serializeProject(project: SyPadProject): string {
  const snapshot: SyPadProject = {
    ...project,
    updatedAtIso: new Date().toISOString(),
  };
  return JSON.stringify(snapshot, null, 2);
}

export function parseProject(json: string): SyPadProject | null {
  try {
    const parsed = JSON.parse(json) as Partial<SyPadProject>;
    if (!parsed || typeof parsed !== 'object' || typeof parsed.formatVersion !== 'string') {
      return null;
    }
    return {
      formatVersion: parsed.formatVersion,
      title: typeof parsed.title === 'string' ? parsed.title : 'پروژه SyPad',
      updatedAtIso: typeof parsed.updatedAtIso === 'string' ? parsed.updatedAtIso : new Date().toISOString(),
      pageCount: typeof parsed.pageCount === 'number' && parsed.pageCount > 0 ? parsed.pageCount : 1,
      lastPageIndex: typeof parsed.lastPageIndex === 'number' && parsed.lastPageIndex >= 0 ? parsed.lastPageIndex : 0,
      zoom: typeof parsed.zoom === 'number' ? clampZoom(parsed.zoom) : 1,
      palmRejection: parsed.palmRejection !== false,
      pages: parsed.pages && typeof parsed.pages === 'object' ? parsed.pages : {},
    };
  } catch {
    return null;
  }
}

export function shouldRejectPointer(
  pointerType: string,
  palmRejection: boolean,
  penActive: boolean,
): boolean {
  if (pointerType === 'pen') return false;
  if (pointerType === 'touch' && (palmRejection || penActive)) return true;
  return false;
}

export type PointerAction = 'draw' | 'scroll' | 'reject';

/**
 * Classifies how a pointer event on the canvas should be handled:
 * - Surface Pen ('pen') always draws immediately (never scrolls).
 * - Mouse ('mouse') always draws.
 * - Finger ('touch'):
 *   - If touchScrollMode is enabled, scrolls/pans the page smoothly without drawing.
 *   - Otherwise follows palmRejection / penActive rules.
 */
export function classifyPointerAction(
  pointerType: string,
  palmRejection: boolean,
  touchScrollMode: boolean,
  penActive: boolean,
): PointerAction {
  if (pointerType === 'pen') return 'draw';
  if (pointerType === 'touch') {
    if (penActive) return 'reject';
    if (touchScrollMode) return 'scroll';
    if (palmRejection) return 'reject';
    return 'draw';
  }
  return 'draw';
}

export function isSurfacePenEraserEvent(pointerType: string, button: number, buttons: number): boolean {
  return pointerType === 'pen' && (button === 5 || (buttons & 32) === 32);
}

export function clonePage(page: PageAnnotations): PageAnnotations {
  return {
    strokes: page.strokes.map((s) => ({ ...s, points: s.points.map((p) => ({ ...p })) })),
    shapes: page.shapes.map((sh) => ({ ...sh })),
    texts: page.texts.map((t) => ({ ...t })),
    masks: page.masks.map((m) => ({ ...m })),
    stamps: (page.stamps ?? []).map((st) => ({ ...st })),
    notes: (page.notes ?? []).map((n) => ({ ...n })),
    steps: (page.steps ?? []).map((st) => ({ ...st })),
    graphs: (page.graphs ?? []).map((g) => ({
      ...g,
      values: g.values?.map((v) => ({ ...v })),
      lines: g.lines?.slice(),
    })),
  };
}

// =========================================================================
// Grades 7–9 Pure Math, Algebra, Graph, and Selection Helpers (Unit-Tested)
// =========================================================================

export const ALGEBRA_IDENTITIES: { id: string; title: string; formula: string; grade: string }[] = [
  { id: 'sq-sum', title: 'مربع دو جمله‌ای (جمع)', formula: '(a + b)² = a² + 2ab + b²', grade: 'هشتم و نهم' },
  { id: 'sq-diff', title: 'مربع دو جمله‌ای (تفریق)', formula: '(a − b)² = a² − 2ab + b²', grade: 'هشتم و نهم' },
  { id: 'diff-sq', title: 'اتحاد مزدوج', formula: '(a + b)(a − b) = a² − b²', grade: 'هشتم و نهم' },
  { id: 'common-term', title: 'اتحاد جمله مشترک', formula: '(x + a)(x + b) = x² + (a+b)x + ab', grade: 'نهم' },
  { id: 'pythagoras', title: 'رابطه فیثاغورس', formula: 'c² = a² + b²', grade: 'هشتم و نهم' },
  { id: 'linear-eq', title: 'معادله خط', formula: 'y = ax + b', grade: 'هشتم و نهم' },
];

export function gcd(a: number, b: number): number {
  let x = Math.abs(Math.trunc(a));
  let y = Math.abs(Math.trunc(b));
  if (x === 0) return y;
  if (y === 0) return x;
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x;
}

export function lcm(a: number, b: number): number {
  const x = Math.abs(Math.trunc(a));
  const y = Math.abs(Math.trunc(b));
  if (x === 0 || y === 0) return 0;
  return (x / gcd(x, y)) * y;
}

export function primeFactorize(n: number): { prime: number; exp: number }[] {
  let num = Math.abs(Math.trunc(n));
  if (num < 2) return [];
  const factors: { prime: number; exp: number }[] = [];
  for (let d = 2; d * d <= num; d++) {
    if (num % d === 0) {
      let exp = 0;
      while (num % d === 0) {
        num = Math.trunc(num / d);
        exp++;
      }
      factors.push({ prime: d, exp });
    }
  }
  if (num > 1) factors.push({ prime: num, exp: 1 });
  return factors;
}

export function formatPrimeFactorization(n: number): string {
  const num = Math.abs(Math.trunc(n));
  if (num < 2) return String(num);
  const supMap: Record<string, string> = {
    '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴',
    '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹',
  };
  return primeFactorize(num)
    .map((f) => (f.exp === 1 ? `${f.prime}` : `${f.prime}${String(f.exp).replace(/\d/g, (d) => supMap[d])}`))
    .join(' × ');
}

export function sampleLinearPoints(
  a: number,
  b: number,
  xMin = -5,
  xMax = 5,
): { x: number; y: number }[] {
  return [
    { x: xMin, y: a * xMin + b },
    { x: xMax, y: a * xMax + b },
  ];
}

export function snapPointToGrid(x: number, y: number, stepPt = 21): { x: number; y: number } {
  return {
    x: Math.round(x / stepPt) * stepPt,
    y: Math.round(y / stepPt) * stepPt,
  };
}

export function getStrokeBounds(stroke: StrokeRecord): { x: number; y: number; width: number; height: number } {
  if (stroke.points.length === 0) return { x: 0, y: 0, width: 0, height: 0 };
  let minX = Number.POSITIVE_INFINITY;
  let maxX = Number.NEGATIVE_INFINITY;
  let minY = Number.POSITIVE_INFINITY;
  let maxY = Number.NEGATIVE_INFINITY;
  for (const p of stroke.points) {
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
  }
  const pad = Math.max(2, stroke.thicknessPt * 0.5);
  return { x: minX - pad, y: minY - pad, width: maxX - minX + pad * 2, height: maxY - minY + pad * 2 };
}

export function rectsIntersect(
  a: { x: number; y: number; width: number; height: number },
  b: { x: number; y: number; width: number; height: number },
): boolean {
  return !(a.x + a.width < b.x || b.x + b.width < a.x || a.y + a.height < b.y || b.y + b.height < a.y);
}

/**
 * Safe recursive-descent scientific expression evaluator (no eval/Function).
 * Supports + - * / ^ ( ), sqrt, abs, sin, cos, tan (degrees), pi, Persian digits.
 */
export function safeEvalScientific(rawInput: string): number | null {
  const persianMap: Record<string, string> = {
    '۰': '0', '۱': '1', '۲': '2', '۳': '3', '۴': '4',
    '۵': '5', '۶': '6', '۷': '7', '۸': '8', '۹': '9',
  };
  const expr = rawInput
    .replace(/[۰-۹]/g, (d) => persianMap[d])
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/−/g, '-')
    .replace(/π/g, 'pi')
    .replace(/√/g, 'sqrt')
    .replace(/\s+/g, '')
    .toLowerCase();

  if (!expr) return null;

  let pos = 0;

  const parseExpr = (): number => {
    let left = parseTerm();
    while (pos < expr.length && (expr[pos] === '+' || expr[pos] === '-')) {
      const op = expr[pos++];
      const right = parseTerm();
      left = op === '+' ? left + right : left - right;
    }
    return left;
  };

  const parseTerm = (): number => {
    let left = parsePower();
    while (pos < expr.length && (expr[pos] === '*' || expr[pos] === '/' || expr[pos] === '%')) {
      const op = expr[pos++];
      const right = parsePower();
      if (op === '*') left *= right;
      else if (op === '/') {
        if (Math.abs(right) < 1e-12) throw new Error('DIV_ZERO');
        left /= right;
      } else {
        left %= right;
      }
    }
    return left;
  };

  const parsePower = (): number => {
    let base = parseUnary();
    if (pos < expr.length && expr[pos] === '^') {
      pos++;
      const exp = parsePower();
      base = Math.pow(base, exp);
    }
    return base;
  };

  const parseUnary = (): number => {
    if (expr[pos] === '+') {
      pos++;
      return parseUnary();
    }
    if (expr[pos] === '-') {
      pos++;
      return -parseUnary();
    }
    return parsePrimary();
  };

  const parsePrimary = (): number => {
    if (expr[pos] === '(') {
      pos++;
      const val = parseExpr();
      if (expr[pos] === ')') pos++;
      return val;
    }
    if (expr.startsWith('pi', pos)) {
      pos += 2;
      return Math.PI;
    }
    for (const fn of ['sqrt', 'abs', 'sin', 'cos', 'tan']) {
      if (expr.startsWith(fn, pos)) {
        pos += fn.length;
        const arg = expr[pos] === '(' ? parsePrimary() : parseUnary();
        if (fn === 'sqrt') {
          if (arg < 0) throw new Error('NEG_SQRT');
          return Math.sqrt(arg);
        }
        if (fn === 'abs') return Math.abs(arg);
        const rad = (arg * Math.PI) / 180;
        if (fn === 'sin') return Math.sin(rad);
        if (fn === 'cos') return Math.cos(rad);
        return Math.tan(rad);
      }
    }
    const start = pos;
    while (pos < expr.length && ((expr[pos] >= '0' && expr[pos] <= '9') || expr[pos] === '.')) {
      pos++;
    }
    if (pos === start) throw new Error('SYNTAX');
    const num = Number(expr.slice(start, pos));
    if (!Number.isFinite(num)) throw new Error('NAN');
    return num;
  };

  try {
    const result = parseExpr();
    if (pos !== expr.length || !Number.isFinite(result)) return null;
    return Math.round(result * 1e9) / 1e9;
  } catch {
    return null;
  }
}
