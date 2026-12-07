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
const VIEW_TRANSITION_MS = 650;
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

  // Prefer the exact center of the toggle button so clicks and keyboard taps
  // always bloom symmetrically from the sun/moon orb.
  if (
    event.currentTarget &&
    typeof event.currentTarget.getBoundingClientRect === "function"
  ) {
    const rect = event.currentTarget.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      return {
        x: rect.left + rect.width / 2,
        y: rect.top + rect.height / 2,
      };
    }
  }

  if (
    typeof event.clientX === "number" &&
    (event.clientX !== 0 || event.clientY !== 0)
  ) {
    return { x: event.clientX, y: event.clientY };
  }

  return { x: fallbackX, y: fallbackY };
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
    wave.style.width = `${maxDim * 2}px`;
    wave.style.height = `${maxDim * 2}px`;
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
    root.classList.remove("theme-vt-active", "theme-vt-to-dark");
    root.classList.add("theme-transitioning");

    if (origin) {
      spawnFallbackClickWave(origin.x, origin.y, nextTheme === "dark");
    }

    applyThemeToDocument(nextTheme);
    setThemeState(nextTheme);

    cleanupTimer.current = window.setTimeout(() => {
      root.classList.remove("theme-transitioning");
    }, FALLBACK_FADE_MS + 40);
  }, []);

  const changeTheme = useCallback(
    (nextTheme, event) => {
      if (nextTheme === theme) return;

      const now = Date.now();
      if (now - lastSwitchTimeRef.current < 160) return;
      lastSwitchTimeRef.current = now;

      const root = document.documentElement;
      const reduceMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;

      if (reduceMotion) {
        applyThemeToDocument(nextTheme);
        setThemeState(nextTheme);
        return;
      }

      const origin = getTransitionOrigin(event);
      const { x, y } = origin;
      const toDark = nextTheme === "dark";

      // iOS WebKit can flash snapshot tiles if a full-page View Transition fires
      // mid-momentum scroll; give iOS our full-surface crossfade + radial wave.
      const isIOSWebKit =
        /iPhone|iPad|iPod/i.test(navigator.userAgent) ||
        (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

      const canUseViewTransition =
        typeof document.startViewTransition === "function" && !isIOSWebKit;

      if (canUseViewTransition) {
        // Cleanly skip any previous in-flight transition so rapid toggles stay crisp
        try {
          activeTransitionRef.current?.skipTransition?.();
        } catch {
          // ignore
        }

        window.clearTimeout(cleanupTimer.current);
        root.classList.remove("theme-transitioning");
        root.classList.add("theme-vt-active");
        root.classList.toggle("theme-vt-to-dark", toDark);

        const endRadius = Math.hypot(
          Math.max(x, window.innerWidth - x),
          Math.max(y, window.innerHeight - y),
        );

        let transition;
        try {
          transition = document.startViewTransition(() => {
            commitThemeSync(nextTheme);
          });
        } catch {
          root.classList.remove("theme-vt-active", "theme-vt-to-dark");
          runFallbackCrossfade(nextTheme, origin);
          return;
        }

        activeTransitionRef.current = transition;

        transition.ready
          .then(() => {
            const clipPath = [
              `circle(0px at ${x}px ${y}px)`,
              `circle(${endRadius}px at ${x}px ${y}px)`,
            ];

            // Dark -> Light: sunrise circle blooms outward from the click point.
            // Light -> Dark: daylight smoothly collapses back into the moon button.
            document.documentElement.animate(
              {
                clipPath: toDark ? [...clipPath].reverse() : clipPath,
              },
              {
                duration: VIEW_TRANSITION_MS,
                easing: "cubic-bezier(0.22, 1, 0.36, 1)",
                pseudoElement: toDark
                  ? "::view-transition-old(root)"
                  : "::view-transition-new(root)",
              },
            );
          })
          .catch(() => {
            // Transition was skipped or aborted — DOM already updated cleanly
          });

        transition.finished
          .catch(() => {})
          .finally(() => {
            if (activeTransitionRef.current === transition) {
              activeTransitionRef.current = null;
            }
            root.classList.remove("theme-vt-active", "theme-vt-to-dark");
          });
        return;
      }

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
