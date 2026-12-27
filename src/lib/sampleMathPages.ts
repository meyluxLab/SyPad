import {
  DEFAULT_PAGE_HEIGHT_PT,
  DEFAULT_PAGE_WIDTH_PT,
  BASE_PDF_SCALE,
  type TextLineBox,
} from './sypadCore';

export interface SamplePageMeta {
  index: number;
  title: string;
  chapter: string;
}

export const SAMPLE_MATH_PAGES: SamplePageMeta[] = [
  { index: 0, chapter: 'فصل ۲ — اعداد صحیح', title: 'جمع و تفریق روی محور اعداد' },
  { index: 1, chapter: 'فصل ۴ — هندسه و استدلال', title: 'زاویه‌های متمم، مکمل و متقابل‌به‌رأس' },
  { index: 2, chapter: 'فصل ۷ — توان و جذر', title: 'محاسبه جذر و عبارت‌های توانی' },
];

/**
 * Known text-line bounding boxes in PDF pt space matching the built-in math pages.
 * Real uploaded PDFs extract these dynamically via pdfjs-dist getTextContent().
 */
export function getSampleMathTextBoxes(pageIndex: number): TextLineBox[] {
  const w = DEFAULT_PAGE_WIDTH_PT;
  if (pageIndex === 0) {
    return [
      { x: 260, y: 21, width: w - 292, height: 13 }, // kicker
      { x: 200, y: 39, width: w - 232, height: 24 }, // main title
      { x: 420, y: 99, width: w - 466, height: 13 }, // rule heading
      { x: 180, y: 118, width: w - 226, height: 13 }, // rule line 1
      { x: 160, y: 136, width: w - 206, height: 13 }, // rule line 2
      { x: 140, y: 249, width: w - 172, height: 15 }, // activity heading
      { x: 320, y: 285, width: w - 362, height: 15 }, // exercise a
      { x: 70, y: 285, width: 210, height: 15 }, // exercise b
      { x: 320, y: 343, width: w - 362, height: 15 }, // exercise c
      { x: 70, y: 343, width: 210, height: 15 }, // exercise d
    ];
  }
  if (pageIndex === 1) {
    return [
      { x: 260, y: 21, width: w - 292, height: 13 },
      { x: 190, y: 39, width: w - 222, height: 24 },
      { x: 140, y: 287, width: w - 188, height: 14 },
      { x: 180, y: 315, width: w - 228, height: 13 },
      { x: 180, y: 341, width: w - 228, height: 13 },
    ];
  }
  return [
    { x: 260, y: 21, width: w - 292, height: 13 },
    { x: 190, y: 39, width: w - 222, height: 24 },
    { x: 180, y: 97, width: w - 212, height: 15 },
    { x: 48, y: 132, width: 230, height: 17 },
    { x: 316, y: 132, width: 230, height: 17 },
    { x: 48, y: 184, width: 230, height: 17 },
    { x: 316, y: 184, width: 230, height: 17 },
    { x: 180, y: 249, width: w - 212, height: 15 },
  ];
}

/**
 * Renders a crisp, textbook-grade 7th-grade Iranian math worksheet onto an offscreen canvas
 * so SyPad opens ready to teach immediately even before a user imports their own PDF.
 */
export function renderSampleMathPage(canvas: HTMLCanvasElement, pageIndex: number, zoom: number): void {
  const width = Math.round(DEFAULT_PAGE_WIDTH_PT * BASE_PDF_SCALE * zoom);
  const height = Math.round(DEFAULT_PAGE_HEIGHT_PT * BASE_PDF_SCALE * zoom);
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  canvas.width = width * dpr;
  canvas.height = height * dpr;
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.save();
  ctx.scale(dpr * zoom * BASE_PDF_SCALE, dpr * zoom * BASE_PDF_SCALE);

  // Paper base
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, DEFAULT_PAGE_WIDTH_PT, DEFAULT_PAGE_HEIGHT_PT);

  // Subtle top editorial rule
  ctx.fillStyle = '#0369A1';
  ctx.fillRect(0, 0, DEFAULT_PAGE_WIDTH_PT, 6);

  ctx.direction = 'rtl';
  ctx.textBaseline = 'top';

  if (pageIndex === 0) {
    drawPageOneIntegers(ctx);
  } else if (pageIndex === 1) {
    drawPageTwoGeometry(ctx);
  } else {
    drawPageThreePowers(ctx);
  }

  // Quiet page footer
  ctx.fillStyle = '#94A3B8';
  ctx.font = 'italic 12px Haettenschweiler, Anton, Impact, sans-serif';
  ctx.direction = 'ltr';
  ctx.textAlign = 'left';
  ctx.fillText('SyPad', 28, DEFAULT_PAGE_HEIGHT_PT - 24);
  ctx.font = '500 9px Vazirmatn, sans-serif';
  ctx.direction = 'rtl';
  ctx.textAlign = 'right';
  const faNums = ['۱', '۲', '۳'];
  ctx.fillText(`ریاضی پایه هفتم · صفحه ${faNums[pageIndex] ?? pageIndex + 1} از ۳`, DEFAULT_PAGE_WIDTH_PT - 28, DEFAULT_PAGE_HEIGHT_PT - 22);

  ctx.restore();
}

function drawHeader(ctx: CanvasRenderingContext2D, kicker: string, title: string) {
  ctx.textAlign = 'right';
  ctx.fillStyle = '#0369A1';
  ctx.font = '600 11px Vazirmatn, sans-serif';
  ctx.fillText(kicker, DEFAULT_PAGE_WIDTH_PT - 32, 22);

  ctx.fillStyle = '#0F172A';
  ctx.font = '700 20px Vazirmatn, sans-serif';
  ctx.fillText(title, DEFAULT_PAGE_WIDTH_PT - 32, 40);

  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(32, 74);
  ctx.lineTo(DEFAULT_PAGE_WIDTH_PT - 32, 74);
  ctx.stroke();
}

function drawPageOneIntegers(ctx: CanvasRenderingContext2D) {
  drawHeader(ctx, 'فصل دوم · اعداد صحیح (جزوه نمونه)', 'جمع و تفریق اعداد صحیح روی محور');

  // Concept note
  ctx.fillStyle = '#F8FAFC';
  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 0.8;
  ctx.fillRect(32, 90, DEFAULT_PAGE_WIDTH_PT - 64, 66);
  ctx.strokeRect(32, 90, DEFAULT_PAGE_WIDTH_PT - 64, 66);

  ctx.fillStyle = '#0369A1';
  ctx.font = '700 11.5px Vazirmatn, sans-serif';
  ctx.fillText('قاعده کلیدی:', DEFAULT_PAGE_WIDTH_PT - 46, 100);
  ctx.font = '400 11.5px Vazirmatn, sans-serif';
  ctx.fillStyle = '#334155';
  ctx.fillText('برای نمایش هر عدد صحیح روی محور، از صفر شروع می‌کنیم؛', DEFAULT_PAGE_WIDTH_PT - 46, 119);
  ctx.fillText('علامت (+) یعنی حرکت به راست و علامت (−) یعنی حرکت به چپ.', DEFAULT_PAGE_WIDTH_PT - 46, 137);

  // Number line diagram (explicitly LTR so negative/positive signs never flip!)
  const lineY = 205;
  const startX = 64;
  const endX = DEFAULT_PAGE_WIDTH_PT - 64;
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(startX, lineY);
  ctx.lineTo(endX, lineY);
  ctx.stroke();

  // Arrows on both ends
  ctx.beginPath();
  ctx.moveTo(endX - 9, lineY - 5);
  ctx.lineTo(endX, lineY);
  ctx.lineTo(endX - 9, lineY + 5);
  ctx.moveTo(startX + 9, lineY - 5);
  ctx.lineTo(startX, lineY);
  ctx.lineTo(startX + 9, lineY + 5);
  ctx.stroke();

  const step = (endX - startX - 40) / 10;
  ctx.save();
  ctx.direction = 'ltr';
  ctx.textAlign = 'center';
  for (let i = -5; i <= 5; i++) {
    const x = startX + 20 + (i + 5) * step;
    ctx.strokeStyle = i === 0 ? '#DC2626' : '#334155';
    ctx.lineWidth = i === 0 ? 2 : 1;
    ctx.beginPath();
    ctx.moveTo(x, lineY - (i === 0 ? 10 : 6));
    ctx.lineTo(x, lineY + (i === 0 ? 10 : 6));
    ctx.stroke();

    ctx.fillStyle = i === 0 ? '#DC2626' : '#0F172A';
    ctx.font = i === 0 ? '700 12px JetBrains Mono, monospace' : '500 11px JetBrains Mono, monospace';
    const label = i > 0 ? `+${i}` : i < 0 ? `-${Math.abs(i)}` : '0';
    ctx.fillText(label, x, lineY + 14);
  }
  ctx.restore();

  // Practice exercises (open space for teacher's Surface Pen!)
  ctx.textAlign = 'right';
  ctx.fillStyle = '#0369A1';
  ctx.font = '700 13px Vazirmatn, sans-serif';
  ctx.fillText('فعالیت کلاسی — با قلم روی محور نمایش دهید و حاصل را بنویسید:', DEFAULT_PAGE_WIDTH_PT - 32, 250);

  const exercises = [
    'الف)  (−۳) + (+۵) = ........',
    'ب)  (+۲) + (−۶) = ........',
    'ج)  (−۱) + (−۳) = ........',
    'د)  (+۴) − (+۷) = ........',
  ];

  ctx.fillStyle = '#0F172A';
  ctx.font = '500 13px Vazirmatn, sans-serif';
  ctx.fillText(exercises[0], DEFAULT_PAGE_WIDTH_PT - 42, 286);
  ctx.fillText(exercises[1], DEFAULT_PAGE_WIDTH_PT / 2 - 24, 286);
  ctx.fillText(exercises[2], DEFAULT_PAGE_WIDTH_PT - 42, 344);
  ctx.fillText(exercises[3], DEFAULT_PAGE_WIDTH_PT / 2 - 24, 344);

  // Subtle writing guide lines
  ctx.strokeStyle = '#E2E8F0';
  ctx.setLineDash([4, 4]);
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(32, 326);
  ctx.lineTo(DEFAULT_PAGE_WIDTH_PT - 32, 326);
  ctx.moveTo(32, 386);
  ctx.lineTo(DEFAULT_PAGE_WIDTH_PT - 32, 386);
  ctx.stroke();
  ctx.setLineDash([]);
}

function drawPageTwoGeometry(ctx: CanvasRenderingContext2D) {
  drawHeader(ctx, 'فصل چهارم · هندسه و استدلال (جزوه نمونه)', 'زاویه‌های متمم، مکمل و متقابل‌به‌رأس');

  // Right angle diagram
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(410, 220);
  ctx.lineTo(410, 125);
  ctx.moveTo(410, 220);
  ctx.lineTo(525, 220);
  ctx.moveTo(410, 220);
  ctx.lineTo(492, 138);
  ctx.stroke();

  // Right angle corner mark
  ctx.strokeStyle = '#0369A1';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(410, 206, 14, 14);

  ctx.save();
  ctx.direction = 'ltr';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#0F172A';
  ctx.font = '600 12px Vazirmatn, sans-serif';
  ctx.fillText('۳۵°', 462, 194);
  ctx.fillStyle = '#DC2626';
  ctx.fillText('x = ?', 435, 162);
  ctx.restore();

  // Supplementary diagram (straight line)
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(64, 220);
  ctx.lineTo(290, 220);
  ctx.moveTo(175, 220);
  ctx.lineTo(232, 140);
  ctx.stroke();

  // Angle arc
  ctx.strokeStyle = '#0369A1';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.arc(175, 220, 28, Math.PI, -Math.PI * 0.305, false);
  ctx.stroke();

  ctx.save();
  ctx.direction = 'ltr';
  ctx.textAlign = 'center';
  ctx.font = '600 12px Vazirmatn, sans-serif';
  ctx.fillStyle = '#0F172A';
  ctx.fillText('۱۲۵°', 142, 180);
  ctx.fillStyle = '#DC2626';
  ctx.fillText('y = ?', 222, 188);
  ctx.restore();

  // Titles under diagrams
  ctx.fillStyle = '#475569';
  ctx.font = '500 11px Vazirmatn, sans-serif';
  ctx.fillText('۱) دو زاویه متمم (جمع = °۹۰)', 468, 236);
  ctx.fillText('۲) دو زاویه مکمل (جمع = °۱۸۰)', 176, 236);

  // Solution box area
  ctx.fillStyle = '#F8FAFC';
  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 0.8;
  ctx.fillRect(32, 274, DEFAULT_PAGE_WIDTH_PT - 64, 120);
  ctx.strokeRect(32, 274, DEFAULT_PAGE_WIDTH_PT - 64, 120);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#0369A1';
  ctx.font = '600 12px Vazirmatn, sans-serif';
  ctx.fillText('فضای حل با قلم یا پرده پوشاننده پاسخ (برای نمایش مرحله‌به‌مرحله در فیلم آموزشی):', DEFAULT_PAGE_WIDTH_PT - 48, 288);

  ctx.fillStyle = '#64748B';
  ctx.font = '400 11.5px Vazirmatn, sans-serif';
  ctx.fillText('۱) از نقاله مجازی برای اندازه‌گیری دقیق زاویه x استفاده کنید.', DEFAULT_PAGE_WIDTH_PT - 48, 316);
  ctx.fillText('۲) مقدار x و y را محاسبه کرده و در کادر مقابل بنویسید.', DEFAULT_PAGE_WIDTH_PT - 48, 342);
}

function drawPageThreePowers(ctx: CanvasRenderingContext2D) {
  drawHeader(ctx, 'فصل هفتم · توان و جذر (جزوه نمونه)', 'ساده‌کردن عبارت‌های توانی و جذرهای کامل');

  ctx.textAlign = 'right';
  ctx.fillStyle = '#0F172A';
  ctx.font = '600 13px Vazirmatn, sans-serif';
  ctx.fillText('۱) حاصل عبارت‌های زیر را به صورت یک عدد توان‌دار بنویسید:', DEFAULT_PAGE_WIDTH_PT - 32, 98);

  ctx.save();
  ctx.direction = 'ltr';
  ctx.font = '500 15px JetBrains Mono, monospace';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#0F172A';
  ctx.fillText('a)  2^3 × 2^5 = ________', 52, 134);
  ctx.fillText('b)  5^7 ÷ 5^4 = ________', 320, 134);
  ctx.fillText('c)  (3^2)^3   = ________', 52, 186);
  ctx.fillText('d)  4^2 × 2^3 = ________', 320, 186);
  ctx.restore();

  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(32, 232);
  ctx.lineTo(DEFAULT_PAGE_WIDTH_PT - 32, 232);
  ctx.stroke();

  ctx.textAlign = 'right';
  ctx.fillStyle = '#0F172A';
  ctx.font = '600 13px Vazirmatn, sans-serif';
  ctx.fillText('۲) ریشه دوم (جذر) عددهای زیر را با توضیح بنویسید:', DEFAULT_PAGE_WIDTH_PT - 32, 250);

  ctx.textAlign = 'center';
  const roots = [
    { label: '√49', x: 495 },
    { label: '√81', x: 365 },
    { label: '√144', x: 235 },
    { label: '√225', x: 105 },
  ];
  for (const r of roots) {
    ctx.fillStyle = '#F8FAFC';
    ctx.strokeStyle = '#CBD5E1';
    ctx.fillRect(r.x - 48, 286, 96, 86);
    ctx.strokeRect(r.x - 48, 286, 96, 86);
    ctx.fillStyle = '#0369A1';
    ctx.font = '600 18px JetBrains Mono, monospace';
    ctx.fillText(r.label, r.x, 304);
    ctx.fillStyle = '#94A3B8';
    ctx.font = '400 11px Vazirmatn, sans-serif';
    ctx.fillText('پاسخ:', r.x, 344);
  }
}
