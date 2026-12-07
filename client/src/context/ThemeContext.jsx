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
  const fallbackX = window.innerWidth / 2;
  const fallbackY = window.innerHeight / 2;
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

const VT_STYLE_ID = "portfolio-theme-vt-style";

function setViewTransitionStyle(x, y, endRadius, toDark) {
  let styleEl = document.getElementById(VT_STYLE_ID);
  if (!styleEl) {
    styleEl = document.createElement("style");
    styleEl.id = VT_STYLE_ID;
    document.head.appendChild(styleEl);
  }

  const r = Math.ceil(endRadius);
  styleEl.textContent = toDark
    ? `
      @keyframes portfolio-vt-collapse {
        0% { clip-path: circle(${r}px at ${x}px ${y}px); }
        100% { clip-path: circle(0px at ${x}px ${y}px); }
      }
      ::view-transition-old(root) {
        z-index: 99999 !important;
        animation: portfolio-vt-collapse 540ms cubic-bezier(0.22, 1, 0.36, 1) both !important;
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
        animation: portfolio-vt-expand 540ms cubic-bezier(0.22, 1, 0.36, 1) both !important;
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
  const swapTimerRef = useRef(null);
  const cleanupTimerRef = useRef(null);
  const activeRippleRef = useRef(null);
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
   * 60-120fps pure GPU-compositor circular ripple curtain for smartphones &
   * browsers without View Transitions. Animates ONLY `transform: scale()` and
   * `opacity` on a single layer (0 repaints, 0 clip-path CPU masks, 0 snapshot stall).
   */
  const runGpuRippleSwitch = useCallback((nextTheme, origin) => {
    window.clearTimeout(swapTimerRef.current);
    window.clearTimeout(cleanupTimerRef.current);
    if (activeRippleRef.current) {
      activeRippleRef.current.remove();
      activeRippleRef.current = null;
    }

    const toDark = nextTheme === "dark";
    const x = origin?.x ?? window.innerWidth / 2;
    const y = origin?.y ?? window.innerHeight / 2;
    const endRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y),
    );
    // Add 12% margin so the circle smoothly clears every rounded corner
    const diameter = Math.ceil(endRadius * 2.15);

    const ripple = document.createElement("div");
    ripple.className = `theme-mobile-ripple ${
      toDark ? "theme-mobile-ripple-dark" : "theme-mobile-ripple-light"
    }`;
    ripple.style.left = `${x}px`;
    ripple.style.top = `${y}px`;
    ripple.style.width = `${diameter}px`;
    ripple.style.height = `${diameter}px`;
    document.body.appendChild(ripple);
    activeRippleRef.current = ripple;

    // Phase 1 (0 -> 220ms): Smooth GPU scale(0 -> 1) circle expands from tap point
    let expandAnim;
    try {
      expandAnim = ripple.animate(
        [
          { transform: "translate3d(-50%, -50%, 0) scale(0)", opacity: 0.96 },
          { transform: "translate3d(-50%, -50%, 0) scale(1)", opacity: 1 },
        ],
        {
          duration: 220,
          easing: "cubic-bezier(0.22, 1, 0.36, 1)",
          fill: "forwards",
        },
      );
    } catch {
      ripple.remove();
      activeRippleRef.current = null;
      applyThemeToDocument(nextTheme);
      setThemeState(nextTheme);
      return;
    }

    // Phase 2 (~200ms): Swap theme instantly while covered by the solid ripple,
    // wait 2 frames for the new theme to finish painting, then fade out on GPU.
    swapTimerRef.current = window.setTimeout(() => {
      applyThemeToDocument(nextTheme);
      setThemeState(nextTheme);

      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => {
          if (activeRippleRef.current !== ripple) return;
          const fadeAnim = ripple.animate([{ opacity: 1 }, { opacity: 0 }], {
            duration: 210,
            easing: "cubic-bezier(0.22, 1, 0.36, 1)",
            fill: "forwards",
          });

          const remove = () => {
            if (activeRippleRef.current === ripple) {
              activeRippleRef.current = null;
            }
            ripple.remove();
          };

          fadeAnim.onfinish = remove;
          cleanupTimerRef.current = window.setTimeout(remove, 260);
        });
      });
    }, 200);

    expandAnim.oncancel = () => {
      ripple.remove();
    };
  }, []);

  const changeTheme = useCallback(
    (nextTheme, event) => {
      if (nextTheme === theme) return;

      const now = Date.now();
      if (now - lastSwitchTimeRef.current < 160) return;
      lastSwitchTimeRef.current = now;

      const root = document.documentElement;
      const origin = getTransitionOrigin(event);
      const { x, y } = origin;
      const toDark = nextTheme === "dark";

      // Smartphones / touchscreens: skip heavy 3x-DPR View Transition raster snapshots
      // & CPU clip-path masks; use our 100% GPU-composited circular ripple curtain.
      const isCompactOrTouch =
        window.innerWidth <= 768 ||
        window.matchMedia("(pointer: coarse)").matches ||
        /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);

      if (isCompactOrTouch || typeof document.startViewTransition !== "function") {
        runGpuRippleSwitch(nextTheme, origin);
        return;
      }

      // Desktop with View Transition API: silky directional circular reveal/collapse
      try {
        activeTransitionRef.current?.skipTransition?.();
      } catch {
        // ignore
      }

      const endRadius = Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y),
      );

      root.classList.remove("theme-transitioning");
      root.classList.add("theme-vt-active");
      setViewTransitionStyle(x, y, endRadius, toDark);

      let transition;
      try {
        transition = document.startViewTransition(() => {
          commitThemeSync(nextTheme);
        });
      } catch {
        root.classList.remove("theme-vt-active");
        clearViewTransitionStyle();
        runGpuRippleSwitch(nextTheme, origin);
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
    [commitThemeSync, runGpuRippleSwitch, theme],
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
