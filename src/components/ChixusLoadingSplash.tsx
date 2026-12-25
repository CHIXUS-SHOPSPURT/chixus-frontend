import React, { useEffect, useRef, useState } from 'react';
import { tr } from '../i18n/translations';
import { sanitizeCloudFallbackReason } from '../apiConfig';
import { sharedNetworkConnectivityMonitor } from '../services/networkConnectivityService';
import type { CloudSyncFailureState } from './CloudDisconnectedFallback';

export type NetworkSyncResult =
  | void
  | boolean
  | {
      ok: boolean;
      category?: CloudSyncFailureState['category'];
      reason?: string;
      statusCode?: number;
    };

interface ChixusLoadingSplashProps {
  logoSrc: string;
  showRedirectStatus?: boolean;
  language?: string;
  onComplete: () => void;
  onSyncFailed?: (failure: CloudSyncFailureState) => void;
  onNetworkSync?: () => Promise<NetworkSyncResult>;
  minDurationMs?: number;
  maxDurationMs?: number;
}

export const ChixusLoadingSplash: React.FC<ChixusLoadingSplashProps> = ({
  logoSrc,
  showRedirectStatus = true,
  language = 'English',
  onComplete,
  onSyncFailed,
  onNetworkSync,
  minDurationMs = 2100,
  maxDurationMs = 150000,
}) => {
  const [progress, setProgress] = useState(0);
  const [syncPhaseLabel, setSyncPhaseLabel] = useState('Connecting');
  const [isReady, setIsReady] = useState(false);
  const [isFadingOut, setIsFadingOut] = useState(false);
  const [imgSrc, setImgSrc] = useState(logoSrc || '/asset/icon.jpg');
  const [tilt, setTilt] = useState<{ rx: number; ry: number }>({ rx: 0, ry: 0 });

  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const onSyncFailedRef = useRef(onSyncFailed);
  onSyncFailedRef.current = onSyncFailed;

  const onNetworkSyncRef = useRef(onNetworkSync);
  onNetworkSyncRef.current = onNetworkSync;

  useEffect(() => {
    setImgSrc(logoSrc || '/asset/icon.jpg');
  }, [logoSrc]);

  useEffect(() => {
    let cancelled = false;
    let rafId = 0;
    let settleTimer: ReturnType<typeof setTimeout> | null = null;
    let fadeTimer: ReturnType<typeof setTimeout> | null = null;
    let maxGuardTimer: ReturnType<typeof setTimeout> | null = null;

    const startTime = performance.now();
    let targetCeiling = 24;
    let displayProgress = 0;
    let syncFinished = false;
    let syncOutcome: CloudSyncFailureState | null = null;
    let finalized = false;

    const triggerSuccess = () => {
      if (cancelled || finalized) return;
      finalized = true;
      displayProgress = 100;
      setProgress(100);
      setSyncPhaseLabel('Ready');
      setIsReady(true);

      settleTimer = setTimeout(() => {
        if (cancelled) return;
        setIsFadingOut(true);
        fadeTimer = setTimeout(() => {
          if (!cancelled) {
            onCompleteRef.current();
          }
        }, 280);
      }, 320);
    };

    const triggerFailure = (failure: CloudSyncFailureState) => {
      if (cancelled || finalized) return;
      finalized = true;
      setSyncPhaseLabel('Disconnected');
      setIsFadingOut(true);
      fadeTimer = setTimeout(() => {
        if (!cancelled) {
          if (onSyncFailedRef.current) {
            onSyncFailedRef.current(failure);
          } else {
            onCompleteRef.current();
          }
        }
      }, 220);
    };

    const runCloudSyncCheck = async () => {
      try {
        if (typeof navigator !== 'undefined' && navigator.onLine === false) {
          syncOutcome = {
            category: 'no_internet',
            reason:
              'No active internet connection detected. Turn on Wi-Fi or mobile data so CHIXUS can sync with the cloud.',
          };
          syncFinished = true;
          return;
        }

        // Pass 1: Live connectivity & latency check
        if (!cancelled) {
          setSyncPhaseLabel('Syncing network');
          targetCeiling = 38;
        }
        const initialSnap = await Promise.race([
          sharedNetworkConnectivityMonitor.checkNow({ force: true }),
          new Promise<null>((resolve) => setTimeout(() => resolve(null), 6000)),
        ]).catch(() => null);

        if (typeof navigator !== 'undefined' && navigator.onLine === false) {
          syncOutcome = {
            category: 'no_internet',
            reason:
              'Your internet connection dropped while connecting. Please restore Wi-Fi or mobile data and retry.',
          };
          syncFinished = true;
          return;
        }

        // Pass 2: Cloud backend sync (health, feed, notifications, or backend fallback reason)
        if (!cancelled) {
          setSyncPhaseLabel('Syncing cloud');
          targetCeiling = 78;
        }

        const wakeHintTimer = setTimeout(() => {
          if (!cancelled && !syncFinished) {
            setSyncPhaseLabel('Waking cloud');
          }
        }, 4000);

        if (onNetworkSyncRef.current) {
          let syncTimeout: ReturnType<typeof setTimeout> | null = null;
          let result: NetworkSyncResult;
          try {
            result = await Promise.race([
              onNetworkSyncRef.current(),
              new Promise<NetworkSyncResult>((resolve) => {
                syncTimeout = setTimeout(
                  () =>
                    resolve({
                      ok: false,
                      category: 'unreachable',
                      reason:
                        'CHIXUS Cloud did not respond after an extended wake-up period. This may be a sleeping server or an unstable connection. Please retry shortly.',
                    }),
                  140000
                );
              }),
            ]);
          } finally {
            if (syncTimeout) clearTimeout(syncTimeout);
            clearTimeout(wakeHintTimer);
          }

          if (result === false) {
            syncOutcome = {
              category: 'unreachable',
              reason: sanitizeCloudFallbackReason(undefined),
            };
            syncFinished = true;
            return;
          }

          if (result && typeof result === 'object' && result.ok === false) {
            syncOutcome = {
              category: result.category || 'server_reason',
              reason: sanitizeCloudFallbackReason(result.reason, result.statusCode),
              statusCode: result.statusCode,
            };
            syncFinished = true;
            return;
          }
        }

        // Pass 3: Confirm connectivity didn't report dead offline
        if (!cancelled) {
          setSyncPhaseLabel('Verifying node');
          targetCeiling = 96;
        }
        const finalSnap =
          initialSnap?.status === 'poor'
            ? await Promise.race([
                sharedNetworkConnectivityMonitor.checkNow({ force: true }),
                new Promise<null>((resolve) => setTimeout(() => resolve(null), 1500)),
              ]).catch(() => null)
            : initialSnap;

        if (
          finalSnap &&
          finalSnap.status === 'poor' &&
          typeof navigator !== 'undefined' &&
          navigator.onLine === false
        ) {
          syncOutcome = {
            category: 'no_internet',
            reason:
              'No active internet connection detected. CHIXUS requires a live cloud link rather than an offline session.',
          };
          syncFinished = true;
          return;
        }

        syncOutcome = null;
      } catch (err) {
        syncOutcome = {
          category:
            typeof navigator !== 'undefined' && navigator.onLine === false
              ? 'no_internet'
              : 'unreachable',
          reason:
            typeof navigator !== 'undefined' && navigator.onLine === false
              ? 'No active internet connection detected. Turn on Wi-Fi or mobile data to sync with CHIXUS Cloud.'
              : sanitizeCloudFallbackReason(err instanceof Error ? err.message : ''),
        };
      } finally {
        syncFinished = true;
        if (!syncOutcome) {
          targetCeiling = 100;
        }
      }
    };

    void runCloudSyncCheck();

    // Guaranteed timeout guard so slow connections fall back cleanly with a clear reason (never hangs forever)
    maxGuardTimer = setTimeout(() => {
      if (finalized || cancelled) return;
      if (syncFinished && !syncOutcome) {
        triggerSuccess();
      } else {
        triggerFailure(
          syncOutcome || {
            category:
              typeof navigator !== 'undefined' && navigator.onLine === false
                ? 'no_internet'
                : 'unreachable',
            reason:
              typeof navigator !== 'undefined' && navigator.onLine === false
                ? 'No internet connection detected. Please reconnect to enter CHIXUS.'
                : 'CHIXUS Cloud did not respond in time. Please check your internet connection or try again shortly.',
          }
        );
      }
    }, maxDurationMs);

    const tick = (now: number) => {
      if (cancelled || finalized) return;

      if (syncFinished && syncOutcome) {
        triggerFailure(syncOutcome);
        return;
      }

      const elapsed = now - startTime;
      const minTimeRatio = Math.min(1, elapsed / minDurationMs);

      const cap = syncFinished && !syncOutcome && minTimeRatio >= 1 ? 100 : Math.min(97, targetCeiling);
      const speed = syncFinished && !syncOutcome && minTimeRatio >= 1 ? 0.22 : 0.085;
      displayProgress = displayProgress + (cap - displayProgress) * speed;

      if (elapsed > 250 && displayProgress < Math.min(cap, minTimeRatio * 92)) {
        displayProgress = Math.min(cap, minTimeRatio * 92);
      }

      const rounded = Math.min(100, Math.max(0, Math.round(displayProgress)));
      setProgress((prev) => (rounded > prev ? rounded : prev));

      if (syncFinished && !syncOutcome && minTimeRatio >= 1 && rounded >= 99) {
        triggerSuccess();
        return;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      if (settleTimer) clearTimeout(settleTimer);
      if (fadeTimer) clearTimeout(fadeTimer);
      if (maxGuardTimer) clearTimeout(maxGuardTimer);
    };
  }, [minDurationMs, maxDurationMs]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      rx: Number((-ny * 14).toFixed(2)),
      ry: Number((nx * 14).toFixed(2)),
    });
  };

  const handlePointerLeave = () => {
    setTilt({ rx: 0, ry: 0 });
  };

  return (
    <div
      id="chixus-loading-splash"
      role="status"
      aria-live="polite"
      className={`chixus-loading-splash fixed inset-0 z-[999999] flex flex-col items-center justify-center overflow-hidden select-none transition-opacity duration-300 ${isFadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}
      style={{ backgroundColor: '#090A0E' }}
    >
      <div aria-hidden="true" className="chixus-splash-aura absolute inset-0 pointer-events-none">
        <div className="chixus-splash-swirl" />
        <div className="chixus-splash-mist" />
      </div>

      <div
        className="chixus-splash-stage relative flex h-[240px] w-[240px] items-center justify-center"
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
      >
        <div
          className="chixus-splash-tilt relative flex h-full w-full items-center justify-center"
          style={{ transform: `perspective(700px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)` }}
        >
          <svg className="chixus-splash-goo absolute h-[190px] w-[190px]" viewBox="0 0 190 190" aria-hidden="true">
            <defs>
              <filter id="chixus-metaball-goo" x="-45%" y="-45%" width="190%" height="190%">
                <feGaussianBlur in="SourceGraphic" stdDeviation="7" result="blur" />
                <feColorMatrix in="blur" mode="matrix" values="
                  1 0 0 0 0
                  0 1 0 0 0
                  0 0 1 0 0
                  0 0 0 22 -9" />
              </filter>
              <linearGradient id="chixus-goo-gradient" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="42%" stopColor="#22D3EE" />
                <stop offset="100%" stopColor="#A78BFA" />
              </linearGradient>
            </defs>
            <g className="chixus-vortex-ring chixus-vortex-ring-a" fill="none" stroke="#22D3EE" strokeWidth="2.2" opacity=".92"><ellipse cx="95" cy="95" rx="78" ry="35" /></g>
            <g className="chixus-vortex-ring chixus-vortex-ring-b" fill="none" stroke="#A78BFA" strokeWidth="1.8" opacity=".88"><ellipse cx="95" cy="95" rx="68" ry="27" /></g>
            <g className="chixus-goo-orbit" filter="url(#chixus-metaball-goo)" fill="url(#chixus-goo-gradient)">
              <circle cx="95" cy="95" r="47" />
              <circle className="chixus-goo-drop chixus-goo-drop-a" cx="95" cy="30" r="15" />
              <circle className="chixus-goo-drop chixus-goo-drop-b" cx="151" cy="112" r="13" />
              <circle className="chixus-goo-drop chixus-goo-drop-c" cx="42" cy="126" r="11" />
            </g>
          </svg>

          <div
            className={`chixus-cardiac-core relative z-10 h-[132px] w-[132px] overflow-hidden rounded-full ${isReady ? 'chixus-splash-logo-ready' : ''}`}
            style={{
              borderRadius: '9999px',
              backgroundColor: '#0B1018',
              boxShadow: '0 22px 48px rgba(0,0,0,.68), 0 0 34px rgba(34,211,238,.20), 0 0 48px rgba(167,139,250,.16), inset 0 0 0 1px rgba(255,255,255,.24)',
            }}
          >
            <img
              src={imgSrc}
              alt="CHIXUS"
              onError={() => { if (imgSrc !== '/asset/icon.jpg') setImgSrc('/asset/icon.jpg'); }}
              className="h-full w-full rounded-full object-cover"
            />
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-full" style={{ boxShadow: 'inset 0 0 0 1px rgba(255,255,255,.28)' }} />
            <div className="chixus-splash-sheen pointer-events-none absolute inset-0" />
          </div>
        </div>
      </div>

      <div className="relative z-10 mt-5 flex flex-col items-center text-center">
        <h1 className="pl-[0.26em] text-3xl font-semibold tracking-[0.26em] text-slate-100 sm:text-4xl" style={{ fontFamily: "'Space Grotesk', 'Chakra Petch', Georgia, serif" }}>
          CHIXUS
        </h1>
        {showRedirectStatus && (
          <p className="mt-2 text-xs tracking-[0.12em] text-slate-400">
            {isReady ? 'Ready' : 'loading, please wait'}
          </p>
        )}
        <div aria-hidden="true" className="mt-5 flex items-center justify-center gap-2.5">
          <span className="chixus-harmonic-dot-1 h-2 w-2 rounded-full" />
          <span className="chixus-harmonic-dot-2 h-2 w-2 rounded-full" />
          <span className="chixus-harmonic-dot-3 h-2 w-2 rounded-full" />
        </div>
      </div>
    </div>
  );
};
