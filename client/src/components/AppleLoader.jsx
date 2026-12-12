import { memo, useEffect, useState } from "react";

const SPOKES = Array.from({ length: 12 }, (_, i) => i);

/**
 * Classic iOS / macOS 12-spoke radial activity indicator (pure SVG + CSS).
 * Plump rounded capsule spokes fading smoothly clockwise at a calm, slow cadence.
 */
export const AppleSpinner = memo(function AppleSpinner({
  size = 22,
  duration = 1.6,
  className = "text-current",
}) {
  return (
    <svg
      role="status"
      aria-label="Loading"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      className={`inline-block flex-shrink-0 ${className}`}
    >
      {SPOKES.map((i) => (
        <rect
          key={i}
          x="10.85"
          y="1.4"
          width="2.3"
          height="6.2"
          rx="1.15"
          transform={`rotate(${i * 30} 12 12)`}
          className="apple-spinner-spoke"
          style={{
            animationDuration: `${duration}s`,
            animationDelay: `${-((1 - i / 12) * duration).toFixed(3)}s`,
          }}
        />
      ))}
    </svg>
  );
});

/**
 * Minimal Apple-grade route / page loader with slow 12-spoke spinner.
 */
export const ApplePageLoader = memo(function ApplePageLoader({
  label = "Loading…",
}) {
  return (
    <div className="min-h-[100dvh] bg-[#fafafa] dark:bg-[#070b14] flex flex-col items-center justify-center p-6 select-none">
      <AppleSpinner
        size={40}
        duration={1.6}
        className="text-[#1d1d1f] dark:text-white"
      />
      {label && (
        <p className="mt-4 text-xs font-medium tracking-wide text-[#6e6e73] dark:text-slate-400">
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
      <div className="relative w-16 h-16 flex items-center justify-center">
        {isSuccess ? (
          <div className="w-16 h-16 rounded-full bg-emerald-500/12 dark:bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center animate-in zoom-in-95 duration-300">
            <svg
              className="w-8 h-8 text-emerald-600 dark:text-emerald-400"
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
          <AppleSpinner
            size={44}
            duration={1.6}
            className="text-[#1d1d1f] dark:text-white"
          />
        )}
      </div>

      <h2 className="mt-5 text-lg sm:text-xl font-semibold tracking-tight text-[#1d1d1f] dark:text-white">
        {isSuccess
          ? mode === "signup"
            ? "Account Created"
            : "Signed In"
          : mode === "signup"
            ? "Creating Account"
            : "Signing In"}
      </h2>

      <p className="mt-1.5 text-xs sm:text-sm text-[#6e6e73] dark:text-slate-300/85 font-medium min-h-[20px]">
        {isSuccess ? "Redirecting you now…" : steps[stepIndex]}
      </p>
    </div>
  );
});

export default ApplePageLoader;
