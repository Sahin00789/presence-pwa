import { useCallback, useEffect, useRef, useState } from 'react';

export type CameraStatus = 'idle' | 'starting' | 'ready' | 'error';
export type CameraFacingMode = 'user' | 'environment';

export function useCameraStream() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [status, setStatus] = useState<CameraStatus>('idle');
  const [error, setError] = useState<string | null>(null);
  const [facingMode, setFacingMode] = useState<CameraFacingMode>('user');

  const stopTracks = useCallback(() => {
    streamRef.current?.getTracks().forEach(track => track.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
  }, []);

  const stop = useCallback(() => {
    stopTracks();
    setStatus('idle');
    setError(null);
  }, [stopTracks]);

  const start = useCallback(async (requestedFacingMode?: CameraFacingMode) => {
    const nextFacingMode = requestedFacingMode ?? facingMode;
    setStatus('starting');
    setError(null);
    try {
      if (!window.isSecureContext) throw new Error('Camera access requires a secure connection. Open Presence over HTTPS (or on localhost) instead of a plain HTTP LAN address.');
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('This browser cannot access the camera.');
      stopTracks();
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: { facingMode: { ideal: nextFacingMode }, width: { ideal: 640 }, height: { ideal: 480 } },
        });
      } catch (cause) {
        // Some browsers/devices reject ideal facingMode constraints; retry plainly, then fall back to any camera.
        if (cause instanceof DOMException && (cause.name === 'OverconstrainedError' || cause.name === 'NotFoundError')) {
          try {
            stream = await navigator.mediaDevices.getUserMedia({
              audio: false,
              video: { facingMode: nextFacingMode, width: { ideal: 640 }, height: { ideal: 480 } },
            });
          } catch {
            stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: true });
          }
        } else {
          throw cause;
        }
      }
      streamRef.current = stream;
      const video = videoRef.current;
      if (!video) {
        stopTracks();
        throw new Error('The camera preview is not ready. Close the dialog and try again.');
      }
      video.srcObject = stream;
      await video.play().catch(() => undefined);
      if (video.readyState < 1) {
        await new Promise<void>(resolve => {
          const done = () => { video.removeEventListener('loadedmetadata', done); resolve(); };
          video.addEventListener('loadedmetadata', done);
          window.setTimeout(done, 3_000);
        });
      }
      const actualFacingMode = stream.getVideoTracks()[0]?.getSettings().facingMode;
      setFacingMode(actualFacingMode === 'user' || actualFacingMode === 'environment' ? actualFacingMode : nextFacingMode);
      setStatus('ready');
      return true;
    } catch (cause) {
      const message = cause instanceof DOMException && cause.name === 'NotAllowedError'
        ? 'Camera permission was denied. Allow camera access and try again.'
        : cause instanceof Error ? cause.message : 'The camera could not be started.';
      setError(message);
      setStatus('error');
      stopTracks();
      return false;
    }
  }, [facingMode, stopTracks]);

  const switchCamera = useCallback(async () => {
    const next = facingMode === 'user' ? 'environment' : 'user';
    return start(next);
  }, [facingMode, start]);

  useEffect(() => () => { stopTracks(); }, [stopTracks]);

  return { videoRef, status, error, facingMode, start, stop, switchCamera };
}
