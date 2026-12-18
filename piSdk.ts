import type { RuntimeEnv } from '../types/civic';
import { isPiBrowserUA } from './civicLogic';

export const PAYMENT_BACKEND_URL = 'https://dusengimana-github-io.onrender.com';
export const MAINNET_APP_URL = 'https://apppiciviclegacy0989.pinet.com';
export const TESTNET_APP_URL = 'https://dusengimana.github.io/?network=testnet';
export const PI_SANDBOX_URL = 'https://sandbox.minepi.com';
export const GITHUB_REPO_URL = 'https://github.com/DUSENGIMANA/dusengimana.github.io';
export const PI_SDK_URL = 'https://sdk.minepi.com/pi-sdk.js';

export interface PiAuthUser {
  uid: string;
  username: string;
}

export interface PiAuthResult {
  accessToken: string;
  user: PiAuthUser;
}

export interface PiPaymentCallbacks {
  onReadyForServerApproval: (paymentId: string) => Promise<void> | void;
  onReadyForServerCompletion: (paymentId: string, txid: string) => Promise<void> | void;
  onCancel: (paymentId?: string) => void;
  onError: (error: Error, payment?: unknown) => void;
}

export interface PiGlobal {
  init: (opts: { version: string; sandbox: boolean }) => void;
  authenticate: (
    scopes: string[],
    onIncompletePaymentFound: (payment: { identifier?: string }) => Promise<void> | void
  ) => Promise<PiAuthResult>;
  createPayment: (
    data: { amount: number; memo: string; metadata: Record<string, unknown> },
    callbacks: PiPaymentCallbacks
  ) => Promise<unknown>;
}

declare global {
  interface Window {
    Pi?: PiGlobal;
  }
}

let piInitDone = false;
let lastSandboxMode: boolean | null = null;
let sdkState: 'idle' | 'loading' | 'ready' | 'error' = 'idle';
let sdkPromise: Promise<boolean> | null = null;
let backendWakePromise: Promise<unknown> | null = null;

export function getSdkState() {
  return sdkState;
}

export function isPiInitDone() {
  return piInitDone;
}

export function netErr(e: unknown): string {
  const m = e instanceof Error ? e.message : String(e);
  return /failed to fetch|networkerror|load failed|aborted/i.test(m)
    ? `could not reach the server (it may still be waking up, CORS may not allow ${window.location.origin}, or the request was blocked)`
    : m;
}

export function withTimeout<T>(promise: Promise<T>, ms: number, msg: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout>;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(msg || 'Timed out')), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

export function ensurePiSdk(force = false): Promise<boolean> {
  if (window.Pi) {
    sdkState = 'ready';
    return Promise.resolve(true);
  }
  if (sdkPromise && !force) return sdkPromise;

  sdkState = 'loading';
  sdkPromise = new Promise((resolve) => {
    let done = false;
    let poll: ReturnType<typeof setInterval> | null = null;
    let timeout: ReturnType<typeof setTimeout> | null = null;

    const finish = (ok: boolean) => {
      if (done) return;
      done = true;
      if (poll) clearInterval(poll);
      if (timeout) clearTimeout(timeout);
      sdkState = ok ? 'ready' : 'error';
      if (!ok) sdkPromise = null;
      resolve(ok);
    };

    let tag = document.querySelector<HTMLScriptElement>(
      `script[data-pi-sdk], script[src="${PI_SDK_URL}"]`
    );
    if (force && tag && !window.Pi) {
      tag.remove();
      tag = null;
    }
    if (!tag) {
      tag = document.createElement('script');
      tag.src = PI_SDK_URL;
      tag.async = true;
      tag.setAttribute('data-pi-sdk', '1');
      tag.onerror = () => finish(false);
      document.head.appendChild(tag);
    } else {
      tag.addEventListener('error', () => finish(false));
    }

    poll = setInterval(() => {
      if (window.Pi) finish(true);
    }, 100);
    timeout = setTimeout(() => finish(Boolean(window.Pi)), force ? 10000 : 6000);
  });

  return sdkPromise;
}

export function initPiSdk(envOrMainnet: RuntimeEnv | boolean): boolean {
  const isLive =
    typeof envOrMainnet === 'boolean'
      ? envOrMainnet
      : envOrMainnet === 'MAINNET' || envOrMainnet === 'TESTNET';
  if (!window.Pi || !isLive) return piInitDone;
  const sandbox = envOrMainnet === 'TESTNET';
  if (piInitDone && lastSandboxMode === sandbox) return true;
  try {
    window.Pi.init({ version: '2.0', sandbox });
    piInitDone = true;
    lastSandboxMode = sandbox;
  } catch (e) {
    console.error('Pi.init error', e);
  }
  return piInitDone;
}

export function wakeBackend(force = false): Promise<unknown> {
  if (backendWakePromise && !force) return backendWakePromise;

  backendWakePromise = (async () => {
    let lastErr: Error | null = null;
    for (const path of ['/api/health', '/']) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 60000);
      try {
        const response = await fetch(PAYMENT_BACKEND_URL + path, {
          method: 'GET',
          mode: 'cors',
          cache: 'no-store',
          signal: controller.signal,
        });
        if (response.status < 500) {
          return await response.json().catch(() => ({}));
        }
        lastErr = new Error(`Payment server returned HTTP ${response.status}`);
      } catch (error) {
        lastErr =
          error instanceof Error && error.name === 'AbortError'
            ? new Error('Payment server did not respond within 60 seconds. Check the Render service.')
            : new Error(netErr(error));
      } finally {
        clearTimeout(timer);
      }
    }
    throw lastErr || new Error('Payment server unreachable.');
  })();

  backendWakePromise.catch(() => {
    backendWakePromise = null;
  });
  return backendWakePromise;
}

export async function verifyTokenOnce(
  token: string,
  timeoutMs: number,
  network: 'MAINNET' | 'TESTNET' = 'MAINNET'
) {
  const ctl = new AbortController();
  const tm = setTimeout(() => ctl.abort(), timeoutMs);
  try {
    const res = await fetch(`${PAYMENT_BACKEND_URL}/api/verify`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ network, sandbox: network === 'TESTNET' }),
      signal: ctl.signal,
    });
    const data = await res.json().catch(() => ({}));
    return { res, data };
  } finally {
    clearTimeout(tm);
  }
}

export async function verifyTokenWithRetries(
  token: string,
  network: 'MAINNET' | 'TESTNET' = 'MAINNET',
  onProgress?: (attempt: number) => void
) {
  let lastErr: Error | null = null;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const out = await verifyTokenOnce(token, 60000, network);
      if ([502, 503, 504].includes(out.res.status) && attempt < 3) {
        lastErr = new Error(`The payment server is waking up (HTTP ${out.res.status}).`);
        onProgress?.(attempt + 1);
        await new Promise((r) => setTimeout(r, 4000));
        continue;
      }
      return out;
    } catch (e) {
      lastErr =
        e instanceof Error && e.name === 'AbortError'
          ? new Error('The payment server did not answer within 60 seconds.')
          : e instanceof Error
          ? e
          : new Error(String(e));
      if (attempt < 3) {
        onProgress?.(attempt + 1);
        await new Promise((r) => setTimeout(r, 3000));
      }
    }
  }
  throw lastErr || new Error('The payment server is unreachable.');
}

export async function postPaymentApi(
  endpoint: '/api/payments/approve' | '/api/payments/complete' | '/api/payments/incomplete',
  token: string,
  payload: Record<string, unknown>,
  network: 'MAINNET' | 'TESTNET' = 'MAINNET'
) {
  const res = await fetch(`${PAYMENT_BACKEND_URL}${endpoint}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ ...payload, network, sandbox: network === 'TESTNET' }),
  });
  const data = await res.json().catch(() => ({}));
  return { res, data };
}

export function buildConnectionDiagnostics(
  err: unknown,
  scopesTried: string[],
  runtimeEnv: RuntimeEnv = 'MAINNET'
): string {
  let inFrame = false;
  try {
    inFrame = window.self !== window.top;
  } catch {
    inFrame = true;
  }
  let errDetail = '';
  try {
    errDetail = err ? JSON.stringify(err, Object.getOwnPropertyNames(err)) : '';
  } catch {
    errDetail = '';
  }
  const errMsg =
    err instanceof Error
      ? `${err.name}: ${err.message}`
      : err
      ? String(err)
      : 'none';

  return [
    `Page origin: ${window.location.origin}`,
    `Runtime mode: ${runtimeEnv}`,
    `Pi Browser user-agent: ${isPiBrowserUA(navigator.userAgent) ? 'yes' : 'no'}`,
    `window.Pi present: ${window.Pi ? 'yes' : 'no'}`,
    `Pi.init: ${
      piInitDone ? `done (version 2.0, sandbox: ${String(Boolean(lastSandboxMode))})` : 'not done'
    }`,
    `Opened inside a frame: ${inFrame ? 'yes' : 'no'}`,
    `Scopes tried: ${scopesTried.length ? scopesTried.join(' | ') : 'none'}`,
    `Payment server: ${PAYMENT_BACKEND_URL}`,
    `Error: ${errMsg}`,
    errDetail ? `Error detail: ${errDetail}` : '',
    `Time: ${new Date().toISOString()}`,
  ]
    .filter(Boolean)
    .join('\n');
}
