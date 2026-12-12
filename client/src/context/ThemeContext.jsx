import {
  createContext,
  startTransition,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

const ThemeContext = createContext();
const STORAGE_KEY = "portfolio_theme";
const BLOOM_ID = "portfolio-gpu-theme-bloom";
const BLOOM_BASE_SIZE = 120; // 120x120px GPU texture (~57KB VRAM) scaled on compositor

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

/**
 * Creates or returns a tiny pre-warmed 120x120px GPU-composited circle layer.
 * Scaling a 120px disc with translate3d+scale costs ~57KB VRAM and 0ms readback,
 * avoiding iOS WebKit's 400-900ms startViewTransition IOSurface freeze on iPhones & iPads.
 */
function ensureBloomNode() {
  let node = document.getElementById(BLOOM_ID);
  if (!node) {
    node = document.createElement("div");
    node.id = BLOOM_ID;
    node.setAttribute("aria-hidden", "true");
    Object.assign(node.style, {
      position: "fixed",
      top: "0",
      left: "0",
      width: `${BLOOM_BASE_SIZE}px`,
      height: `${BLOOM_BASE_SIZE}px`,
      borderRadius: "50%",
      pointerEvents: "none",
      zIndex: "99999",
      opacity: "0",
      transform: "translate3d(-9999px, -9999px, 0) scale(0.01)",
      willChange: "transform, opacity",
      contain: "strict",
      visibility: "hidden",
    });
    document.body.appendChild(node);
  }
  return node;
}

export const ThemeProvider = ({ children }) => {
  const [theme, setThemeState] = useState(readStoredTheme);
  const effectiveThemeRef = useRef(theme);
  const cleanupTimerRef = useRef(null);
  const swapTimerRef = useRef(null);
  const activeTransitionRef = useRef(null);
  const bloomAnimRef = useRef(null);
  const lastSwitchTimeRef = useRef(0);

  useLayoutEffect(() => {
    effectiveThemeRef.current = theme;
    applyThemeToDocument(theme);
  }, [theme]);

  useEffect(() => {
    // Pre-warm the tiny GPU bloom layer on touch/tablet devices so the very first tap has 0ms latency
    if (isSmartphoneOrTablet()) {
      ensureBloomNode();
    }
    return () => {
      window.clearTimeout(cleanupTimerRef.current);
      window.clearTimeout(swapTimerRef.current);
      try {
        bloomAnimRef.current?.cancel?.();
      } catch {
        // ignore
      }
      const existing = document.getElementById(BLOOM_ID);
      if (existing) existing.remove();
    };
  }, []);

  /**
   * Lightweight 200ms theme crossfade fallback for browsers without
   * View Transitions (e.g. Firefox desktop).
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

  /**
   * Zero-latency GPU circular bloom for smartphones, iPads & tablets.
   * Starts animating on Frame 0 (0ms tap delay) via pure compositor transform+opacity,
   * swaps the theme cleanly under cover at peak expansion, then dissolves smoothly.
   */
  const runInstantTouchBloom = useCallback((nextTheme, x, y) => {
    window.clearTimeout(swapTimerRef.current);
    window.clearTimeout(cleanupTimerRef.current);
    try {
      bloomAnimRef.current?.cancel?.();
    } catch {
      // ignore
    }

    const node = ensureBloomNode();
    const toDark = nextTheme === "dark";
    const endRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y),
    );
    const half = BLOOM_BASE_SIZE / 2;
    const tx = Math.round(x - half);
    const ty = Math.round(y - half);
    const targetScale = Math.max(1, (endRadius / half) * 1.06);

    node.style.background = toDark ? "#070b14" : "#fafafa";
    node.style.visibility = "visible";

    // Phase 1: Instant 0ms GPU circular expand out from tapped button (195ms)
    const expandAnim = node.animate(
      [
        {
          transform: `translate3d(${tx}px, ${ty}px, 0) scale(0.05)`,
          opacity: 0.96,
        },
        {
          transform: `translate3d(${tx}px, ${ty}px, 0) scale(${targetScale.toFixed(3)})`,
          opacity: 1,
        },
      ],
      {
        duration: 195,
        easing: "cubic-bezier(0.22, 1, 0.36, 1)",
        fill: "forwards",
      },
    );
    bloomAnimRef.current = expandAnim;

    // Flip document theme cleanly once the circular wave covers the viewport (~165ms)
    swapTimerRef.current = window.setTimeout(() => {
      applyThemeToDocument(nextTheme);
      startTransition(() => {
        setThemeState(nextTheme);
      });
    }, 165);

    // Phase 2: Smooth 155ms GPU opacity dissolve revealing the crisp new theme
    expandAnim.finished
      .then(() => {
        const fadeAnim = node.animate(
          [
            {
              transform: `translate3d(${tx}px, ${ty}px, 0) scale(${targetScale.toFixed(3)})`,
              opacity: 1,
            },
            {
              transform: `translate3d(${tx}px, ${ty}px, 0) scale(${targetScale.toFixed(3)})`,
              opacity: 0,
            },
          ],
          {
            duration: 155,
            easing: "ease-out",
            fill: "forwards",
          },
        );
        bloomAnimRef.current = fadeAnim;
        return fadeAnim.finished;
      })
      .then(() => {
        node.style.visibility = "hidden";
        node.style.opacity = "0";
        node.style.transform = "translate3d(-9999px, -9999px, 0) scale(0.01)";
      })
      .catch(() => {});
  }, []);

  const changeTheme = useCallback(
    (nextTheme, event) => {
      if (nextTheme === effectiveThemeRef.current) return;

      const now = Date.now();
      if (now - lastSwitchTimeRef.current < 140) return;
      lastSwitchTimeRef.current = now;
      effectiveThemeRef.current = nextTheme;

      const root = document.documentElement;
      const prefersReducedMotion =
        window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ||
        false;

      if (prefersReducedMotion) {
        window.clearTimeout(cleanupTimerRef.current);
        window.clearTimeout(swapTimerRef.current);
        root.classList.remove("theme-vt-collapse", "theme-transitioning");
        applyThemeToDocument(nextTheme);
        setThemeState(nextTheme);
        return;
      }

      const { x, y } = getTransitionOrigin(event);
      const isTouchOrTablet = isSmartphoneOrTablet();

      // Smartphone, iPad & Tablet: 0ms-latency GPU circular bloom (bypasses iOS WebKit's
      // slow 400-900ms startViewTransition IOSurface snapshot stall on WebGL pages).
      if (isTouchOrTablet) {
        runInstantTouchBloom(nextTheme, x, y);
        return;
      }

      if (typeof document.startViewTransition !== "function") {
        runNormalThemeFade(nextTheme);
        return;
      }

      // Desktop: GPU-composited directional View Transition circular reveal/collapse
      const toDark = nextTheme === "dark";
      const useCollapse = toDark;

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
        transition = document.startViewTransition(() => {
          applyThemeToDocument(nextTheme);
        });
      } catch {
        root.classList.remove("theme-vt-collapse");
        runNormalThemeFade(nextTheme);
        return;
      }

      activeTransitionRef.current = transition;

      startTransition(() => {
        setThemeState(nextTheme);
      });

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
              duration: 500,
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
    [runInstantTouchBloom, runNormalThemeFade],
  );

  const toggleTheme = useCallback(
    (event) =>
      changeTheme(effectiveThemeRef.current === "dark" ? "light" : "dark", event),
    [changeTheme],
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
