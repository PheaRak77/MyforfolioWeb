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
const FALLBACK_FADE_MS = 480;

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
  // Literal pixel coordinates + unqualified ::view-transition-* selectors ensure
  // 100% compatibility on iOS 18+ Safari, Android Chrome, and Desktop browsers,
  // with Frame 0 already clipped (zero blank white flash).
  styleEl.textContent = toDark
    ? `
      @keyframes portfolio-vt-collapse {
        0% { clip-path: circle(${r}px at ${x}px ${y}px); }
        100% { clip-path: circle(0px at ${x}px ${y}px); }
      }
      ::view-transition-old(root) {
        z-index: 99999 !important;
        animation: portfolio-vt-collapse 580ms cubic-bezier(0.22, 1, 0.36, 1) both !important;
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
        animation: portfolio-vt-expand 580ms cubic-bezier(0.22, 1, 0.36, 1) both !important;
        mix-blend-mode: normal !important;
      }
    `;
}

function clearViewTransitionStyle() {
  const styleEl = document.getElementById(VT_STYLE_ID);
  if (styleEl) styleEl.textContent = "";
}

function spawnFallbackClickWave(x, y, toDark) {
  try {
    const maxDim = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y),
    );
    const wave = document.createElement("span");
    wave.className = `theme-click-wave ${
      toDark ? "theme-click-wave-dark" : "theme-click-wave-light"
    }`;
    wave.style.left = `${x}px`;
    wave.style.top = `${y}px`;
    wave.style.width = `${Math.ceil(maxDim * 2)}px`;
    wave.style.height = `${Math.ceil(maxDim * 2)}px`;
    document.body.appendChild(wave);
    const remove = () => wave.remove();
    wave.addEventListener("animationend", remove, { once: true });
    window.setTimeout(remove, 720);
  } catch {
    // ignore
  }
}

export const ThemeProvider = ({ children }) => {
  const [theme, setThemeState] = useState(readStoredTheme);
  const cleanupTimer = useRef(null);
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

  const runFallbackCrossfade = useCallback((nextTheme, origin) => {
    const root = document.documentElement;
    window.clearTimeout(cleanupTimer.current);
    root.classList.remove("theme-vt-active");
    clearViewTransitionStyle();
    root.classList.add("theme-transitioning");

    if (origin) {
      spawnFallbackClickWave(origin.x, origin.y, nextTheme === "dark");
    }

    applyThemeToDocument(nextTheme);
    setThemeState(nextTheme);

    cleanupTimer.current = window.setTimeout(() => {
      root.classList.remove("theme-transitioning");
    }, FALLBACK_FADE_MS + 60);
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

      // Use native View Transitions on ALL supporting browsers (Desktop, Android Chrome, iOS 18+ Safari)
      if (typeof document.startViewTransition === "function") {
        // Cleanly skip any previous in-flight transition so rapid taps stay crisp
        try {
          activeTransitionRef.current?.skipTransition?.();
        } catch {
          // ignore
        }

        const endRadius = Math.hypot(
          Math.max(x, window.innerWidth - x),
          Math.max(y, window.innerHeight - y),
        );

        window.clearTimeout(cleanupTimer.current);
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
          runFallbackCrossfade(nextTheme, origin);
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
        return;
      }

      // Universal smooth circular click wave + full-surface crossfade for iOS < 18 / Firefox
      runFallbackCrossfade(nextTheme, origin);
    },
    [commitThemeSync, runFallbackCrossfade, theme],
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
