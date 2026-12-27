import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Circle,
  Pause,
  Play,
  Plug,
  Settings,
  Square,
  Unplug,
  Video,
  X,
} from 'lucide-react';
import {
  ObsWebSocketClient,
  resolveObsPresetScene,
  type ObsSlidePreset,
  type ObsStatusSnapshot,
} from '../lib/obsWebSocket';
import { toPersianDigits } from '../lib/sypadCore';

interface ObsTopControlBarProps {
  currentPage: number;
  totalPages: number;
  onPrevPage: () => void;
  onNextPage: () => void;
  settingsOpen: boolean;
  onToggleSettings: (open: boolean) => void;
}

const INITIAL_STATE: ObsStatusSnapshot = {
  status: 'disconnected',
  recordState: 'idle',
  scenes: [],
  currentScene: '',
  errorMessage: null,
};

const SLIDE_PRESETS: { id: ObsSlidePreset; label: string }[] = [
  { id: 'first', label: 'اسلاید اول' },
  { id: 'teach', label: 'تدریس' },
  { id: 'last', label: 'اسلاید آخر' },
];

/**
 * Compact OBS Studio (28+) WebSocket v5 remote control strip placed in the top header.
 * Includes direct recording controls and quick slide/scene presets (اسلاید اول، تدریس، اسلاید آخر)
 * matching the teacher's OBS Studio workflow, with all WebSocket state isolated from CanvasStage.
 */
export const ObsTopControlBar: React.FC<ObsTopControlBarProps> = ({
  currentPage,
  totalPages,
  onPrevPage,
  onNextPage,
  settingsOpen,
  onToggleSettings,
}) => {
  const [wsUrl, setWsUrl] = useState<string>(() => {
    try {
      return localStorage.getItem('sypad_obs_url_v1') || 'ws://127.0.0.1:4455';
    } catch {
      return 'ws://127.0.0.1:4455';
    }
  });
  const [password, setPassword] = useState<string>('');
  const [showConnConfig, setShowConnConfig] = useState<boolean>(false);
  const [snapshot, setSnapshot] = useState<ObsStatusSnapshot>(INITIAL_STATE);
  const clientRef = useRef<ObsWebSocketClient | null>(null);
  const wrapRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    clientRef.current = new ObsWebSocketClient((patch) => {
      setSnapshot((prev) => ({
        ...prev,
        ...patch,
      }));
    });
    return () => {
      clientRef.current?.disconnect(false);
    };
  }, []);

  useEffect(() => {
    if (!settingsOpen) return;
    const onOutside = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest('[data-testid="obs-panel-toggle"]')) return;
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        onToggleSettings(false);
      }
    };
    window.addEventListener('mousedown', onOutside);
    return () => window.removeEventListener('mousedown', onOutside);
  }, [settingsOpen, onToggleSettings]);

  const isConnected = snapshot.status === 'connected';
  const isConnecting = snapshot.status === 'connecting';

  const handleConnect = (e?: React.FormEvent) => {
    e?.preventDefault();
    try {
      localStorage.setItem('sypad_obs_url_v1', wsUrl.trim() || 'ws://127.0.0.1:4455');
    } catch {
      // Ignore storage failures
    }
    clientRef.current?.connect(wsUrl, password);
  };

  const handleDisconnect = () => {
    clientRef.current?.disconnect(true);
  };

  const handleStartOrResume = () => {
    if (snapshot.recordState === 'paused') {
      clientRef.current?.sendRequest('ResumeRecord');
    } else {
      clientRef.current?.sendRequest('StartRecord');
    }
  };

  const handlePause = () => {
    clientRef.current?.sendRequest('PauseRecord');
  };

  const handleStop = () => {
    clientRef.current?.sendRequest('StopRecord');
  };

  const handleSwitchScene = (sceneName: string) => {
    clientRef.current?.sendRequest('SetCurrentProgramScene', { sceneName });
  };

  const handleSelectPreset = (preset: ObsSlidePreset) => {
    const target = resolveObsPresetScene(preset, snapshot.scenes);
    if (target) handleSwitchScene(target);
  };

  const statusText =
    snapshot.recordState === 'recording'
      ? 'در حال ضبط'
      : snapshot.recordState === 'paused'
        ? 'مکث'
        : isConnecting
          ? 'در حال اتصال…'
          : isConnected
            ? 'متصل'
            : 'قطع';

  return (
    <div
      ref={wrapRef}
      data-testid="obs-top-bar"
      className="relative flex items-center gap-1.5 px-2 py-1 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/90 dark:bg-slate-800/70 shrink-0"
    >
      {/* OBS Status & Remote Popover Trigger */}
      <button
        type="button"
        data-testid="obs-top-connect-btn"
        aria-expanded={settingsOpen}
        onClick={() => onToggleSettings(!settingsOpen)}
        title="باز کردن کنترل OBS Studio (پورت ۴۴۵۵)"
        className={`h-7 px-2 rounded-lg flex items-center gap-1.5 text-[11px] font-semibold whitespace-nowrap transition-colors ${
          snapshot.recordState === 'recording'
            ? 'bg-rose-600 text-white'
            : isConnected
              ? 'bg-emerald-600 text-white'
              : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
        }`}
      >
        <Video
          className={`w-3.5 h-3.5 shrink-0 ${
            snapshot.recordState === 'recording'
              ? 'animate-pulse'
              : isConnected
                ? 'text-white'
                : 'text-sky-600 dark:text-sky-400'
          }`}
        />
        <span dir="ltr">OBS</span>
        <span className="hidden xl:inline text-[10px] font-medium opacity-85">{statusText}</span>
      </button>

      {/* Recording Transport Buttons */}
      <div className="flex items-center gap-0.5 shrink-0">
        <button
          type="button"
          data-testid="obs-record-start"
          onClick={handleStartOrResume}
          disabled={!isConnected || snapshot.recordState === 'recording'}
          title={!isConnected ? 'ابتدا به OBS Studio متصل شوید' : snapshot.recordState === 'paused' ? 'ادامه ضبط' : 'شروع ضبط'}
          aria-label={snapshot.recordState === 'paused' ? 'ادامه ضبط OBS' : 'شروع ضبط OBS'}
          className="h-7 px-1.5 rounded-md flex items-center gap-1 text-[11px] font-semibold bg-rose-600/12 text-rose-700 dark:text-rose-300 hover:bg-rose-600 hover:text-white disabled:opacity-35 transition-colors"
        >
          {snapshot.recordState === 'paused' ? (
            <Play className="w-3 h-3" />
          ) : (
            <Circle className="w-2.5 h-2.5 fill-current" />
          )}
          <span className="hidden lg:inline">{snapshot.recordState === 'paused' ? 'ادامه' : 'شروع'}</span>
        </button>
        <button
          type="button"
          data-testid="obs-record-pause"
          onClick={handlePause}
          disabled={!isConnected || snapshot.recordState !== 'recording'}
          title={!isConnected ? 'ابتدا به OBS Studio متصل شوید' : 'مکث ضبط'}
          aria-label="مکث ضبط OBS"
          className="h-7 px-1.5 rounded-md flex items-center gap-1 text-[11px] font-semibold bg-amber-500/15 text-amber-800 dark:text-amber-300 hover:bg-amber-500 hover:text-slate-950 disabled:opacity-35 transition-colors"
        >
          <Pause className="w-3 h-3" />
          <span className="hidden lg:inline">مکث</span>
        </button>
        <button
          type="button"
          data-testid="obs-record-stop"
          onClick={handleStop}
          disabled={!isConnected || snapshot.recordState === 'idle'}
          title={!isConnected ? 'ابتدا به OBS Studio متصل شوید' : 'توقف ضبط'}
          aria-label="توقف ضبط OBS"
          className="h-7 px-1.5 rounded-md flex items-center gap-1 text-[11px] font-semibold bg-slate-200/80 dark:bg-slate-700/80 text-slate-800 dark:text-slate-200 hover:bg-slate-800 hover:text-white disabled:opacity-35 transition-colors"
        >
          <Square className="w-2.5 h-2.5 fill-current" />
          <span className="hidden lg:inline">توقف</span>
        </button>
      </div>

      {/* Quick Scene / Slide Preset Strip (visible inline on wide screens too) */}
      <div className="hidden 2xl:flex items-center gap-0.5 shrink-0 pr-1 border-r border-slate-200 dark:border-slate-700">
        {SLIDE_PRESETS.map((preset) => {
          const target = isConnected ? resolveObsPresetScene(preset.id, snapshot.scenes) : null;
          const active = Boolean(target && target === snapshot.currentScene);
          return (
            <button
              key={preset.id}
              type="button"
              data-testid={`obs-top-preset-${preset.id}`}
              disabled={!isConnected || !target}
              onClick={() => handleSelectPreset(preset.id)}
              title={!isConnected ? 'پس از اتصال به OBS صحنه را تعویض می‌کند' : `تعویض صحنه به ${target}`}
              className={`h-7 px-2 rounded-md text-[10px] font-semibold whitespace-nowrap transition-colors disabled:opacity-40 ${
                active
                  ? 'bg-sky-700 text-white'
                  : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
              }`}
            >
              {preset.label}
            </button>
          );
        })}
      </div>

      <div className="w-px h-4 bg-slate-200 dark:bg-slate-700 shrink-0 hidden sm:block" />

      {/* Page Switcher */}
      <div className="hidden sm:flex items-center gap-0.5 shrink-0">
        <button
          type="button"
          data-testid="obs-prev-slide"
          onClick={onPrevPage}
          disabled={currentPage === 0}
          aria-label="صفحه قبلی"
          title="صفحه قبلی"
          className="h-7 w-6 rounded-md flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-700 disabled:opacity-35"
        >
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
        <span className="text-[11px] font-semibold tabular-nums text-slate-700 dark:text-slate-200 px-1 whitespace-nowrap">
          {toPersianDigits(currentPage + 1)}/{toPersianDigits(totalPages)}
        </span>
        <button
          type="button"
          data-testid="obs-next-slide"
          onClick={onNextPage}
          disabled={currentPage >= totalPages - 1}
          aria-label="صفحه بعدی"
          title="صفحه بعدی"
          className="h-7 w-6 rounded-md flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-700 disabled:opacity-35"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* OBS Studio Remote Card Popover (matches user's preferred layout: header + Start Record + plug + اسلاید اول / تدریس / اسلاید آخر) */}
      {settingsOpen && (
        <div
          data-testid="obs-control-panel"
          className="absolute top-full mt-2 left-1/2 -translate-x-1/2 z-50 w-[340px] max-w-[92vw] rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden text-right text-slate-900 dark:text-slate-100"
        >
          {/* Card Header */}
          <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Video
                className={`w-4 h-4 shrink-0 ${
                  snapshot.recordState === 'recording'
                    ? 'text-rose-600 animate-pulse'
                    : isConnected
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-blue-600 dark:text-blue-400'
                }`}
              />
              <span className="text-sm font-bold tracking-tight" dir="ltr">
                OBS Studio
              </span>
              <span className="text-slate-300 dark:text-slate-600">•</span>
              <span
                data-testid="obs-status-label"
                className={`text-xs font-medium truncate ${
                  snapshot.recordState === 'recording'
                    ? 'text-rose-600 dark:text-rose-400'
                    : isConnected
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {statusText}
              </span>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                data-testid="obs-gear-btn"
                onClick={() => setShowConnConfig((v) => !v)}
                aria-label="تنظیمات اتصال OBS"
                title="تنظیمات آدرس و رمز WebSocket"
                className={`p-1.5 rounded-lg transition-colors ${
                  showConnConfig
                    ? 'bg-sky-100 dark:bg-sky-900/50 text-sky-700 dark:text-sky-300'
                    : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Settings className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onToggleSettings(false)}
                aria-label="بستن پنل OBS"
                className="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="p-4 space-y-3">
            {/* Primary Row: Record Button + Connect/Disconnect Plug Button */}
            <div className="flex items-center gap-2.5">
              {snapshot.recordState === 'idle' ? (
                <button
                  type="button"
                  data-testid="obs-card-record-btn"
                  onClick={handleStartOrResume}
                  disabled={!isConnected}
                  className="flex-1 h-12 rounded-2xl bg-rose-500 hover:bg-rose-600 disabled:bg-rose-300 dark:disabled:bg-rose-900/50 text-white text-sm font-bold flex items-center justify-center gap-2 transition-colors shadow-xs"
                >
                  <Video className="w-4 h-4" />
                  <span>شروع ضبط</span>
                </button>
              ) : (
                <div className="flex-1 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={snapshot.recordState === 'paused' ? handleStartOrResume : handlePause}
                    className={`h-12 rounded-2xl text-sm font-bold flex items-center justify-center gap-1.5 transition-colors ${
                      snapshot.recordState === 'paused'
                        ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                        : 'bg-amber-500 hover:bg-amber-600 text-slate-950'
                    }`}
                  >
                    {snapshot.recordState === 'paused' ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
                    <span>{snapshot.recordState === 'paused' ? 'ادامه' : 'مکث'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleStop}
                    className="h-12 rounded-2xl bg-slate-800 dark:bg-slate-700 hover:bg-slate-900 text-white text-sm font-bold flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <Square className="w-3.5 h-3.5 fill-current" />
                    <span>توقف</span>
                  </button>
                </div>
              )}

              <button
                type="button"
                data-testid="obs-plug-btn"
                onClick={() => (isConnected ? handleDisconnect() : handleConnect())}
                title={isConnected ? 'قطع اتصال از OBS' : 'اتصال به OBS Studio (پورت ۴۴۵۵)'}
                aria-label={isConnected ? 'قطع اتصال از OBS' : 'اتصال به OBS'}
                className={`w-12 h-12 rounded-2xl border flex items-center justify-center shrink-0 transition-colors ${
                  isConnected
                    ? 'border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 hover:bg-rose-50 hover:text-rose-600 hover:border-rose-300'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-sky-400 hover:text-sky-700'
                }`}
              >
                {isConnected ? <Unplug className="w-5 h-5" /> : <Plug className="w-5 h-5" />}
              </button>
            </div>

            {/* 3 Quick Slide / Scene Switcher Buttons (matches user's screenshot!) */}
            <div className="grid grid-cols-3 gap-2" data-testid="obs-slide-presets">
              {SLIDE_PRESETS.map((preset) => {
                const target = isConnected ? resolveObsPresetScene(preset.id, snapshot.scenes) : null;
                const active = Boolean(target && target === snapshot.currentScene);
                return (
                  <button
                    key={preset.id}
                    type="button"
                    data-testid={`obs-preset-${preset.id}`}
                    disabled={!isConnected || !target}
                    onClick={() => handleSelectPreset(preset.id)}
                    title={
                      !isConnected
                        ? 'ابتدا با دکمه دوشاخه به OBS Studio متصل شوید'
                        : target
                          ? `تعویض صحنه به «${target}»`
                          : 'صحنه‌ای در OBS یافت نشد'
                    }
                    className={`h-10 px-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-sky-700 text-white shadow-xs'
                        : isConnected && target
                          ? 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 hover:bg-sky-50 dark:hover:bg-sky-950/50 border border-slate-200 dark:border-slate-700'
                          : 'bg-slate-50 dark:bg-slate-800/40 text-slate-400 dark:text-slate-500 border border-slate-100 dark:border-slate-800/80 cursor-not-allowed'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>

            {snapshot.errorMessage && (
              <div className="p-2 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-[11px] text-rose-700 dark:text-rose-300 leading-relaxed">
                {snapshot.errorMessage}
              </div>
            )}

            {/* Extra OBS Scenes when connected and > 3 scenes exist */}
            {isConnected && snapshot.scenes.length > 0 && (
              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-1.5">
                <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  صحنه‌های موجود در OBS
                </div>
                <div className="flex flex-wrap gap-1.5 max-h-24 overflow-auto ui-scroll">
                  {snapshot.scenes.map((scene) => {
                    const active = scene === snapshot.currentScene;
                    return (
                      <button
                        key={scene}
                        type="button"
                        onClick={() => handleSwitchScene(scene)}
                        className={`px-2.5 py-1 rounded-lg border text-[11px] font-medium transition-colors ${
                          active
                            ? 'bg-sky-700 border-sky-700 text-white'
                            : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700'
                        }`}
                      >
                        {scene}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Collapsible WebSocket Settings (toggled by gear icon) */}
            {showConnConfig && (
              <form
                onSubmit={handleConnect}
                data-testid="obs-settings-form"
                className="pt-2.5 border-t border-slate-100 dark:border-slate-800 space-y-2"
              >
                <div className="text-[10px] leading-relaxed text-slate-500 dark:text-slate-400">
                  در OBS نسخه ۲۸ به بالا مسیر{' '}
                  <strong dir="ltr" className="text-slate-700 dark:text-slate-200">
                    Tools → WebSocket Server Settings
                  </strong>{' '}
                  را فعال کنید (پورت ۴۴۵۵).
                </div>
                <input
                  type="text"
                  dir="ltr"
                  value={wsUrl}
                  onChange={(e) => setWsUrl(e.target.value)}
                  placeholder="ws://127.0.0.1:4455"
                  aria-label="آدرس WebSocket OBS"
                  className="w-full h-8 px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-xs focus:outline-none focus:border-sky-600"
                />
                <input
                  type="password"
                  dir="ltr"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="رمز عبور WebSocket (اختیاری)"
                  aria-label="رمز عبور WebSocket OBS"
                  className="w-full h-8 px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-xs focus:outline-none focus:border-sky-600"
                />
                <button
                  type="submit"
                  disabled={isConnecting}
                  className="w-full h-8 rounded-lg bg-sky-700 hover:bg-sky-800 disabled:opacity-60 text-white text-xs font-semibold transition-colors"
                >
                  {isConnecting ? 'در حال اتصال…' : 'ذخیره و اتصال'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
