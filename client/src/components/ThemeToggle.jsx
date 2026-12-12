import { useEffect, useRef, useState } from "react";
import { useTheme } from "../context/ThemeContext";

function ThemeIcons({ isDark }) {
  return (
    <div className="relative w-5 h-5 flex items-center justify-center">
      {/* Sun — visible in dark mode (tap to switch to Light) */}
      <svg
        className={`absolute inset-0 m-auto w-[18px] h-[18px] text-amber-300 transition-[transform,opacity] duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] ${
          isDark
            ? "rotate-0 scale-100 opacity-100"
            : "rotate-[140deg] scale-0 opacity-0"
        }`}
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
      >
        <g className={isDark ? "theme-sun-rays" : ""}>
          <path
            stroke="currentColor"
            strokeLinecap="round"
            strokeWidth="2.1"
            d="M12 2.4v1.7M12 19.9v1.7M4.93 4.93l1.2 1.2M17.87 17.87l1.2 1.2M2.4 12h1.7M19.9 12h1.7M4.93 19.07l1.2-1.2M17.87 6.13l1.2-1.2"
          />
        </g>
        <circle
          cx="12"
          cy="12"
          r="4.2"
          fill="currentColor"
          fillOpacity="0.32"
          stroke="currentColor"
          strokeWidth="2"
        />
      </svg>

      {/* Moon + subtle stars — visible in light mode (tap to switch to Dark) */}
      <svg
        className={`absolute inset-0 m-auto w-[18px] h-[18px] text-indigo-900 transition-[transform,opacity] duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] ${
          !isDark
            ? "rotate-0 scale-100 opacity-100"
            : "-rotate-[120deg] -translate-x-1 scale-0 opacity-0"
        }`}
        viewBox="0 0 24 24"
        fill="currentColor"
        aria-hidden="true"
      >
        <path d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
        <circle cx="17.5" cy="6.2" r="1.15" className="opacity-80" />
        <circle cx="20.2" cy="9.4" r="0.75" className="opacity-65" />
      </svg>
    </div>
  );
}

/**
 * Smooth dark/light theme toggle button with spring click animation,
 * solar/lunar shockwave burst, and directional circular theme reveal.
 */
export default function ThemeToggle({
  className = "",
  size = "md",
  variant = "icon",
}) {
  const { isDark, toggleTheme } = useTheme();
  const [burst, setBurst] = useState(null);
  const burstTimerRef = useRef(null);

  useEffect(
    () => () => {
      window.clearTimeout(burstTimerRef.current);
    },
    [],
  );

  const handleClick = (e) => {
    const switchingToLight = isDark;
    window.clearTimeout(burstTimerRef.current);
    toggleTheme(e);

    // Keep mobile/iPad theme taps 100% stutter-free (skip extra ring DOM mounts
    // while the GPU circular View Transition is blooming).
    const isTouchOrTablet =
      window.innerWidth <= 1024 ||
      window.matchMedia?.("(pointer: coarse)")?.matches;
    if (isTouchOrTablet) return;

    window.requestAnimationFrame(() => {
      setBurst({ id: Date.now(), toLight: switchingToLight });
      burstTimerRef.current = window.setTimeout(() => {
        setBurst(null);
      }, 650);
    });
  };

  const sizeClasses = {
    sm: "w-9 h-9",
    md: "w-10 h-10",
    lg: "w-11 h-11",
  };

  if (variant === "row") {
    return (
      <button
        type="button"
        onClick={handleClick}
        aria-pressed={isDark}
        className={`relative overflow-hidden w-full min-h-[46px] py-2.5 px-4 rounded-2xl bg-black/[0.04] dark:bg-white/[0.06] hover:bg-black/[0.08] dark:hover:bg-white/[0.12] text-neutral-800 dark:text-neutral-200 text-xs font-semibold flex items-center justify-between border border-black/[0.06] dark:border-white/[0.08] active:scale-[0.97] transition-all duration-300 shadow-sm group select-none touch-manipulation cursor-pointer ${className}`}
        aria-label="Toggle Dark and Light Mode"
      >
        <div className="flex items-center gap-2.5">
          <span className="text-neutral-500 dark:text-neutral-400">Theme</span>
          <span className="font-bold text-neutral-900 dark:text-white">
            {isDark ? "Dark Mode" : "Light Mode"}
          </span>
        </div>
        <div
          className={`relative w-8 h-8 rounded-full bg-black/5 dark:bg-white/10 flex items-center justify-center ${
            burst ? "animate-theme-click-pop" : ""
          }`}
        >
          <span
            aria-hidden="true"
            className={`absolute inset-0 rounded-full transition-colors duration-500 ${
              isDark ? "bg-amber-400/20" : "bg-indigo-500/15"
            }`}
          />
          {burst && (
            <span
              key={burst.id}
              aria-hidden="true"
              className={`absolute inset-0 rounded-full pointer-events-none ${
                burst.toLight
                  ? "animate-theme-ring-burst"
                  : "animate-theme-ring-burst-cool"
              }`}
            />
          )}
          <ThemeIcons isDark={isDark} />
        </div>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-pressed={isDark}
      className={`relative group rounded-full liquid-glass-pill transition-transform duration-300 flex items-center justify-center active:scale-90 hover:scale-105 select-none touch-manipulation cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/70 ${
        burst ? "animate-theme-click-pop" : ""
      } ${sizeClasses[size] || sizeClasses.md} ${className}`}
      title={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
      aria-label={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
    >
      {/* Soft GPU-free radial aura inside orb */}
      <span
        aria-hidden="true"
        className={`absolute inset-0 rounded-full transition-opacity duration-300 ${
          isDark
            ? "opacity-75 group-hover:opacity-100"
            : "opacity-60 group-hover:opacity-100"
        }`}
        style={{
          background: isDark
            ? "radial-gradient(circle, rgba(251,191,36,0.28), transparent 72%)"
            : "radial-gradient(circle, rgba(99,102,241,0.20), transparent 72%)",
        }}
      />

      {/* Click shockwave rings (visible on every click/tap) */}
      {burst && (
        <span
          key={burst.id}
          aria-hidden="true"
          className={`absolute inset-0 rounded-full pointer-events-none ${
            burst.toLight
              ? "animate-theme-ring-burst"
              : "animate-theme-ring-burst-cool"
          }`}
        />
      )}
      {burst && (
        <span
          key={`${burst.id}-inner`}
          aria-hidden="true"
          className={`absolute inset-0 rounded-full pointer-events-none ${
            burst.toLight
              ? "animate-theme-flash-warm"
              : "animate-theme-flash-cool"
          }`}
        />
      )}

      <ThemeIcons isDark={isDark} />
    </button>
  );
}
