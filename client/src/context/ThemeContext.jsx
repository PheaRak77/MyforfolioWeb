import {
  createContext,
  startTransition,
  useCallback,
  useContext,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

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
      if (rect.width <= 120) {
        return {
          x: Math.round(rect.left + rect.width / 2),
          y: Math.round(rect.top + rect.height / 2),
        };
      }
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

export const ThemeProvider = ({ children }) => {
  const [theme, setThemeState] = useState(readStoredTheme);
  const cleanupTimerRef = useRef(null);
  const activeTransitionRef = useRef(null);
  const lastSwitchTimeRef = useRef(0);

  useLayoutEffect(() => {
    applyThemeToDocument(theme);
  }, [theme]);

  /**
   * Lightweight 200ms theme crossfade fallback for browsers without
   * View Transitions (e.g. older iOS Safari < 18 or Firefox Mobile).
   */
  const runNormalThemeFade = useCallback((nextTheme) => {
    const root = document.documentElement;
    window.clearTimeout(cleanupTimerRef.current);
    root.classList.remove("theme-vt-collapse");
    root.classList.add("theme-transitioning");

    applyThemeToDocument(nextTheme);
    startTransition(() => {
      setThemeState(nextTheme);
    });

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
        root.classList.remove("theme-vt-collapse", "theme-transitioning");
        applyThemeToDocument(nextTheme);
        setThemeState(nextTheme);
        return;
      }

      if (typeof document.startViewTransition !== "function") {
        runNormalThemeFade(nextTheme);
        return;
      }

      const { x, y } = getTransitionOrigin(event);
      const toDark = nextTheme === "dark";
      const isTouchOrTablet = isSmartphoneOrTablet();
      const useCollapse = !isTouchOrTablet && toDark;

      try {
        activeTransitionRef.current?.skipTransition?.();
      } catch {
        // ignore
      }

      const endRadius = Math.ceil(
        Math.hypot(
          Math.max(x, window.innerWidth - x),
          Math.max(y, window.innerHeight - y),
        ),
      );

      window.clearTimeout(cleanupTimerRef.current);
      root.classList.remove("theme-transitioning");
      root.classList.toggle("theme-vt-collapse", useCollapse);

      let transition;
      try {
        // Only flip root classes synchronously inside startViewTransition (sub-1ms).
        // Zero <style> injection, zero universal * recalc, zero flushSync blocking.
        transition = document.startViewTransition(() => {
          applyThemeToDocument(nextTheme);
        });
      } catch {
        root.classList.remove("theme-vt-collapse");
        runNormalThemeFade(nextTheme);
        return;
      }

      activeTransitionRef.current = transition;

      // Sync React state without blocking the View Transition snapshot capture.
      startTransition(() => {
        setThemeState(nextTheme);
      });

      // Pure GPU-composited Web Animation (exact ShadowingKhmer 360ms outward
      // circular bloom on smartphones/iPads/tablets; 500ms directional on desktop).
      transition.ready
        .then(() => {
          const clipExpand = [
            `circle(0px at ${x}px ${y}px)`,
            `circle(${endRadius}px at ${x}px ${y}px)`,
          ];
          document.documentElement.animate(
            {
              clipPath: useCollapse ? clipExpand.slice().reverse() : clipExpand,
            },
            {
              duration: isTouchOrTablet ? 360 : 500,
              easing: "cubic-bezier(0.22, 1, 0.36, 1)",
              fill: "both",
              pseudoElement: useCollapse
                ? "::view-transition-old(root)"
                : "::view-transition-new(root)",
            },
          );
        })
        .catch(() => {});

      transition.finished
        .catch(() => {})
        .finally(() => {
          if (activeTransitionRef.current === transition) {
            activeTransitionRef.current = null;
            root.classList.remove("theme-vt-collapse");
          }
        });
    },
    [runNormalThemeFade, theme],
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
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return ctx;
};
