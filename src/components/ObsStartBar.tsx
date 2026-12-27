import React, { useState } from 'react';
import { Pause, Play, Plug, Settings, Square, Unplug, Video, X } from 'lucide-react';
import { resolveObsPresetScene, type ObsSlidePreset } from '../lib/obsWebSocket';
import type { ObsStudioController } from '../hooks/useObsStudio';

interface ObsStartBarProps {
  obs: ObsStudioController;
}

const SLIDE_PRESETS: { id: ObsSlidePreset; label: string }[] = [
  { id: 'first', label: 'اسلاید اول' },
  { id: 'teach', label: 'تدریس' },
  { id: 'last', label: 'اسلاید آخر' },
];

/**
 * Prominent OBS Studio (28+) recording & slide control panel placed directly on the Start Screen
 * so the teacher can connect, start/pause/stop recording, and switch scenes before opening a lesson.
 */
export const ObsStartBar: React.FC<ObsStartBarProps> = ({ obs }) => {
  const [showSettings, setShowSettings] = useState(false);
  const { snapshot, isConnected, isConnecting, statusText } = obs;

  const handleSubmitSettings = (e: React.FormEvent) => {
    e.preventDefault();
    obs.connect();
  };

  return (
    <section
      data-testid="start-obs-bar"
      aria-label="کنترل ضبط و اسلاید OBS Studio"
      className="w-full rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs overflow-hidden text-right transition-colors"
    >
      {/* Main Horizontal Control Row */}
      <div className="px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        {/* Status + Plug + Settings */}
        <div className="flex items-center gap-2 shrink-0">
          <span
            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
              snapshot.recordState === 'recording'
                ? 'bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400'
                : isConnected
                  ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400'
                  : 'bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400'
            }`}
          >
            <Video className={`w-4 h-4 ${snapshot.recordState === 'recording' ? 'animate-pulse' : ''}`} />
          </span>

          <div className="leading-tight">
            <div className="flex items-center gap-1.5 text-sm font-bold text-slate-900 dark:text-white" dir="ltr">
              <span>OBS Studio</span>
            </div>
            <div
              data-testid="start-obs-status"
              className={`text-[11px] font-medium ${
                snapshot.recordState === 'recording'
                  ? 'text-rose-600 dark:text-rose-400'
                  : snapshot.recordState === 'paused'
                    ? 'text-amber-600 dark:text-amber-400'
                    : isConnected
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              {statusText}
            </div>
          </div>

          <button
            type="button"
            data-testid="start-obs-plug-btn"
            onClick={() => (isConnected ? obs.disconnect() : obs.connect())}
            title={isConnected ? 'قطع اتصال از OBS Studio' : 'اتصال به OBS Studio (پورت ۴۴۵۵)'}
            aria-label={isConnected ? 'قطع اتصال از OBS Studio' : 'اتصال به OBS Studio'}
            className={`mr-1 w-9 h-9 rounded-xl border flex items-center justify-center transition-colors ${
              isConnected
                ? 'border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 hover:bg-rose-50 hover:text-rose-600 hover:border-rose-300'
                : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-sky-400 hover:text-sky-700'
            }`}
          >
            {isConnected ? <Unplug className="w-4 h-4" /> : <Plug className="w-4 h-4" />}
          </button>

          <button
            type="button"
            data-testid="start-obs-gear-btn"
            aria-expanded={showSettings}
            onClick={() => setShowSettings((v) => !v)}
            title="تنظیمات آدرس و رمز WebSocket"
            aria-label="تنظیمات اتصال OBS Studio"
            className={`w-9 h-9 rounded-xl border flex items-center justify-center transition-colors ${
              showSettings
                ? 'border-sky-300 dark:border-sky-700 bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300'
                : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
            }`}
          >
            {showSettings ? <X className="w-4 h-4" /> : <Settings className="w-4 h-4" />}
          </button>
        </div>

        {/* Recording Controls: Start / Pause / Stop */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            data-testid="start-obs-record-btn"
            onClick={obs.startOrResume}
            disabled={!isConnected || snapshot.recordState === 'recording'}
            title={!isConnected ? 'ابتدا با دکمه دوشاخه به OBS Studio متصل شوید' : snapshot.recordState === 'paused' ? 'ادامه ضبط' : 'شروع ضبط'}
            className="h-10 px-5 rounded-xl bg-rose-500 hover:bg-rose-600 disabled:bg-rose-300 dark:disabled:bg-rose-900/50 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors shadow-2xs whitespace-nowrap"
          >
            {snapshot.recordState === 'paused' ? <Play className="w-4 h-4" /> : <Video className="w-4 h-4" />}
            <span>{snapshot.recordState === 'paused' ? 'ادامه ضبط' : 'شروع ضبط'}</span>
          </button>

          <button
            type="button"
            data-testid="start-obs-pause-btn"
            onClick={obs.pause}
            disabled={!isConnected || snapshot.recordState !== 'recording'}
            title={!isConnected ? 'ابتدا به OBS Studio متصل شوید' : 'مکث ضبط'}
            aria-label="مکث ضبط OBS"
            className="h-10 px-3 rounded-xl bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 hover:bg-amber-500 hover:text-slate-950 disabled:opacity-40 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <Pause className="w-3.5 h-3.5" />
            <span>مکث</span>
          </button>

          <button
            type="button"
            data-testid="start-obs-stop-btn"
            onClick={obs.stop}
            disabled={!isConnected || snapshot.recordState === 'idle'}
            title={!isConnected ? 'ابتدا به OBS Studio متصل شوید' : 'توقف ضبط'}
            aria-label="توقف ضبط OBS"
            className="h-10 px-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:bg-slate-800 hover:text-white disabled:opacity-40 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <Square className="w-3 h-3 fill-current" />
            <span>توقف</span>
          </button>
        </div>

        {/* 3 Quick Slide / Scene Switcher Buttons */}
        <div className="flex items-center gap-1.5 flex-wrap sm:flex-nowrap" data-testid="start-obs-slide-presets">
          {SLIDE_PRESETS.map((preset) => {
            const target = isConnected ? resolveObsPresetScene(preset.id, snapshot.scenes) : null;
            const active = Boolean(target && target === snapshot.currentScene);
            return (
              <button
                key={preset.id}
                type="button"
                data-testid={`start-obs-preset-${preset.id}`}
                disabled={!isConnected || !target}
                onClick={() => obs.selectPreset(preset.id)}
                title={
                  !isConnected
                    ? 'ابتدا به OBS Studio متصل شوید'
                    : target
                      ? `تعویض صحنه به «${target}»`
                      : 'صحنه‌ای در OBS یافت نشد'
                }
                className={`h-10 px-3 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-sky-700 text-white shadow-xs'
                    : isConnected && target
                      ? 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 hover:bg-sky-50 dark:hover:bg-sky-950/50 border border-slate-200 dark:border-slate-700'
                      : 'bg-slate-50 dark:bg-slate-800/40 text-slate-400 dark:text-slate-500 border border-slate-100 dark:border-slate-800 cursor-not-allowed'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Error Notice */}
      {snapshot.errorMessage && (
        <div className="px-4 py-2 border-t border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 text-[11px] text-rose-700 dark:text-rose-300">
          {snapshot.errorMessage}
        </div>
      )}

      {/* Extra OBS Scenes when connected */}
      {isConnected && snapshot.scenes.length > 0 && (
        <div className="px-4 py-2.5 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-1.5 bg-slate-50/70 dark:bg-slate-950/40">
          <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 ml-1">
            صحنه‌های OBS:
          </span>
          {snapshot.scenes.map((scene) => {
            const active = scene === snapshot.currentScene;
            return (
              <button
                key={scene}
                type="button"
                onClick={() => obs.switchScene(scene)}
                className={`px-2.5 py-1 rounded-lg border text-[11px] font-medium transition-colors ${
                  active
                    ? 'bg-sky-700 border-sky-700 text-white'
                    : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700'
                }`}
              >
                {scene}
              </button>
            );
          })}
        </div>
      )}

      {/* Collapsible WebSocket Settings Drawer */}
      {showSettings && (
        <form
          onSubmit={handleSubmitSettings}
          data-testid="start-obs-settings-form"
          className="px-4 py-3 border-t border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/40 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5"
        >
          <input
            type="text"
            dir="ltr"
            value={obs.wsUrl}
            onChange={(e) => obs.setWsUrl(e.target.value)}
            placeholder="ws://127.0.0.1:4455"
            aria-label="آدرس WebSocket OBS"
            className="flex-1 h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-xs focus:outline-none focus:border-sky-600"
          />
          <input
            type="password"
            dir={obs.password ? 'ltr' : 'rtl'}
            value={obs.password}
            onChange={(e) => obs.setPassword(e.target.value)}
            placeholder="رمز عبور WebSocket (اختیاری)"
            aria-label="رمز عبور WebSocket OBS"
            className="flex-1 h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-xs focus:outline-none focus:border-sky-600"
          />
          <button
            type="submit"
            disabled={isConnecting}
            className="h-9 px-4 rounded-lg bg-sky-700 hover:bg-sky-800 disabled:opacity-60 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            {isConnecting ? 'در حال اتصال…' : 'ذخیره و اتصال'}
          </button>
        </form>
      )}
    </section>
  );
};
