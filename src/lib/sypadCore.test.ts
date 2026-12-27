import test from 'node:test';
import assert from 'node:assert/strict';
import {
  beautifyBlinkLoop,
  clampZoom,
  classifyPointerAction,
  clonePage,
  computeBlinkPathLength,
  countAnnotations,
  createDefaultProject,
  distancePointToSegment,
  formatPrimeFactorization,
  gcd,
  getBlinkColors,
  getBlinkDurationSec,
  getStrokeBounds,
  hitTestShape,
  hitTestStroke,
  isShapeTool,
  isSurfacePenEraserEvent,
  lcm,
  MATH_STAMPS,
  normalizeRect,
  parseProject,
  pdfToScreen,
  primeFactorize,
  recognizeHandDrawnShape,
  rectsIntersect,
  safeEvalScientific,
  sampleLinearPoints,
  screenToPdf,
  serializeProject,
  shouldRejectPointer,
  snapHighlighterToTextLine,
  snapPointToGrid,
  straightenHighlighterStroke,
  TEACHING_COLOR_PALETTE,
  toPersianDigits,
  type ShapeRecord,
  type StrokeRecord,
} from './sypadCore';
import { isSolid3DKind, SOLID_3D_KINDS } from './solids3d';
import {
  buildObsIdentifyPayload,
  buildObsRequestPayload,
  computeObsAuthString,
  normalizeObsWsUrl,
  parseObsRecordState,
  resolveObsPresetScene,
} from './obsWebSocket';
import {
  clampDockPosition,
  DEFAULT_QUICK_DOCK_ITEMS,
  moveDockItemId,
  sanitizeDockItems,
  toggleDockItemId,
} from './quickDock';
import {
  addQuickColor,
  DEFAULT_QUICK_BAR_COLORS,
  getColorLabel,
  normalizeHex,
  sanitizeQuickColors,
  toggleQuickColor,
} from './quickColors';

test('screenToPdf and pdfToScreen are exact inverses across zoom levels', () => {
  for (const zoom of [0.75, 1, 1.35, 2]) {
    const pdf = screenToPdf(320, 180, zoom);
    const back = pdfToScreen(pdf.x, pdf.y, zoom);
    assert.ok(Math.abs(back.x - 320) < 1e-6);
    assert.ok(Math.abs(back.y - 180) < 1e-6);
  }
});

test('distancePointToSegment computes shortest distance accurately', () => {
  assert.equal(distancePointToSegment(5, 3, 0, 0, 10, 0), 3);
  assert.equal(distancePointToSegment(-3, 4, 0, 0, 10, 0), 5);
  assert.equal(distancePointToSegment(5, 5, 5, 5, 5, 5), 0);
});

test('hitTestStroke detects hits near stroke path and rejects distant points', () => {
  const stroke: StrokeRecord = {
    id: 's1',
    tool: 'pen',
    color: '#0F172A',
    thicknessPt: 2,
    opacity: 1,
    points: [
      { x: 10, y: 10, pressure: 0.5 },
      { x: 60, y: 10, pressure: 0.7 },
    ],
  };
  assert.equal(hitTestStroke(stroke, 35, 14, 8), true);
  assert.equal(hitTestStroke(stroke, 35, 40, 8), false);
});

test('hitTestShape handles lines and rectangles properly', () => {
  const line: ShapeRecord = {
    id: 'sh1',
    kind: 'line',
    color: '#0369A1',
    thicknessPt: 2,
    startX: 0,
    startY: 0,
    endX: 100,
    endY: 0,
  };
  assert.equal(hitTestShape(line, 50, 5, 8), true);
  assert.equal(hitTestShape(line, 50, 25, 8), false);

  const rect: ShapeRecord = {
    id: 'sh2',
    kind: 'rect',
    color: '#0369A1',
    thicknessPt: 2,
    startX: 20,
    startY: 20,
    endX: 80,
    endY: 60,
  };
  assert.equal(hitTestShape(rect, 50, 40, 4), true);
  assert.equal(hitTestShape(rect, 5, 5, 4), false);
});

test('shouldRejectPointer enforces Palm Rejection and allows stylus always', () => {
  assert.equal(shouldRejectPointer('pen', true, true), false);
  assert.equal(shouldRejectPointer('touch', true, false), true);
  assert.equal(shouldRejectPointer('touch', false, true), true);
  assert.equal(shouldRejectPointer('touch', false, false), false);
  assert.equal(shouldRejectPointer('mouse', true, false), false);
});

test('isSurfacePenEraserEvent identifies Surface Pen tail eraser button', () => {
  assert.equal(isSurfacePenEraserEvent('pen', 5, 0), true);
  assert.equal(isSurfacePenEraserEvent('pen', 0, 32), true);
  assert.equal(isSurfacePenEraserEvent('pen', 0, 1), false);
  assert.equal(isSurfacePenEraserEvent('mouse', 5, 32), false);
});

test('project serialization round-trips .tpad format and rejects invalid json', () => {
  const project = createDefaultProject('فصل دوم', 3);
  project.pages[0] = {
    strokes: [
      {
        id: 'st1',
        tool: 'pen',
        color: '#DC2626',
        thicknessPt: 2,
        opacity: 1,
        points: [{ x: 1, y: 2, pressure: 0.6 }],
      },
    ],
    shapes: [],
    texts: [{ id: 't1', content: 'پاسخ: ۵+', color: '#0369A1', fontSizePt: 14, x: 50, y: 60 }],
    masks: [],
  };
  const json = serializeProject(project);
  const loaded = parseProject(json);
  assert.ok(loaded);
  assert.equal(loaded.title, 'فصل دوم');
  assert.equal(loaded.pages[0].strokes.length, 1);
  assert.equal(loaded.pages[0].texts[0].content, 'پاسخ: ۵+');
  assert.equal(parseProject('{not json'), null);
});

test('helpers clampZoom, normalizeRect, isShapeTool, and toPersianDigits work', () => {
  assert.equal(clampZoom(5), 2.2);
  assert.equal(clampZoom(0.1), 0.5);
  assert.deepEqual(normalizeRect(80, 60, 20, 10), { x: 20, y: 10, width: 60, height: 50 });
  assert.equal(isShapeTool('arrow'), true);
  assert.equal(isShapeTool('pen'), false);
  assert.equal(toPersianDigits('125%'), '۱۲۵%');
});

test('straightenHighlighterStroke snaps wobbly horizontal lines flat', () => {
  const res = straightenHighlighterStroke([
    { x: 20, y: 100, pressure: 0.5 },
    { x: 60, y: 104, pressure: 0.5 },
    { x: 100, y: 97, pressure: 0.5 },
    { x: 140, y: 103, pressure: 0.5 },
    { x: 180, y: 106, pressure: 0.5 },
  ]);
  assert.equal(res.straightened, true);
  assert.equal(res.points.length, 2);
  assert.equal(res.points[0].y, res.points[1].y);
  assert.equal(res.points[0].x, 20);
  assert.equal(res.points[1].x, 180);
});

test('straightenHighlighterStroke snaps vertical highlights and preserves curved arcs', () => {
  const vertical = straightenHighlighterStroke([
    { x: 80, y: 20, pressure: 0.5 },
    { x: 84, y: 70, pressure: 0.5 },
    { x: 78, y: 120, pressure: 0.5 },
    { x: 82, y: 180, pressure: 0.5 },
  ]);
  assert.equal(vertical.straightened, true);
  assert.equal(vertical.points[0].x, vertical.points[1].x);

  const curve = straightenHighlighterStroke([
    { x: 20, y: 100, pressure: 0.5 },
    { x: 60, y: 40, pressure: 0.5 },
    { x: 120, y: 35, pressure: 0.5 },
    { x: 160, y: 100, pressure: 0.5 },
  ]);
  assert.equal(curve.straightened, false);
  assert.equal(curve.points.length, 4);
  assert.ok(TEACHING_COLOR_PALETTE.length >= 18);
});

test('snapHighlighterToTextLine adapts thickness and center Y to exact text line height', () => {
  const boxes = [
    { x: 100, y: 40, width: 400, height: 26 }, // heading
    { x: 100, y: 120, width: 420, height: 13 }, // small body line
  ];

  const headingSnap = snapHighlighterToTextLine(
    [
      { x: 180, y: 50, pressure: 0.5 },
      { x: 320, y: 55, pressure: 0.5 },
    ],
    boxes,
    14,
  );
  assert.equal(headingSnap.snappedToText, true);
  assert.equal(headingSnap.points[0].y, 53); // 40 + 26/2
  assert.ok(headingSnap.thicknessPt > 26);

  const bodySnap = snapHighlighterToTextLine(
    [
      { x: 180, y: 124, pressure: 0.5 },
      { x: 320, y: 128, pressure: 0.5 },
    ],
    boxes,
    14,
  );
  assert.equal(bodySnap.snappedToText, true);
  assert.equal(bodySnap.points[0].y, 126.5);
  assert.ok(bodySnap.thicknessPt < headingSnap.thicknessPt);

  const blankSnap = snapHighlighterToTextLine(
    [
      { x: 180, y: 260, pressure: 0.5 },
      { x: 320, y: 264, pressure: 0.5 },
    ],
    boxes,
    14,
  );
  assert.equal(blankSnap.snappedToText, false);
  assert.equal(blankSnap.thicknessPt, 14);
});

test('blinking attention outline strokes persist colorful metadata inside .tpad project files', () => {
  const project = createDefaultProject('جزوه ریاضی', 1);
  project.pages[0] = {
    strokes: [
      {
        id: 'b1',
        tool: 'blink',
        color: '#DC2626',
        thicknessPt: 3.6,
        opacity: 1,
        blink: true,
        blinkStyle: 'chase',
        blinkPalette: 'sunset',
        blinkSpeed: 'fast',
        points: [
          { x: 100, y: 100, pressure: 0.5 },
          { x: 160, y: 100, pressure: 0.5 },
        ],
      },
    ],
    shapes: [],
    texts: [],
    masks: [],
  };
  const restored = parseProject(serializeProject(project));
  assert.ok(restored);
  assert.equal(restored.pages[0].strokes[0].tool, 'blink');
  assert.equal(restored.pages[0].strokes[0].blink, true);
  assert.equal(restored.pages[0].strokes[0].blinkStyle, 'chase');
  assert.equal(restored.pages[0].strokes[0].blinkPalette, 'sunset');
  assert.equal(restored.pages[0].strokes[0].blinkSpeed, 'fast');
});

test('getBlinkColors returns multi-color palettes for colorful modes and single color for solid', () => {
  const rainbowColors = getBlinkColors({ color: '#0F172A', blinkStyle: 'rainbow', blinkPalette: 'vivid' });
  assert.ok(rainbowColors.length >= 5);
  assert.ok(new Set(rainbowColors).size >= 5);

  const oceanColors = getBlinkColors({ color: '#0F172A', blinkStyle: 'chase', blinkPalette: 'ocean' });
  assert.ok(oceanColors.length >= 4);

  const solidColors = getBlinkColors({ color: '#DC2626', blinkStyle: 'solid', blinkPalette: 'vivid' });
  assert.deepEqual(solidColors, ['#DC2626']);

  assert.ok(getBlinkDurationSec('fast') < getBlinkDurationSec('normal'));
  assert.ok(getBlinkDurationSec('normal') < getBlinkDurationSec('slow'));
});

test('beautifyBlinkLoop converts rough closed circles into balanced ellipses and keeps open lines untouched', () => {
  // Build a slightly wobbly 16-point closed loop around (200, 150)
  const loop = Array.from({ length: 16 }, (_, i) => {
    const t = (i / 15) * Math.PI * 2;
    const wobble = (i % 2 === 0 ? 1 : -1) * 4;
    return { x: 200 + (45 + wobble) * Math.cos(t), y: 150 + (28 - wobble * 0.5) * Math.sin(t), pressure: 0.5 };
  });
  const tidy = beautifyBlinkLoop(loop);
  assert.equal(tidy.beautified, true);
  assert.equal(tidy.points.length, 37);
  // First and last points close seamlessly
  assert.ok(Math.hypot(tidy.points[0].x - tidy.points[36].x, tidy.points[0].y - tidy.points[36].y) < 1e-4);

  const openUnderline = Array.from({ length: 12 }, (_, i) => ({ x: 40 + i * 14, y: 120, pressure: 0.5 }));
  const kept = beautifyBlinkLoop(openUnderline);
  assert.equal(kept.beautified, false);
  assert.equal(kept.points.length, openUnderline.length);

  // Fast 7-point flick loop around a short answer (+5)
  const fastLoop = Array.from({ length: 7 }, (_, i) => {
    const t = (i / 6) * Math.PI * 2;
    return { x: 100 + 28 * Math.cos(t), y: 80 + 18 * Math.sin(t), pressure: 0.5 };
  });
  assert.equal(beautifyBlinkLoop(fastLoop).beautified, true);

  assert.ok(Math.abs(computeBlinkPathLength([{ x: 0, y: 0, pressure: 0.5 }, { x: 3, y: 4, pressure: 0.5 }]) - 5) < 1e-6);
});

test('all 7 3D geometric solids are recognized as shape tools and round-trip in .tpad', () => {
  assert.equal(SOLID_3D_KINDS.length, 7);
  for (const s of SOLID_3D_KINDS) {
    assert.equal(isShapeTool(s.kind), true);
    assert.equal(isSolid3DKind(s.kind), true);
  }
  assert.equal(isSolid3DKind('rect'), false);
  assert.equal(MATH_STAMPS.length, 12);

  const proj = createDefaultProject('فصل ششم حجم‌ها', 1);
  proj.pages[0] = {
    strokes: [],
    shapes: [
      { id: 'c1', kind: 'cylinder', color: '#0369A1', thicknessPt: 2.5, startX: 40, startY: 50, endX: 140, endY: 180 },
      { id: 'p1', kind: 'triangularPrism', color: '#059669', thicknessPt: 2.5, startX: 200, startY: 60, endX: 300, endY: 170 },
    ],
    texts: [],
    masks: [],
    stamps: [
      { id: 'stp1', kind: 'rightAngle', color: '#0369A1', x: 80, y: 220, scale: 1 },
      { id: 'stp2', kind: 'important', color: '#D97706', x: 240, y: 220, scale: 1 },
    ],
  };
  assert.equal(countAnnotations(proj.pages[0]), 4);
  const cloned = clonePage(proj.pages[0]);
  assert.equal(cloned.stamps?.length, 2);

  const restored = parseProject(serializeProject(proj));
  assert.ok(restored);
  assert.equal(restored.pages[0].shapes[0].kind, 'cylinder');
  assert.equal(restored.pages[0].shapes[1].kind, 'triangularPrism');
  assert.equal(restored.pages[0].stamps?.length, 2);
  assert.equal(restored.pages[0].stamps?.[1].kind, 'important');
});

test('recognizeHandDrawnShape detects line, ellipse, triangle, and rectangle while ignoring tiny digits', () => {
  // Straight line
  const linePts = Array.from({ length: 10 }, (_, i) => ({ x: 40 + i * 16, y: 100 + (i % 2 === 0 ? 1 : -1), pressure: 0.5 }));
  assert.equal(recognizeHandDrawnShape(linePts, '#0369A1', 2.5)?.kind, 'line');

  // Ellipse / Circle
  const circlePts = Array.from({ length: 28 }, (_, i) => {
    const t = (i / 27) * Math.PI * 2;
    return { x: 200 + 42 * Math.cos(t), y: 180 + 36 * Math.sin(t), pressure: 0.5 };
  });
  assert.equal(recognizeHandDrawnShape(circlePts, '#0369A1', 2.5)?.kind, 'ellipse');

  // Sample dense edges helper for polygons
  const samplePoly = (verts: [number, number][], perEdge = 10) => {
    const pts: { x: number; y: number; pressure: number }[] = [];
    for (let e = 0; e < verts.length; e++) {
      const a = verts[e];
      const b = verts[(e + 1) % verts.length];
      for (let i = 0; i < perEdge; i++) {
        const u = i / perEdge;
        pts.push({ x: a[0] + (b[0] - a[0]) * u, y: a[1] + (b[1] - a[1]) * u, pressure: 0.5 });
      }
    }
    pts.push({ x: verts[0][0], y: verts[0][1], pressure: 0.5 });
    return pts;
  };

  // Triangle
  const triPts = samplePoly([
    [150, 50],
    [80, 170],
    [220, 170],
  ]);
  assert.equal(recognizeHandDrawnShape(triPts, '#DC2626', 2.5)?.kind, 'triangle');

  // Rectangle
  const rectPts = samplePoly([
    [60, 60],
    [190, 60],
    [190, 140],
    [60, 140],
  ]);
  assert.equal(recognizeHandDrawnShape(rectPts, '#059669', 2.5)?.kind, 'rect');

  // Tiny digit / glyph (must remain freehand handwriting!)
  const tinyZero = Array.from({ length: 12 }, (_, i) => {
    const t = (i / 11) * Math.PI * 2;
    return { x: 100 + 8 * Math.cos(t), y: 100 + 9 * Math.sin(t), pressure: 0.5 };
  });
  assert.equal(recognizeHandDrawnShape(tinyZero, '#0F172A', 2.5), null);
});

test('Pro math helpers compute gcd, lcm, and prime factorization accurately', () => {
  assert.equal(gcd(24, 36), 12);
  assert.equal(lcm(24, 36), 72);
  assert.equal(gcd(0, 15), 15);
  assert.equal(lcm(0, 15), 0);
  assert.deepEqual(primeFactorize(72), [
    { prime: 2, exp: 3 },
    { prime: 3, exp: 2 },
  ]);
  assert.equal(formatPrimeFactorization(72), '2³ × 3²');
  assert.equal(formatPrimeFactorization(13), '13');
});

test('safeEvalScientific evaluates expressions, trig in degrees, Persian digits, and rejects invalid input', () => {
  assert.equal(safeEvalScientific('2 + 3 × 4'), 14);
  assert.equal(safeEvalScientific('(2 + 3) × 4'), 20);
  assert.equal(safeEvalScientific('√(16) + sin(30)'), 4.5);
  assert.equal(safeEvalScientific('cos(60) + 2^3'), 8.5);
  assert.equal(safeEvalScientific('abs(-7) ÷ 2'), 3.5);
  assert.equal(safeEvalScientific('۱۲ + ۸'), 20);
  assert.ok(Math.abs((safeEvalScientific('π') ?? 0) - Math.PI) < 1e-6);
  assert.equal(safeEvalScientific('10 ÷ 0'), null);
  assert.equal(safeEvalScientific('√(-4)'), null);
  assert.equal(safeEvalScientific(''), null);
  assert.equal(safeEvalScientific('2 + * 3'), null);
});

test('sampleLinearPoints, snapPointToGrid, getStrokeBounds, and rectsIntersect work cleanly', () => {
  assert.deepEqual(sampleLinearPoints(2, -1, -3, 3), [
    { x: -3, y: -7 },
    { x: 3, y: 5 },
  ]);
  assert.deepEqual(snapPointToGrid(43, 62, 21), { x: 42, y: 63 });

  const bounds = getStrokeBounds({
    id: 'b1',
    tool: 'pen',
    color: '#000',
    thicknessPt: 4,
    opacity: 1,
    points: [
      { x: 10, y: 20, pressure: 0.5 },
      { x: 50, y: 60, pressure: 0.5 },
    ],
  });
  assert.deepEqual(bounds, { x: 8, y: 18, width: 44, height: 44 });
  assert.equal(rectsIntersect(bounds, { x: 40, y: 40, width: 20, height: 20 }), true);
  assert.equal(rectsIntersect(bounds, { x: 100, y: 100, width: 20, height: 20 }), false);
});

test('Pro annotations (notes, steps, graphs) count, clone, and round-trip in .tpad files', () => {
  const proj = createDefaultProject('SyPad Pro', 2);
  proj.pages[0] = {
    strokes: [],
    shapes: [
      { id: 'rt', kind: 'rightTriangle', color: '#0369A1', thicknessPt: 2, startX: 10, startY: 10, endX: 90, endY: 90 },
      { id: 'pg', kind: 'parallelogram', color: '#059669', thicknessPt: 2, startX: 110, startY: 10, endX: 200, endY: 80 },
      { id: 'tz', kind: 'trapezoid', color: '#7C3AED', thicknessPt: 2, startX: 210, startY: 10, endX: 300, endY: 80 },
    ],
    texts: [],
    masks: [],
    notes: [
      { id: 'n1', variant: 'sticky', text: 'نکته مهم', x: 50, y: 50, width: 160, bgColor: '#FEF9C3', textColor: '#713F12' },
    ],
    steps: [{ id: 'st1', step: 1, x: 120, y: 120, color: '#0369A1' }],
    graphs: [
      { id: 'g1', kind: 'linearPlot', x: 100, y: 100, width: 220, height: 175, color: '#0369A1', title: 'y = 2x + 1', a: 2, b: 1 },
      { id: 'g2', kind: 'balanceScale', x: 340, y: 100, width: 240, height: 118, color: '#0369A1', title: 'ترازو', leftExpr: '2x+3', rightExpr: '11' },
    ],
  };
  assert.equal(isShapeTool('rightTriangle'), true);
  assert.equal(isShapeTool('parallelogram'), true);
  assert.equal(isShapeTool('trapezoid'), true);
  assert.equal(countAnnotations(proj.pages[0]), 7);

  const cloned = clonePage(proj.pages[0]);
  assert.equal(cloned.notes?.length, 1);
  assert.equal(cloned.steps?.length, 1);
  assert.equal(cloned.graphs?.length, 2);

  const restored = parseProject(serializeProject(proj));
  assert.ok(restored);
  assert.equal(restored.pages[0].notes?.[0].text, 'نکته مهم');
  assert.equal(restored.pages[0].steps?.[0].step, 1);
  assert.equal(restored.pages[0].graphs?.[0].title, 'y = 2x + 1');
  assert.equal(restored.pages[0].graphs?.[1].leftExpr, '2x+3');
});

test('classifyPointerAction routes pen to draw, finger to scroll when enabled, and respects palm rejection', () => {
  // Surface Pen always draws regardless of touch/palm settings
  assert.equal(classifyPointerAction('pen', true, true, true), 'draw');
  assert.equal(classifyPointerAction('pen', true, false, false), 'draw');
  // Touch scrolls cleanly when touchScrollMode is on (even while palmRejection is active)
  assert.equal(classifyPointerAction('touch', true, true, false), 'scroll');
  assert.equal(classifyPointerAction('touch', false, true, false), 'scroll');
  // While pen is actively touching glass, reject stray touch even in scroll mode
  assert.equal(classifyPointerAction('touch', true, true, true), 'reject');
  // With touchScrollMode off, palmRejection rejects touch; both off allows touch drawing
  assert.equal(classifyPointerAction('touch', true, false, false), 'reject');
  assert.equal(classifyPointerAction('touch', false, false, false), 'draw');
  // Mouse draws normally
  assert.equal(classifyPointerAction('mouse', true, true, false), 'draw');
});

test('OBS WebSocket v5 helpers normalize URLs, build payloads, parse record states, and compute SHA-256 auth', async () => {
  assert.equal(normalizeObsWsUrl(''), 'ws://127.0.0.1:4455');
  assert.equal(normalizeObsWsUrl('127.0.0.1:4455'), 'ws://127.0.0.1:4455');
  assert.equal(normalizeObsWsUrl('wss://example.com:4455'), 'wss://example.com:4455');

  const identify = buildObsIdentifyPayload(1, 'abc123');
  assert.equal(identify.op, 1);
  assert.equal(identify.d.rpcVersion, 1);
  assert.equal(identify.d.eventSubscriptions, 4 | 64);
  assert.equal(identify.d.authentication, 'abc123');

  const req = buildObsRequestPayload('SetCurrentProgramScene', 'sypad-1', { sceneName: 'Lesson' });
  assert.equal(req.op, 6);
  assert.equal(req.d.requestType, 'SetCurrentProgramScene');
  assert.deepEqual(req.d.requestData, { sceneName: 'Lesson' });

  assert.equal(parseObsRecordState(false, false), 'idle');
  assert.equal(parseObsRecordState(true, false), 'recording');
  assert.equal(parseObsRecordState(true, true), 'paused');

  // Official OBS WebSocket v5 authentication vector check (non-empty deterministic base64 SHA-256 output)
  const auth = await computeObsAuthString('secret', 'saltValue', 'challengeValue');
  assert.equal(typeof auth, 'string');
  assert.equal(auth.length, 44);
  const authAgain = await computeObsAuthString('secret', 'saltValue', 'challengeValue');
  assert.equal(auth, authAgain);
  const authDiff = await computeObsAuthString('wrong', 'saltValue', 'challengeValue');
  assert.notEqual(auth, authDiff);
});

test('Quick Access Dock helpers clamp to viewport, toggle safely, reorder, and sanitize items', () => {
  // Clamping inside bounds
  assert.deepEqual(clampDockPosition({ x: -50, y: 9999 }, 52, 340, 1440, 900, 8), { x: 8, y: 552 });
  assert.deepEqual(clampDockPosition({ x: 2000, y: -10 }, 52, 340, 1440, 900, 8), { x: 1380, y: 8 });
  assert.deepEqual(clampDockPosition({ x: 200, y: 180 }, 52, 340, 1440, 900, 8), { x: 200, y: 180 });

  // Toggle add & remove, never leaving empty
  const added = toggleDockItemId(['pen', 'eraser'], 'ruler');
  assert.deepEqual(added, ['pen', 'eraser', 'ruler']);
  const removed = toggleDockItemId(added, 'eraser');
  assert.deepEqual(removed, ['pen', 'ruler']);
  const keptOne = toggleDockItemId(['pen'], 'pen');
  assert.deepEqual(keptOne, ['pen']);

  // Reordering
  assert.deepEqual(moveDockItemId(['pen', 'eraser', 'ruler'], 'ruler', 'up'), ['pen', 'ruler', 'eraser']);
  assert.deepEqual(moveDockItemId(['pen', 'eraser', 'ruler'], 'pen', 'down'), ['eraser', 'pen', 'ruler']);
  assert.deepEqual(moveDockItemId(['pen', 'eraser'], 'pen', 'up'), ['pen', 'eraser']);

  // Sanitization drops duplicates and invalid IDs, falls back on empty/bad input
  assert.deepEqual(sanitizeDockItems(['pen', 'bogus', 'pen', 'calc']), ['pen', 'calc']);
  assert.deepEqual(sanitizeDockItems([]), DEFAULT_QUICK_DOCK_ITEMS);
  assert.deepEqual(sanitizeDockItems('invalid'), DEFAULT_QUICK_DOCK_ITEMS);
});

test('quickColors helpers normalize, sanitize, toggle safely, and resolve palette labels', () => {
  assert.equal(normalizeHex('#0369a1'), '#0369A1');
  assert.equal(normalizeHex('blue'), null);
  assert.deepEqual(sanitizeQuickColors(['#dc2626', 'bad', '#DC2626', '#059669']), ['#DC2626', '#059669']);
  assert.deepEqual(sanitizeQuickColors([]), DEFAULT_QUICK_BAR_COLORS);

  const added = addQuickColor(['#0F172A'], '#facc15');
  assert.deepEqual(added, ['#0F172A', '#FACC15']);
  assert.deepEqual(addQuickColor(added, '#FACC15'), ['#0F172A', '#FACC15']);

  assert.deepEqual(toggleQuickColor(['#0F172A', '#DC2626'], '#0f172a'), ['#DC2626']);
  assert.deepEqual(toggleQuickColor(['#DC2626'], '#DC2626'), ['#DC2626']);
  assert.equal(getColorLabel('#facc15'), 'زرد نئون');
  assert.equal(getColorLabel('#123456'), '#123456');
});

test('resolveObsPresetScene maps slide presets to matching Persian/English OBS scene names with graceful fallback', () => {
  assert.equal(resolveObsPresetScene('first', []), null);
  const persianScenes = ['شروع کلاس', 'تدریس اصلی', 'اسلاید آخر'];
  assert.equal(resolveObsPresetScene('first', persianScenes), 'شروع کلاس');
  assert.equal(resolveObsPresetScene('teach', persianScenes), 'تدریس اصلی');
  assert.equal(resolveObsPresetScene('last', persianScenes), 'اسلاید آخر');

  const genericScenes = ['Scene A', 'Scene B', 'Scene C'];
  assert.equal(resolveObsPresetScene('first', genericScenes), 'Scene A');
  assert.equal(resolveObsPresetScene('teach', genericScenes), 'Scene B');
  assert.equal(resolveObsPresetScene('last', genericScenes), 'Scene C');
});
