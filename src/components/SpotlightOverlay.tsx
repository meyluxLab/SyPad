import React, { useEffect, useRef } from 'react';
import { CircleDot, Minus, X } from 'lucide-react';
import type { SpotlightMode } from '../lib/sypadCore';

interface SpotlightOverlayProps {
  mode: SpotlightMode;
  onChangeMode: (mode: SpotlightMode) => void;
  onClose: () => void;
}

/**
 * Zero-lag spotlight focus overlay.
 * Pointer position updates CSS custom properties directly on the DOM node,
 * triggering zero React re-renders while the teacher moves the Surface Pen.
 */
export const SpotlightOverlay: React.FC<SpotlightOverlayProps> = ({
  mode,
  onChangeMode,
  onClose,
}) => {
  const maskRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (mode === 'off') return;
    const node = maskRef.current;
    if (!node) return;

    const handleMove = (e: PointerEvent) => {
      node.style.setProperty('--spot-x', `${Math.round(e.clientX)}px`);
      node.style.setProperty('--spot-y', `${Math.round(e.clientY)}px`);
    };

    window.addEventListener('pointermove', handleMove, { passive: true });
    return () => window.removeEventListener('pointermove', handleMove);
  }, [mode]);

  if (mode === 'off') return null;

  const maskBg =
    mode === 'circle'
      ? 'radial-gradient(circle 135px at var(--spot-x, 50vw) var(--spot-y, 48vh), transparent 0%, transparent 74%, rgba(2, 6, 23, 0.72) 100%)'
      : 'linear-gradient(to bottom, rgba(2, 6, 23, 0.72) 0%, rgba(2, 6, 23, 0.72) calc(var(--spot-y, 48vh) - 68px), transparent calc(var(--spot-y, 48vh) - 52px), transparent calc(var(--spot-y, 48vh) + 52px), rgba(2, 6, 23, 0.72) calc(var(--spot-y, 48vh) + 68px), rgba(2, 6, 23, 0.72) 100%)';

  return (
    <>
      <div
        ref={maskRef}
        data-testid="spotlight-overlay"
        data-mode={mode}
        className="fixed inset-0 z-30 pointer-events-none transition-opacity duration-150"
        style={{ background: maskBg }}
      />

      <div
        data-testid="spotlight-badge"
        className="fixed bottom-12 left-1/2 -translate-x-1/2 z-40 flex items-center gap-1 p-1 rounded-xl bg-slate-900/92 text-white border border-slate-700 shadow-lg backdrop-blur-sm"
      >
        <button
          type="button"
          onClick={() => onChangeMode('circle')}
          aria-pressed={mode === 'circle'}
          className={`px-2.5 py-1 rounded-lg text-[11px] font-medium flex items-center gap-1 transition-colors whitespace-nowrap ${
            mode === 'circle' ? 'bg-amber-500 text-slate-950' : 'text-slate-200 hover:bg-slate-800'
          }`}
        >
          <CircleDot className="w-3.5 h-3.5" />
          <span>دایره‌ای</span>
        </button>
        <button
          type="button"
          onClick={() => onChangeMode('band')}
          aria-pressed={mode === 'band'}
          className={`px-2.5 py-1 rounded-lg text-[11px] font-medium flex items-center gap-1 transition-colors whitespace-nowrap ${
            mode === 'band' ? 'bg-amber-500 text-slate-950' : 'text-slate-200 hover:bg-slate-800'
          }`}
        >
          <Minus className="w-3.5 h-3.5" />
          <span>نواری</span>
        </button>
        <div className="w-px h-4 bg-slate-700 mx-0.5" />
        <button
          type="button"
          onClick={onClose}
          aria-label="بستن نورافکن تمرکز"
          className="px-2 py-1 rounded-lg text-[11px] font-medium text-slate-300 hover:text-white hover:bg-slate-800 flex items-center gap-1 whitespace-nowrap"
        >
          <X className="w-3.5 h-3.5" />
          <span>بستن (Esc)</span>
        </button>
      </div>
    </>
  );
};
