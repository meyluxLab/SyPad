import type { ShapeKind } from './sypadCore';

export const SOLID_3D_KINDS: {
  kind: Solid3DKind;
  label: string;
  formula: string;
}[] = [
  { kind: 'cube', label: 'مکعب', formula: 'V = a³' },
  { kind: 'cuboid', label: 'مکعب‌مستطیل', formula: 'V = a×b×c' },
  { kind: 'cylinder', label: 'استوانه', formula: 'V = πr²h' },
  { kind: 'cone', label: 'مخروط', formula: 'V = ⅓πr²h' },
  { kind: 'sphere', label: 'کره', formula: 'V = ⁴⁄₃πr³' },
  { kind: 'pyramid', label: 'هرم مربع', formula: 'V = ⅓Sh' },
  { kind: 'triangularPrism', label: 'منشور مثلثی', formula: 'V = Sh' },
];

export type Solid3DKind =
  | 'cube'
  | 'cuboid'
  | 'cylinder'
  | 'cone'
  | 'sphere'
  | 'pyramid'
  | 'triangularPrism';

export function isSolid3DKind(kind: ShapeKind): kind is Solid3DKind {
  return (
    kind === 'cube' ||
    kind === 'cuboid' ||
    kind === 'cylinder' ||
    kind === 'cone' ||
    kind === 'sphere' ||
    kind === 'pyramid' ||
    kind === 'triangularPrism'
  );
}

/**
 * Renders crisp, textbook-accurate 3D geometric solids for 7th-grade math (Chapter 6)
 * with solid visible front edges, dashed hidden back edges, and subtle translucent shading.
 */
export function drawSolid3D(
  ctx: CanvasRenderingContext2D,
  kind: Solid3DKind,
  x: number,
  y: number,
  width: number,
  height: number,
  color: string,
  lineWidth: number,
) {
  const w = Math.max(12, width);
  const h = Math.max(12, height);
  const lw = Math.max(1.4, lineWidth);

  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = lw;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const drawDashed = (drawFn: () => void) => {
    ctx.save();
    ctx.setLineDash([4.2, 3.6]);
    ctx.globalAlpha *= 0.62;
    drawFn();
    ctx.restore();
  };

  const tintFill = (drawFn: () => void, alpha = 0.08) => {
    ctx.save();
    ctx.globalAlpha = alpha;
    drawFn();
    ctx.fill();
    ctx.restore();
  };

  switch (kind) {
    case 'cube': {
      // Keep aspect balanced square-ish for true cube look
      const side = Math.min(w, h);
      const sx = x + (w - side) * 0.5;
      const sy = y + (h - side) * 0.5;
      const d = side * 0.28;
      const fw = side - d;
      const fh = side - d;
      const fx = sx;
      const fy = sy + d;
      const bx = sx + d;
      const by = sy;

      // Subtle top & side shading
      tintFill(() => {
        ctx.beginPath();
        ctx.moveTo(fx, fy);
        ctx.lineTo(bx, by);
        ctx.lineTo(bx + fw, by);
        ctx.lineTo(fx + fw, fy);
        ctx.closePath();
      }, 0.09);
      tintFill(() => {
        ctx.beginPath();
        ctx.moveTo(fx + fw, fy);
        ctx.lineTo(bx + fw, by);
        ctx.lineTo(bx + fw, by + fh);
        ctx.lineTo(fx + fw, fy + fh);
        ctx.closePath();
      }, 0.14);

      // Hidden back edges (dashed)
      drawDashed(() => {
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.lineTo(bx, by + fh);
        ctx.lineTo(bx + fw, by + fh);
        ctx.moveTo(bx, by + fh);
        ctx.lineTo(fx, fy + fh);
        ctx.stroke();
      });

      // Visible front face & top/right edges
      ctx.strokeRect(fx, fy, fw, fh);
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      ctx.lineTo(bx, by);
      ctx.lineTo(bx + fw, by);
      ctx.lineTo(bx + fw, by + fh);
      ctx.lineTo(fx + fw, fy + fh);
      ctx.moveTo(fx + fw, fy);
      ctx.lineTo(bx + fw, by);
      ctx.stroke();
      break;
    }

    case 'cuboid': {
      const dx = Math.min(w * 0.26, h * 0.34);
      const dy = dx * 0.72;
      const fw = w - dx;
      const fh = h - dy;
      const fx = x;
      const fy = y + dy;
      const bx = x + dx;
      const by = y;

      tintFill(() => {
        ctx.beginPath();
        ctx.moveTo(fx, fy);
        ctx.lineTo(bx, by);
        ctx.lineTo(bx + fw, by);
        ctx.lineTo(fx + fw, fy);
        ctx.closePath();
      }, 0.09);
      tintFill(() => {
        ctx.beginPath();
        ctx.moveTo(fx + fw, fy);
        ctx.lineTo(bx + fw, by);
        ctx.lineTo(bx + fw, by + fh);
        ctx.lineTo(fx + fw, fy + fh);
        ctx.closePath();
      }, 0.14);

      drawDashed(() => {
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.lineTo(bx, by + fh);
        ctx.lineTo(bx + fw, by + fh);
        ctx.moveTo(bx, by + fh);
        ctx.lineTo(fx, fy + fh);
        ctx.stroke();
      });

      ctx.strokeRect(fx, fy, fw, fh);
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      ctx.lineTo(bx, by);
      ctx.lineTo(bx + fw, by);
      ctx.lineTo(bx + fw, by + fh);
      ctx.lineTo(fx + fw, fy + fh);
      ctx.moveTo(fx + fw, fy);
      ctx.lineTo(bx + fw, by);
      ctx.stroke();
      break;
    }

    case 'cylinder': {
      const cx = x + w * 0.5;
      const rx = w * 0.46;
      const ry = Math.min(h * 0.18, rx * 0.42);
      const topY = y + ry;
      const botY = y + h - ry;

      tintFill(() => {
        ctx.beginPath();
        ctx.ellipse(cx, topY, rx, ry, 0, 0, Math.PI * 2);
      }, 0.1);
      tintFill(() => {
        ctx.beginPath();
        ctx.moveTo(cx - rx, topY);
        ctx.lineTo(cx - rx, botY);
        ctx.ellipse(cx, botY, rx, ry, 0, Math.PI, 0, true);
        ctx.lineTo(cx + rx, topY);
        ctx.closePath();
      }, 0.05);

      // Top full ellipse
      ctx.beginPath();
      ctx.ellipse(cx, topY, rx, ry, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Side edges
      ctx.beginPath();
      ctx.moveTo(cx - rx, topY);
      ctx.lineTo(cx - rx, botY);
      ctx.moveTo(cx + rx, topY);
      ctx.lineTo(cx + rx, botY);
      ctx.stroke();

      // Bottom front visible arc (solid) & back hidden arc (dashed)
      ctx.beginPath();
      ctx.ellipse(cx, botY, rx, ry, 0, 0, Math.PI, false);
      ctx.stroke();

      drawDashed(() => {
        ctx.beginPath();
        ctx.ellipse(cx, botY, rx, ry, 0, Math.PI, Math.PI * 2, false);
        ctx.stroke();
      });
      break;
    }

    case 'cone': {
      const cx = x + w * 0.5;
      const rx = w * 0.46;
      const ry = Math.min(h * 0.18, rx * 0.4);
      const apexY = y;
      const botY = y + h - ry;

      tintFill(() => {
        ctx.beginPath();
        ctx.moveTo(cx, apexY);
        ctx.lineTo(cx - rx, botY);
        ctx.ellipse(cx, botY, rx, ry, 0, Math.PI, 0, true);
        ctx.closePath();
      }, 0.08);

      // Slant edges
      ctx.beginPath();
      ctx.moveTo(cx - rx, botY);
      ctx.lineTo(cx, apexY);
      ctx.lineTo(cx + rx, botY);
      ctx.stroke();

      // Height axis dashed helper (classic textbook diagram!)
      drawDashed(() => {
        ctx.beginPath();
        ctx.moveTo(cx, apexY);
        ctx.lineTo(cx, botY);
        ctx.lineTo(cx + rx, botY);
        ctx.stroke();
      });

      // Visible front arc + dashed back arc
      ctx.beginPath();
      ctx.ellipse(cx, botY, rx, ry, 0, 0, Math.PI, false);
      ctx.stroke();

      drawDashed(() => {
        ctx.beginPath();
        ctx.ellipse(cx, botY, rx, ry, 0, Math.PI, Math.PI * 2, false);
        ctx.stroke();
      });
      break;
    }

    case 'sphere': {
      const r = Math.min(w, h) * 0.47;
      const cx = x + w * 0.5;
      const cy = y + h * 0.5;
      const eqRy = r * 0.34;

      tintFill(() => {
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
      }, 0.08);

      // Outer contour
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();

      // Front equator arc (solid) & back hidden arc (dashed)
      ctx.beginPath();
      ctx.ellipse(cx, cy, r, eqRy, 0, 0, Math.PI, false);
      ctx.stroke();

      drawDashed(() => {
        ctx.beginPath();
        ctx.ellipse(cx, cy, r, eqRy, 0, Math.PI, Math.PI * 2, false);
        ctx.stroke();
      });

      // Subtle center & radius line
      drawDashed(() => {
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + r, cy);
        ctx.stroke();
      });
      ctx.beginPath();
      ctx.arc(cx, cy, Math.max(1.8, lw * 0.9), 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'pyramid': {
      const apexX = x + w * 0.5;
      const apexY = y;
      const skew = w * 0.2;
      const fl = { x: x + w * 0.05, y: y + h * 0.92 };
      const fr = { x: x + w * 0.78, y: y + h * 0.92 };
      const br = { x: x + w * 0.96, y: y + h * 0.7 };
      const bl = { x: fl.x + skew, y: y + h * 0.7 };

      tintFill(() => {
        ctx.beginPath();
        ctx.moveTo(apexX, apexY);
        ctx.lineTo(fl.x, fl.y);
        ctx.lineTo(fr.x, fr.y);
        ctx.closePath();
      }, 0.07);
      tintFill(() => {
        ctx.beginPath();
        ctx.moveTo(apexX, apexY);
        ctx.lineTo(fr.x, fr.y);
        ctx.lineTo(br.x, br.y);
        ctx.closePath();
      }, 0.14);

      drawDashed(() => {
        ctx.beginPath();
        ctx.moveTo(apexX, apexY);
        ctx.lineTo(bl.x, bl.y);
        ctx.lineTo(fl.x, fl.y);
        ctx.moveTo(bl.x, bl.y);
        ctx.lineTo(br.x, br.y);
        ctx.stroke();
      });

      ctx.beginPath();
      ctx.moveTo(apexX, apexY);
      ctx.lineTo(fl.x, fl.y);
      ctx.lineTo(fr.x, fr.y);
      ctx.lineTo(br.x, br.y);
      ctx.lineTo(apexX, apexY);
      ctx.moveTo(apexX, apexY);
      ctx.lineTo(fr.x, fr.y);
      ctx.stroke();
      break;
    }

    case 'triangularPrism': {
      const dx = w * 0.28;
      const dy = h * 0.22;
      const fTop = { x: x + (w - dx) * 0.5, y: y + dy };
      const fLeft = { x, y: y + h };
      const fRight = { x: x + w - dx, y: y + h };

      const bTop = { x: fTop.x + dx, y: fTop.y - dy };
      const bLeft = { x: fLeft.x + dx, y: fLeft.y - dy };
      const bRight = { x: fRight.x + dx, y: fRight.y - dy };

      tintFill(() => {
        ctx.beginPath();
        ctx.moveTo(fTop.x, fTop.y);
        ctx.lineTo(bTop.x, bTop.y);
        ctx.lineTo(bRight.x, bRight.y);
        ctx.lineTo(fRight.x, fRight.y);
        ctx.closePath();
      }, 0.11);

      drawDashed(() => {
        ctx.beginPath();
        ctx.moveTo(fLeft.x, fLeft.y);
        ctx.lineTo(bLeft.x, bLeft.y);
        ctx.lineTo(bTop.x, bTop.y);
        ctx.moveTo(bLeft.x, bLeft.y);
        ctx.lineTo(bRight.x, bRight.y);
        ctx.stroke();
      });

      ctx.beginPath();
      // Front triangle
      ctx.moveTo(fTop.x, fTop.y);
      ctx.lineTo(fLeft.x, fLeft.y);
      ctx.lineTo(fRight.x, fRight.y);
      ctx.closePath();
      // Visible prism connectors & right back edge
      ctx.moveTo(fTop.x, fTop.y);
      ctx.lineTo(bTop.x, bTop.y);
      ctx.lineTo(bRight.x, bRight.y);
      ctx.lineTo(fRight.x, fRight.y);
      ctx.stroke();
      break;
    }
  }

  ctx.restore();
}
