import React, { useEffect, useRef, useState } from 'react';
import {
  startLiveBarcodeScan,
  barcodePermissionState,
  requestBarcodePermission,
  setTorch,
  isTorchAvailable,
} from '../../utils/nativeScan';
import {
  startWebBarcodeScan,
  webCameraPermissionState,
  webScanSupported,
  webTorchAvailable,
  setWebTorch,
} from '../../utils/webScan';
import { hapticNotify, isNative } from '../../utils/platform';
import './liveScanner.css';

/**
 * Full-screen live barcode scanner, over either engine.
 *
 * Native: the ML Kit plugin renders the camera feed *behind* a transparent
 * WKWebView, so everything visible here is HTML drawn on top of the live
 * camera.
 *
 * Web: there is no transparent webview to render behind, so the feed is a
 * <video> underneath the same overlay. Everything else — the reticle, the
 * mask, the controls — is shared, which is the point: one scanner, two ways
 * of getting frames.
 *
 * Props:
 *   onDetected(barcode) — called once with the first valid read
 *   onCancel()          — user backed out
 */
export default function LiveBarcodeScanner({ onDetected, onCancel }) {
  const [phase, setPhase] = useState('starting'); // starting | scanning | denied | error
  const [errorMsg, setErrorMsg] = useState('');
  const [torchOn, setTorchOn] = useState(false);
  const [torchable, setTorchable] = useState(false);
  const stopRef = useRef(null);
  const settledRef = useRef(false);
  const videoRef = useRef(null);
  const native = isNative();

  useEffect(() => {
    let cancelled = false;

    const found = (barcode) => {
      // Guard against a double-fire between the engine's callback and our
      // own teardown.
      if (settledRef.current) return;
      settledRef.current = true;
      hapticNotify('success');
      onDetected(barcode);
    };

    (async () => {
      try {
        if (native) {
          let state = await barcodePermissionState();
          if (state === 'prompt' || state === 'prompt-with-rationale') {
            const ok = await requestBarcodePermission();
            state = ok ? 'granted' : 'denied';
          }
          if (cancelled) return;

          if (state !== 'granted' && state !== 'limited') {
            setPhase('denied');
            return;
          }

          setTorchable(await isTorchAvailable());
          if (cancelled) return;

          stopRef.current = await startLiveBarcodeScan(found);
        } else {
          if (!webScanSupported()) {
            setPhase('error');
            setErrorMsg(
              window.isSecureContext === false
                ? 'The camera needs a secure (https) connection.'
                : 'This browser cannot use the camera. Type the barcode instead.',
            );
            return;
          }
          // The <video> is rendered before this effect runs, so it exists.
          // getUserMedia prompts here; on Safari that is the only way to
          // learn the permission state at all.
          stopRef.current = await startWebBarcodeScan(videoRef.current, found);
          if (cancelled) {
            await stopRef.current?.();
            return;
          }
          setTorchable(webTorchAvailable(videoRef.current));
        }

        if (cancelled) {
          await stopRef.current?.();
          return;
        }
        setPhase('scanning');
      } catch (err) {
        if (cancelled) return;
        // getUserMedia reports a refusal as NotAllowedError; everything else
        // is a real fault worth showing.
        const name = err?.name || '';
        if (name === 'NotAllowedError' || name === 'SecurityError') {
          setPhase('denied');
          return;
        }
        setPhase('error');
        setErrorMsg(
          name === 'NotFoundError'
            ? 'No camera found on this device.'
            : err?.message || 'Could not start the camera.',
        );
      }
    })();

    // Always tear the camera session down — including on unmount, which is
    // what stops the preview leaking behind the next screen.
    return () => {
      cancelled = true;
      stopRef.current?.();
    };
  }, [onDetected]);

  const handleCancel = async () => {
    await stopRef.current?.();
    onCancel();
  };

  const handleTorch = async () => {
    const next = !torchOn;
    if (native) await setTorch(next);
    else await setWebTorch(videoRef.current, next);
    setTorchOn(next);
  };

  // Permission denied / hard error states render on an opaque background,
  // because there is no camera feed behind them to show through.
  if (phase === 'denied' || phase === 'error') {
    return (
      <div className="scanner-fallback">
        <div className="scanner-fallback-card">
          <div className="scanner-fallback-icon">{phase === 'denied' ? '🔒' : '⚠️'}</div>
          <h2 className="scanner-fallback-title">
            {phase === 'denied' ? 'Camera access is off' : 'Camera unavailable'}
          </h2>
          <p className="scanner-fallback-body">
            {phase !== 'denied'
              ? errorMsg
              : native
                ? 'NouriScan needs the camera to read barcodes. Turn it on in Settings → NouriScan → Camera, then come back.'
                : 'NouriScan needs the camera to read barcodes. Allow camera access for nouriscan.app in your browser settings, then try again. On iPhone that is Settings → Safari → Camera; in Chrome, tap the icon beside the address bar.'}
          </p>
          <button className="btn-primary" onClick={handleCancel}>
            Enter the barcode instead
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="scanner-overlay">
      {/* On web the camera is a real element under the overlay; on native the
          feed is behind a transparent webview and there is nothing to render. */}
      {!native && (
        <video
          ref={videoRef}
          className="scanner-video"
          playsInline
          muted
          autoPlay
        />
      )}

      {/* Dimmed surround with a clear cut-out over the reticle */}
      <div className="scanner-mask scanner-mask-top" />
      <div className="scanner-mask scanner-mask-bottom" />

      <div className="scanner-reticle">
        <span className="scanner-corner tl" />
        <span className="scanner-corner tr" />
        <span className="scanner-corner bl" />
        <span className="scanner-corner br" />
        {phase === 'scanning' && <span className="scanner-sweep" />}
      </div>

      <div className="scanner-topbar">
        <button className="scanner-icon-btn" onClick={handleCancel} aria-label="Close scanner">
          ✕
        </button>
        {torchable && (
          <button
            className={`scanner-icon-btn ${torchOn ? 'is-on' : ''}`}
            onClick={handleTorch}
            aria-label={torchOn ? 'Turn off flashlight' : 'Turn on flashlight'}
            aria-pressed={torchOn}
          >
            {torchOn ? '🔆' : '🔅'}
          </button>
        )}
      </div>

      <div className="scanner-hint">
        <div className="scanner-hint-title">
          {phase === 'starting' ? 'Starting camera…' : 'Line up the barcode'}
        </div>
        <div className="scanner-hint-sub">
          It reads automatically — hold steady, no need to tap
        </div>
      </div>

      <div className="scanner-bottombar">
        <button className="scanner-text-btn" onClick={handleCancel}>
          Type it in instead
        </button>
      </div>
    </div>
  );
}
