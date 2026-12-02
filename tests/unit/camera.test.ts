import { describe, expect, it, vi } from 'vitest';
import { mapCameraError, requestCamera, stopCamera } from '../../src/lib/camera';

function fakeStream() {
  const track = { stop: vi.fn(), readyState: 'live', getSettings: () => ({ facingMode: 'user' }) };
  return {
    track,
    stream: { getTracks: () => [track], getVideoTracks: () => [track] } as unknown as MediaStream,
  };
}

describe('camera service', () => {
  it('requests video only — never the microphone', async () => {
    const { stream } = fakeStream();
    const getUserMedia = vi.fn().mockResolvedValue(stream);
    const res = await requestCamera({ isSecureContext: true, mediaDevices: { getUserMedia } });
    expect(res.ok).toBe(true);
    const constraints = getUserMedia.mock.calls[0][0];
    expect(constraints.audio).toBe(false);
    expect(constraints.video).toBeTruthy();
    stopCamera();
  });

  it('refuses on insecure origins and unsupported browsers without prompting', async () => {
    const getUserMedia = vi.fn();
    expect(await requestCamera({ isSecureContext: false, mediaDevices: { getUserMedia } })).toEqual({ ok: false, reason: 'insecure' });
    expect(await requestCamera({ isSecureContext: true })).toEqual({ ok: false, reason: 'unsupported' });
    expect(getUserMedia).not.toHaveBeenCalled();
  });

  it('stops and ignores a stream that is granted after the visitor cancelled', async () => {
    const { stream, track } = fakeStream();
    let resolve!: (s: MediaStream) => void;
    const getUserMedia = vi.fn(() => new Promise<MediaStream>((r) => (resolve = r)));
    const pending = requestCamera({ isSecureContext: true, mediaDevices: { getUserMedia } });
    stopCamera(); // visitor cancels while the permission prompt is open
    resolve(stream);
    expect(await pending).toEqual({ ok: false, reason: 'stale' });
    expect(track.stop).toHaveBeenCalled();
  });

  it('stopCamera stops every track of the active stream', async () => {
    const { stream, track } = fakeStream();
    await requestCamera({ isSecureContext: true, mediaDevices: { getUserMedia: vi.fn().mockResolvedValue(stream) } });
    stopCamera();
    expect(track.stop).toHaveBeenCalledTimes(1);
  });

  it('a new request stops any previous stream (never two live streams)', async () => {
    const a = fakeStream();
    const b = fakeStream();
    const gum = vi.fn().mockResolvedValueOnce(a.stream).mockResolvedValueOnce(b.stream);
    await requestCamera({ isSecureContext: true, mediaDevices: { getUserMedia: gum } });
    await requestCamera({ isSecureContext: true, mediaDevices: { getUserMedia: gum } });
    expect(a.track.stop).toHaveBeenCalled();
    expect(b.track.stop).not.toHaveBeenCalled();
    stopCamera();
  });

  it('maps browser errors to friendly reasons', () => {
    expect(mapCameraError({ name: 'NotAllowedError' })).toBe('denied');
    expect(mapCameraError({ name: 'NotFoundError' })).toBe('no-device');
    expect(mapCameraError({ name: 'NotReadableError' })).toBe('in-use');
    expect(mapCameraError({ name: 'SecurityError' })).toBe('insecure');
    expect(mapCameraError({ name: 'Weird' })).toBe('unknown');
  });
});
