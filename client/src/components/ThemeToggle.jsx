import { useTheme } from "../context/ThemeContext";

function ThemeIcon({ isDark }) {
  return (
    <span className="relative w-5 h-5 flex items-center justify-center">
      {/* Sun icon — shown in Dark Mode (click to switch to Light) */}
      <svg
        className={`absolute inset-0 m-auto w-[19px] h-[19px] text-slate-100 transition-transform duration-150 ${
          isDark ? "scale-100 opacity-100" : "scale-75 opacity-0"
        }`}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
      </svg>

      {/* Moon icon — shown in Light Mode (click to switch to Dark) */}
      <svg
        className={`absolute inset-0 m-auto w-[18px] h-[18px] text-[#1d1d1f] transition-transform duration-150 ${
          !isDark ? "scale-100 opacity-100" : "scale-75 opacity-0"
        }`}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
      </svg>
    </span>
  );
}

/**
 * Crisp, instant react.dev-style Dark/Light theme toggle button.
 */
export default function ThemeToggle({
  className = "",
  size = "md",
  variant = "icon",
}) {
  const { isDark, toggleTheme } = useTheme();

  const sizeClasses = {
    sm: "w-9 h-9",
    md: "w-10 h-10",
    lg: "w-11 h-11",
  };

  if (variant === "flat") {
    return (
      <button
        type="button"
        onClick={toggleTheme}
        aria-pressed={isDark}
        className={`relative rounded-full flex items-center justify-center text-[#1d1d1f] dark:text-white hover:bg-black/[0.05] dark:hover:bg-white/[0.08] active:scale-90 transition-[transform,background-color] duration-150 select-none touch-manipulation cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0071e3]/70 ${
          sizeClasses[size] || sizeClasses.sm
        } ${className}`}
        title={isDark ? "Use Light Mode" : "Use Dark Mode"}
        aria-label={isDark ? "Use Light Mode" : "Use Dark Mode"}
      >
        <ThemeIcon isDark={isDark} />
      </button>
    );
  }

  if (variant === "row") {
    return (
      <button
        type="button"
        onClick={toggleTheme}
        aria-pressed={isDark}
        className={`relative w-full min-h-[46px] py-2.5 px-4 rounded-2xl bg-black/[0.04] dark:bg-white/[0.06] hover:bg-black/[0.08] dark:hover:bg-white/[0.12] text-neutral-800 dark:text-neutral-200 text-xs font-semibold flex items-center justify-between border border-black/[0.06] dark:border-white/[0.08] active:scale-[0.98] transition-transform duration-150 select-none touch-manipulation cursor-pointer ${className}`}
        aria-label={isDark ? "Use Light Mode" : "Use Dark Mode"}
      >
        <div className="flex items-center gap-2.5">
          <span className="text-neutral-500 dark:text-neutral-400">Theme</span>
          <span className="font-bold text-neutral-900 dark:text-white">
            {isDark ? "Dark Mode" : "Light Mode"}
          </span>
        </div>
        <span className="w-8 h-8 rounded-full bg-black/[0.05] dark:bg-white/10 flex items-center justify-center">
          <ThemeIcon isDark={isDark} />
        </span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-pressed={isDark}
      className={`relative rounded-full flex items-center justify-center bg-black/[0.04] hover:bg-black/[0.08] dark:bg-white/[0.07] dark:hover:bg-white/[0.14] border border-black/[0.06] dark:border-white/[0.1] active:scale-95 transition-[transform,background-color] duration-150 select-none touch-manipulation cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0071e3]/70 ${
        sizeClasses[size] || sizeClasses.md
      } ${className}`}
      title={isDark ? "Use Light Mode" : "Use Dark Mode"}
      aria-label={isDark ? "Use Light Mode" : "Use Dark Mode"}
    >
      <ThemeIcon isDark={isDark} />
    </button>
  );
}
