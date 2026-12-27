import React, { useEffect, useRef, useState } from 'react';
import { Trash2, X } from 'lucide-react';
import type { ScratchpadMode } from '../lib/sypadCore';

interface ScratchpadModalProps {
  mode: ScratchpadMode;
  isDark: boolean;
  activeColor: string;
  activeThickness: number;
  onModeChange: (mode: ScratchpadMode) => void;
  onClose: () => void;
}

export const ScratchpadModal: React.FC<ScratchpadModalProps> = ({
  mode,
  isDark,
  activeColor,
  activeThickness,
  onModeChange,
  onClose,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const lastPtRef = useRef<{ x: number; y: number } | null>(null);
  const [hasInk, setHasInk] = useState(false);

  useEffect(() => {
    if (mode === 'hidden') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width === 0 || canvas.height === 0) {
      canvas.width = Math.max(800, rect.width) * dpr;
      canvas.height = Math.max(500, rect.height) * dpr;
    }
  }, [mode]);

  if (mode === 'hidden') return null;

  const getPos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const handleDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    drawingRef.current = true;
    lastPtRef.current = getPos(e);
    setHasInk(true);
  };

  const handleMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current || !lastPtRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const pt = getPos(e);
    ctx.strokeStyle = isDark && activeColor.toUpperCase() === '#0F172A' ? '#F1F5F9' : activeColor;
    ctx.lineWidth = Math.max(2.5, activeThickness * 1.4);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(lastPtRef.current.x, lastPtRef.current.y);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
    lastPtRef.current = pt;
  };

  const handleUp = () => {
    drawingRef.current = false;
    lastPtRef.current = null;
  };

  const clearBoard = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.getContext('2d')?.clearRect(0, 0, canvas.width, canvas.height);
    setHasInk(false);
  };

  const patternBg =
    mode === 'grid'
      ? isDark
        ? 'bg-[linear-gradient(to_right,rgba(56,189,248,0.14)_1px,transparent_1px),linear-gradient(to_bottom,rgba(56,189,248,0.14)_1px,transparent_1px)] bg-[size:32px_32px]'
        : 'bg-[linear-gradient(to_right,rgba(3,105,161,0.12)_1px,transparent_1px),linear-gradient(to_bottom,rgba(3,105,161,0.12)_1px,transparent_1px)] bg-[size:32px_32px]'
      : mode === 'lined'
      ? isDark
        ? 'bg-[linear-gradient(to_bottom,rgba(56,189,248,0.16)_1px,transparent_1px)] bg-[size:100%_36px]'
        : 'bg-[linear-gradient(to_bottom,rgba(3,105,161,0.14)_1px,transparent_1px)] bg-[size:100%_36px]'
      : '';

  return (
    <div
      data-testid="scratchpad-overlay"
      className={`fixed inset-0 z-40 bg-white dark:bg-[#0F172A] flex flex-col ${patternBg}`}
    >
      <div className="flex items-center justify-between px-4 py-2.5 bg-white/95 dark:bg-slate-900/95 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-3">
          <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">تخته لحظه‌ای (حل مثال اضافه)</span>
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
            {([
              { id: 'blank', label: isDark ? 'ساده' : 'سفید' },
              { id: 'grid', label: 'شطرنجی' },
              { id: 'lined', label: 'خط‌دار' },
            ] as const).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onModeChange(item.id)}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  mode === item.id
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={clearBoard}
            disabled={!hasInk}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 whitespace-nowrap"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>پاک کردن تخته</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold text-white bg-sky-700 dark:bg-sky-600 rounded-lg hover:bg-sky-800 dark:hover:bg-sky-500 whitespace-nowrap"
          >
            <X className="w-3.5 h-3.5" />
            <span>بازگشت به جزوه (Esc)</span>
          </button>
        </div>
      </div>

      <canvas
        ref={canvasRef}
        className="flex-1 w-full h-full ink-canvas-surface cursor-crosshair"
        onPointerDown={handleDown}
        onPointerMove={handleMove}
        onPointerUp={handleUp}
        onPointerCancel={handleUp}
      />
    </div>
  );
};
