import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ObsWebSocketClient,
  resolveObsPresetScene,
  type ObsSlidePreset,
  type ObsStatusSnapshot,
} from '../lib/obsWebSocket';

const INITIAL_STATE: ObsStatusSnapshot = {
  status: 'disconnected',
  recordState: 'idle',
  scenes: [],
  currentScene: '',
  errorMessage: null,
};

const OBS_URL_STORAGE_KEY = 'sypad_obs_url_v1';

export interface ObsStudioController {
  wsUrl: string;
  setWsUrl: (url: string) => void;
  password: string;
  setPassword: (pw: string) => void;
  snapshot: ObsStatusSnapshot;
  isConnected: boolean;
  isConnecting: boolean;
  statusText: string;
  connect: () => void;
  disconnect: () => void;
  startOrResume: () => void;
  pause: () => void;
  stop: () => void;
  switchScene: (sceneName: string) => void;
  selectPreset: (preset: ObsSlidePreset) => void;
}

/**
 * Shared OBS Studio (28+) WebSocket v5 controller kept at App level so a connection
 * started on the Start Screen remains live when opening PDFs or blank sheets.
 */
export function useObsStudio(): ObsStudioController {
  const [wsUrl, setWsUrl] = useState<string>(() => {
    try {
      return localStorage.getItem(OBS_URL_STORAGE_KEY) || 'ws://127.0.0.1:4455';
    } catch {
      return 'ws://127.0.0.1:4455';
    }
  });
  const [password, setPassword] = useState<string>('');
  const [snapshot, setSnapshot] = useState<ObsStatusSnapshot>(INITIAL_STATE);
  const clientRef = useRef<ObsWebSocketClient | null>(null);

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

  const isConnected = snapshot.status === 'connected';
  const isConnecting = snapshot.status === 'connecting';

  const connect = useCallback(() => {
    const targetUrl = wsUrl.trim() || 'ws://127.0.0.1:4455';
    try {
      localStorage.setItem(OBS_URL_STORAGE_KEY, targetUrl);
    } catch {
      // Ignore storage failures
    }
    clientRef.current?.connect(targetUrl, password);
  }, [wsUrl, password]);

  const disconnect = useCallback(() => {
    clientRef.current?.disconnect(true);
  }, []);

  const startOrResume = useCallback(() => {
    if (snapshot.recordState === 'paused') {
      clientRef.current?.sendRequest('ResumeRecord');
    } else {
      clientRef.current?.sendRequest('StartRecord');
    }
  }, [snapshot.recordState]);

  const pause = useCallback(() => {
    clientRef.current?.sendRequest('PauseRecord');
  }, []);

  const stop = useCallback(() => {
    clientRef.current?.sendRequest('StopRecord');
  }, []);

  const switchScene = useCallback((sceneName: string) => {
    clientRef.current?.sendRequest('SetCurrentProgramScene', { sceneName });
  }, []);

  const selectPreset = useCallback(
    (preset: ObsSlidePreset) => {
      const target = resolveObsPresetScene(preset, snapshot.scenes);
      if (target) {
        clientRef.current?.sendRequest('SetCurrentProgramScene', { sceneName: target });
      }
    },
    [snapshot.scenes]
  );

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

  return {
    wsUrl,
    setWsUrl,
    password,
    setPassword,
    snapshot,
    isConnected,
    isConnecting,
    statusText,
    connect,
    disconnect,
    startOrResume,
    pause,
    stop,
    switchScene,
    selectPreset,
  };
}
