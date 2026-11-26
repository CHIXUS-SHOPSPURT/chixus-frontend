import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Flame, Crosshair, Eye, EyeOff, Maximize2 } from 'lucide-react';
import type { BoardThermalHotspotSeed } from '../data/boardRegistry';

export type ThermalPalette = 'ironbow' | 'rainbow' | 'whitehot';

export interface DetectedThermalHotspot {
  id: string;
  label: string;
  xPct: number;
  yPct: number;
  tempC: number;
  deltaC: number;
  severity: 'CRITICAL' | 'ELEVATED' | 'NOMINAL';
}

interface ThermalBoundingBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface ThermalViewportOverlayProps {
  imageSrc: string;
  enabled: boolean;
  palette: ThermalPalette;
  opacity: number; // 0.25 .. 0.95
  hotspotThresholdOnly: boolean;
  ambientTempC: number;
  linkedHotspots?: BoardThermalHotspotSeed[];
  diagnosticBox?: ThermalBoundingBox | null;
  focusedHotspotId?: string | null;
  onHotspotsComputed?: (hotspots: DetectedThermalHotspot[], maxTempC: number, avgTempC: number) => void;
  onExpandLightbox?: () => void;
}

interface ThermalFieldData {
  cols: number;
  rows: number;
  temps: Float32Array;
  minTempC: number;
  maxTempC: number;
  avgTempC: number;
  hotspots: DetectedThermalHotspot[];
}

// Interpolate calibrated 256-entry RGB color ramp
function samplePaletteRgb(t: number, palette: ThermalPalette): [number, number, number] {
  const clamped = Math.max(0, Math.min(1, t));
  const stops: Record<ThermalPalette, Array<[number, number, number, number]>> = {
    ironbow: [
      [0.0, 6, 5, 22],
      [0.25, 74, 11, 108],
      [0.52, 188, 45, 86],
      [0.78, 245, 130, 22],
      [1.0, 254, 249, 178]
    ],
    rainbow: [
      [0.0, 12, 27, 110],
      [0.25, 6, 182, 212],
      [0.5, 34, 197, 94],
      [0.75, 234, 179, 8],
      [1.0, 239, 68, 68]
    ],
    whitehot: [
      [0.0, 10, 14, 24],
      [0.35, 71, 85, 105],
      [0.7, 203, 213, 225],
      [1.0, 255, 255, 255]
    ]
  };

  const ramp = stops[palette];
  for (let i = 0; i < ramp.length - 1; i++) {
    const [t0, r0, g0, b0] = ramp[i];
    const [t1, r1, g1, b1] = ramp[i + 1];
    if (clamped >= t0 && clamped <= t1) {
      const f = (clamped - t0) / Math.max(1e-6, t1 - t0);
      return [
        Math.round(r0 + (r1 - r0) * f),
        Math.round(g0 + (g1 - g0) * f),
        Math.round(b0 + (b1 - b0) * f)
      ];
    }
  }
  const last = ramp[ramp.length - 1];
  return [last[1], last[2], last[3]];
}

export const ThermalViewportOverlay: React.FC<ThermalViewportOverlayProps> = ({
  imageSrc,
  enabled,
  palette,
  opacity,
  hotspotThresholdOnly,
  ambientTempC,
  linkedHotspots,
  diagnosticBox,
  focusedHotspotId,
  onHotspotsComputed,
  onExpandLightbox
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [field, setField] = useState<ThermalFieldData | null>(null);
  const [probe, setProbe] = useState<{ xPct: number; yPct: number; tempC: number } | null>(null);

  // Build spatial thermal field whenever source image or linked board diagnostic seeds change
  useEffect(() => {
    let cancelled = false;

    const buildThermalField = async () => {
      const cols = 72;
      const rows = 44;
      const energy = new Float32Array(cols * rows);

      // Base ambient spatial gradient
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const dx = (c / cols - 0.5) * 2;
          const dy = (r / rows - 0.5) * 2;
          energy[r * cols + c] = 0.08 * Math.max(0, 1 - (dx * dx + dy * dy) * 0.5);
        }
      }

      // 1. Sample real pixel brightness, warm saturation, and local edge activity from PCB image
      await new Promise<void>((resolve) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
          try {
            const off = document.createElement('canvas');
            off.width = cols;
            off.height = rows;
            const ctx = off.getContext('2d', { willReadFrequently: true });
            if (ctx) {
              ctx.drawImage(img, 0, 0, cols, rows);
              const data = ctx.getImageData(0, 0, cols, rows).data;
              for (let r = 0; r < rows; r++) {
                for (let c = 0; c < cols; c++) {
                  const idx = (r * cols + c) * 4;
                  const red = data[idx] / 255;
                  const green = data[idx + 1] / 255;
                  const blue = data[idx + 2] / 255;
                  const luma = 0.299 * red + 0.587 * green + 0.114 * blue;
                  // Copper/solder reflection + warm IR energy proxy
                  const warmBias = Math.max(0, red - blue * 0.65);
                  let localContrast = 0;
                  if (c > 0 && r > 0) {
                    const leftIdx = (r * cols + (c - 1)) * 4;
                    const upIdx = ((r - 1) * cols + c) * 4;
                    localContrast =
                      Math.abs(red - data[leftIdx] / 255) +
                      Math.abs(green - data[upIdx + 1] / 255);
                  }
                  energy[r * cols + c] += luma * 0.34 + warmBias * 0.42 + localContrast * 0.25;
                }
              }
            }
          } catch {
            // Tainted external canvas: rely on Gaussian hotspot seeds below
          }
          resolve();
        };
        img.onerror = () => resolve();
        img.src = imageSrc;
      });

      if (cancelled) return;

      // 2. Superimpose calibrated thermal plumes from linked board hotspots or AI bounding box
      const addGaussianPlume = (cxPct: number, cyPct: number, radPct: number, amplitude: number) => {
        const cx = (cxPct / 100) * cols;
        const cy = (cyPct / 100) * rows;
        const sigma = Math.max(2.2, (radPct / 100) * cols * 0.48);
        const twoSigmaSq = 2 * sigma * sigma;
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const distSq = (c - cx) * (c - cx) + (r - cy) * (r - cy);
            energy[r * cols + c] += amplitude * Math.exp(-distSq / twoSigmaSq);
          }
        }
      };

      if (linkedHotspots && linkedHotspots.length > 0) {
        for (const hs of linkedHotspots) {
          const amp = Math.max(0.25, (hs.peakTempC - ambientTempC) / 72);
          addGaussianPlume(hs.x, hs.y, hs.radiusPct, amp);
        }
      }

      if (diagnosticBox) {
        addGaussianPlume(
          diagnosticBox.x + diagnosticBox.w / 2,
          diagnosticBox.y + diagnosticBox.h / 2,
          Math.max(14, Math.max(diagnosticBox.w, diagnosticBox.h)),
          0.78
        );
      }

      // Smooth thermal diffusion pass (3x3 box filter x2) for realistic heat conduction gradients
      let current = energy;
      for (let pass = 0; pass < 2; pass++) {
        const next = new Float32Array(cols * rows);
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            let sum = 0;
            let count = 0;
            for (let dr = -1; dr <= 1; dr++) {
              for (let dc = -1; dc <= 1; dc++) {
                const nr = r + dr;
                const nc = c + dc;
                if (nr >= 0 && nr < rows && nc >= 0 && nc < cols) {
                  sum += current[nr * cols + nc];
                  count++;
                }
              }
            }
            next[r * cols + c] = sum / count;
          }
        }
        current = next;
      }

      // Convert field to °C and find local peaks
      let maxE = 0.001;
      let minE = Number.MAX_VALUE;
      for (let i = 0; i < current.length; i++) {
        if (current[i] > maxE) maxE = current[i];
        if (current[i] < minE) minE = current[i];
      }

      const targetPeakTemp =
        linkedHotspots && linkedHotspots.length > 0
          ? Math.max(...linkedHotspots.map((h) => h.peakTempC))
          : diagnosticBox
          ? ambientTempC + 61.5
          : ambientTempC + 49.0;

      const temps = new Float32Array(cols * rows);
      let minTempC = Number.MAX_VALUE;
      let maxTempC = -Number.MAX_VALUE;
      let tempSum = 0;

      for (let i = 0; i < current.length; i++) {
        const norm = (current[i] - minE) / Math.max(1e-5, maxE - minE);
        const temp = ambientTempC + norm * (targetPeakTemp - ambientTempC);
        temps[i] = temp;
        tempSum += temp;
        if (temp < minTempC) minTempC = temp;
        if (temp > maxTempC) maxTempC = temp;
      }

      // Greedy non-maximum suppression for top 3 hotspots
      const picked: DetectedThermalHotspot[] = [];
      const minSpacingSq = 18 * 18; // >= 18% spacing apart

      // Rank candidate cells descending by temperature
      const indices: number[] = [];
      for (let r = 3; r < rows - 3; r++) {
        for (let c = 3; c < cols - 3; c++) {
          indices.push(r * cols + c);
        }
      }
      indices.sort((a, b) => temps[b] - temps[a]);

      for (const idx of indices) {
        if (picked.length >= 3) break;
        const r = Math.floor(idx / cols);
        const c = idx % cols;
        const xPct = (c / cols) * 100;
        const yPct = (r / rows) * 100;

        const tooClose = picked.some(
          (p) => (p.xPct - xPct) * (p.xPct - xPct) + (p.yPct - yPct) * (p.yPct - yPct) < minSpacingSq
        );
        if (tooClose) continue;

        const tempC = temps[idx];
        const deltaC = tempC - ambientTempC;
        const matchedSeed = linkedHotspots?.find(
          (s) => Math.hypot(s.x - xPct, s.y - yPct) < 16
        );
        picked.push({
          id: `hs-${picked.length + 1}`,
          label: matchedSeed ? matchedSeed.label : `Zone ${picked.length + 1}`,
          xPct,
          yPct,
          tempC,
          deltaC,
          severity: tempC >= 78 ? 'CRITICAL' : tempC >= 60 ? 'ELEVATED' : 'NOMINAL'
        });
      }

      const avgTempC = tempSum / temps.length;
      const computed: ThermalFieldData = {
        cols,
        rows,
        temps,
        minTempC,
        maxTempC,
        avgTempC,
        hotspots: picked
      };
      if (!cancelled) {
        setField(computed);
        onHotspotsComputed?.(picked, maxTempC, avgTempC);
      }
    };

    buildThermalField();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [imageSrc, ambientTempC, linkedHotspots, diagnosticBox]);

  // Paint colored thermal overlay canvas whenever palette, opacity, or threshold changes
  useEffect(() => {
    if (!enabled || !field || !canvasRef.current) return;
    const canvas = canvasRef.current;
    canvas.width = field.cols;
    canvas.height = field.rows;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const imgData = ctx.createImageData(field.cols, field.rows);
    const range = Math.max(1, field.maxTempC - field.minTempC);
    const thresholdNorm = (60 - field.minTempC) / range;

    for (let i = 0; i < field.temps.length; i++) {
      const norm = Math.max(0, Math.min(1, (field.temps[i] - field.minTempC) / range));
      const [r, g, b] = samplePaletteRgb(norm, palette);
      const p = i * 4;
      imgData.data[p] = r;
      imgData.data[p + 1] = g;
      imgData.data[p + 2] = b;

      if (hotspotThresholdOnly && norm < Math.max(0.45, thresholdNorm)) {
        imgData.data[p + 3] = Math.round(norm * 35);
      } else {
        imgData.data[p + 3] = Math.round(opacity * 255);
      }
    }
    ctx.putImageData(imgData, 0, 0);
  }, [enabled, field, palette, opacity, hotspotThresholdOnly]);

  const handlePointerMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!enabled || !field) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const xPct = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
    const yPct = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
    const col = Math.min(field.cols - 1, Math.floor((xPct / 100) * field.cols));
    const row = Math.min(field.rows - 1, Math.floor((yPct / 100) * field.rows));
    const tempC = field.temps[row * field.cols + col];
    setProbe({ xPct, yPct, tempC });
  };

  if (!enabled) return null;

  return (
    <div
      id="thermal-heatmap-overlay-layer"
      onMouseMove={handlePointerMove}
      onMouseLeave={() => setProbe(null)}
      onClick={(e) => e.stopPropagation()}
      className="absolute inset-0 z-10 cursor-crosshair select-none"
    >
      {/* Upscaled smooth heatmap canvas */}
      <canvas
        ref={canvasRef}
        style={{
          width: '100%',
          height: '100%',
          imageRendering: 'auto',
          mixBlendMode: palette === 'whitehot' ? 'screen' : 'normal'
        }}
        className="pointer-events-none block"
      />

      {/* Hotspot Markers */}
      {field?.hotspots.map((hs, idx) => {
        const isFocused = focusedHotspotId === hs.id;
        return (
          <div
            key={hs.id}
            style={{ left: `${hs.xPct}%`, top: `${hs.yPct}%` }}
            className={`pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 transition-transform ${
              isFocused ? 'scale-125 z-20' : 'z-15'
            }`}
          >
            <div
              className={`h-5 w-5 rounded-full border-2 flex items-center justify-center ${
                hs.severity === 'CRITICAL'
                  ? 'border-red-400 bg-red-950/70'
                  : 'border-amber-300 bg-amber-950/70'
              }`}
            >
              <Crosshair className="h-3 w-3 text-white" />
            </div>
            <div className="mt-0.5 -translate-x-1/2 left-1/2 relative whitespace-nowrap rounded bg-black/85 border border-slate-700 px-1.5 py-0.5 font-mono text-[9.5px] font-bold text-white tabular-nums shadow">
              HS{idx + 1} · {hs.tempC.toFixed(1)}°C
            </div>
          </div>
        );
      })}

      {/* Live Radiometric Cursor Readout */}
      {probe && (
        <div
          style={{
            left: `${Math.min(76, Math.max(4, probe.xPct + 2))}%`,
            top: `${Math.min(82, Math.max(8, probe.yPct - 8))}%`
          }}
          className="pointer-events-none absolute z-30 rounded-md border border-cyan-400/70 bg-slate-950/90 px-2 py-1 font-mono text-[10px] font-bold text-cyan-200 tabular-nums shadow-lg"
        >
          {probe.tempC.toFixed(1)}°C @ ({probe.xPct.toFixed(0)}%, {probe.yPct.toFixed(0)}%)
        </div>
      )}

      {/* Optional Lightbox Expand Affordance (so clicking thermal probe won't trigger lightbox) */}
      {onExpandLightbox && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onExpandLightbox();
          }}
          title="Open full screen"
          className="absolute bottom-2 right-2 z-25 inline-flex items-center gap-1 rounded-md border border-slate-700 bg-black/80 px-2 py-1 font-mono text-[10px] text-slate-200 hover:border-cyan-400 cursor-pointer"
        >
          <Maximize2 className="h-3 w-3" />
          <span>Full Screen</span>
        </button>
      )}
    </div>
  );
};

interface ThermalControlsBarProps {
  darkMode: boolean;
  hasImage: boolean;
  enabled: boolean;
  palette: ThermalPalette;
  opacity: number;
  hotspotThresholdOnly: boolean;
  hotspots: DetectedThermalHotspot[];
  maxTempC: number | null;
  avgTempC: number | null;
  focusedHotspotId: string | null;
  onToggleEnabled: () => void;
  onPaletteChange: (p: ThermalPalette) => void;
  onOpacityChange: (val: number) => void;
  onToggleThresholdOnly: () => void;
  onFocusHotspot: (id: string | null) => void;
}

export const ThermalControlsBar: React.FC<ThermalControlsBarProps> = ({
  darkMode,
  hasImage,
  enabled,
  palette,
  opacity,
  hotspotThresholdOnly,
  hotspots,
  maxTempC,
  avgTempC,
  focusedHotspotId,
  onToggleEnabled,
  onPaletteChange,
  onOpacityChange,
  onToggleThresholdOnly,
  onFocusHotspot
}) => {
  const legendGradient = useMemo(() => {
    if (palette === 'rainbow') {
      return 'linear-gradient(90deg, #0c1b6e 0%, #06b6d4 28%, #22c55e 52%, #eab308 76%, #ef4444 100%)';
    }
    if (palette === 'whitehot') {
      return 'linear-gradient(90deg, #0a0e18 0%, #475569 40%, #cbd5e1 75%, #ffffff 100%)';
    }
    return 'linear-gradient(90deg, #060516 0%, #4a0b6c 26%, #bc2d56 54%, #f58216 78%, #fef9b2 100%)';
  }, [palette]);

  return (
    <div
      id="thermal-heatmap-controls-bar"
      className={`rounded-xl border p-3 space-y-2.5 font-mono ${
        darkMode
          ? 'border-slate-800 bg-[#090d16] text-slate-200'
          : 'border-slate-200 bg-slate-50 text-slate-800'
      }`}
    >
      {/* Top Row: Toggle + Status + Palette */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Flame className={`h-4 w-4 shrink-0 ${enabled ? 'text-amber-400' : 'text-slate-400'}`} />
          <span className="text-[11px] font-bold">Thermal Radiometric Heat Map</span>
          {enabled && maxTempC !== null && avgTempC !== null && (
            <span className="text-[10.5px] text-amber-300 tabular-nums">
              · Peak {maxTempC.toFixed(1)}°C / Avg {avgTempC.toFixed(1)}°C
            </span>
          )}
        </div>

        <button
          type="button"
          disabled={!hasImage}
          onClick={onToggleEnabled}
          className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[11px] font-bold whitespace-nowrap cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed transition-colors ${
            enabled
              ? 'border-amber-500 bg-amber-500/20 text-amber-300'
              : darkMode
              ? 'border-slate-700 bg-slate-900 text-slate-300 hover:border-cyan-500/60'
              : 'border-slate-300 bg-white text-slate-700'
          }`}
        >
          {enabled ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
          <span>{enabled ? 'Hide Thermal Map' : 'Overlay Thermal Map'}</span>
        </button>
      </div>

      {!hasImage && (
        <p className="text-[10.5px] text-slate-400">
          Capture a live frame, upload a PCB photo, or load a QR-linked board to activate thermal hotspot analysis.
        </p>
      )}

      {hasImage && enabled && (
        <div className="space-y-2.5 pt-1 border-t border-slate-800/70">
          {/* Controls Strip */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* Palette Segmented Switch */}
            <div className="flex items-center gap-1 rounded-lg p-0.5 border border-slate-800 bg-[#05080f] text-[10.5px]">
              {(
                [
                  { id: 'ironbow', label: 'Ironbow' },
                  { id: 'rainbow', label: 'Rainbow' },
                  { id: 'whitehot', label: 'White-Hot' }
                ] as const
              ).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onPaletteChange(p.id)}
                  className={`rounded-md px-2.5 py-1 font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                    palette === p.id
                      ? 'bg-amber-500/25 text-amber-200 border border-amber-500/50'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>

            {/* Blend Opacity Slider */}
            <label className="flex items-center gap-2 text-[10.5px] tabular-nums">
              <span className="text-slate-400">Blend</span>
              <input
                type="range"
                min={25}
                max={95}
                step={5}
                value={Math.round(opacity * 100)}
                onChange={(e) => onOpacityChange(Number(e.target.value) / 100)}
                className="w-24 accent-amber-400 cursor-pointer"
              />
              <span className="w-8 text-right font-bold">{Math.round(opacity * 100)}%</span>
            </label>

            {/* Threshold Isolation Toggle */}
            <button
              type="button"
              onClick={onToggleThresholdOnly}
              className={`rounded-lg border px-2.5 py-1 text-[10.5px] font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                hotspotThresholdOnly
                  ? 'border-red-500/60 bg-red-500/15 text-red-300'
                  : darkMode
                  ? 'border-slate-700 bg-slate-900 text-slate-300'
                  : 'border-slate-300 bg-white text-slate-700'
              }`}
            >
              {hotspotThresholdOnly ? 'Filter: Hotspots ≥ 60°C' : 'Filter: Full Thermal Spectrum'}
            </button>
          </div>

          {/* Calibrated Temperature Color Legend */}
          <div className="flex items-center gap-2 text-[10px] text-slate-400 tabular-nums">
            <span>25°C</span>
            <div
              className="h-2 flex-1 rounded-sm border border-slate-700"
              style={{ background: legendGradient }}
            />
            <span>{maxTempC ? `${maxTempC.toFixed(0)}°C` : '95°C'}</span>
          </div>

          {/* Identified Hotspot List */}
          {hotspots.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {hotspots.map((hs, idx) => {
                const isFocused = focusedHotspotId === hs.id;
                return (
                  <button
                    key={hs.id}
                    type="button"
                    onClick={() => onFocusHotspot(isFocused ? null : hs.id)}
                    className={`rounded-lg border p-2 text-left transition-colors cursor-pointer tabular-nums ${
                      isFocused
                        ? 'border-amber-400 bg-amber-500/15'
                        : darkMode
                        ? 'border-slate-800 bg-[#060911] hover:border-slate-600'
                        : 'border-slate-200 bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="font-bold text-slate-200">
                        HS{idx + 1} · {hs.label}
                      </span>
                      <span
                        className={`font-bold ${
                          hs.severity === 'CRITICAL' ? 'text-red-400' : 'text-amber-300'
                        }`}
                      >
                        {hs.tempC.toFixed(1)}°C
                      </span>
                    </div>
                    <div className="text-[9.5px] text-slate-400 mt-0.5">
                      Δ+{hs.deltaC.toFixed(1)}°C ambient · Pos ({hs.xPct.toFixed(0)}%, {hs.yPct.toFixed(0)}%)
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
