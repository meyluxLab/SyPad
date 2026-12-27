import React, { useState } from 'react';
import { RotateCw } from 'lucide-react';

interface MathInstrumentsProps {
  showRuler: boolean;
  showProtractor: boolean;
  showSetSquare: boolean;
}

export const MathInstruments: React.FC<MathInstrumentsProps> = ({
  showRuler,
  showProtractor,
  showSetSquare,
}) => {
  const [rulerPos, setRulerPos] = useState({ x: 110, y: 150, angle: 0 });
  const [protractorPos, setProtractorPos] = useState({ x: 260, y: 210 });
  const [squarePos, setSquarePos] = useState({ x: 90, y: 230 });

  const startDrag = (
    e: React.PointerEvent,
    current: { x: number; y: number },
    apply: (nx: number, ny: number) => void,
  ) => {
    e.stopPropagation();
    const startX = e.clientX;
    const startY = e.clientY;
    const baseX = current.x;
    const baseY = current.y;

    const onMove = (ev: PointerEvent) => {
      apply(baseX + (ev.clientX - startX), baseY + (ev.clientY - startY));
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden">
      {/* Virtual Ruler */}
      {showRuler && (
        <div
          data-testid="virtual-ruler"
          style={{
            left: rulerPos.x,
            top: rulerPos.y,
            transform: `rotate(${rulerPos.angle}deg)`,
          }}
          onPointerDown={(e) =>
            startDrag(e, rulerPos, (nx, ny) => setRulerPos((p) => ({ ...p, x: nx, y: ny })))
          }
          onWheel={(e) => {
            e.preventDefault();
            setRulerPos((p) => ({ ...p, angle: p.angle + (e.deltaY > 0 ? 5 : -5) }));
          }}
          className="absolute pointer-events-auto w-[360px] h-[54px] bg-white/90 border border-sky-700 rounded cursor-move shadow-sm flex flex-col justify-between"
        >
          <svg width="360" height="28" className="pointer-events-none">
            {Array.from({ length: 121 }).map((_, i) => {
              const x = 12 + i * 2.8;
              const isMajor = i % 10 === 0;
              const isMid = i % 5 === 0;
              return (
                <g key={i}>
                  <line
                    x1={x}
                    y1={0}
                    x2={x}
                    y2={isMajor ? 18 : isMid ? 12 : 7}
                    stroke="#0F172A"
                    strokeWidth={isMajor ? 1.4 : 0.7}
                  />
                  {isMajor && (
                    <text x={x} y={27} textAnchor="middle" fontSize="9" fill="#334155" fontFamily="JetBrains Mono, monospace">
                      {i / 10}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
          <div className="flex items-center justify-between px-2 pb-1 text-[10px] text-slate-600">
            <span>خط‌کش مجازی (سانتی‌متر)</span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setRulerPos((p) => ({ ...p, angle: (p.angle + 15) % 360 }));
              }}
              aria-label="چرخش ۱۵ درجه خط‌کش"
              className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-100 hover:bg-sky-100 text-sky-800"
            >
              <RotateCw className="w-3 h-3" />
              <span>چرخش</span>
            </button>
          </div>
        </div>
      )}

      {/* Virtual Protractor */}
      {showProtractor && (
        <div
          data-testid="virtual-protractor"
          style={{ left: protractorPos.x, top: protractorPos.y }}
          onPointerDown={(e) =>
            startDrag(e, protractorPos, (nx, ny) => setProtractorPos({ x: nx, y: ny }))
          }
          className="absolute pointer-events-auto cursor-move"
        >
          <svg width="240" height="128" viewBox="0 0 240 128" className="drop-shadow-xs">
            <path
              d="M 10 120 A 110 110 0 0 1 230 120 Z"
              fill="rgba(255,255,255,0.82)"
              stroke="#0369A1"
              strokeWidth="1.5"
            />
            {Array.from({ length: 19 }).map((_, idx) => {
              const deg = idx * 10;
              const rad = (deg * Math.PI) / 180;
              const x1 = 120 + Math.cos(rad) * 110;
              const y1 = 120 - Math.sin(rad) * 110;
              const x2 = 120 + Math.cos(rad) * (deg % 30 === 0 ? 94 : 101);
              const y2 = 120 - Math.sin(rad) * (deg % 30 === 0 ? 94 : 101);
              return (
                <g key={deg}>
                  <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#0F172A" strokeWidth={deg % 30 === 0 ? 1.3 : 0.8} />
                  {deg % 30 === 0 && (
                    <text
                      x={120 + Math.cos(rad) * 82}
                      y={120 - Math.sin(rad) * 82 + 3}
                      textAnchor="middle"
                      fontSize="8.5"
                      fill="#0369A1"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {deg}
                    </text>
                  )}
                </g>
              );
            })}
            <circle cx="120" cy="120" r="3" fill="#DC2626" />
          </svg>
        </div>
      )}

      {/* Virtual Set Square (گونیا) */}
      {showSetSquare && (
        <div
          data-testid="virtual-setsquare"
          style={{ left: squarePos.x, top: squarePos.y }}
          onPointerDown={(e) =>
            startDrag(e, squarePos, (nx, ny) => setSquarePos({ x: nx, y: ny }))
          }
          className="absolute pointer-events-auto cursor-move"
        >
          <svg width="170" height="170" viewBox="0 0 170 170">
            <polygon
              points="8,8 8,162 162,162"
              fill="rgba(14, 165, 233, 0.22)"
              stroke="#0369A1"
              strokeWidth="2"
            />
            <polygon
              points="30,62 30,140 108,140"
              fill="rgba(255, 255, 255, 0.55)"
              stroke="#0284C7"
              strokeWidth="1"
            />
            <text x="50" y="130" fontSize="10" fill="#0F172A" fontFamily="Vazirmatn, sans-serif">
              گونیا
            </text>
          </svg>
        </div>
      )}
    </div>
  );
};
