import React, { useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import QRCode from 'qrcode';
import { QrCode, Camera, Upload, X, CheckCircle2, Search, AlertTriangle } from 'lucide-react';
import { BOARD_DIGITAL_TWINS, resolveBoardFromQrPayload, type BoardDigitalTwin } from '../data/boardRegistry';

interface BoardQrScannerModalProps {
  isOpen: boolean;
  darkMode: boolean;
  onClose: () => void;
  onBoardLinked: (board: BoardDigitalTwin, rawPayload: string, matchedRegistry: boolean) => void;
}

export const BoardQrScannerModal: React.FC<BoardQrScannerModalProps> = ({
  isOpen,
  darkMode,
  onClose,
  onBoardLinked
}) => {
  const [scanMode, setScanMode] = useState<'camera' | 'upload' | 'registry'>('camera');
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [manualInput, setManualInput] = useState('');
  const [decodeFeedback, setDecodeFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [sampleQrDataUrls, setSampleQrDataUrls] = useState<Record<string, string>>({});

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const scanCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const uploadInputRef = useRef<HTMLInputElement | null>(null);

  // Generate crisp QR stickers for physical board specimens using qrcode library
  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    (async () => {
      const generated: Record<string, string> = {};
      for (const b of BOARD_DIGITAL_TWINS) {
        try {
          generated[b.boardId] = await QRCode.toDataURL(b.qrCodeValue, {
            width: 140,
            margin: 1,
            color: { dark: '#0f172a', light: '#ffffff' }
          });
        } catch {}
      }
      if (!cancelled) {
        setSampleQrDataUrls(generated);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isOpen]);

  const stopQrCamera = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    if (!isOpen) {
      stopQrCamera();
      setDecodeFeedback(null);
      setCameraError(null);
    }
    return () => stopQrCamera();
  }, [isOpen]);

  const handleDecodedPayload = (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed) return;
    const { board, matchedFromRegistry, scannedPayload } = resolveBoardFromQrPayload(trimmed);
    stopQrCamera();
    setDecodeFeedback({
      type: 'ok',
      text: `QR linked: ${board.title} (${board.serialNumber})`
    });
    onBoardLinked(board, scannedPayload, matchedFromRegistry);
  };

  const startQrCamera = async () => {
    setCameraError(null);
    setDecodeFeedback(null);
    stopQrCamera();

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError('Camera API unavailable in this browser context. Upload a QR photo or select a board QR below.');
      return;
    }

    try {
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { exact: 'environment' } }
        });
      } catch {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment' }
        });
      }
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {});
      }
      setCameraActive(true);

      const BarcodeDetectorCtor = (window as unknown as {
        BarcodeDetector?: new (opts?: { formats?: string[] }) => {
          detect: (source: HTMLCanvasElement | HTMLVideoElement) => Promise<Array<{ rawValue?: string }>>;
        };
      }).BarcodeDetector;
      const detector = BarcodeDetectorCtor ? new BarcodeDetectorCtor({ formats: ['qr_code'] }) : null;

      let lastCheck = 0;
      const tick = async (ts: number) => {
        if (!streamRef.current || !videoRef.current) return;
        const video = videoRef.current;

        if (ts - lastCheck > 120 && video.readyState >= 2 && video.videoWidth > 0) {
          lastCheck = ts;
          try {
            if (detector) {
              const detected = await detector.detect(video);
              const hit = detected.find((d) => d.rawValue);
              if (hit?.rawValue) {
                handleDecodedPayload(hit.rawValue);
                return;
              }
            }
          } catch {}

          // Always run pure-JS jsQR fallback so Firefox/Safari/desktop work identically
          try {
            const canvas = scanCanvasRef.current || document.createElement('canvas');
            scanCanvasRef.current = canvas;
            const maxDim = 640;
            const scale = Math.min(1, maxDim / Math.max(video.videoWidth, video.videoHeight));
            canvas.width = Math.max(1, Math.round(video.videoWidth * scale));
            canvas.height = Math.max(1, Math.round(video.videoHeight * scale));
            const ctx = canvas.getContext('2d', { willReadFrequently: true });
            if (ctx) {
              ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
              const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
              const code = jsQR(imgData.data, imgData.width, imgData.height, {
                inversionAttempts: 'attemptBoth'
              });
              if (code?.data) {
                handleDecodedPayload(code.data);
                return;
              }
            }
          } catch {}
        }

        rafRef.current = requestAnimationFrame(tick);
      };
      rafRef.current = requestAnimationFrame(tick);
    } catch {
      setCameraError('Unable to access rear camera. You can upload a QR sticker image or link a board below.');
      setCameraActive(false);
    }
  };

  useEffect(() => {
    if (isOpen && scanMode === 'camera') {
      startQrCamera();
    } else {
      stopQrCamera();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, scanMode]);

  const handleQrImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setDecodeFeedback(null);
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const maxDim = 1024;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const decoded = jsQR(imgData.data, imgData.width, imgData.height, {
          inversionAttempts: 'attemptBoth'
        });
        if (decoded?.data) {
          handleDecodedPayload(decoded.data);
        } else {
          setDecodeFeedback({
            type: 'err',
            text: 'No valid QR code found in this image. Ensure the QR label on the PCB is clearly lit and centered.'
          });
        }
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualInput.trim()) return;
    handleDecodedPayload(manualInput.trim());
  };

  if (!isOpen) return null;

  return (
    <div
      id="board-qr-scanner-modal-backdrop"
      className="fixed inset-0 z-[10002] flex items-center justify-center bg-black/85 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className={`w-full max-w-xl rounded-2xl border shadow-2xl overflow-hidden ${
          darkMode
            ? 'border-slate-700 bg-[#0d121d] text-slate-100'
            : 'border-slate-200 bg-white text-slate-900'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className={`flex items-center justify-between px-5 py-3.5 border-b ${
            darkMode ? 'border-slate-800 bg-[#090d16]' : 'border-slate-200 bg-slate-50'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <QrCode className="h-5 w-5 text-cyan-400 shrink-0" />
            <div>
              <h3 className="text-sm font-bold font-mono tracking-tight">
                Physical Board QR Linker
              </h3>
              <p className="text-[11px] font-mono text-slate-400">
                Link physical circuit boards to schematics &amp; diagnostic history
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close QR scanner"
            className="rounded-lg p-1.5 text-slate-400 hover:text-white hover:bg-slate-800/80 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4 max-h-[82vh] overflow-y-auto">
          {/* Segmented Input Mode Tabs */}
          <div
            className={`grid grid-cols-3 gap-1 rounded-xl p-1 border font-mono text-[11px] ${
              darkMode ? 'bg-[#070a11] border-slate-800' : 'bg-slate-100 border-slate-200'
            }`}
          >
            <button
              type="button"
              onClick={() => setScanMode('camera')}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-2 px-2 font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                scanMode === 'camera'
                  ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/50'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Camera className="h-3.5 w-3.5" />
              <span>Live Camera</span>
            </button>
            <button
              type="button"
              onClick={() => setScanMode('upload')}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-2 px-2 font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                scanMode === 'upload'
                  ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/50'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Upload className="h-3.5 w-3.5" />
              <span>QR Photo</span>
            </button>
            <button
              type="button"
              onClick={() => setScanMode('registry')}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-2 px-2 font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                scanMode === 'registry'
                  ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/50'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <QrCode className="h-3.5 w-3.5" />
              <span>Board QR Tags</span>
            </button>
          </div>

          {decodeFeedback && (
            <div
              className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-mono ${
                decodeFeedback.type === 'ok'
                  ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-300'
                  : 'border-amber-500/50 bg-amber-500/10 text-amber-300'
              }`}
            >
              {decodeFeedback.type === 'ok' ? (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
              ) : (
                <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400" />
              )}
              <span>{decodeFeedback.text}</span>
            </div>
          )}

          {/* Mode 1: Live Camera QR Scanner */}
          {scanMode === 'camera' && (
            <div className="space-y-3">
              <div className="relative h-60 w-full overflow-hidden rounded-xl border border-slate-700 bg-black flex items-center justify-center">
                {cameraError ? (
                  <div className="p-5 text-center space-y-3 max-w-sm">
                    <AlertTriangle className="h-8 w-8 text-amber-400 mx-auto" />
                    <p className="text-xs font-mono text-amber-200 leading-relaxed">{cameraError}</p>
                    <button
                      type="button"
                      onClick={startQrCamera}
                      className="rounded-lg border border-cyan-500/60 bg-cyan-500/15 px-3 py-1.5 text-xs font-mono font-bold text-cyan-300 cursor-pointer"
                    >
                      Retry Camera
                    </button>
                  </div>
                ) : (
                  <>
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      muted
                      className="h-full w-full object-cover"
                    />
                    {/* QR Viewfinder Alignment Corners */}
                    <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                      <div className="relative h-40 w-40">
                        <span className="absolute top-0 left-0 h-5 w-5 border-t-2 border-l-2 border-cyan-400" />
                        <span className="absolute top-0 right-0 h-5 w-5 border-t-2 border-r-2 border-cyan-400" />
                        <span className="absolute bottom-0 left-0 h-5 w-5 border-b-2 border-l-2 border-cyan-400" />
                        <span className="absolute bottom-0 right-0 h-5 w-5 border-b-2 border-r-2 border-cyan-400" />
                      </div>
                    </div>
                    <div className="pointer-events-none absolute bottom-2 left-1/2 -translate-x-1/2 rounded-md bg-black/80 px-2.5 py-1 text-[10.5px] font-mono text-cyan-300 border border-slate-700">
                      {cameraActive ? 'Align PCB QR label inside reticle' : 'Initializing QR optical feed...'}
                    </div>
                  </>
                )}
              </div>
            </div>
          )}

          {/* Mode 2: Upload QR Photo */}
          {scanMode === 'upload' && (
            <div
              className={`rounded-xl border border-dashed p-6 text-center space-y-3 ${
                darkMode ? 'border-slate-700 bg-[#070a11]' : 'border-slate-300 bg-slate-50'
              }`}
            >
              <input
                ref={uploadInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleQrImageUpload}
              />
              <QrCode className="h-9 w-9 text-cyan-400 mx-auto" />
              <div className="space-y-1">
                <p className="text-xs font-mono font-bold">Upload PCB QR Sticker or Silkscreen Photo</p>
                <p className="text-[11px] font-mono text-slate-400">
                  Decodes standard QR matrix stickers (PNG, JPG, WebP) locally in browser
                </p>
              </div>
              <button
                type="button"
                onClick={() => uploadInputRef.current?.click()}
                className="tactical-brushed-silver-btn inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-mono cursor-pointer"
              >
                <Upload className="h-3.5 w-3.5" />
                <span>Select QR Image File</span>
              </button>
            </div>
          )}

          {/* Mode 3: Sample Physical Board QR Stickers */}
          {scanMode === 'registry' && (
            <div className="space-y-2.5">
              <p className="text-[11px] font-mono text-slate-400">
                Select or scan a registered hardware QR tag to open its schematic &amp; diagnostic history:
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {BOARD_DIGITAL_TWINS.map((board) => (
                  <button
                    key={board.boardId}
                    type="button"
                    onClick={() => handleDecodedPayload(board.qrCodeValue)}
                    className={`flex items-center gap-3 rounded-xl border p-2.5 text-left transition-colors cursor-pointer ${
                      darkMode
                        ? 'border-slate-800 bg-[#080c15] hover:border-cyan-500/60'
                        : 'border-slate-200 bg-slate-50 hover:border-cyan-500'
                    }`}
                  >
                    {sampleQrDataUrls[board.boardId] ? (
                      <img
                        src={sampleQrDataUrls[board.boardId]}
                        alt={`QR for ${board.boardId}`}
                        className="h-14 w-14 rounded bg-white p-0.5 shrink-0"
                      />
                    ) : (
                      <div className="h-14 w-14 rounded bg-slate-800 flex items-center justify-center shrink-0">
                        <QrCode className="h-6 w-6 text-slate-400" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1 space-y-0.5 font-mono">
                      <div className="text-xs font-bold truncate">{board.title}</div>
                      <div className="text-[10.5px] text-cyan-400 truncate">{board.modelCode}</div>
                      <div className="text-[10px] text-slate-400 truncate">
                        {board.serialNumber} · {board.baselineHistory.length} logs
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Manual QR Payload / Serial Lookup */}
          <form onSubmit={handleManualSubmit} className="pt-2 border-t border-slate-800/80 space-y-2">
            <label className="block text-[11px] font-mono text-slate-400">
              Manual QR String or Serial Number Lookup
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={manualInput}
                onChange={(e) => setManualInput(e.target.value)}
                placeholder="e.g. pcb-qfp-01, CHX-INV-4800, or custom serial..."
                className={`flex-1 rounded-lg border px-3 py-2 font-mono text-xs outline-none ${
                  darkMode
                    ? 'border-slate-700 bg-[#070a11] text-slate-100 placeholder:text-slate-500 focus:border-cyan-400'
                    : 'border-slate-300 bg-slate-50 text-slate-900'
                }`}
              />
              <button
                type="submit"
                disabled={!manualInput.trim()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/60 bg-cyan-500/15 px-3.5 py-2 font-mono text-xs font-bold text-cyan-300 hover:bg-cyan-500/25 disabled:opacity-40 whitespace-nowrap cursor-pointer"
              >
                <Search className="h-3.5 w-3.5" />
                <span>Link Board</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default BoardQrScannerModal;
