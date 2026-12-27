import {
  normalizeRect,
  sampleLinearPoints,
  toPersianDigits,
  type GraphRecord,
  type ShapeRecord,
  type StampRecord,
  type StepMarkerRecord,
} from './sypadCore';
import { drawSolid3D, isSolid3DKind } from './solids3d';

export function drawArrowLine(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();

  const angle = Math.atan2(y2 - y1, x2 - x1);
  const headLen = 9;
  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - headLen * Math.cos(angle - 0.5), y2 - headLen * Math.sin(angle - 0.5));
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - headLen * Math.cos(angle + 0.5), y2 - headLen * Math.sin(angle + 0.5));
  ctx.stroke();
}

export function drawShape(ctx: CanvasRenderingContext2D, shape: ShapeRecord) {
  ctx.save();
  ctx.strokeStyle = shape.color;
  ctx.fillStyle = shape.color;
  ctx.lineWidth = shape.thicknessPt;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const r = normalizeRect(shape.startX, shape.startY, shape.endX, shape.endY);

  switch (shape.kind) {
    case 'line':
      ctx.beginPath();
      ctx.moveTo(shape.startX, shape.startY);
      ctx.lineTo(shape.endX, shape.endY);
      ctx.stroke();
      break;
    case 'arrow':
      drawArrowLine(ctx, shape.startX, shape.startY, shape.endX, shape.endY);
      break;
    case 'rect':
      ctx.strokeRect(r.x, r.y, r.width, r.height);
      break;
    case 'ellipse':
      ctx.beginPath();
      ctx.ellipse(r.x + r.width / 2, r.y + r.height / 2, r.width / 2, r.height / 2, 0, 0, Math.PI * 2);
      ctx.stroke();
      break;
    case 'triangle':
      ctx.beginPath();
      ctx.moveTo(r.x + r.width / 2, r.y);
      ctx.lineTo(r.x, r.y + r.height);
      ctx.lineTo(r.x + r.width, r.y + r.height);
      ctx.closePath();
      ctx.stroke();
      break;
    case 'rightTriangle': {
      ctx.beginPath();
      ctx.moveTo(r.x, r.y);
      ctx.lineTo(r.x, r.y + r.height);
      ctx.lineTo(r.x + r.width, r.y + r.height);
      ctx.closePath();
      ctx.stroke();
      const sq = Math.min(12, r.width * 0.2, r.height * 0.2);
      if (sq >= 5) {
        ctx.lineWidth = Math.max(1.1, shape.thicknessPt * 0.65);
        ctx.beginPath();
        ctx.moveTo(r.x, r.y + r.height - sq);
        ctx.lineTo(r.x + sq, r.y + r.height - sq);
        ctx.lineTo(r.x + sq, r.y + r.height);
        ctx.stroke();
      }
      break;
    }
    case 'parallelogram': {
      const skew = Math.min(r.width * 0.24, 38);
      ctx.beginPath();
      ctx.moveTo(r.x + skew, r.y);
      ctx.lineTo(r.x + r.width, r.y);
      ctx.lineTo(r.x + r.width - skew, r.y + r.height);
      ctx.lineTo(r.x, r.y + r.height);
      ctx.closePath();
      ctx.stroke();
      break;
    }
    case 'trapezoid': {
      const inset = Math.min(r.width * 0.2, 34);
      ctx.beginPath();
      ctx.moveTo(r.x + inset, r.y);
      ctx.lineTo(r.x + r.width - inset, r.y);
      ctx.lineTo(r.x + r.width, r.y + r.height);
      ctx.lineTo(r.x, r.y + r.height);
      ctx.closePath();
      ctx.stroke();
      break;
    }
    case 'numberLine': {
      const y = shape.startY;
      drawArrowLine(ctx, r.x, y, r.x + r.width, y);
      drawArrowLine(ctx, r.x + r.width, y, r.x, y);
      const step = Math.max(18, r.width / 10);
      for (let x = r.x + step; x < r.x + r.width - step * 0.6; x += step) {
        ctx.beginPath();
        ctx.moveTo(x, y - 5);
        ctx.lineTo(x, y + 5);
        ctx.stroke();
      }
      break;
    }
    case 'coordinateAxis': {
      const cx = r.x + r.width / 2;
      const cy = r.y + r.height / 2;
      drawArrowLine(ctx, r.x, cy, r.x + r.width, cy);
      drawArrowLine(ctx, cx, r.y + r.height, cx, r.y);
      // Small ticks
      const tickStep = 18;
      ctx.lineWidth = Math.max(1, shape.thicknessPt * 0.65);
      for (let d = tickStep; d < r.width / 2 - 10; d += tickStep) {
        ctx.beginPath();
        ctx.moveTo(cx + d, cy - 3);
        ctx.lineTo(cx + d, cy + 3);
        ctx.moveTo(cx - d, cy - 3);
        ctx.lineTo(cx - d, cy + 3);
        ctx.stroke();
      }
      for (let d = tickStep; d < r.height / 2 - 10; d += tickStep) {
        ctx.beginPath();
        ctx.moveTo(cx - 3, cy + d);
        ctx.lineTo(cx + 3, cy + d);
        ctx.moveTo(cx - 3, cy - d);
        ctx.lineTo(cx + 3, cy - d);
        ctx.stroke();
      }
      break;
    }
    default: {
      if (isSolid3DKind(shape.kind)) {
        drawSolid3D(ctx, shape.kind, r.x, r.y, r.width, r.height, shape.color, shape.thicknessPt);
      }
      break;
    }
  }
  ctx.restore();
}

export function drawStamp(ctx: CanvasRenderingContext2D, stamp: StampRecord) {
  const s = stamp.scale ?? 1;
  ctx.save();
  ctx.translate(stamp.x, stamp.y);
  ctx.scale(s, s);
  ctx.strokeStyle = stamp.color;
  ctx.fillStyle = stamp.color;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  switch (stamp.kind) {
    case 'check': {
      ctx.beginPath();
      ctx.arc(0, 0, 14, 0, Math.PI * 2);
      ctx.globalAlpha = 0.14;
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-6, 0.5);
      ctx.lineTo(-1.5, 5);
      ctx.lineTo(7, -5);
      ctx.stroke();
      break;
    }
    case 'cross': {
      ctx.beginPath();
      ctx.arc(0, 0, 14, 0, Math.PI * 2);
      ctx.globalAlpha = 0.14;
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-5.5, -5.5);
      ctx.lineTo(5.5, 5.5);
      ctx.moveTo(5.5, -5.5);
      ctx.lineTo(-5.5, 5.5);
      ctx.stroke();
      break;
    }
    case 'star': {
      ctx.beginPath();
      const spikes = 5;
      for (let i = 0; i < spikes * 2; i++) {
        const rad = i % 2 === 0 ? 14 : 6.2;
        const a = (i * Math.PI) / spikes - Math.PI / 2;
        if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
        else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
      }
      ctx.closePath();
      ctx.globalAlpha = 0.24;
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.lineWidth = 1.8;
      ctx.stroke();
      break;
    }
    case 'important': {
      const w = 88;
      const h = 25;
      ctx.save();
      ctx.shadowColor = 'rgba(15, 23, 42, 0.12)';
      ctx.shadowBlur = 4;
      ctx.shadowOffsetY = 1;
      ctx.fillStyle = '#FFFBEB';
      ctx.beginPath();
      ctx.roundRect(-w / 2, -h / 2, w, h, 7);
      ctx.fill();
      ctx.restore();
      ctx.lineWidth = 1.8;
      ctx.strokeStyle = stamp.color;
      ctx.beginPath();
      ctx.roundRect(-w / 2, -h / 2, w, h, 7);
      ctx.stroke();
      ctx.fillStyle = '#B45309';
      ctx.direction = 'rtl';
      ctx.font = '700 10.5px Vazirmatn, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('★ نکته مهم', 0, 0.5);
      break;
    }
    case 'question': {
      ctx.beginPath();
      ctx.arc(0, 0, 14, 0, Math.PI * 2);
      ctx.globalAlpha = 0.14;
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.font = '700 17px Vazirmatn, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('؟', 0, 1);
      break;
    }
    case 'rightAngle': {
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-14, -14);
      ctx.lineTo(-14, 14);
      ctx.lineTo(14, 14);
      ctx.stroke();
      ctx.globalAlpha = 0.16;
      ctx.fillRect(-14, 2, 12, 12);
      ctx.globalAlpha = 1;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-14, 2);
      ctx.lineTo(-2, 2);
      ctx.lineTo(-2, 14);
      ctx.stroke();
      ctx.font = '700 8.5px Vazirmatn, sans-serif';
      ctx.direction = 'ltr';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(toPersianDigits('90°'), 1, -4);
      break;
    }
    case 'parallel': {
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-12, -12);
      ctx.lineTo(-2, 12);
      ctx.moveTo(2, -12);
      ctx.lineTo(12, 12);
      ctx.stroke();
      break;
    }
    case 'congruent': {
      ctx.lineWidth = 2;
      ctx.font = '700 22px JetBrains Mono, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('≅', 0, 1);
      break;
    }
    case 'fraction': {
      ctx.lineWidth = 1.8;
      ctx.strokeRect(-11, -24, 22, 18);
      ctx.beginPath();
      ctx.moveTo(-19, 0);
      ctx.lineTo(19, 0);
      ctx.stroke();
      ctx.strokeRect(-11, 6, 22, 18);
      break;
    }
    case 'sqrt': {
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-24, 2);
      ctx.lineTo(-18, 2);
      ctx.lineTo(-12, 14);
      ctx.lineTo(-4, -14);
      ctx.lineTo(24, -14);
      ctx.stroke();
      ctx.setLineDash([2.5, 2.5]);
      ctx.lineWidth = 1.2;
      ctx.strokeRect(-1, -9, 22, 22);
      break;
    }
    case 'power': {
      ctx.lineWidth = 1.8;
      ctx.strokeRect(-16, -6, 20, 20);
      ctx.strokeRect(7, -18, 12, 12);
      break;
    }
    case 'numberLine10': {
      const half = 75;
      ctx.lineWidth = 1.8;
      drawArrowLine(ctx, -half, 0, half, 0);
      drawArrowLine(ctx, half, 0, -half, 0);
      const step = 12.4;
      ctx.direction = 'ltr';
      ctx.font = '600 7.5px Vazirmatn, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      for (let v = -5; v <= 5; v++) {
        const tx = v * step;
        ctx.beginPath();
        ctx.moveTo(tx, v === 0 ? -5.5 : -3.5);
        ctx.lineTo(tx, v === 0 ? 5.5 : 3.5);
        ctx.stroke();
        const label = v === 0 ? '0' : v > 0 ? `+${v}` : `${v}`;
        ctx.fillText(label, tx, 7);
      }
      break;
    }
  }
  ctx.restore();
}

export function drawStepMarker(ctx: CanvasRenderingContext2D, step: StepMarkerRecord) {
  ctx.save();
  ctx.translate(step.x, step.y);
  ctx.fillStyle = step.color;
  ctx.beginPath();
  ctx.arc(0, 0, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 12px Vazirmatn, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(toPersianDigits(step.step), 0, 1);
  ctx.restore();
}

export function drawGraphCard(ctx: CanvasRenderingContext2D, g: GraphRecord) {
  ctx.save();
  // Crisp white elevated card backdrop
  ctx.save();
  ctx.shadowColor = 'rgba(15, 23, 42, 0.12)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 3;
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.roundRect(g.x, g.y, g.width, g.height, 10);
  ctx.fill();
  ctx.restore();

  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(g.x, g.y, g.width, g.height, 10);
  ctx.stroke();

  // Header caption inside card
  ctx.fillStyle = '#0F172A';
  ctx.direction = 'rtl';
  ctx.font = '700 10.5px Vazirmatn, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText(g.title, g.x + g.width / 2, g.y + 8);

  if (g.kind === 'linearPlot') {
    const a = g.a ?? 1;
    const b = g.b ?? 0;
    const padX = 20;
    const topY = g.y + 28;
    const plotW = g.width - padX * 2;
    const plotH = g.height - 40;
    const cx = g.x + padX + plotW / 2;
    const cy = topY + plotH / 2;
    const unitX = plotW / 10;
    const unitY = plotH / 10;

    ctx.save();
    ctx.beginPath();
    ctx.rect(g.x + padX, topY, plotW, plotH);
    ctx.clip();

    // Subtle grid
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.08)';
    ctx.lineWidth = 0.7;
    for (let i = -5; i <= 5; i++) {
      ctx.beginPath();
      ctx.moveTo(cx + i * unitX, topY);
      ctx.lineTo(cx + i * unitX, topY + plotH);
      ctx.moveTo(g.x + padX, cy - i * unitY);
      ctx.lineTo(g.x + padX + plotW, cy - i * unitY);
      ctx.stroke();
    }

    // Main axes
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.3;
    drawArrowLine(ctx, g.x + padX, cy, g.x + padX + plotW, cy);
    drawArrowLine(ctx, cx, topY + plotH, cx, topY);

    // Linear line
    const pts = sampleLinearPoints(a, b, -5, 5);
    ctx.strokeStyle = g.color || '#0284C7';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(cx + pts[0].x * unitX, cy - pts[0].y * unitY);
    ctx.lineTo(cx + pts[1].x * unitX, cy - pts[1].y * unitY);
    ctx.stroke();

    // Intercept marker
    ctx.fillStyle = '#DC2626';
    ctx.beginPath();
    ctx.arc(cx, cy - b * unitY, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (g.kind === 'barChart') {
    const vals = g.values ?? [];
    const maxVal = Math.max(1, ...vals.map((v) => v.value));
    const padX = 22;
    const baseY = g.y + g.height - 24;
    const maxH = g.height - 58;
    const slotW = (g.width - padX * 2) / Math.max(1, vals.length);

    ctx.strokeStyle = '#64748B';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(g.x + padX - 4, baseY);
    ctx.lineTo(g.x + g.width - padX + 4, baseY);
    ctx.stroke();

    vals.forEach((v, i) => {
      const bw = Math.min(28, slotW * 0.62);
      const bx = g.x + padX + i * slotW + (slotW - bw) / 2;
      const bh = (v.value / maxVal) * maxH;
      ctx.fillStyle = v.color;
      ctx.beginPath();
      ctx.roundRect(bx, baseY - bh, bw, bh, [4, 4, 0, 0]);
      ctx.fill();

      ctx.fillStyle = '#334155';
      ctx.font = '600 9px Vazirmatn, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(v.label, bx + bw / 2, baseY + 4);
      ctx.textBaseline = 'bottom';
      ctx.fillText(toPersianDigits(v.value), bx + bw / 2, baseY - bh - 2);
    });
  } else if (g.kind === 'pieChart') {
    const vals = g.values ?? [];
    const total = Math.max(1, vals.reduce((s, v) => s + v.value, 0));
    const cx = g.x + g.width * 0.36;
    const cy = g.y + g.height * 0.57;
    const rad = Math.min(g.width * 0.25, g.height * 0.31);
    let ang = -Math.PI / 2;
    vals.forEach((v) => {
      const sweep = (v.value / total) * Math.PI * 2;
      ctx.fillStyle = v.color;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, rad, ang, ang + sweep);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ang += sweep;
    });
    // Legend
    vals.forEach((v, i) => {
      const lx = g.x + g.width * 0.67;
      const ly = g.y + 42 + i * 22;
      ctx.fillStyle = v.color;
      ctx.fillRect(lx, ly - 5, 9, 9);
      ctx.fillStyle = '#334155';
      ctx.direction = 'rtl';
      ctx.font = '600 9.5px Vazirmatn, sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${v.label}: ${toPersianDigits(v.value)}٪`, lx + 14, ly);
    });
  } else if (g.kind === 'balanceScale') {
    const cx = g.x + g.width / 2;
    const baseY = g.y + g.height - 16;
    const beamY = g.y + 58;
    // Fulcrum triangle
    ctx.fillStyle = '#D97706';
    ctx.beginPath();
    ctx.moveTo(cx, beamY + 4);
    ctx.lineTo(cx - 18, baseY);
    ctx.lineTo(cx + 18, baseY);
    ctx.closePath();
    ctx.fill();
    // Beam
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(cx - 84, beamY);
    ctx.lineTo(cx + 84, beamY);
    ctx.stroke();
    // Left pan
    ctx.fillStyle = '#E0F2FE';
    ctx.strokeStyle = '#0284C7';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(cx - 104, beamY - 26, 68, 24, 6);
    ctx.fill();
    ctx.stroke();
    // Right pan
    ctx.fillStyle = '#DCFCE7';
    ctx.strokeStyle = '#059669';
    ctx.beginPath();
    ctx.roundRect(cx + 36, beamY - 26, 68, 24, 6);
    ctx.fill();
    ctx.stroke();
    // Expressions
    ctx.direction = 'ltr';
    ctx.fillStyle = '#0F172A';
    ctx.font = '700 12px JetBrains Mono, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(g.leftExpr ?? '2x + 3', cx - 70, beamY - 14);
    ctx.fillText(g.rightExpr ?? '11', cx + 70, beamY - 14);
    ctx.fillText('=', cx, beamY - 12);
  } else if (g.kind === 'identityCard') {
    ctx.fillStyle = g.color || '#0369A1';
    ctx.direction = 'ltr';
    ctx.font = '700 12.5px JetBrains Mono, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(g.formula ?? '(a + b)² = a² + 2ab + b²', g.x + g.width / 2, g.y + g.height * 0.62, g.width - 20);
  } else if (g.kind === 'equationCard') {
    ctx.direction = 'ltr';
    ctx.fillStyle = g.color || '#0369A1';
    ctx.font = '700 13px JetBrains Mono, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(g.formula ?? '2x + 3 = 11', g.x + g.width / 2, g.y + 30);
    // Clean writing lines below for teacher's Surface Pen steps
    ctx.strokeStyle = '#CBD5E1';
    ctx.setLineDash([3, 3]);
    ctx.lineWidth = 1;
    for (let y = g.y + 62; y < g.y + g.height - 12; y += 24) {
      ctx.beginPath();
      ctx.moveTo(g.x + 18, y);
      ctx.lineTo(g.x + g.width - 18, y);
      ctx.stroke();
    }
  } else if (g.kind === 'gcdLcmCard') {
    const lines = g.lines ?? [];
    ctx.direction = 'ltr';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    lines.forEach((line, idx) => {
      ctx.fillStyle = idx === lines.length - 1 ? '#0369A1' : '#334155';
      ctx.font = idx === lines.length - 1 ? '700 11.5px Vazirmatn, sans-serif' : '600 11.5px JetBrains Mono, monospace';
      ctx.fillText(line, g.x + g.width / 2, g.y + 42 + idx * 24);
    });
  }

  ctx.restore();
}
