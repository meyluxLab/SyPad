/**
 * Lightweight, zero-dependency OBS Studio WebSocket v5 (port 4455) helpers & client.
 * Compatible with OBS Studio 28+ built-in WebSocket Server.
 */

export type ObsConnectionStatus = 'disconnected' | 'connecting' | 'connected' | 'error';

export type ObsRecordState = 'idle' | 'recording' | 'paused';

export interface ObsStatusSnapshot {
  status: ObsConnectionStatus;
  recordState: ObsRecordState;
  scenes: string[];
  currentScene: string;
  errorMessage: string | null;
}

export interface ObsHelloData {
  obsWebSocketVersion?: string;
  rpcVersion?: number;
  authentication?: {
    challenge: string;
    salt: string;
  };
}

export function normalizeObsWsUrl(input: string): string {
  const trimmed = input.trim();
  if (!trimmed) return 'ws://127.0.0.1:4455';
  if (/^wss?:\/\//i.test(trimmed)) return trimmed;
  return `ws://${trimmed}`;
}

export function buildObsIdentifyPayload(rpcVersion = 1, authString?: string) {
  const d: Record<string, unknown> = {
    rpcVersion,
    // Subscribe to Scenes (4) + Outputs (64) events
    eventSubscriptions: 4 | 64,
  };
  if (authString) d.authentication = authString;
  return { op: 1, d };
}

export function buildObsRequestPayload(
  requestType: string,
  requestId: string,
  requestData?: Record<string, unknown>,
) {
  const d: Record<string, unknown> = { requestType, requestId };
  if (requestData) d.requestData = requestData;
  return { op: 6, d };
}

export function parseObsRecordState(outputActive?: boolean, outputPaused?: boolean): ObsRecordState {
  if (!outputActive) return 'idle';
  return outputPaused ? 'paused' : 'recording';
}

export type ObsSlidePreset = 'first' | 'teach' | 'last';

/**
 * Resolves a quick scene preset button ('اسلاید اول', 'تدریس', 'اسلاید آخر')
 * to the closest matching scene name from OBS Studio's scene list.
 */
export function resolveObsPresetScene(preset: ObsSlidePreset, scenes: string[]): string | null {
  if (scenes.length === 0) return null;
  const patterns: Record<ObsSlidePreset, RegExp[]> = {
    first: [/اسلاید\s*اول/, /شروع/, /مقدمه/, /intro/i, /start/i, /first/i, /cover/i],
    teach: [/تدریس/, /آموزش/, /اصلی/, /صفحه/, /teach/i, /main/i, /lesson/i, /sypad/i],
    last: [/اسلاید\s*آخر/, /پایان/, /خاتمه/, /outro/i, /end/i, /last/i, /bye/i],
  };
  for (const re of patterns[preset]) {
    const found = scenes.find((name) => re.test(name));
    if (found) return found;
  }
  if (preset === 'first') return scenes[0];
  if (preset === 'last') return scenes[scenes.length - 1];
  return scenes[Math.floor(scenes.length / 2)];
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  if (typeof btoa === 'function') {
    return btoa(binary);
  }
  return Buffer.from(bytes).toString('base64');
}

async function sha256Base64(text: string): Promise<string> {
  const data = new TextEncoder().encode(text);
  const digest = await globalThis.crypto.subtle.digest('SHA-256', data);
  return bytesToBase64(new Uint8Array(digest));
}

export async function computeObsAuthString(
  password: string,
  salt: string,
  challenge: string,
): Promise<string> {
  const secret = await sha256Base64(password + salt);
  return sha256Base64(secret + challenge);
}

export class ObsWebSocketClient {
  private ws: WebSocket | null = null;
  private reqCounter = 0;
  private lastStatus: ObsConnectionStatus = 'disconnected';
  private onUpdate: (patch: Partial<ObsStatusSnapshot>) => void;

  constructor(onUpdate: (patch: Partial<ObsStatusSnapshot>) => void) {
    this.onUpdate = onUpdate;
  }

  private emit(patch: Partial<ObsStatusSnapshot>): void {
    if (patch.status) this.lastStatus = patch.status;
    this.onUpdate(patch);
  }

  connect(rawUrl: string, password = ''): void {
    this.disconnect(false);
    const url = normalizeObsWsUrl(rawUrl);
    this.emit({ status: 'connecting', errorMessage: null });

    let socket: WebSocket;
    try {
      socket = new WebSocket(url);
    } catch {
      this.emit({
        status: 'error',
        errorMessage: 'آدرس WebSocket معتبر نیست. مثال: ws://127.0.0.1:4455',
      });
      return;
    }

    this.ws = socket;

    socket.onmessage = (event) => {
      void this.handleMessage(String(event.data), password);
    };

    socket.onerror = () => {
      this.emit({
        status: 'error',
        errorMessage: 'اتصال به OBS برقرار نشد. از فعال بودن WebSocket روی پورت ۴۴۵۵ مطمئن شوید.',
      });
    };

    socket.onclose = (ev) => {
      if (this.ws !== socket) return;
      this.ws = null;
      if (ev.code === 4009) {
        this.emit({ status: 'error', errorMessage: 'رمز عبور WebSocket OBS نادرست است.' });
      } else if (this.lastStatus !== 'error') {
        this.emit({ status: 'disconnected' });
      }
    };
  }

  disconnect(notify = true): void {
    if (this.ws) {
      const old = this.ws;
      this.ws = null;
      try {
        old.close();
      } catch {
        // Ignore close errors
      }
    }
    if (notify) {
      this.emit({
        status: 'disconnected',
        recordState: 'idle',
        scenes: [],
        currentScene: '',
        errorMessage: null,
      });
    }
  }

  sendRequest(requestType: string, requestData?: Record<string, unknown>): void {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    const id = `sypad-${++this.reqCounter}`;
    this.ws.send(JSON.stringify(buildObsRequestPayload(requestType, id, requestData)));
  }

  private async handleMessage(raw: string, password: string): Promise<void> {
    let msg: { op?: number; d?: Record<string, unknown> };
    try {
      msg = JSON.parse(raw);
    } catch {
      return;
    }

    if (msg.op === 0 && msg.d) {
      const hello = msg.d as unknown as ObsHelloData;
      let authString: string | undefined;
      if (hello.authentication) {
        if (!password) {
          this.emit({
            status: 'error',
            errorMessage: 'OBS نیاز به رمز عبور WebSocket دارد.',
          });
          this.disconnect(false);
          return;
        }
        authString = await computeObsAuthString(
          password,
          hello.authentication.salt,
          hello.authentication.challenge,
        );
      }
      this.ws?.send(JSON.stringify(buildObsIdentifyPayload(hello.rpcVersion ?? 1, authString)));
      return;
    }

    if (msg.op === 2) {
      this.emit({ status: 'connected', errorMessage: null });
      this.sendRequest('GetSceneList');
      this.sendRequest('GetRecordStatus');
      return;
    }

    if (msg.op === 5 && msg.d) {
      const eventType = String(msg.d.eventType ?? '');
      const eventData = (msg.d.eventData ?? {}) as Record<string, unknown>;
      if (eventType === 'CurrentProgramSceneChanged' && typeof eventData.sceneName === 'string') {
        this.onUpdate({ currentScene: eventData.sceneName });
      } else if (eventType === 'RecordStateChanged') {
        const active = Boolean(eventData.outputActive);
        const stateStr = String(eventData.outputState ?? '');
        const paused = stateStr.includes('PAUSED');
        this.onUpdate({ recordState: parseObsRecordState(active, paused) });
      } else if (eventType === 'SceneListChanged') {
        this.sendRequest('GetSceneList');
      }
      return;
    }

    if (msg.op === 7 && msg.d) {
      const requestType = String(msg.d.requestType ?? '');
      const status = msg.d.requestStatus as { result?: boolean } | undefined;
      const responseData = (msg.d.responseData ?? {}) as Record<string, unknown>;
      if (!status?.result) return;

      if (requestType === 'GetSceneList') {
        const rawScenes = Array.isArray(responseData.scenes) ? responseData.scenes : [];
        const names = rawScenes
          .map((s) => (s && typeof s === 'object' ? String((s as { sceneName?: string }).sceneName ?? '') : ''))
          .filter(Boolean)
          .reverse();
        const current =
          typeof responseData.currentProgramSceneName === 'string'
            ? responseData.currentProgramSceneName
            : '';
        this.onUpdate({ scenes: names, currentScene: current });
      } else if (requestType === 'GetRecordStatus') {
        this.onUpdate({
          recordState: parseObsRecordState(
            Boolean(responseData.outputActive),
            Boolean(responseData.outputPaused),
          ),
        });
      }
    }
  }
}
