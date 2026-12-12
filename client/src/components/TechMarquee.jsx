import { memo, useEffect, useRef, useState } from "react";
import { getSkillIconUrl } from "../utils/skillIcons";

const MARQUEE_ITEMS = [
  { name: "React", lookup: "react" },
  { name: "Node.js", lookup: "node" },
  { name: "JavaScript", lookup: "javascript" },
  { name: "Tailwind CSS", lookup: "tailwindcss" },
  { name: "PostgreSQL", lookup: "postgresql" },
  { name: "Express.js", lookup: "express" },
  { name: "Bootstrap", lookup: "bootstrap" },
  { name: "Git", lookup: "git" },
  { name: "GitHub", lookup: "github" },
  { name: "HTML5", lookup: "html5" },
  { name: "CSS3", lookup: "css3" },
  { name: "Python", lookup: "python" },
  { name: "Vite", lookup: "vite" },
  { name: "Docker", lookup: "docker" },
];

function wrapOffset(value, period) {
  if (period <= 0) return 0;
  let r = value % period;
  if (r > 0) r -= period;
  return r;
}

const AsteriskSeparator = memo(function AsteriskSeparator() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="w-3.5 h-3.5 sm:w-4 sm:h-4 flex-shrink-0 text-white/55 dark:text-neutral-900/55"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
    >
      <path d="M12 3.5v17M3.5 12h17M5.99 5.99l12.02 12.02M18.01 5.99L5.99 18.01" />
    </svg>
  );
});

const MarqueeTechItem = memo(function MarqueeTechItem({
  tech,
  onJumpToSkills,
  interactive,
}) {
  const [failed, setFailed] = useState(false);
  const iconUrl = !failed ? getSkillIconUrl(tech.lookup) : null;

  const content = (
    <>
      {iconUrl && (
        <img
          src={iconUrl}
          alt={interactive ? tech.name : ""}
          className="w-5 h-5 sm:w-6 sm:h-6 lg:w-7 lg:h-7 object-contain invert brightness-200 dark:invert-0 dark:brightness-100 select-none pointer-events-none flex-shrink-0"
          loading="eager"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
        />
      )}
      <span className="text-[15px] sm:text-lg lg:text-[22px] font-medium tracking-[-0.02em] whitespace-nowrap leading-none text-white dark:text-neutral-950">
        {tech.name}
      </span>
    </>
  );

  return (
    <div className="inline-flex items-center gap-5 sm:gap-7 lg:gap-9 flex-shrink-0">
      {interactive ? (
        <a
          href="#skills"
          onClick={onJumpToSkills}
          title={`Explore ${tech.name} in Skills`}
          className="inline-flex items-center gap-2 sm:gap-2.5 px-1 py-1 rounded-lg opacity-95 hover:opacity-70 transition-opacity duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
        >
          {content}
        </a>
      ) : (
        <span className="inline-flex items-center gap-2 sm:gap-2.5 px-1 py-1 opacity-95">
          {content}
        </span>
      )}
      <AsteriskSeparator />
    </div>
  );
});

const MarqueeTrackContent = memo(function MarqueeTrackContent({
  onJumpToSkills,
  measureRef,
  interactive,
}) {
  return (
    <div className="flex items-center w-max will-change-transform">
      {[0, 1, 2].map((copyIdx) => (
        <div
          key={copyIdx}
          ref={copyIdx === 0 ? measureRef : undefined}
          aria-hidden={copyIdx > 0 || !interactive ? "true" : undefined}
          className="flex items-center gap-5 sm:gap-7 lg:gap-9 pr-5 sm:pr-7 lg:pr-9 flex-shrink-0"
        >
          {MARQUEE_ITEMS.map((tech) => (
            <MarqueeTechItem
              key={`${copyIdx}-${tech.name}`}
              tech={tech}
              onJumpToSkills={onJumpToSkills}
              interactive={interactive && copyIdx === 0}
            />
          ))}
        </div>
      ))}
    </div>
  );
});

/**
 * 3D Bending Marquee (inspired by React Bits Pro Bending Marquee).
 * - Seamless 3-panel concave folded ribbon (left wing + flat center + right wing)
 *   where the scrolling tech icons & typography physically bend around both 3D seams.
 * - Pure GPU translate3d + rotateY with scroll-velocity bend coupling, auto-pauses
 *   when off-screen, and crisp high-contrast styling in both Dark & Light modes.
 */
const TechMarquee = memo(function TechMarquee({ onJumpToSkills }) {
  const sectionRef = useRef(null);
  const leftPanelRef = useRef(null);
  const centerPanelRef = useRef(null);
  const rightPanelRef = useRef(null);
  const leftTrackRef = useRef(null);
  const centerTrackRef = useRef(null);
  const rightTrackRef = useRef(null);
  const measureGroupRef = useRef(null);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const prefersReducedMotion =
      window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches || false;

    const dims = {
      leftW: 240,
      centerW: 420,
      period: 1800,
      baseAngle: window.innerWidth <= 640 ? 22 : 27,
      baseSpeed: window.innerWidth <= 640 ? 48 : 64,
    };

    const state = {
      offset: 0,
      scrollBoost: 0,
      bendExtra: 0,
      hovering: false,
      lastScrollY: window.scrollY || 0,
      lastTime: 0,
      visible: true,
    };

    const measure = () => {
      dims.leftW = leftPanelRef.current?.offsetWidth || 240;
      dims.centerW = centerPanelRef.current?.offsetWidth || 420;
      dims.period = measureGroupRef.current?.offsetWidth || 1800;
      dims.baseAngle = window.innerWidth <= 640 ? 25 : window.innerWidth <= 1024 ? 26 : 28;
      dims.baseSpeed = window.innerWidth <= 640 ? 48 : 64;
      applyTransforms();
    };

    const applyTransforms = () => {
      const p = dims.period;
      if (p <= 0) return;

      const xLeft = wrapOffset(state.offset, p);
      const xCenter = wrapOffset(state.offset - dims.leftW, p);
      const xRight = wrapOffset(state.offset - dims.leftW - dims.centerW, p);

      if (leftTrackRef.current) {
        leftTrackRef.current.style.transform = `translate3d(${xLeft.toFixed(2)}px, 0, 0)`;
      }
      if (centerTrackRef.current) {
        centerTrackRef.current.style.transform = `translate3d(${xCenter.toFixed(2)}px, 0, 0)`;
      }
      if (rightTrackRef.current) {
        rightTrackRef.current.style.transform = `translate3d(${xRight.toFixed(2)}px, 0, 0)`;
      }

      const angle = dims.baseAngle + state.bendExtra;
      if (leftPanelRef.current) {
        leftPanelRef.current.style.transform = `rotateY(${angle.toFixed(2)}deg)`;
      }
      if (rightPanelRef.current) {
        rightPanelRef.current.style.transform = `rotateY(${(-angle).toFixed(2)}deg)`;
      }
    };

    const handleScroll = () => {
      const y = window.scrollY || 0;
      const delta = y - state.lastScrollY;
      state.lastScrollY = y;
      if (prefersReducedMotion || !state.visible) return;

      const clampedDelta = Math.max(-90, Math.min(90, delta));
      state.scrollBoost = Math.max(
        -240,
        Math.min(240, state.scrollBoost + clampedDelta * 2.2),
      );
      state.bendExtra = Math.min(10, state.bendExtra + Math.abs(clampedDelta) * 0.08);
    };

    const handleMouseEnter = () => {
      state.hovering = true;
    };
    const handleMouseLeave = () => {
      state.hovering = false;
    };

    let rafId = 0;
    const tick = (now) => {
      rafId = 0;
      if (!state.visible || document.hidden || prefersReducedMotion) {
        state.lastTime = 0;
        return;
      }

      const dt = state.lastTime
        ? Math.min(0.05, Math.max(0.004, (now - state.lastTime) / 1000))
        : 0.016;
      state.lastTime = now;

      const decay = Math.exp(-5.5 * dt);
      state.scrollBoost *= decay;
      state.bendExtra *= Math.exp(-4.5 * dt);

      const targetBase = state.hovering ? dims.baseSpeed * 0.28 : dims.baseSpeed;
      state.offset = wrapOffset(
        state.offset - (targetBase + state.scrollBoost) * dt,
        dims.period,
      );

      applyTransforms();
      rafId = window.requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (!rafId && !prefersReducedMotion && state.visible && !document.hidden) {
        state.lastTime = 0;
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const stopLoop = () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const io = new IntersectionObserver(
      (entries) => {
        state.visible = entries[0]?.isIntersecting ?? true;
        if (state.visible) startLoop();
        else stopLoop();
      },
      { rootMargin: "120px" },
    );
    io.observe(section);

    const ro = new ResizeObserver(measure);
    ro.observe(section);
    if (measureGroupRef.current) ro.observe(measureGroupRef.current);

    const handleVisibility = () => {
      if (document.hidden) stopLoop();
      else startLoop();
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    document.addEventListener("visibilitychange", handleVisibility);
    section.addEventListener("mouseenter", handleMouseEnter, { passive: true });
    section.addEventListener("mouseleave", handleMouseLeave, { passive: true });

    measure();
    if (!prefersReducedMotion) startLoop();

    return () => {
      stopLoop();
      io.disconnect();
      ro.disconnect();
      window.removeEventListener("scroll", handleScroll);
      document.removeEventListener("visibilitychange", handleVisibility);
      section.removeEventListener("mouseenter", handleMouseEnter);
      section.removeEventListener("mouseleave", handleMouseLeave);
    };
  }, []);

  return (
    <section
      ref={sectionRef}
      aria-label="Technologies & Frameworks"
      className="bending-marquee-section relative w-screen left-1/2 -translate-x-1/2 -mt-2 sm:-mt-4 py-6 sm:py-9 lg:py-11 overflow-hidden select-none"
    >
      <div className="bending-marquee-stage relative w-full flex items-center justify-center">
        <div className="bending-marquee-ribbon relative flex items-stretch w-full h-[54px] sm:h-[66px] lg:h-[78px]">
          {/* LEFT 3D BENT WING (angles forward toward viewer from left crease) */}
          <div
            ref={leftPanelRef}
            className="bending-marquee-wing bending-marquee-wing-left relative flex-none w-[30%] h-full overflow-hidden flex items-center bg-[#0b0f19] dark:bg-white shadow-[0_14px_34px_-12px_rgba(0,0,0,0.35)] dark:shadow-[0_16px_40px_-10px_rgba(0,0,0,0.65)]"
          >
            <div ref={leftTrackRef} className="will-change-transform">
              <MarqueeTrackContent
                onJumpToSkills={onJumpToSkills}
                interactive={false}
              />
            </div>
            {/* Sculpted 3D inner crease shading */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-l from-white/[0.11] via-white/[0.02] to-transparent dark:from-black/[0.09] dark:via-black/[0.02] dark:to-transparent"
            />
          </div>

          {/* CENTER FLAT PANEL (recessed focal window, pixel-seamless with wings) */}
          <div
            ref={centerPanelRef}
            className="bending-marquee-center relative flex-none w-[40%] h-full overflow-hidden flex items-center bg-[#0b0f19] dark:bg-white shadow-[0_14px_34px_-12px_rgba(0,0,0,0.35)] dark:shadow-[0_16px_40px_-10px_rgba(0,0,0,0.65)]"
          >
            <div ref={centerTrackRef} className="will-change-transform">
              <MarqueeTrackContent
                onJumpToSkills={onJumpToSkills}
                measureRef={measureGroupRef}
                interactive
              />
            </div>
            {/* Subtle recessed center depth vignette at both fold seams */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                boxShadow:
                  "inset 12px 0 18px -12px rgba(0,0,0,0.22), inset -12px 0 18px -12px rgba(0,0,0,0.22)",
              }}
            />
          </div>

          {/* RIGHT 3D BENT WING (angles forward toward viewer from right crease) */}
          <div
            ref={rightPanelRef}
            className="bending-marquee-wing bending-marquee-wing-right relative flex-none w-[30%] h-full overflow-hidden flex items-center bg-[#0b0f19] dark:bg-white shadow-[0_14px_34px_-12px_rgba(0,0,0,0.35)] dark:shadow-[0_16px_40px_-10px_rgba(0,0,0,0.65)]"
          >
            <div ref={rightTrackRef} className="will-change-transform">
              <MarqueeTrackContent
                onJumpToSkills={onJumpToSkills}
                interactive={false}
              />
            </div>
            {/* Sculpted 3D inner crease shading */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-r from-white/[0.11] via-white/[0.02] to-transparent dark:from-black/[0.09] dark:via-black/[0.02] dark:to-transparent"
            />
          </div>
        </div>
      </div>
    </section>
  );
});

export default TechMarquee;
