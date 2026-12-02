/**
 * Camera service — the only code on the site that touches getUserMedia.
 *
 * Guarantees:
 *  - Video only. The microphone is never requested.
 *  - Called only from an explicit user action (the "Take my photo" button).
 *  - At most one live stream at a time.
 *  - Every request has a ticket; if the visitor cancels/skips before the
 *    browser answers, the late stream is stopped immediately and ignored.
 *  - `stopCamera()` stops every track and is safe to call any time.
 */

export type CameraFailure =
  | 'denied'
  | 'no-device'
  | 'in-use'
  | 'insecure'
  | 'unsupported'
  | 'timeout'
  | 'unknown';

export type CameraResult =
  | { ok: true; stream: MediaStream; mirrored: boolean }
  | { ok: false; reason: CameraFailure | 'stale' };

let active: MediaStream | null = null;
let ticket = 0;

export function stopStream(s: MediaStream | null | undefined) {
  if (!s) return;
  for (const t of s.getTracks()) {
    try {
      t.stop();
    } catch {
      /* already stopped */
    }
  }
}

/** Stops the current stream and invalidates any pending request. */
export function stopCamera() {
  ticket++;
  stopStream(active);
  active = null;
}

export function hasActiveStream() {
  return !!active && active.getTracks().some((t) => t.readyState === 'live');
}

export function mapCameraError(err: unknown): CameraFailure {
  const name = (err as { name?: string })?.name ?? '';
  switch (name) {
    case 'NotAllowedError':
    case 'PermissionDeniedError':
      return 'denied';
    case 'SecurityError':
      return 'insecure';
    case 'NotFoundError':
    case 'DevicesNotFoundError':
    case 'OverconstrainedError':
    case 'ConstraintNotSatisfiedError':
      return 'no-device';
    case 'NotReadableError':
    case 'TrackStartError':
    case 'AbortError':
      return 'in-use';
    case 'TypeError':
      return 'unsupported';
    default:
      return 'unknown';
  }
}

interface Env {
  isSecureContext: boolean;
  mediaDevices?: Pick<MediaDevices, 'getUserMedia'>;
}

function defaultEnv(): Env {
  return {
    isSecureContext: typeof window !== 'undefined' ? window.isSecureContext : false,
    mediaDevices: typeof navigator !== 'undefined' ? navigator.mediaDevices : undefined,
  };
}

export async function requestCamera(env: Env = defaultEnv()): Promise<CameraResult> {
  stopCamera();
  const my = ++ticket;
  if (!env.isSecureContext) return { ok: false, reason: 'insecure' };
  if (!env.mediaDevices || typeof env.mediaDevices.getUserMedia !== 'function') {
    return { ok: false, reason: 'unsupported' };
  }
  try {
    const stream = await env.mediaDevices.getUserMedia({
      audio: false,
      video: {
        facingMode: { ideal: 'user' },
        width: { ideal: 1280 },
        height: { ideal: 960 },
      },
    });
    if (my !== ticket) {
      // The visitor cancelled or skipped while the prompt was open.
      stopStream(stream);
      return { ok: false, reason: 'stale' };
    }
    active = stream;
    const settings = stream.getVideoTracks()[0]?.getSettings?.() ?? {};
    const mirrored = settings.facingMode !== 'environment';
    return { ok: true, stream, mirrored };
  } catch (err) {
    if (my !== ticket) return { ok: false, reason: 'stale' };
    return { ok: false, reason: mapCameraError(err) };
  }
}

export const cameraMessages: Record<CameraFailure, string> = {
  denied: 'No problem — camera access was turned off, so we’ll use our booth photo instead.',
  'no-device': 'We couldn’t find a camera on this device, so we’ll use our booth photo instead.',
  'in-use': 'Your camera seems to be busy in another app, so we’ll use our booth photo instead.',
  insecure: 'Camera access needs a secure (https) connection, so we’ll use our booth photo instead.',
  unsupported: 'This browser can’t share a camera here, so we’ll use our booth photo instead.',
  timeout: 'Your camera didn’t send a picture in time, so we’ll use our booth photo instead.',
  unknown: 'The camera couldn’t start, so we’ll use our booth photo instead.',
};
