// Live barcode scanning in a mobile browser — the same feature the iOS build
// gets from ML Kit, for everyone at nouriscan.app.
//
// Two decoders, because the platforms are not equal:
//
//   * Chrome on Android ships `BarcodeDetector`, a native API backed by the
//     same ML Kit. It is fast, costs no download, and is used when present.
//   * Safari on iOS has no such API at any version. There it falls back to
//     ZXing compiled to JavaScript, loaded only when actually needed so the
//     Android path never pays for it.
//
// The exported shape deliberately mirrors `nativeScan.js`, so the scanner
// component can treat "native app" and "mobile browser" as two engines behind
// one interface rather than two code paths through the UI.
//
// **A misread barcode is a safety problem, not a cosmetic one.** It would
// fetch a different product and show its allergens as if they were this
// pack's. Two things guard against that, and both are cheap: every candidate
// must pass its GTIN check digit, and the same value must be read twice in a
// row before it is accepted. A random misdecode fails the first; a transient
// one fails the second.

const FORMATS = ['upc_a', 'upc_e', 'ean_13', 'ean_8'];

// Two identical, check-digit-valid reads before we believe it.
const CONFIRMATIONS = 2;

/* ────────────────────────────── Capability ────────────────────────────── */

/** Can this browser scan at all? */
export function webScanSupported() {
  if (typeof navigator === 'undefined') return false;
  // getUserMedia is only exposed in a secure context, which nouriscan.app is;
  // plain http://<lan-ip> during development is not, hence the explicit check.
  const hasMedia = !!navigator.mediaDevices?.getUserMedia;
  return hasMedia && (window.isSecureContext ?? false);
}

/** Whether this browser has the native detector (Android Chrome) or needs ZXing. */
export async function nativeDetectorAvailable() {
  if (typeof window === 'undefined' || !('BarcodeDetector' in window)) return false;
  try {
    const supported = await window.BarcodeDetector.getSupportedFormats();
    return FORMATS.some((f) => supported.includes(f));
  } catch (_) {
    return false;
  }
}

/**
 * Camera permission, in the same vocabulary `nativeScan` uses.
 * Safari does not implement the Permissions API for camera, so 'prompt' is the
 * honest answer there — asking is the only way to find out.
 */
export async function webCameraPermissionState() {
  if (!webScanSupported()) return 'denied';
  try {
    const status = await navigator.permissions?.query({ name: 'camera' });
    return status?.state || 'prompt';
  } catch (_) {
    return 'prompt';
  }
}

/* ────────────────────────────── Check digit ───────────────────────────── */

/**
 * GTIN mod-10 check digit, the same arithmetic the API applies server-side.
 * Checked here as well so a bad read never becomes a product lookup.
 */
export function validGtin(value) {
  if (!/^\d{8}$|^\d{12,14}$/.test(value)) return false;
  const digits = value.split('').map(Number);
  const check = digits.pop();
  let sum = 0;
  // Weights alternate 3,1 from the rightmost body digit leftwards.
  for (let i = digits.length - 1, weight = 3; i >= 0; i--, weight = weight === 3 ? 1 : 3) {
    sum += digits[i] * weight;
  }
  return (10 - (sum % 10)) % 10 === check;
}

/* ───────────────────────────── The scan loop ──────────────────────────── */

async function openCamera() {
  // `ideal` rather than `exact`: a laptop with only a front camera should
  // still scan rather than throwing OverconstrainedError.
  return navigator.mediaDevices.getUserMedia({
    video: {
      facingMode: { ideal: 'environment' },
      width: { ideal: 1280 },
      height: { ideal: 720 },
    },
    audio: false,
  });
}

function attach(video, stream) {
  video.srcObject = stream;
  // Both are required on iOS Safari, which otherwise takes the video
  // full-screen and hides the overlay the scanner draws on top.
  video.setAttribute('playsinline', 'true');
  video.setAttribute('muted', 'true');
  video.muted = true;
  return video.play();
}

/**
 * Start scanning into `video`. Returns a stop() function — always call it,
 * including on unmount, or the camera light stays on.
 *
 * @param video       a <video> element already in the document
 * @param onDetected  called once with the barcode string
 * @param onEngine    optional: called with 'native' | 'zxing' once decided
 */
export async function startWebBarcodeScan(video, onDetected, { onEngine } = {}) {
  if (!webScanSupported()) {
    throw new Error('This browser cannot use the camera. Type the barcode instead.');
  }

  const stream = await openCamera();
  let stopped = false;
  let zxingControls = null;
  let rafId = null;

  const stop = () => {
    if (stopped) return;
    stopped = true;
    if (rafId) cancelAnimationFrame(rafId);
    try { zxingControls?.stop(); } catch (_) {}
    for (const track of stream.getTracks()) {
      try { track.stop(); } catch (_) {}
    }
    if (video) video.srcObject = null;
  };

  try {
    await attach(video, stream);
  } catch (err) {
    stop();
    throw err;
  }

  // A value is accepted only after CONFIRMATIONS identical, valid reads.
  let lastSeen = null;
  let seenCount = 0;

  const consider = (raw) => {
    if (stopped || !raw) return;
    const value = String(raw).trim();
    if (!validGtin(value)) return;          // misdecode, or a non-product code
    if (value === lastSeen) {
      seenCount += 1;
    } else {
      lastSeen = value;
      seenCount = 1;
    }
    if (seenCount < CONFIRMATIONS) return;
    stop();
    onDetected(value);
  };

  if (await nativeDetectorAvailable()) {
    onEngine?.('native');
    const detector = new window.BarcodeDetector({ formats: FORMATS });
    const tick = async () => {
      if (stopped) return;
      try {
        const codes = await detector.detect(video);
        for (const code of codes) consider(code.rawValue);
      } catch (_) {
        // A transient detect() failure (e.g. the frame wasn't ready) is not
        // worth surfacing; the next frame is milliseconds away.
      }
      if (!stopped) rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return stop;
  }

  // ── iOS Safari and anything else without the native API ──
  onEngine?.('zxing');
  const [{ BrowserMultiFormatReader }, { BarcodeFormat, DecodeHintType }] = await Promise.all([
    import('@zxing/browser'),
    import('@zxing/library'),
  ]);

  // Restricting the symbologies is what keeps a JavaScript decoder fast
  // enough to feel live: food barcodes are only ever these four.
  const hints = new Map([
    [DecodeHintType.POSSIBLE_FORMATS, [
      BarcodeFormat.UPC_A,
      BarcodeFormat.UPC_E,
      BarcodeFormat.EAN_13,
      BarcodeFormat.EAN_8,
    ]],
    [DecodeHintType.TRY_HARDER, false],
  ]);

  const reader = new BrowserMultiFormatReader(hints, { delayBetweenScanAttempts: 120 });
  zxingControls = await reader.decodeFromVideoElement(video, (result) => {
    if (result) consider(result.getText());
  });

  return stop;
}

/* ──────────────────────────────── Torch ───────────────────────────────── */

/** Whether the live stream's camera exposes a torch (Android Chrome only). */
export function webTorchAvailable(video) {
  try {
    const track = video?.srcObject?.getVideoTracks?.()[0];
    return !!track?.getCapabilities?.()?.torch;
  } catch (_) {
    return false;
  }
}

export async function setWebTorch(video, on) {
  try {
    const track = video?.srcObject?.getVideoTracks?.()[0];
    if (!track?.getCapabilities?.()?.torch) return false;
    await track.applyConstraints({ advanced: [{ torch: !!on }] });
    return true;
  } catch (_) {
    return false;
  }
}
