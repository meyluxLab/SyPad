import React, { useEffect, useRef, useState } from 'react';
import { Trash2 } from 'lucide-react';
import {
  BASE_PDF_SCALE,
  DEFAULT_PAGE_HEIGHT_PT,
  DEFAULT_PAGE_WIDTH_PT,
  beautifyBlinkLoop,
  getBlinkColors,
  getBlinkDurationSec,
  getStrokeBounds,
  hitTestShape,
  hitTestStroke,
  isShapeTool,
  isSurfacePenEraserEvent,
  MATH_STAMPS,
  normalizeRect,
  pdfToScreen,
  recognizeHandDrawnShape,
  classifyPointerAction,
  rectsIntersect,
  screenToPdf,
  snapHighlighterToTextLine,
  snapPointToGrid,
  type BlinkPalette,
  type BlinkSpeed,
  type BlinkStyle,
  type DrawingTool,
  type MaskRecord,
  type NoteRecord,
  type PageAnnotations,
  type ShapeRecord,
  type StampKind,
  type StampRecord,
  type StepMarkerRecord,
  type StrokePoint,
  type StrokeRecord,
  type TextLineBox,
} from '../lib/sypadCore';
import { drawGraphCard, drawShape, drawStamp, drawStepMarker } from '../lib/canvasDrawers';
import { renderSampleMathPage } from '../lib/sampleMathPages';
import { MathInstruments } from './MathInstruments';

interface CanvasStageProps {
  pageIndex: number;
  pageWidthPt?: number;
  pageHeightPt?: number;
  pdfCanvasRenderer?: (canvas: HTMLCanvasElement, pageIndex: number, zoom: number) => Promise<void> | void;
  annotations: PageAnnotations;
  zoom: number;
  activeTool: DrawingTool;
  activeColor: string;
  activeThickness: number;
  palmRejection: boolean;
  touchScrollMode?: boolean;
  smartHighlighter: boolean;
  snapToGrid: boolean;
  blinkStyle: BlinkStyle;
  blinkPalette: BlinkPalette;
  blinkSpeed: BlinkSpeed;
  blinkAutoShape: boolean;
  selectedStamp: StampKind;
  autoShape: boolean;
  textLineBoxes?: TextLineBox[];
  showGrid: boolean;
  showRuler: boolean;
  showProtractor: boolean;
  showSetSquare: boolean;
  onCommitPage: (next: PageAnnotations) => void;
  onSurfaceEraserChange?: (active: boolean) => void;
  onDrawingStart?: () => void;
  exportRef?: React.MutableRefObject<(() => string | null) | null>;
}

interface LaserSample {
  x: number;
  y: number;
  t: number;
}

interface SelectionState {
  strokeIds: string[];
  shapeIds: string[];
  stampIds: string[];
  stepIds: string[];
  graphIds: string[];
  bounds: { x: number; y: number; width: number; height: number };
}

export const CanvasStage: React.FC<CanvasStageProps> = ({
  pageIndex,
  pageWidthPt = DEFAULT_PAGE_WIDTH_PT,
  pageHeightPt = DEFAULT_PAGE_HEIGHT_PT,
  pdfCanvasRenderer,
  annotations,
  zoom,
  activeTool,
  activeColor,
  activeThickness,
  palmRejection,
  touchScrollMode = true,
  smartHighlighter,
  snapToGrid,
  blinkStyle,
  blinkPalette,
  blinkSpeed,
  blinkAutoShape,
  selectedStamp,
  autoShape,
  textLineBoxes = [],
  showGrid,
  showRuler,
  showProtractor,
  showSetSquare,
  onCommitPage,
  onSurfaceEraserChange,
  onDrawingStart,
  exportRef,
}) => {
  const bgCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const dryCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const wetCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const laserCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const penActiveRef = useRef(false);
  const isDrawingRef = useRef(false);
  const eraserTailRef = useRef(false);
  const touchScrollRef = useRef<{ pointerId: number; lastX: number; lastY: number; container: HTMLElement | null } | null>(null);
  const activeStrokeRef = useRef<StrokeRecord | null>(null);
  const shapeStartRef = useRef<{ x: number; y: number } | null>(null);
  const shapeEndRef = useRef<{ x: number; y: number } | null>(null);
  const laserPointsRef = useRef<LaserSample[]>([]);
  const laserRafRef = useRef<number | null>(null);

  const marqueeStartRef = useRef<{ x: number; y: number } | null>(null);
  const draggingSelStartRef = useRef<{ x: number; y: number } | null>(null);
  const draggingSelDeltaRef = useRef<{ dx: number; dy: number }>({ dx: 0, dy: 0 });
  const [selection, setSelection] = useState<SelectionState | null>(null);
  const [dragOffset, setDragOffset] = useState<{ dx: number; dy: number }>({ dx: 0, dy: 0 });

  const [pendingText, setPendingText] = useState<{
    pdfX: number;
    pdfY: number;
    screenX: number;
    screenY: number;
    value: string;
  } | null>(null);

  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const noteDragRef = useRef<{ id: string; startX: number; startY: number; origX: number; origY: number } | null>(null);

  const widthPx = Math.round(pageWidthPt * BASE_PDF_SCALE * zoom);
  const heightPx = Math.round(pageHeightPt * BASE_PDF_SCALE * zoom);

  // Clear selection when leaving select tool or switching page
  useEffect(() => {
    if (activeTool !== 'select') setSelection(null);
  }, [activeTool, pageIndex]);

  // Delete key deletes selected objects
  useEffect(() => {
    if (!selection) return;
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        deleteSelection();
      } else if (e.key === 'Escape') {
        setSelection(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  // Layer 0: Background PDF / Worksheet (never re-rendered while inking!)
  useEffect(() => {
    const canvas = bgCanvasRef.current;
    if (!canvas) return;
    if (pdfCanvasRenderer) {
      void pdfCanvasRenderer(canvas, pageIndex, zoom);
    } else {
      renderSampleMathPage(canvas, pageIndex, zoom);
    }
  }, [pageIndex, zoom, pdfCanvasRenderer]);

  // Layer 1: Dry Ink (strokes, shapes, graph cards, stamps, step badges, texts)
  useEffect(() => {
    const canvas = dryCanvasRef.current;
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = widthPx * dpr;
    canvas.height = heightPx * dpr;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.save();
    ctx.scale(dpr * zoom * BASE_PDF_SCALE, dpr * zoom * BASE_PDF_SCALE);
    ctx.clearRect(0, 0, pageWidthPt, pageHeightPt);

    for (const graph of annotations.graphs ?? []) {
      drawGraphCard(ctx, graph);
    }
    for (const stroke of annotations.strokes) {
      if (stroke.blink || stroke.tool === 'blink') continue;
      drawStroke(ctx, stroke);
    }
    for (const shape of annotations.shapes) {
      drawShape(ctx, shape);
    }
    for (const stamp of annotations.stamps ?? []) {
      drawStamp(ctx, stamp);
    }
    for (const step of annotations.steps ?? []) {
      drawStepMarker(ctx, step);
    }
    for (const text of annotations.texts) {
      ctx.save();
      ctx.fillStyle = text.color;
      ctx.font = `600 ${text.fontSizePt}px Vazirmatn, sans-serif`;
      ctx.direction = 'rtl';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'top';
      ctx.fillText(text.content, text.x, text.y);
      ctx.restore();
    }
    ctx.restore();
  }, [annotations, zoom, widthPx, heightPx, pageWidthPt, pageHeightPt]);

  // Size wet & laser canvases
  useEffect(() => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    for (const ref of [wetCanvasRef, laserCanvasRef]) {
      if (ref.current) {
        ref.current.width = widthPx * dpr;
        ref.current.height = heightPx * dpr;
      }
    }
  }, [widthPx, heightPx]);

  // Expose crisp PNG export combining Background + Dry Ink + baked blink outlines + sticky/caption notes
  useEffect(() => {
    if (!exportRef) return;
    exportRef.current = () => {
      const bg = bgCanvasRef.current;
      const dry = dryCanvasRef.current;
      if (!bg || !dry) return null;
      const out = document.createElement('canvas');
      out.width = bg.width;
      out.height = bg.height;
      const ctx = out.getContext('2d');
      if (!ctx) return null;
      ctx.drawImage(bg, 0, 0);
      ctx.drawImage(dry, 0, 0);

      const scaleX = out.width / pageWidthPt;
      const scaleY = out.height / pageHeightPt;
      ctx.save();
      ctx.scale(scaleX, scaleY);

      // Bake attention blink outlines statically
      for (const s of annotations.strokes) {
        if ((s.blink || s.tool === 'blink') && s.points.length > 0) {
          const accent = getBlinkColors(s)[0] ?? s.color;
          drawStroke(ctx, { ...s, color: accent, opacity: 0.24, thicknessPt: s.thicknessPt * 2.2 });
          drawStroke(ctx, { ...s, color: accent, opacity: 1 });
        }
      }

      // Bake sticky notes & caption banners
      for (const note of annotations.notes ?? []) {
        const isCap = note.variant === 'caption';
        ctx.save();
        ctx.fillStyle = note.bgColor;
        ctx.strokeStyle = isCap ? '#0284C7' : '#D97706';
        ctx.lineWidth = 1.2;
        const estLines = Math.max(1, Math.ceil((note.text.length || 12) / (isCap ? 44 : 24)));
        const h = isCap ? 26 + (estLines - 1) * 14 : 38 + (estLines - 1) * 14;
        ctx.beginPath();
        ctx.roundRect(note.x, note.y, note.width, h, 8);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = note.textColor;
        ctx.direction = 'rtl';
        ctx.font = `${isCap ? '700 10.5px' : '500 10px'} Vazirmatn, sans-serif`;
        ctx.textAlign = isCap ? 'center' : 'right';
        ctx.textBaseline = 'middle';
        ctx.fillText(note.text || 'یادداشت', isCap ? note.x + note.width / 2 : note.x + note.width - 10, note.y + h / 2);
        ctx.restore();
      }

      ctx.restore();
      return out.toDataURL('image/png');
    };
  }, [exportRef, annotations.strokes, annotations.notes, pageWidthPt, pageHeightPt]);

  useEffect(() => {
    return () => {
      if (laserRafRef.current !== null) cancelAnimationFrame(laserRafRef.current);
    };
  }, []);

  const clearWetLayer = () => {
    const c = wetCanvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    ctx?.clearRect(0, 0, c.width, c.height);
  };

  const renderWetStroke = (stroke: StrokeRecord) => {
    const c = wetCanvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.scale(dpr * zoom * BASE_PDF_SCALE, dpr * zoom * BASE_PDF_SCALE);
    drawStroke(ctx, stroke);
    ctx.restore();
  };

  const renderWetMarquee = (a: { x: number; y: number }, b: { x: number; y: number }) => {
    const c = wetCanvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const r = normalizeRect(a.x, a.y, b.x, b.y);
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.scale(dpr * zoom * BASE_PDF_SCALE, dpr * zoom * BASE_PDF_SCALE);
    ctx.fillStyle = 'rgba(2, 132, 199, 0.1)';
    ctx.strokeStyle = '#0284C7';
    ctx.lineWidth = 1.2;
    ctx.setLineDash([4, 3]);
    ctx.fillRect(r.x, r.y, r.width, r.height);
    ctx.strokeRect(r.x, r.y, r.width, r.height);
    ctx.restore();
  };

  const renderWetShapePreview = (kind: DrawingTool, start: { x: number; y: number }, end: { x: number; y: number }) => {
    const c = wetCanvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.scale(dpr * zoom * BASE_PDF_SCALE, dpr * zoom * BASE_PDF_SCALE);

    if (kind === 'mask') {
      const r = normalizeRect(start.x, start.y, end.x, end.y);
      ctx.fillStyle = 'rgba(30, 41, 59, 0.78)';
      ctx.strokeStyle = '#0F172A';
      ctx.setLineDash([4, 3]);
      ctx.lineWidth = 1.2;
      ctx.fillRect(r.x, r.y, r.width, r.height);
      ctx.strokeRect(r.x, r.y, r.width, r.height);
    } else if (isShapeTool(kind)) {
      drawShape(ctx, {
        id: 'preview',
        kind,
        color: activeColor,
        thicknessPt: activeThickness,
        startX: start.x,
        startY: start.y,
        endX: end.x,
        endY: end.y,
      });
    }
    ctx.restore();
  };

  const pushLaserPoint = (x: number, y: number) => {
    laserPointsRef.current.push({ x, y, t: performance.now() });
    if (laserRafRef.current !== null) return;
    const tick = () => {
      const canvas = laserCanvasRef.current;
      if (!canvas) {
        laserRafRef.current = null;
        return;
      }
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const now = performance.now();
      const lifetime = 650;
      laserPointsRef.current = laserPointsRef.current.filter((p) => now - p.t < lifetime);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.scale(dpr, dpr);

      const pts = laserPointsRef.current;
      for (let i = 1; i < pts.length; i++) {
        const alpha = Math.max(0, 1 - (now - pts[i].t) / lifetime);
        ctx.strokeStyle = `rgba(220, 38, 38, ${alpha})`;
        ctx.lineWidth = 2 + alpha * 4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(pts[i - 1].x, pts[i - 1].y);
        ctx.lineTo(pts[i].x, pts[i].y);
        ctx.stroke();
      }
      if (pts.length > 0) {
        const last = pts[pts.length - 1];
        ctx.fillStyle = '#DC2626';
        ctx.beginPath();
        ctx.arc(last.x, last.y, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      if (pts.length > 0) laserRafRef.current = requestAnimationFrame(tick);
      else laserRafRef.current = null;
    };
    laserRafRef.current = requestAnimationFrame(tick);
  };

  const getLocalPos = (clientX: number, clientY: number) => {
    const rect = wetCanvasRef.current!.getBoundingClientRect();
    return { x: clientX - rect.left, y: clientY - rect.top };
  };

  const deleteSelection = () => {
    if (!selection) return;
    onCommitPage({
      ...annotations,
      strokes: annotations.strokes.filter((s) => !selection.strokeIds.includes(s.id)),
      shapes: annotations.shapes.filter((s) => !selection.shapeIds.includes(s.id)),
      stamps: (annotations.stamps ?? []).filter((s) => !selection.stampIds.includes(s.id)),
      steps: (annotations.steps ?? []).filter((s) => !selection.stepIds.includes(s.id)),
      graphs: (annotations.graphs ?? []).filter((g) => !selection.graphIds.includes(g.id)),
    });
    setSelection(null);
  };

  const computeSelectionFromRect = (rect: { x: number; y: number; width: number; height: number }): SelectionState | null => {
    const strokeIds = annotations.strokes.filter((s) => rectsIntersect(rect, getStrokeBounds(s))).map((s) => s.id);
    const shapeIds = annotations.shapes
      .filter((sh) => {
        const nr = normalizeRect(sh.startX, sh.startY, sh.endX, sh.endY);
        return rectsIntersect(rect, nr);
      })
      .map((s) => s.id);
    const stampIds = (annotations.stamps ?? [])
      .filter((st) => rectsIntersect(rect, { x: st.x - 18, y: st.y - 18, width: 36, height: 36 }))
      .map((s) => s.id);
    const stepIds = (annotations.steps ?? [])
      .filter((st) => rectsIntersect(rect, { x: st.x - 13, y: st.y - 13, width: 26, height: 26 }))
      .map((s) => s.id);
    const graphIds = (annotations.graphs ?? [])
      .filter((g) => rectsIntersect(rect, { x: g.x, y: g.y, width: g.width, height: g.height }))
      .map((g) => g.id);

    if (strokeIds.length + shapeIds.length + stampIds.length + stepIds.length + graphIds.length === 0) {
      return null;
    }

    let minX = Number.POSITIVE_INFINITY;
    let minY = Number.POSITIVE_INFINITY;
    let maxX = Number.NEGATIVE_INFINITY;
    let maxY = Number.NEGATIVE_INFINITY;
    const expand = (b: { x: number; y: number; width: number; height: number }) => {
      minX = Math.min(minX, b.x);
      minY = Math.min(minY, b.y);
      maxX = Math.max(maxX, b.x + b.width);
      maxY = Math.max(maxY, b.y + b.height);
    };
    annotations.strokes.filter((s) => strokeIds.includes(s.id)).forEach((s) => expand(getStrokeBounds(s)));
    annotations.shapes
      .filter((sh) => shapeIds.includes(sh.id))
      .forEach((sh) => expand(normalizeRect(sh.startX, sh.startY, sh.endX, sh.endY)));
    (annotations.stamps ?? [])
      .filter((st) => stampIds.includes(st.id))
      .forEach((st) => expand({ x: st.x - 18, y: st.y - 18, width: 36, height: 36 }));
    (annotations.steps ?? [])
      .filter((st) => stepIds.includes(st.id))
      .forEach((st) => expand({ x: st.x - 14, y: st.y - 14, width: 28, height: 28 }));
    (annotations.graphs ?? [])
      .filter((g) => graphIds.includes(g.id))
      .forEach((g) => expand({ x: g.x, y: g.y, width: g.width, height: g.height }));

    return {
      strokeIds,
      shapeIds,
      stampIds,
      stepIds,
      graphIds,
      bounds: { x: minX - 6, y: minY - 6, width: maxX - minX + 12, height: maxY - minY + 12 },
    };
  };

  const eraseAt = (pdfX: number, pdfY: number) => {
    const strokeIdx = [...annotations.strokes].reverse().findIndex((s) => hitTestStroke(s, pdfX, pdfY, 10));
    if (strokeIdx !== -1) {
      const targetIndex = annotations.strokes.length - 1 - strokeIdx;
      onCommitPage({ ...annotations, strokes: annotations.strokes.filter((_, idx) => idx !== targetIndex) });
      return;
    }
    const shapeIdx = [...annotations.shapes].reverse().findIndex((sh) => hitTestShape(sh, pdfX, pdfY, 10));
    if (shapeIdx !== -1) {
      const targetIndex = annotations.shapes.length - 1 - shapeIdx;
      onCommitPage({ ...annotations, shapes: annotations.shapes.filter((_, idx) => idx !== targetIndex) });
      return;
    }
    const currentStamps = annotations.stamps ?? [];
    const stampIdx = [...currentStamps].reverse().findIndex((st) => {
      const rx = st.kind === 'numberLine10' ? 78 : st.kind === 'important' ? 46 : 22;
      const ry = st.kind === 'fraction' ? 28 : 22;
      return Math.abs(pdfX - st.x) <= rx && Math.abs(pdfY - st.y) <= ry;
    });
    if (stampIdx !== -1) {
      const targetIndex = currentStamps.length - 1 - stampIdx;
      onCommitPage({ ...annotations, stamps: currentStamps.filter((_, idx) => idx !== targetIndex) });
      return;
    }
    const currentSteps = annotations.steps ?? [];
    const stepIdx = [...currentSteps].reverse().findIndex((st) => Math.hypot(pdfX - st.x, pdfY - st.y) <= 16);
    if (stepIdx !== -1) {
      const targetIndex = currentSteps.length - 1 - stepIdx;
      onCommitPage({ ...annotations, steps: currentSteps.filter((_, idx) => idx !== targetIndex) });
      return;
    }
    const currentGraphs = annotations.graphs ?? [];
    const graphIdx = [...currentGraphs]
      .reverse()
      .findIndex((g) => pdfX >= g.x && pdfX <= g.x + g.width && pdfY >= g.y && pdfY <= g.y + g.height);
    if (graphIdx !== -1) {
      const targetIndex = currentGraphs.length - 1 - graphIdx;
      onCommitPage({ ...annotations, graphs: currentGraphs.filter((_, idx) => idx !== targetIndex) });
    }
  };

  const applySnap = (p: { x: number; y: number }) => (snapToGrid ? snapPointToGrid(p.x, p.y, 21) : p);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const action = classifyPointerAction(e.pointerType, palmRejection, touchScrollMode, penActiveRef.current);
    if (action === 'reject') return;
    if (action === 'scroll') {
      const container = e.currentTarget.closest('main');
      touchScrollRef.current = {
        pointerId: e.pointerId,
        lastX: e.clientX,
        lastY: e.clientY,
        container,
      };
      e.currentTarget.setPointerCapture(e.pointerId);
      return;
    }

    if (e.pointerType === 'pen') {
      penActiveRef.current = true;
      const isTail = isSurfacePenEraserEvent(e.pointerType, e.button, e.buttons);
      eraserTailRef.current = isTail;
      onSurfaceEraserChange?.(isTail);
    }

    e.currentTarget.setPointerCapture(e.pointerId);
    onDrawingStart?.();
    const local = getLocalPos(e.clientX, e.clientY);
    const pdf = screenToPdf(local.x, local.y, zoom);
    const effectiveTool: DrawingTool = eraserTailRef.current ? 'eraser' : activeTool;

    if (effectiveTool === 'select') {
      isDrawingRef.current = true;
      if (
        selection &&
        pdf.x >= selection.bounds.x &&
        pdf.x <= selection.bounds.x + selection.bounds.width &&
        pdf.y >= selection.bounds.y &&
        pdf.y <= selection.bounds.y + selection.bounds.height
      ) {
        draggingSelStartRef.current = pdf;
        draggingSelDeltaRef.current = { dx: 0, dy: 0 };
        setDragOffset({ dx: 0, dy: 0 });
        return;
      }
      setSelection(null);
      marqueeStartRef.current = pdf;
      renderWetMarquee(pdf, pdf);
      return;
    }

    if (effectiveTool === 'laser') {
      isDrawingRef.current = true;
      pushLaserPoint(local.x, local.y);
      return;
    }

    if (effectiveTool === 'eraser') {
      isDrawingRef.current = true;
      eraseAt(pdf.x, pdf.y);
      return;
    }

    if (effectiveTool === 'note' || effectiveTool === 'caption') {
      e.preventDefault();
      const isCaption = effectiveTool === 'caption';
      const newNote: NoteRecord = {
        id: `n-${Date.now()}`,
        variant: isCaption ? 'caption' : 'sticky',
        text: isCaption ? 'توضیح مهم درس…' : 'یادداشت معلم…',
        x: isCaption ? Math.max(24, (pageWidthPt - 340) / 2) : Math.min(pageWidthPt - 165, Math.max(12, pdf.x)),
        y: isCaption ? Math.min(pageHeightPt - 54, Math.max(20, pdf.y)) : Math.min(pageHeightPt - 80, Math.max(12, pdf.y)),
        width: isCaption ? 340 : 152,
        bgColor: isCaption ? '#E0F2FE' : '#FEF9C3',
        textColor: '#0F172A',
      };
      onCommitPage({ ...annotations, notes: [...(annotations.notes ?? []), newNote] });
      setEditingNoteId(newNote.id);
      return;
    }

    if (effectiveTool === 'step') {
      const nextNum = ((annotations.steps ?? []).reduce((m, s) => Math.max(m, s.step), 0)) + 1;
      const newStep: StepMarkerRecord = {
        id: `stp-${Date.now()}`,
        step: nextNum,
        x: pdf.x,
        y: pdf.y,
        color: activeColor === '#FACC15' ? '#0369A1' : activeColor,
      };
      onCommitPage({ ...annotations, steps: [...(annotations.steps ?? []), newStep] });
      return;
    }

    if (effectiveTool === 'stamp') {
      const preset = MATH_STAMPS.find((m) => m.kind === selectedStamp);
      const useActive = ['rightAngle', 'parallel', 'congruent', 'fraction', 'sqrt', 'power', 'numberLine10'].includes(selectedStamp);
      const newStamp: StampRecord = {
        id: `sm-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        kind: selectedStamp,
        color: useActive ? activeColor : preset?.defaultColor ?? activeColor,
        x: pdf.x,
        y: pdf.y,
        scale: 1,
      };
      onCommitPage({ ...annotations, stamps: [...(annotations.stamps ?? []), newStamp] });
      return;
    }

    if (effectiveTool === 'text') {
      setPendingText({ pdfX: pdf.x, pdfY: pdf.y, screenX: local.x, screenY: local.y, value: '' });
      return;
    }

    if (isShapeTool(effectiveTool) || effectiveTool === 'mask') {
      isDrawingRef.current = true;
      const sp = applySnap(pdf);
      shapeStartRef.current = sp;
      shapeEndRef.current = sp;
      renderWetShapePreview(effectiveTool, sp, sp);
      return;
    }

    isDrawingRef.current = true;
    const isHighlighter = effectiveTool === 'highlighter';
    const isBlink = effectiveTool === 'blink';
    const thickness =
      effectiveTool === 'thickPen'
        ? Math.max(activeThickness, 4.5)
        : isHighlighter
        ? Math.max(activeThickness, 14)
        : isBlink
        ? Math.max(activeThickness, 3.6)
        : activeThickness;

    const stroke: StrokeRecord = {
      id: `s-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      tool: effectiveTool === 'thickPen' ? 'thickPen' : isHighlighter ? 'highlighter' : isBlink ? 'blink' : 'pen',
      color: isBlink ? (activeColor === '#0F172A' ? '#DC2626' : activeColor) : activeColor,
      thicknessPt: thickness,
      opacity: isHighlighter ? 0.34 : 1,
      blink: isBlink || undefined,
      blinkStyle: isBlink ? blinkStyle : undefined,
      blinkPalette: isBlink ? blinkPalette : undefined,
      blinkSpeed: isBlink ? blinkSpeed : undefined,
      points: [{ x: pdf.x, y: pdf.y, pressure: e.pressure || 0.5 }],
    };
    activeStrokeRef.current = stroke;
    renderWetStroke(stroke);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const ts = touchScrollRef.current;
    if (ts && e.pointerId === ts.pointerId) {
      const dx = e.clientX - ts.lastX;
      const dy = e.clientY - ts.lastY;
      ts.lastX = e.clientX;
      ts.lastY = e.clientY;
      if (ts.container) {
        ts.container.scrollLeft -= dx;
        ts.container.scrollTop -= dy;
      }
      return;
    }

    const local = getLocalPos(e.clientX, e.clientY);
    const effectiveTool: DrawingTool = eraserTailRef.current ? 'eraser' : activeTool;

    if (effectiveTool === 'laser' && (isDrawingRef.current || e.buttons > 0)) {
      pushLaserPoint(local.x, local.y);
      return;
    }

    if (!isDrawingRef.current) return;
    if (classifyPointerAction(e.pointerType, palmRejection, touchScrollMode, penActiveRef.current) !== 'draw') return;

    if (effectiveTool === 'select') {
      const pdf = screenToPdf(local.x, local.y, zoom);
      if (draggingSelStartRef.current) {
        const dx = pdf.x - draggingSelStartRef.current.x;
        const dy = pdf.y - draggingSelStartRef.current.y;
        draggingSelDeltaRef.current = { dx, dy };
        setDragOffset({ dx, dy });
        return;
      }
      if (marqueeStartRef.current) {
        renderWetMarquee(marqueeStartRef.current, pdf);
      }
      return;
    }

    const nativeEvt = e.nativeEvent as PointerEvent;
    const events = typeof nativeEvt.getCoalescedEvents === 'function' ? nativeEvt.getCoalescedEvents() : [nativeEvt];

    if (effectiveTool === 'eraser') {
      const pdf = screenToPdf(local.x, local.y, zoom);
      eraseAt(pdf.x, pdf.y);
      return;
    }

    if (shapeStartRef.current && (isShapeTool(effectiveTool) || effectiveTool === 'mask')) {
      const pdf = applySnap(screenToPdf(local.x, local.y, zoom));
      shapeEndRef.current = pdf;
      renderWetShapePreview(effectiveTool, shapeStartRef.current, pdf);
      return;
    }

    const stroke = activeStrokeRef.current;
    if (!stroke) return;
    for (const ev of events) {
      const ptLocal = getLocalPos(ev.clientX, ev.clientY);
      const pdf = screenToPdf(ptLocal.x, ptLocal.y, zoom);
      const last = stroke.points[stroke.points.length - 1];
      if ((pdf.x - last.x) ** 2 + (pdf.y - last.y) ** 2 >= 0.35) {
        stroke.points.push({ x: pdf.x, y: pdf.y, pressure: ev.pressure || 0.5 });
      }
    }
    if (stroke.tool === 'highlighter' && smartHighlighter && stroke.points.length >= 2) {
      const snapped = snapHighlighterToTextLine(stroke.points, textLineBoxes, stroke.thicknessPt);
      renderWetStroke({
        ...stroke,
        points: snapped.straightened ? snapped.points : stroke.points,
        thicknessPt: snapped.snappedToText ? snapped.thicknessPt : stroke.thicknessPt,
      });
      return;
    }
    renderWetStroke(stroke);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (touchScrollRef.current && e.pointerId === touchScrollRef.current.pointerId) {
      touchScrollRef.current = null;
      return;
    }
    if (e.pointerType === 'pen') {
      penActiveRef.current = false;
      if (eraserTailRef.current) {
        eraserTailRef.current = false;
        onSurfaceEraserChange?.(false);
      }
    }
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;
    const effectiveTool: DrawingTool = activeTool;

    if (effectiveTool === 'select') {
      if (draggingSelStartRef.current && selection) {
        const { dx, dy } = draggingSelDeltaRef.current;
        draggingSelStartRef.current = null;
        setDragOffset({ dx: 0, dy: 0 });
        if (Math.hypot(dx, dy) > 1.5) {
          onCommitPage({
            ...annotations,
            strokes: annotations.strokes.map((s) =>
              selection.strokeIds.includes(s.id)
                ? { ...s, points: s.points.map((p) => ({ ...p, x: p.x + dx, y: p.y + dy })) }
                : s,
            ),
            shapes: annotations.shapes.map((sh) =>
              selection.shapeIds.includes(sh.id)
                ? { ...sh, startX: sh.startX + dx, startY: sh.startY + dy, endX: sh.endX + dx, endY: sh.endY + dy }
                : sh,
            ),
            stamps: (annotations.stamps ?? []).map((st) =>
              selection.stampIds.includes(st.id) ? { ...st, x: st.x + dx, y: st.y + dy } : st,
            ),
            steps: (annotations.steps ?? []).map((st) =>
              selection.stepIds.includes(st.id) ? { ...st, x: st.x + dx, y: st.y + dy } : st,
            ),
            graphs: (annotations.graphs ?? []).map((g) =>
              selection.graphIds.includes(g.id) ? { ...g, x: g.x + dx, y: g.y + dy } : g,
            ),
          });
          setSelection({
            ...selection,
            bounds: { ...selection.bounds, x: selection.bounds.x + dx, y: selection.bounds.y + dy },
          });
        }
        return;
      }
      if (marqueeStartRef.current) {
        const local = getLocalPos(e.clientX, e.clientY);
        const endPdf = screenToPdf(local.x, local.y, zoom);
        const rect = normalizeRect(marqueeStartRef.current.x, marqueeStartRef.current.y, endPdf.x, endPdf.y);
        marqueeStartRef.current = null;
        clearWetLayer();
        // Treat tiny click as point selection box
        const hitRect =
          rect.width < 6 && rect.height < 6
            ? { x: endPdf.x - 10, y: endPdf.y - 10, width: 20, height: 20 }
            : rect;
        setSelection(computeSelectionFromRect(hitRect));
      }
      return;
    }

    if (activeStrokeRef.current) {
      const rawFinished = activeStrokeRef.current;
      activeStrokeRef.current = null;
      clearWetLayer();
      if (rawFinished.points.length >= 1) {
        if (rawFinished.tool === 'highlighter' && smartHighlighter) {
          const snapped = snapHighlighterToTextLine(rawFinished.points, textLineBoxes, rawFinished.thicknessPt);
          onCommitPage({
            ...annotations,
            strokes: [...annotations.strokes, { ...rawFinished, points: snapped.points, thicknessPt: snapped.thicknessPt }],
          });
        } else if ((rawFinished.tool === 'blink' || rawFinished.blink) && blinkAutoShape) {
          const tidy = beautifyBlinkLoop(rawFinished.points);
          onCommitPage({
            ...annotations,
            strokes: [...annotations.strokes, { ...rawFinished, points: tidy.points }],
          });
        } else if (rawFinished.tool === 'pen' && autoShape) {
          const recognized = recognizeHandDrawnShape(rawFinished.points, rawFinished.color, rawFinished.thicknessPt);
          if (recognized) {
            onCommitPage({ ...annotations, shapes: [...annotations.shapes, recognized] });
          } else {
            onCommitPage({ ...annotations, strokes: [...annotations.strokes, rawFinished] });
          }
        } else {
          onCommitPage({ ...annotations, strokes: [...annotations.strokes, rawFinished] });
        }
      }
      return;
    }

    if (shapeStartRef.current && shapeEndRef.current) {
      const start = shapeStartRef.current;
      const end = shapeEndRef.current;
      shapeStartRef.current = null;
      shapeEndRef.current = null;
      clearWetLayer();

      const r = normalizeRect(start.x, start.y, end.x, end.y);
      if (r.width < 6 && r.height < 6) return;

      if (effectiveTool === 'mask') {
        const mask: MaskRecord = {
          id: `m-${Date.now()}`,
          x: r.x,
          y: r.y,
          width: r.width,
          height: r.height,
          revealed: false,
        };
        onCommitPage({ ...annotations, masks: [...annotations.masks, mask] });
      } else if (isShapeTool(effectiveTool)) {
        const shape: ShapeRecord = {
          id: `sh-${Date.now()}`,
          kind: effectiveTool,
          color: activeColor,
          thicknessPt: activeThickness,
          startX: start.x,
          startY: start.y,
          endX: end.x,
          endY: end.y,
        };
        onCommitPage({ ...annotations, shapes: [...annotations.shapes, shape] });
      }
    }
  };

  const commitPendingText = () => {
    if (!pendingText) return;
    const content = pendingText.value.trim();
    if (content) {
      onCommitPage({
        ...annotations,
        texts: [
          ...annotations.texts,
          { id: `t-${Date.now()}`, content, color: activeColor, fontSizePt: 14, x: pendingText.pdfX, y: pendingText.pdfY },
        ],
      });
    }
    setPendingText(null);
  };

  return (
    <div
      className="relative bg-white border border-slate-300 dark:border-slate-700 shadow-sm dark:shadow-[0_14px_40px_rgba(0,0,0,0.45)] select-none shrink-0"
      style={{ width: widthPx, height: heightPx }}
      data-testid="sypad-stage"
      data-strokes={annotations.strokes.length}
      data-shapes={annotations.shapes.length}
      data-stamps={annotations.stamps?.length ?? 0}
      data-graphs={annotations.graphs?.length ?? 0}
      data-notes={annotations.notes?.length ?? 0}
      data-steps={annotations.steps?.length ?? 0}
    >
      {/* Layer 0: Background PDF / Worksheet */}
      <canvas ref={bgCanvasRef} className="absolute inset-0 pointer-events-none dark:brightness-[0.94] transition-[filter]" />

      {/* Optional Math Grid Overlay */}
      {showGrid && (
        <svg className="absolute inset-0 pointer-events-none" width={widthPx} height={heightPx}>
          <defs>
            <pattern id="sypad-grid" width={28 * zoom} height={28 * zoom} patternUnits="userSpaceOnUse">
              <path d={`M ${28 * zoom} 0 L 0 0 0 ${28 * zoom}`} fill="none" stroke="rgba(3, 105, 161, 0.16)" strokeWidth="1" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#sypad-grid)" />
        </svg>
      )}

      {/* Layer 1: Dry Ink */}
      <canvas ref={dryCanvasRef} className="absolute inset-0 pointer-events-none" style={{ width: widthPx, height: heightPx }} />

      {/* Layer 1.5: Colorful Animated Attention Outlines */}
      {annotations.strokes.some((s) => s.blink || s.tool === 'blink') && (
        <svg
          data-testid="blink-overlay"
          viewBox={`0 0 ${pageWidthPt} ${pageHeightPt}`}
          className="absolute inset-0 pointer-events-none"
          style={{ width: widthPx, height: heightPx }}
        >
          {annotations.strokes
            .filter((s) => (s.blink || s.tool === 'blink') && s.points.length > 0)
            .map((stroke) => {
              const d = stroke.points.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
              const styleMode = stroke.blinkStyle ?? 'rainbow';
              const paletteKey = stroke.blinkPalette ?? 'vivid';
              const durationSec = getBlinkDurationSec(stroke.blinkSpeed);
              const initialColor = getBlinkColors(stroke)[0] ?? stroke.color;
              const varStyle = { '--blink-dur': `${durationSec}s` } as React.CSSProperties;

              if (styleMode === 'chase') {
                const chaseClass = paletteKey === 'sunset' ? 'sypad-chase-sunset' : paletteKey === 'ocean' ? 'sypad-chase-ocean' : 'sypad-chase-vivid';
                return (
                  <g key={stroke.id} data-blink-style="chase" style={varStyle}>
                    <path d={d} fill="none" stroke={initialColor} strokeWidth={stroke.thicknessPt * 1.1} strokeLinecap="round" strokeLinejoin="round" opacity="0.18" />
                    <path d={d} fill="none" stroke={initialColor} strokeWidth={stroke.thicknessPt * 2.1} strokeLinecap="round" strokeLinejoin="round" strokeDasharray="16 14" opacity="0.28" className={chaseClass} />
                    <path d={d} fill="none" stroke={initialColor} strokeWidth={stroke.thicknessPt * 1.15} strokeLinecap="round" strokeLinejoin="round" strokeDasharray="16 14" className={chaseClass} />
                  </g>
                );
              }
              if (styleMode === 'neon') {
                const haloClass = paletteKey === 'sunset' ? 'sypad-neon-halo-sunset' : paletteKey === 'ocean' ? 'sypad-neon-halo-ocean' : 'sypad-neon-halo';
                const coreClass = paletteKey === 'sunset' ? 'sypad-neon-core-sunset' : paletteKey === 'ocean' ? 'sypad-neon-core-ocean' : 'sypad-neon-core-vivid';
                return (
                  <g key={stroke.id} data-blink-style="neon" style={varStyle}>
                    <path d={d} fill="none" stroke={initialColor} strokeWidth={stroke.thicknessPt * 3.1} strokeLinecap="round" strokeLinejoin="round" className={haloClass} />
                    <path d={d} fill="none" stroke={initialColor} strokeWidth={stroke.thicknessPt * 1.05} strokeLinecap="round" strokeLinejoin="round" className={coreClass} />
                  </g>
                );
              }
              if (styleMode === 'solid') {
                return (
                  <g key={stroke.id} data-blink-style="solid" className="sypad-blink-solid" style={varStyle}>
                    <path d={d} fill="none" stroke={stroke.color} strokeWidth={stroke.thicknessPt * 2.2} strokeLinecap="round" strokeLinejoin="round" opacity="0.24" />
                    <path d={d} fill="none" stroke={stroke.color} strokeWidth={stroke.thicknessPt} strokeLinecap="round" strokeLinejoin="round" />
                  </g>
                );
              }
              const rainbowClass = paletteKey === 'sunset' ? 'sypad-blink-sunset' : paletteKey === 'ocean' ? 'sypad-blink-ocean' : 'sypad-blink-vivid';
              return (
                <g key={stroke.id} data-blink-style="rainbow" style={varStyle}>
                  <path d={d} fill="none" stroke={initialColor} strokeWidth={stroke.thicknessPt * 2.4} strokeLinecap="round" strokeLinejoin="round" opacity="0.24" className={rainbowClass} />
                  <path d={d} fill="none" stroke={initialColor} strokeWidth={stroke.thicknessPt * 1.05} strokeLinecap="round" strokeLinejoin="round" className={rainbowClass} />
                </g>
              );
            })}
        </svg>
      )}

      {/* Layer 2: Wet Ink (Pointer capture target) */}
      <canvas
        ref={wetCanvasRef}
        data-testid="wet-ink-canvas"
        className={`absolute inset-0 ink-canvas-surface ${
          activeTool === 'laser'
            ? 'cursor-none'
            : activeTool === 'eraser'
            ? 'cursor-cell'
            : activeTool === 'text'
            ? 'cursor-text'
            : activeTool === 'select'
            ? 'cursor-move'
            : activeTool === 'stamp' || activeTool === 'step'
            ? 'cursor-copy'
            : 'cursor-crosshair'
        }`}
        style={{ width: widthPx, height: heightPx }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
      />

      {/* Layer 3: Laser Trail */}
      <canvas ref={laserCanvasRef} className="absolute inset-0 pointer-events-none" style={{ width: widthPx, height: heightPx }} />

      {/* Selection Bounding Box Overlay */}
      {selection && (() => {
        const pos = pdfToScreen(selection.bounds.x + dragOffset.dx, selection.bounds.y + dragOffset.dy, zoom);
        const end = pdfToScreen(
          selection.bounds.x + selection.bounds.width + dragOffset.dx,
          selection.bounds.y + selection.bounds.height + dragOffset.dy,
          zoom,
        );
        return (
          <div
            data-testid="selection-box"
            className="absolute border-2 border-dashed border-sky-600 bg-sky-500/5 rounded pointer-events-none"
            style={{ left: pos.x, top: pos.y, width: Math.max(16, end.x - pos.x), height: Math.max(16, end.y - pos.y) }}
          >
            <button
              type="button"
              onClick={deleteSelection}
              aria-label="حذف موارد انتخاب‌شده"
              className="pointer-events-auto absolute -top-7 left-0 h-6 px-2 rounded bg-rose-600 hover:bg-rose-700 text-white text-[10px] font-semibold flex items-center gap-1 shadow-xs"
            >
              <Trash2 className="w-3 h-3" />
              <span>حذف</span>
            </button>
          </div>
        );
      })()}

      {/* Editable & Draggable Sticky Notes / Caption Banners */}
      {(annotations.notes ?? []).map((note) => {
        const pos = pdfToScreen(note.x, note.y, zoom);
        const isCap = note.variant === 'caption';
        const isEditing = editingNoteId === note.id;
        return (
          <div
            key={note.id}
            data-testid={`note-card-${note.variant}`}
            style={{
              left: pos.x,
              top: pos.y,
              width: Math.round(note.width * zoom * BASE_PDF_SCALE),
              backgroundColor: note.bgColor,
              color: note.textColor,
            }}
            className={`absolute rounded-lg shadow-sm border ${
              isCap ? 'border-sky-400/90 px-3 py-1.5' : 'border-amber-400/90 p-2'
            }`}
          >
            <div
              className="flex items-center justify-between gap-1 mb-0.5 cursor-move"
              onPointerDown={(e) => {
                e.stopPropagation();
                (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
                noteDragRef.current = { id: note.id, startX: e.clientX, startY: e.clientY, origX: note.x, origY: note.y };
              }}
              onPointerMove={(e) => {
                const d = noteDragRef.current;
                if (!d || d.id !== note.id) return;
                const scale = zoom * BASE_PDF_SCALE;
                const nx = Math.max(0, Math.min(pageWidthPt - 60, d.origX + (e.clientX - d.startX) / scale));
                const ny = Math.max(0, Math.min(pageHeightPt - 30, d.origY + (e.clientY - d.startY) / scale));
                onCommitPage({
                  ...annotations,
                  notes: (annotations.notes ?? []).map((n) => (n.id === note.id ? { ...n, x: nx, y: ny } : n)),
                });
              }}
              onPointerUp={() => {
                noteDragRef.current = null;
              }}
            >
              <span className="text-[9px] font-semibold opacity-60">{isCap ? 'زیرنویس' : 'یادداشت'}</span>
              <button
                type="button"
                aria-label="حذف یادداشت"
                onClick={() => onCommitPage({ ...annotations, notes: (annotations.notes ?? []).filter((n) => n.id !== note.id) })}
                className="w-4 h-4 rounded-full bg-slate-900/10 hover:bg-rose-600 hover:text-white text-[10px] leading-none flex items-center justify-center"
              >
                ×
              </button>
            </div>
            {isEditing ? (
              <textarea
                autoFocus
                rows={isCap ? 1 : 2}
                value={note.text}
                onChange={(e) =>
                  onCommitPage({
                    ...annotations,
                    notes: (annotations.notes ?? []).map((n) => (n.id === note.id ? { ...n, text: e.target.value } : n)),
                  })
                }
                onBlur={() => setEditingNoteId(null)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    e.stopPropagation();
                    setEditingNoteId(null);
                    e.currentTarget.blur();
                  }
                }}
                className={`w-full bg-transparent text-xs resize-none focus:outline-none ${isCap ? 'text-center font-semibold' : 'text-right'}`}
              />
            ) : (
              <div
                onClick={() => setEditingNoteId(note.id)}
                className={`text-xs leading-snug cursor-text whitespace-pre-wrap ${isCap ? 'text-center font-semibold' : 'text-right'}`}
              >
                {note.text}
              </div>
            )}
          </div>
        );
      })}

      {/* Reveal Curtain Masks */}
      {annotations.masks.map((mask) => {
        const pos = pdfToScreen(mask.x, mask.y, zoom);
        const end = pdfToScreen(mask.x + mask.width, mask.y + mask.height, zoom);
        return (
          <div
            key={mask.id}
            style={{ left: pos.x, top: pos.y, width: Math.max(24, end.x - pos.x), height: Math.max(22, end.y - pos.y) }}
            className={`absolute rounded flex items-center justify-center transition-opacity ${
              mask.revealed ? 'border border-dashed border-slate-400/70 bg-transparent' : 'bg-slate-800/95 border border-slate-600 text-white'
            }`}
          >
            <button
              type="button"
              onClick={() => onCommitPage({ ...annotations, masks: annotations.masks.map((m) => (m.id === mask.id ? { ...m, revealed: !m.revealed } : m)) })}
              className={`px-2 py-1 text-xs font-medium rounded whitespace-nowrap ${
                mask.revealed ? 'bg-white/90 text-slate-700 border border-slate-300 shadow-xs' : 'text-white hover:text-sky-200'
              }`}
            >
              {mask.revealed ? 'مخفی کردن دوباره' : 'نمایش پاسخ'}
            </button>
            <button
              type="button"
              onClick={() => onCommitPage({ ...annotations, masks: annotations.masks.filter((m) => m.id !== mask.id) })}
              aria-label="حذف پرده پوشاننده"
              className="absolute -top-2 -left-2 w-5 h-5 rounded-full bg-rose-600 text-white text-[10px] leading-none flex items-center justify-center hover:bg-rose-700"
            >
              ×
            </button>
          </div>
        );
      })}

      {/* Quick Text Entry Overlay */}
      {pendingText && (
        <input
          type="text"
          autoFocus
          value={pendingText.value}
          onChange={(e) => setPendingText({ ...pendingText, value: e.target.value })}
          onKeyDown={(e) => {
            if (e.key === 'Enter') commitPendingText();
            if (e.key === 'Escape') setPendingText(null);
          }}
          onBlur={commitPendingText}
          placeholder="متن را بنویسید…"
          style={{
            left: Math.max(8, Math.min(widthPx - 180, pendingText.screenX - 90)),
            top: Math.max(8, pendingText.screenY - 12),
            color: activeColor,
          }}
          className="absolute w-44 px-2 py-1 text-sm bg-white/95 border border-sky-600 rounded shadow-sm focus:outline-none text-right"
        />
      )}

      {/* Draggable Virtual Math Instruments */}
      <MathInstruments showRuler={showRuler} showProtractor={showProtractor} showSetSquare={showSetSquare} />
    </div>
  );
};

function drawStroke(ctx: CanvasRenderingContext2D, stroke: StrokeRecord) {
  const pts: StrokePoint[] = stroke.points;
  if (pts.length === 0) return;

  const isHighlighter = stroke.tool === 'highlighter';
  ctx.save();
  ctx.strokeStyle = stroke.color;
  ctx.fillStyle = stroke.color;
  ctx.globalAlpha = stroke.opacity;
  ctx.lineCap = isHighlighter && pts.length === 2 ? 'butt' : 'round';
  ctx.lineJoin = 'round';

  if (pts.length === 1) {
    ctx.beginPath();
    ctx.arc(pts[0].x, pts[0].y, stroke.thicknessPt * 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  ctx.lineWidth = stroke.thicknessPt;
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length - 1; i++) {
    const midX = (pts[i].x + pts[i + 1].x) * 0.5;
    const midY = (pts[i].y + pts[i + 1].y) * 0.5;
    ctx.quadraticCurveTo(pts[i].x, pts[i].y, midX, midY);
  }
  const last = pts[pts.length - 1];
  ctx.lineTo(last.x, last.y);
  ctx.stroke();
  ctx.restore();
}
