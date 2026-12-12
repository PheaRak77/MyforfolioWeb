import { useEffect, useState } from "react";
import { useNetworkStatus } from "../hooks/useNetworkStatus";
import { AppleSpinner } from "./AppleLoader";

export default function NetworkStatus() {
  const { isOnline, isSlow, slowReason, slowSince, wasOffline } =
    useNetworkStatus();
  const [dismissed, setDismissed] = useState(false);
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    if (!isSlow || !slowSince) {
      setElapsed(0);
      return undefined;
    }

    const updateElapsed = () =>
      setElapsed(Math.max(1, Math.floor((Date.now() - slowSince) / 1000)));
    updateElapsed();
    const timer = window.setInterval(updateElapsed, 1000);
    return () => window.clearInterval(timer);
  }, [isSlow, slowSince]);

  useEffect(() => {
    if (isSlow) setDismissed(false);
  }, [isSlow]);

  // 1. Reconnected Banner
  if (wasOffline && isOnline) {
    return (
      <div className="fixed top-5 left-1/2 -translate-x-1/2 z-[9999] animate-bounce-in">
        <div className="flex items-center gap-3 px-4 py-2.5 rounded-full bg-emerald-600 text-white font-medium text-sm shadow-xl border border-emerald-400/40">
          <span className="flex h-2.5 w-2.5 relative">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-white"></span>
          </span>
          <span>Back online! Reconnected to network.</span>
        </div>
      </div>
    );
  }

  // 2. Offline Mode
  if (!isOnline) {
    return (
      <div className="fixed top-5 left-1/2 -translate-x-1/2 z-[9999] animate-slide-down max-w-[92vw] w-auto">
        <div className="flex items-center gap-3.5 px-5 py-3 rounded-2xl bg-white/95 dark:bg-[#111520]/95 text-[#1d1d1f] dark:text-white border border-black/[0.08] dark:border-white/[0.12] shadow-2xl">
          <div className="relative flex items-center justify-center w-8 h-8 rounded-xl bg-red-500/12 text-[#d70015] dark:text-[#ff453a] shrink-0">
            <svg
              className="w-5 h-5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M18.364 5.636a9 9 0 010 12.728m0 0l-2.829-2.829m2.829 2.829L21 21M15.536 8.464a5 5 0 010 7.072m0 0l-2.829-2.829m-4.243 4.243a9 9 0 01-12.728-12.728m12.728 12.728L3 3m5.636 5.636a5 5 0 00-7.072 7.072"
              />
            </svg>
          </div>
          <div>
            <p className="text-sm font-semibold">No Internet Connection</p>
            <p className="text-xs text-[#6e6e73] dark:text-slate-400">
              Please check your network settings.
            </p>
          </div>
          <button
            onClick={() => window.location.reload()}
            className="ml-2 px-3 py-1.5 text-xs font-semibold rounded-full bg-[#0071e3] hover:bg-[#0077ed] text-white transition-colors"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  // 3. Slow Connection / Loading Indicator (Apple 12-Spoke Spinner)
  if (isSlow && !dismissed) {
    return (
      <div className="fixed bottom-4 sm:bottom-6 right-4 sm:right-6 z-[9999] animate-slide-up max-w-[360px] w-[calc(100vw-2rem)] sm:w-[calc(100vw-3rem)]">
        <div className="relative overflow-hidden rounded-2xl bg-white/95 dark:bg-[#111520]/95 backdrop-blur-xl border border-black/[0.08] dark:border-white/[0.12] p-4 shadow-[0_18px_48px_-14px_rgba(0,0,0,0.22)] dark:shadow-[0_22px_56px_-14px_rgba(0,0,0,0.7)] text-[#1d1d1f] dark:text-[#f5f5f7]">
          <div className="flex items-start gap-3.5">
            <div className="mt-0.5 flex items-center justify-center w-10 h-10 rounded-xl bg-[#f5f5f7] dark:bg-white/[0.07] border border-black/[0.05] dark:border-white/[0.08] shrink-0">
              <AppleSpinner
                size={24}
                duration={1.6}
                className="text-[#1d1d1f] dark:text-white"
              />
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[13px] font-semibold tracking-tight">
                  Loading slowly…
                </span>
                <button
                  onClick={() => setDismissed(true)}
                  className="text-[#6e6e73] dark:text-slate-400 hover:text-[#1d1d1f] dark:hover:text-white text-xs p-1 -mr-1 transition-colors"
                  aria-label="Dismiss notification"
                >
                  ✕
                </button>
              </div>

              <p className="text-xs text-[#6e6e73] dark:text-slate-400 mt-1 leading-relaxed">
                {slowReason ||
                  "Connection is slower than usual. Still loading your content…"}
              </p>

              {elapsed > 0 && (
                <div className="mt-2 flex items-center justify-between text-[11px] font-medium text-[#86868b] dark:text-slate-500">
                  <span>Please wait</span>
                  <span className="tabular-nums">{elapsed}s</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return null;
}
