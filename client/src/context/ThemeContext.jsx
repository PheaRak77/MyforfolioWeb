import {
  createContext,
  useCallback,
  useContext,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { flushSync } from "react-dom";

const ThemeContext = createContext();
const STORAGE_KEY = "portfolio_theme";

function readStoredTheme() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === "light" || saved === "dark") return saved;
  } catch {
    // ignore
  }
  return "dark";
}

function applyThemeToDocument(theme) {
  const root = document.documentElement;
  const isDark = theme === "dark";
  root.classList.toggle("dark", isDark);
  root.classList.toggle("light", !isDark);
  root.style.colorScheme = theme;

  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute("content", isDark ? "#070b14" : "#fafafa");
  }

  try {
    localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    // ignore
  }
}

function getTransitionOrigin(event) {
  const fallbackX = window.innerWidth - 40;
  const fallbackY = 28;
  if (!event) return { x: fallbackX, y: fallbackY };

  const hasPointerCoords =
    typeof event.clientX === "number" &&
    typeof event.clientY === "number" &&
    (event.clientX !== 0 || event.clientY !== 0);

  if (
    event.currentTarget &&
    typeof event.currentTarget.getBoundingClientRect === "function"
  ) {
    const rect = event.currentTarget.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      // Compact icon orb: bloom from its exact center.
      if (rect.width <= 120) {
        return {
          x: Math.round(rect.left + rect.width / 2),
          y: Math.round(rect.top + rect.height / 2),
        };
      }
      // Full-width mobile drawer row: bloom from tap point or right-side icon orb.
      if (hasPointerCoords) {
        return {
          x: Math.round(event.clientX),
          y: Math.round(event.clientY),
        };
      }
      return {
        x: Math.round(rect.right - 32),
        y: Math.round(rect.top + rect.height / 2),
      };
    }
  }

  if (hasPointerCoords) {
    return { x: Math.round(event.clientX), y: Math.round(event.clientY) };
  }

  return { x: fallbackX, y: fallbackY };
}

function isSmartphoneOrTablet() {
  if (typeof window === "undefined") return false;
  const ua = navigator.userAgent || "";
  const isIpadOS =
    navigator.platform === "MacIntel" && (navigator.maxTouchPoints || 0) > 1;
  const hasCoarsePointer =
    window.matchMedia?.("(pointer: coarse)")?.matches || false;
  const isCompactViewport = window.innerWidth <= 1024;
  const isMobileOrTabletUA =
    /iPhone|iPad|iPod|Android|Tablet|PlayBook|Silk|Kindle/i.test(ua);

  return (
    isIpadOS || hasCoarsePointer || isCompactViewport || isMobileOrTabletUA
  );
}

const VT_STYLE_ID = "portfolio-theme-vt-style";

function setViewTransitionStyle(
  x,
  y,
  endRadius,
  toDark,
  { durationMs = 540, alwaysExpand = false } = {},
) {
  let styleEl = document.getElementById(VT_STYLE_ID);
  if (!styleEl) {
    styleEl = document.createElement("style");
    styleEl.id = VT_STYLE_ID;
    document.head.appendChild(styleEl);
  }

  const r = Math.ceil(endRadius);
  const useCollapse = !alwaysExpand && toDark;

  styleEl.textContent = useCollapse
    ? `
      @keyframes portfolio-vt-collapse {
        0% { clip-path: circle(${r}px at ${x}px ${y}px); }
        100% { clip-path: circle(0px at ${x}px ${y}px); }
      }
      ::view-transition-old(root) {
        z-index: 99999 !important;
        animation: portfolio-vt-collapse ${durationMs}ms cubic-bezier(0.22, 1, 0.36, 1) both !important;
        mix-blend-mode: normal !important;
      }
      ::view-transition-new(root) {
        z-index: 1 !important;
        animation: none !important;
        mix-blend-mode: normal !important;
      }
    `
    : `
      @keyframes portfolio-vt-expand {
        0% { clip-path: circle(0px at ${x}px ${y}px); }
        100% { clip-path: circle(${r}px at ${x}px ${y}px); }
      }
      ::view-transition-old(root) {
        z-index: 1 !important;
        animation: none !important;
        mix-blend-mode: normal !important;
      }
      ::view-transition-new(root) {
        z-index: 99999 !important;
        animation: portfolio-vt-expand ${durationMs}ms cubic-bezier(0.22, 1, 0.36, 1) both !important;
        mix-blend-mode: normal !important;
      }
    `;
}

function clearViewTransitionStyle() {
  const styleEl = document.getElementById(VT_STYLE_ID);
  if (styleEl) styleEl.textContent = "";
}

export const ThemeProvider = ({ children }) => {
  const [theme, setThemeState] = useState(readStoredTheme);
  const cleanupTimerRef = useRef(null);
  const activeTransitionRef = useRef(null);
  const lastSwitchTimeRef = useRef(0);

  useLayoutEffect(() => {
    applyThemeToDocument(theme);
  }, [theme]);

  const commitThemeSync = useCallback((nextTheme) => {
    applyThemeToDocument(nextTheme);
    flushSync(() => {
      setThemeState(nextTheme);
    });
  }, []);

  /**
   * Lightweight 200ms theme crossfade fallback for browsers without
   * View Transitions (e.g. older iOS Safari < 18 or Firefox Mobile).
   */
  const runNormalThemeFade = useCallback((nextTheme) => {
    const root = document.documentElement;
    window.clearTimeout(cleanupTimerRef.current);
    root.classList.remove("theme-vt-active");
    clearViewTransitionStyle();
    root.classList.add("theme-transitioning");

    applyThemeToDocument(nextTheme);
    setThemeState(nextTheme);

    cleanupTimerRef.current = window.setTimeout(() => {
      root.classList.remove("theme-transitioning");
    }, 240);
  }, []);

  const changeTheme = useCallback(
    (nextTheme, event) => {
      if (nextTheme === theme) return;

      const now = Date.now();
      if (now - lastSwitchTimeRef.current < 160) return;
      lastSwitchTimeRef.current = now;

      const root = document.documentElement;
      const prefersReducedMotion =
        window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ||
        false;

      if (prefersReducedMotion) {
        window.clearTimeout(cleanupTimerRef.current);
        root.classList.remove("theme-vt-active", "theme-transitioning");
        clearViewTransitionStyle();
        applyThemeToDocument(nextTheme);
        setThemeState(nextTheme);
        return;
      }

      if (typeof document.startViewTransition !== "function") {
        runNormalThemeFade(nextTheme);
        return;
      }

      const origin = getTransitionOrigin(event);
      const { x, y } = origin;
      const toDark = nextTheme === "dark";
      const isTouchOrTablet = isSmartphoneOrTablet();

      try {
        activeTransitionRef.current?.skipTransition?.();
      } catch {
        // ignore
      }

      const endRadius = Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y),
      );

      window.clearTimeout(cleanupTimerRef.current);
      root.classList.remove("theme-transitioning");
      root.classList.add("theme-vt-active");

      // Smartphone, iPad & Tablet: exact 380ms outward circular bloom from button
      // in both directions (matching shadowing-khmer-english-learning.vercel.app).
      // Desktop: keeps the existing 540ms directional expand/collapse transition.
      setViewTransitionStyle(x, y, endRadius, toDark, {
        durationMs: isTouchOrTablet ? 380 : 540,
        alwaysExpand: isTouchOrTablet,
      });

      let transition;
      try {
        transition = document.startViewTransition(() => {
          commitThemeSync(nextTheme);
        });
      } catch {
        root.classList.remove("theme-vt-active");
        clearViewTransitionStyle();
        runNormalThemeFade(nextTheme);
        return;
      }

      activeTransitionRef.current = transition;

      transition.finished
        .catch(() => {})
        .finally(() => {
          if (activeTransitionRef.current === transition) {
            activeTransitionRef.current = null;
            root.classList.remove("theme-vt-active");
            clearViewTransitionStyle();
          }
        });
    },
    [commitThemeSync, runNormalThemeFade, theme],
  );

  const toggleTheme = useCallback(
    (event) => changeTheme(theme === "dark" ? "light" : "dark", event),
    [changeTheme, theme],
  );

  const setTheme = useCallback(
    (newTheme, event) => {
      if (newTheme !== "dark" && newTheme !== "light") return;
      changeTheme(newTheme, event);
    },
    [changeTheme],
  );

  return (
    <ThemeContext.Provider
      value={{
        theme,
        isDark: theme === "dark",
        toggleTheme,
        setTheme,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return context;
};
