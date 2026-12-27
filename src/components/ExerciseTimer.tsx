import React, { useEffect, useRef, useState } from 'react';
import { Pause, Play, RotateCcw, Timer, Volume2, VolumeX, X } from 'lucide-react';
import { toPersianDigits } from '../lib/sypadCore';

interface ExerciseTimerProps {
  open: boolean;
  onClose: () => void;
}

const PRESETS = [
  { label: '۳۰ ثانیه', seconds: 30 },
  { label: '۱ دقیقه', seconds: 60 },
  { label: '۲ دقیقه', seconds: 120 },
];

function playChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.14);
      gain.gain.setValueAtTime(0.0001, now + i * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.14, now + i * 0.14 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.14 + 0.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.14);
      osc.stop(now + i * 0.14 + 0.46);
    });
    setTimeout(() => {
      void ctx.close().catch(() => undefined);
    }, 1200);
  } catch {
    // Ignore audio restrictions silently
  }
}

/**
 * Isolated floating exercise timer. Holds all countdown state locally so
 * 1Hz ticks never re-render the parent App or CanvasStage ink layers.
 */
export const ExerciseTimer: React.FC<ExerciseTimerProps> = ({ open, onClose }) => {
  const [totalSeconds, setTotalSeconds] = useState(60);
  const [remaining, setRemaining] = useState(60);
  const [running, setRunning] = useState(false);
  const [muted, setMuted] = useState(false);
  const [finished, setFinished] = useState(false);
  const mutedRef = useRef(muted);
  mutedRef.current = muted;

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setRemaining((prev) => {
        if (prev <= 1) {
          setRunning(false);
          setFinished(true);
          if (!mutedRef.current) playChime();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running]);

  if (!open) return null;

  const mins = Math.floor(remaining / 60);
  const secs = remaining % 60;
  const formatted = `${toPersianDigits(String(mins).padStart(2, '0'))}:${toPersianDigits(String(secs).padStart(2, '0'))}`;
  const pct = totalSeconds > 0 ? Math.max(0, Math.min(100, (remaining / totalSeconds) * 100)) : 0;

  const applyPreset = (sec: number) => {
    setRunning(false);
    setFinished(false);
    setTotalSeconds(sec);
    setRemaining(sec);
  };

  return (
    <div
      data-testid="exercise-timer"
      className={`fixed bottom-12 right-4 z-40 w-[232px] rounded-2xl border shadow-xl backdrop-blur-md p-3 space-y-2.5 transition-colors ${
        finished
          ? 'bg-rose-50/95 dark:bg-rose-950/95 border-rose-400 dark:border-rose-500 text-rose-950 dark:text-rose-100'
          : 'bg-white/95 dark:bg-slate-900/95 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-semibold">
          <Timer className={`w-4 h-4 ${finished ? 'text-rose-600 dark:text-rose-400' : 'text-sky-700 dark:text-sky-400'}`} />
          <span>{finished ? 'زمان تمام شد!' : 'تایمر حل تمرین'}</span>
        </div>
        <div className="flex items-center gap-0.5">
          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            aria-label={muted ? 'روشن کردن صدای زنگ' : 'بی‌صدا کردن زنگ'}
            className="p-1 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400"
          >
            {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onClick={() => {
              setRunning(false);
              onClose();
            }}
            aria-label="بستن تایمر"
            className="p-1 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Countdown Readout */}
      <div className="text-center space-y-1.5">
        <div
          dir="ltr"
          className={`text-3xl font-bold tracking-wider tabular-nums leading-none ${
            finished
              ? 'text-rose-600 dark:text-rose-400'
              : remaining <= 10 && running
              ? 'text-amber-600 dark:text-amber-400'
              : 'text-slate-900 dark:text-white'
          }`}
        >
          {formatted}
        </div>
        <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
          <div
            className={`h-full rounded-full transition-[width] duration-300 ${
              finished
                ? 'bg-rose-500'
                : remaining <= 10 && running
                ? 'bg-amber-500'
                : 'bg-sky-600 dark:bg-sky-500'
            }`}
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      {/* Preset Chips */}
      <div className="grid grid-cols-3 gap-1">
        {PRESETS.map((p) => (
          <button
            key={p.seconds}
            type="button"
            onClick={() => applyPreset(p.seconds)}
            className={`py-1 rounded-lg text-[10px] font-medium border transition-colors ${
              totalSeconds === p.seconds
                ? 'bg-sky-50 dark:bg-sky-900/50 border-sky-400 dark:border-sky-500 text-sky-900 dark:text-sky-100'
                : 'bg-slate-50 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      {/* Controls */}
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => {
            if (remaining === 0) {
              setRemaining(totalSeconds);
              setFinished(false);
            }
            setRunning((r) => !r);
          }}
          className={`flex-1 h-8 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
            running
              ? 'bg-amber-500 hover:bg-amber-600 text-slate-950'
              : 'bg-sky-700 dark:bg-sky-600 hover:bg-sky-800 dark:hover:bg-sky-500 text-white'
          }`}
        >
          {running ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          <span>{running ? 'توقف' : 'شروع'}</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setRunning(false);
            setFinished(false);
            setRemaining(totalSeconds);
          }}
          aria-label="بازنشانی تایمر"
          className="h-8 w-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 flex items-center justify-center"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
