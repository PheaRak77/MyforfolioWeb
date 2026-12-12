import { memo, useEffect, useState } from "react";

const BLADES = Array.from({ length: 12 }, (_, i) => i);

/**
 * Authentic iOS / macOS 12-blade radial activity indicator (pure CSS, 60fps).
 */
export const AppleSpinner = memo(function AppleSpinner({
  size = 20,
  className = "text-current",
}) {
  return (
    <span
      role="status"
      aria-label="Loading"
      style={{ width: size, height: size }}
      className={`relative inline-block flex-shrink-0 ${className}`}
    >
      {BLADES.map((i) => (
        <span
          key={i}
          aria-hidden="true"
          style={{
            transform: `rotate(${i * 30}deg) translateY(-135%)`,
            animationDelay: `${-1.2 + i * 0.1}s`,
          }}
          className="apple-spinner-blade absolute left-1/2 top-1/2 -ml-[1px] -mt-[14%] w-[2px] h-[28%] rounded-full bg-current"
        />
      ))}
    </span>
  );
});

/**
 * Minimal Apple-grade route / page loader (Pure White in Light Mode, Deep Dark in Dark Mode).
 */
export const ApplePageLoader = memo(function ApplePageLoader({
  label = "Loading",
}) {
  return (
    <div className="min-h-[100dvh] bg-[#fafafa] dark:bg-[#070b14] flex flex-col items-center justify-center p-6 select-none transition-colors">
      <div className="relative w-20 h-20 flex items-center justify-center">
        {/* Soft ambient halo */}
        <div
          aria-hidden="true"
          className="absolute inset-0 rounded-full bg-black/[0.04] dark:bg-white/[0.06] blur-xl"
        />
        {/* Outer static hairline track */}
        <div
          aria-hidden="true"
          className="absolute inset-0 rounded-full border border-black/[0.08] dark:border-white/[0.1]"
        />
        {/* Smooth orbiting Apple arc */}
        <svg
          className="absolute inset-0 w-full h-full apple-orbit-spin"
          viewBox="0 0 80 80"
          fill="none"
          aria-hidden="true"
        >
          <circle
            cx="40"
            cy="40"
            r="37"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeDasharray="68 170"
            className="text-[#1d1d1f] dark:text-white"
          />
        </svg>
        {/* Crisp centered monogram */}
        <span className="text-sm font-black tracking-tight text-[#1d1d1f] dark:text-white">
          YP
        </span>
      </div>

      {/* Sliding minimal capsule bar */}
      <div className="w-28 h-[3px] mt-6 rounded-full bg-black/[0.08] dark:bg-white/[0.12] overflow-hidden">
        <div className="h-full w-1/2 rounded-full bg-[#1d1d1f] dark:bg-white apple-bar-glide" />
      </div>

      {label && (
        <p className="mt-3 text-xs font-medium tracking-wide text-neutral-500 dark:text-slate-400">
          {label}
        </p>
      )}
    </div>
  );
});

const DEFAULT_SIGNUP_STEPS = [
  "Verifying your details…",
  "Creating your account…",
  "Securing your profile…",
];

const DEFAULT_SIGNIN_STEPS = [
  "Verifying credentials…",
  "Securing your session…",
];

/**
 * Sleek Apple-style glassmorphic loading & confirmation overlay for Sign Up / Sign In cards.
 */
export const AuthLoadingOverlay = memo(function AuthLoadingOverlay({
  status = "idle", // "idle" | "loading" | "success"
  mode = "signup", // "signup" | "signin"
}) {
  const steps = mode === "signup" ? DEFAULT_SIGNUP_STEPS : DEFAULT_SIGNIN_STEPS;
  const [stepIndex, setStepIndex] = useState(0);

  useEffect(() => {
    if (status !== "loading") {
      setStepIndex(0);
      return;
    }
    const id = window.setInterval(() => {
      setStepIndex((prev) => (prev + 1) % steps.length);
    }, 1150);
    return () => window.clearInterval(id);
  }, [status, steps.length]);

  if (status === "idle") return null;

  const isSuccess = status === "success";

  return (
    <div
      role="status"
      aria-live="polite"
      className="absolute inset-0 z-30 rounded-[28px] bg-white/95 dark:bg-[#0e121b]/94 backdrop-blur-xl flex flex-col items-center justify-center p-8 text-center animate-in fade-in duration-200"
    >
      {/* Orbital Apple Ring / Success Check Circle */}
      <div className="relative w-20 h-20 flex items-center justify-center">
        {/* Hairline Ring */}
        <div
          aria-hidden="true"
          className={`absolute inset-0 rounded-full border-2 transition-colors duration-400 ${
            isSuccess
              ? "border-emerald-500/60 dark:border-emerald-400/60"
              : "border-black/10 dark:border-white/15"
          }`}
        />

        {isSuccess ? (
          <div className="w-20 h-20 rounded-full bg-emerald-500/12 dark:bg-emerald-500/15 flex items-center justify-center animate-in zoom-in-95 duration-300">
            <svg
              className="w-9 h-9 text-emerald-600 dark:text-emerald-400"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.6"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M5 13l4 4L19 7" className="apple-check-draw" />
            </svg>
          </div>
        ) : (
          <>
            {/* Dual Counter-Orbiting Sleek Arcs */}
            <svg
              className="absolute inset-0 w-full h-full apple-orbit-spin text-[#0071e3] dark:text-white"
              viewBox="0 0 80 80"
              fill="none"
              aria-hidden="true"
            >
              <circle
                cx="40"
                cy="40"
                r="37"
                stroke="currentColor"
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeDasharray="64 170"
              />
            </svg>
            <svg
              className="absolute inset-2.5 w-[calc(100%-20px)] h-[calc(100%-20px)] apple-orbit-spin-reverse text-[#1d1d1f]/35 dark:text-white/45"
              viewBox="0 0 60 60"
              fill="none"
              aria-hidden="true"
            >
              <circle
                cx="30"
                cy="30"
                r="27"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeDasharray="36 140"
              />
            </svg>

            {/* Centered Minimal Icon */}
            <svg
              className="w-7 h-7 text-[#1d1d1f] dark:text-white/90"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              {mode === "signup" ? (
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.8}
                  d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                />
              ) : (
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.8}
                  d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                />
              )}
            </svg>
          </>
        )}
      </div>

      {/* Title & Animated Micro-Step Subtitle */}
      <h2 className="mt-6 text-lg sm:text-xl font-semibold tracking-tight text-[#1d1d1f] dark:text-white">
        {isSuccess
          ? mode === "signup"
            ? "Account Created"
            : "Signed In"
          : mode === "signup"
            ? "Creating Account"
            : "Signing In"}
      </h2>

      <p className="mt-1.5 text-xs sm:text-sm text-[#6e6e73] dark:text-slate-300/85 font-medium min-h-[20px] transition-opacity duration-300">
        {isSuccess ? "Redirecting you now…" : steps[stepIndex]}
      </p>

      {/* Smooth Apple Indeterminate Capsule Progress Bar */}
      <div className="w-40 h-[3px] mt-5 rounded-full bg-black/10 dark:bg-white/15 overflow-hidden">
        {isSuccess ? (
          <div className="h-full w-full rounded-full bg-emerald-500 dark:bg-emerald-400 transition-all duration-300" />
        ) : (
          <div className="h-full w-1/2 rounded-full bg-[#0071e3] dark:bg-white apple-bar-glide" />
        )}
      </div>
    </div>
  );
});

export default ApplePageLoader;

