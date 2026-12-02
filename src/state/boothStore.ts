import { create } from 'zustand';
import { requestCamera, stopCamera, type CameraFailure } from '../lib/camera';
import { useIntro } from './introStore';
import { usePhotoStore } from './photoStore';
import { fileToSource } from '../lib/photoCanvas';

interface BoothStore {
  stream: MediaStream | null;
  mirrored: boolean;
  failure: CameraFailure | null;
  set: (p: Partial<Omit<BoothStore, 'set'>>) => void;
}

export const useBooth = create<BoothStore>((set) => ({
  stream: null,
  mirrored: true,
  failure: null,
  set: (p) => set(p),
}));

export function releaseCamera() {
  stopCamera();
  useBooth.getState().set({ stream: null });
}

/** Must be called from a click/keypress handler (explicit user action). */
export async function beginCamera(event: 'TAKE_PHOTO' | 'RETAKE') {
  const intro = useIntro.getState();
  if (!intro.send({ type: event })) return;
  useBooth.getState().set({ failure: null, stream: null });
  const res = await requestCamera();
  if (!res.ok) {
    if (res.reason === 'stale') return;
    cameraFailed(res.reason);
    return;
  }
  // The visitor may have cancelled or skipped while the prompt was open.
  if (useIntro.getState().state !== 'awaitingPermission') {
    releaseCamera();
    return;
  }
  useBooth.getState().set({ stream: res.stream, mirrored: res.mirrored });
  useIntro.getState().send({ type: 'GRANTED' });
}

/** Any camera problem → straight on with the booth photo (never stuck). */
export function cameraFailed(reason: CameraFailure) {
  releaseCamera();
  useBooth.getState().set({ failure: reason });
  useIntro.getState().send({ type: 'CAMERA_FAILED' });
  continueWithoutCamera();
}

export function continueWithoutCamera() {
  releaseCamera();
  const { send, mode } = useIntro.getState();
  if (mode === 'retake') {
    send({ type: 'CLOSE' });
    return;
  }
  if (!send({ type: 'USE_BRAND' })) return;
  // In the opening, the camera-free path goes straight into the cinematic.
  if (mode === 'intro') send({ type: 'START' });
}

export async function applyPickedFile(file: File): Promise<boolean> {
  try {
    const src = await fileToSource(file);
    releaseCamera();
    await usePhotoStore.getState().setPhoto(src, 'upload');
    const { state, send } = useIntro.getState();
    if (state === 'complete' || state === 'skipped') return true;
    send({ type: 'UPLOADED' });
    return true;
  } catch {
    return false;
  }
}
