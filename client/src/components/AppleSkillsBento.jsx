import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { getSkillIconUrl } from "../utils/skillIcons";

/**
 * Curated Apple Store Bento color themes:
 * - TALL_THEMES mirror Apple's warm yellow, crisp white, sky blue, and soft rose hero cards
 * - COMPACT_THEMES mirror Apple's deep plum, lavender, mint sage, deep navy, coral, and carbon cards
 */
const TALL_THEMES = [
  {
    surface:
      "bg-[#FFE07D] dark:bg-gradient-to-b dark:from-[#3d2e08] dark:to-[#1d1605] border-amber-300/60 dark:border-amber-400/20",
    eyebrow: "text-[#6e4c00] dark:text-amber-300/90",
    title: "text-[#1d1d1f] dark:text-amber-50",
    sub: "text-[#3a2f12]/80 dark:text-amber-100/75",
    track: "bg-black/10 dark:bg-white/15",
    bar: "bg-[#1d1d1f] dark:bg-amber-300",
    halo: "from-amber-400/55 via-orange-300/40 to-yellow-200/50",
    alwaysDark: false,
  },
  {
    surface:
      "bg-white dark:bg-[#141926] border-black/[0.06] dark:border-white/[0.1]",
    eyebrow: "text-[#bf4800] dark:text-amber-400",
    title: "text-[#1d1d1f] dark:text-white",
    sub: "text-[#6e6e73] dark:text-slate-300/80",
    track: "bg-black/[0.07] dark:bg-white/15",
    bar: "bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500",
    halo: "from-rose-400/50 via-fuchsia-400/40 to-sky-400/50",
    alwaysDark: false,
  },
  {
    surface:
      "bg-[#79C8FF] dark:bg-gradient-to-b dark:from-[#0c3152] dark:to-[#071c30] border-sky-300/60 dark:border-sky-400/20",
    eyebrow: "text-[#003b66] dark:text-sky-300",
    title: "text-[#1d1d1f] dark:text-sky-50",
    sub: "text-[#0c2942]/80 dark:text-sky-100/75",
    track: "bg-black/10 dark:bg-white/15",
    bar: "bg-[#003b66] dark:bg-sky-300",
    halo: "from-sky-300/60 via-cyan-300/45 to-blue-400/50",
    alwaysDark: false,
  },
  {
    surface:
      "bg-[#FFD3DF] dark:bg-gradient-to-b dark:from-[#3d1224] dark:to-[#1d0812] border-rose-300/60 dark:border-rose-400/20",
    eyebrow: "text-[#7a1638] dark:text-rose-300",
    title: "text-[#1d1d1f] dark:text-rose-50",
    sub: "text-[#4a1829]/80 dark:text-rose-100/75",
    track: "bg-black/10 dark:bg-white/15",
    bar: "bg-[#7a1638] dark:bg-rose-300",
    halo: "from-pink-400/50 via-rose-300/40 to-purple-300/50",
    alwaysDark: false,
  },
];

const COMPACT_THEMES = [
  {
    surface: "bg-[#3E054F] border-purple-400/20",
    eyebrow: "text-purple-200/85",
    title: "text-white",
    sub: "text-purple-100/80",
    track: "bg-white/20",
    bar: "bg-purple-200",
    halo: "bg-fuchsia-400/30",
    alwaysDark: true,
  },
  {
    surface:
      "bg-[#D3C4F3] dark:bg-[#2a2146] border-purple-300/50 dark:border-purple-400/20",
    eyebrow: "text-[#3b256e] dark:text-purple-300",
    title: "text-[#1d1d1f] dark:text-white",
    sub: "text-[#2c1f4a]/80 dark:text-purple-100/75",
    track: "bg-black/10 dark:bg-white/15",
    bar: "bg-[#3b256e] dark:bg-purple-300",
    halo: "bg-white/55 dark:bg-purple-400/25",
    alwaysDark: false,
  },
  {
    surface:
      "bg-[#9AD4A7] dark:bg-[#143a25] border-emerald-300/50 dark:border-emerald-400/20",
    eyebrow: "text-[#134224] dark:text-emerald-300",
    title: "text-[#1d1d1f] dark:text-white",
    sub: "text-[#173d24]/80 dark:text-emerald-100/75",
    track: "bg-black/10 dark:bg-white/15",
    bar: "bg-[#134224] dark:bg-emerald-300",
    halo: "bg-white/55 dark:bg-emerald-400/25",
    alwaysDark: false,
  },
  {
    surface: "bg-[#0F3D75] border-blue-400/20",
    eyebrow: "text-sky-200/85",
    title: "text-white",
    sub: "text-blue-100/80",
    track: "bg-white/20",
    bar: "bg-sky-300",
    halo: "bg-sky-300/30",
    alwaysDark: true,
  },
  {
    surface:
      "bg-[#FFC6A8] dark:bg-[#422114] border-orange-300/50 dark:border-orange-400/20",
    eyebrow: "text-[#6b2a0e] dark:text-orange-300",
    title: "text-[#1d1d1f] dark:text-white",
    sub: "text-[#4a2211]/80 dark:text-orange-100/75",
    track: "bg-black/10 dark:bg-white/15",
    bar: "bg-[#6b2a0e] dark:bg-orange-300",
    halo: "bg-white/55 dark:bg-orange-400/25",
    alwaysDark: false,
  },
  {
    surface: "bg-[#1d1d1f] dark:bg-[#1e2536] border-white/10",
    eyebrow: "text-slate-300/85",
    title: "text-white",
    sub: "text-slate-300/80",
    track: "bg-white/15",
    bar: "bg-amber-400",
    halo: "bg-amber-300/25",
    alwaysDark: true,
  },
];

function getSkillLevelLabel(pct) {
  const n = Number(pct) || 80;
  if (n >= 90) return "Expert Level";
  if (n >= 80) return "Advanced Proficiency";
  if (n >= 65) return "Production Ready";
  return "Working Knowledge";
}

function SkillIconGlyph({
  skill,
  sizeClass = "w-14 h-14",
  forceWhiteSimple = false,
}) {
  const [iconError, setIconError] = useState(false);
  const iconUrl = !iconError ? getSkillIconUrl(skill.name, skill.icon) : null;
  const isSimpleIcon = Boolean(iconUrl && iconUrl.includes("simple-icons"));

  if (!iconUrl) {
    return (
      <span className="font-black text-3xl sm:text-4xl select-none">
        {skill.name?.charAt(0)?.toUpperCase()}
      </span>
    );
  }

  return (
    <img
      src={iconUrl}
      alt={skill.name}
      className={`${sizeClass} object-contain select-none pointer-events-none drop-shadow-[0_12px_22px_rgba(0,0,0,0.28)] ${
        isSimpleIcon
          ? forceWhiteSimple
            ? "invert brightness-200"
            : "dark:invert dark:brightness-200"
          : ""
      }`}
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setIconError(true)}
    />
  );
}

const TallBentoCard = memo(function TallBentoCard({ skill, theme }) {
  const pct = skill.percentage || 80;

  return (
    <article
      className={`group relative h-full rounded-[24px] sm:rounded-[28px] p-5 sm:p-7 border shadow-[0_6px_26px_-8px_rgba(0,0,0,0.1)] hover:shadow-[0_16px_38px_-10px_rgba(0,0,0,0.18)] hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between overflow-hidden select-none ${theme.surface}`}
    >
      {/* Top Editorial Text */}
      <div className="relative z-10 min-w-0">
        <div className="flex items-center gap-1.5">
          <span
            className={`text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.08em] truncate ${theme.eyebrow}`}
          >
            {skill.category || "Core Tech"}
          </span>
          {skill.is_featured && (
            <span
              className={`text-[10px] font-extrabold ${theme.eyebrow}`}
              title="Featured skill"
            >
              ★
            </span>
          )}
        </div>

        <h3
          className={`text-2xl sm:text-[27px] font-bold tracking-[-0.02em] leading-[1.15] mt-1.5 line-clamp-2 ${theme.title}`}
        >
          {skill.name}
        </h3>

        <p
          className={`text-xs sm:text-[13px] font-medium mt-1 leading-snug ${theme.sub}`}
        >
          {getSkillLevelLabel(pct)}
        </p>
      </div>

      {/* Large Hero Product-Style Floating Skill Image */}
      <div className="relative flex-1 flex items-center justify-center my-2">
        <div
          aria-hidden="true"
          className={`absolute w-40 h-40 sm:w-48 sm:h-48 rounded-full bg-gradient-to-tr ${theme.halo} blur-2xl opacity-85 group-hover:scale-110 transition-transform duration-500 pointer-events-none`}
        />
        <div className="relative flex items-center justify-center transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-110 group-hover:-translate-y-1">
          <SkillIconGlyph
            skill={skill}
            sizeClass="w-28 h-28 sm:w-36 sm:h-36"
            forceWhiteSimple={theme.alwaysDark}
          />
        </div>
      </div>

      {/* Full-Width Sleek Proficiency Bar */}
      <div className="relative z-10 min-w-0">
        <div className="flex items-center justify-between text-[11px] sm:text-xs font-bold mb-1.5">
          <span className={theme.sub}>Proficiency</span>
          <span className={`font-mono ${theme.title}`}>{pct}%</span>
        </div>
        <div
          className={`w-full h-1.5 sm:h-2 rounded-full overflow-hidden ${theme.track}`}
        >
          <div
            className={`h-full rounded-full transition-all duration-700 ease-out ${theme.bar}`}
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>
    </article>
  );
});

const CompactBentoCard = memo(function CompactBentoCard({ skill, theme }) {
  const pct = skill.percentage || 80;

  return (
    <article
      className={`group relative rounded-[24px] sm:rounded-[28px] p-5 sm:p-6 border shadow-[0_6px_24px_-8px_rgba(0,0,0,0.1)] hover:shadow-[0_14px_34px_-10px_rgba(0,0,0,0.18)] hover:-translate-y-0.5 transition-all duration-300 flex flex-col justify-between overflow-hidden select-none ${theme.surface}`}
    >
      {/* Top Split: Category + Title (Left) & Large Floating Skill Image (Right) */}
      <div className="relative z-10 flex items-start justify-between gap-3 min-w-0">
        <div className="min-w-0 flex-1">
          <span
            className={`block text-[10px] font-bold uppercase tracking-[0.08em] truncate ${theme.eyebrow}`}
          >
            {skill.is_featured
              ? `★ ${skill.category || "Skill"}`
              : skill.category || "Skill"}
          </span>

          <h3
            className={`text-lg sm:text-[21px] font-bold tracking-[-0.015em] leading-snug mt-1 line-clamp-2 ${theme.title}`}
          >
            {skill.name}
          </h3>
        </div>

        {/* Big Floating Skill Icon */}
        <div className="relative flex-shrink-0 flex items-center justify-center w-16 h-16 sm:w-[74px] sm:h-[74px]">
          <div
            aria-hidden="true"
            className={`absolute inset-0 rounded-full blur-xl opacity-80 group-hover:scale-115 transition-transform duration-500 pointer-events-none ${theme.halo}`}
          />
          <div className="relative transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-110">
            <SkillIconGlyph
              skill={skill}
              sizeClass="w-14 h-14 sm:w-16 sm:h-16"
              forceWhiteSimple={theme.alwaysDark}
            />
          </div>
        </div>
      </div>

      {/* Full-Width Bottom Proficiency Meter */}
      <div className="relative z-10 min-w-0 mt-2">
        <div className="flex items-center justify-between text-[11px] font-bold mb-1.5">
          <span className={theme.sub}>
            {getSkillLevelLabel(pct).split(" ")[0]}
          </span>
          <span className={`font-mono ${theme.title}`}>{pct}%</span>
        </div>
        <div
          className={`w-full h-1.5 rounded-full overflow-hidden ${theme.track}`}
        >
          <div
            className={`h-full rounded-full transition-all duration-700 ease-out ${theme.bar}`}
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>
    </article>
  );
});

/**
 * Apple Store "Only at Apple" inspired Bento Horizontal Scroll Shelf for Skills.
 * Alternates Tall Hero Cards with Stacked 2-Card Columns, large floating skill
 * imagery, and bottom-right circular ‹ › navigation controls.
 */
const AppleSkillsBento = memo(function AppleSkillsBento({ skills = [] }) {
  const trackRef = useRef(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);

  // Pack skills dynamically into Apple's alternating Tall / Stacked-Pair columns
  const columns = useMemo(() => {
    const cols = [];
    let i = 0;
    let tallIdx = 0;
    let compactIdx = 0;
    let expectTall = true;

    while (i < skills.length) {
      const remaining = skills.length - i;
      if (expectTall || remaining === 1) {
        cols.push({
          type: "tall",
          key: `tall-${skills[i].id}`,
          skill: skills[i],
          theme: TALL_THEMES[tallIdx % TALL_THEMES.length],
        });
        tallIdx += 1;
        i += 1;
      } else {
        cols.push({
          type: "pair",
          key: `pair-${skills[i].id}-${skills[i + 1].id}`,
          top: {
            skill: skills[i],
            theme: COMPACT_THEMES[compactIdx % COMPACT_THEMES.length],
          },
          bottom: {
            skill: skills[i + 1],
            theme: COMPACT_THEMES[(compactIdx + 1) % COMPACT_THEMES.length],
          },
        });
        compactIdx += 2;
        i += 2;
      }
      expectTall = !expectTall;
    }

    return cols;
  }, [skills]);

  const updateScrollState = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 8);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 8);
  }, []);

  // Reset shelf to start whenever filtered skills change
  useEffect(() => {
    const el = trackRef.current;
    if (el) {
      el.scrollTo({ left: 0, behavior: "smooth" });
    }
    const id = window.setTimeout(updateScrollState, 120);
    return () => window.clearTimeout(id);
  }, [skills, updateScrollState]);

  useEffect(() => {
    updateScrollState();
    window.addEventListener("resize", updateScrollState, { passive: true });
    return () => window.removeEventListener("resize", updateScrollState);
  }, [updateScrollState]);

  const scrollShelf = useCallback((direction) => {
    const el = trackRef.current;
    if (!el) return;
    const step = Math.max(280, Math.round(el.clientWidth * 0.65));
    el.scrollBy({
      left: direction * step,
      behavior: "smooth",
    });
  }, []);

  if (columns.length === 0) return null;

  return (
    <div className="relative w-screen left-1/2 -translate-x-1/2">
      {/* Horizontal Bento Scroll Track — left edge aligns with max-w-7xl, right edge bleeds */}
      <div
        ref={trackRef}
        onScroll={updateScrollState}
        className="flex items-stretch gap-3.5 sm:gap-4 overflow-x-auto no-scrollbar snap-x snap-proximity py-2 px-4 sm:px-6 lg:px-[max(2rem,calc((100vw-80rem)/2+2rem))]"
        style={{ WebkitOverflowScrolling: "touch" }}
      >
        {columns.map((col) =>
          col.type === "tall" ? (
            <div
              key={col.key}
              className="flex-shrink-0 snap-start w-[262px] sm:w-[300px] lg:w-[320px] h-[360px] sm:h-[420px]"
            >
              <TallBentoCard skill={col.skill} theme={col.theme} />
            </div>
          ) : (
            <div
              key={col.key}
              className="flex-shrink-0 snap-start w-[258px] sm:w-[295px] lg:w-[315px] h-[360px] sm:h-[420px] grid grid-rows-2 gap-3.5 sm:gap-4"
            >
              <CompactBentoCard skill={col.top.skill} theme={col.top.theme} />
              <CompactBentoCard
                skill={col.bottom.skill}
                theme={col.bottom.theme}
              />
            </div>
          ),
        )}
      </div>

      {/* Apple Bottom-Right Circular ‹ › Navigation Controls */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-4 flex items-center justify-end gap-2.5">
        <button
          type="button"
          onClick={() => scrollShelf(-1)}
          disabled={!canScrollLeft}
          aria-label="Scroll skills left"
          className="w-9 h-9 rounded-full bg-black/[0.08] hover:bg-black/[0.14] dark:bg-white/[0.12] dark:hover:bg-white/[0.2] text-[#1d1d1f] dark:text-white flex items-center justify-center transition-all active:scale-90 disabled:opacity-30 disabled:pointer-events-none"
        >
          <svg
            className="w-4 h-4"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2.2}
              d="M15 19l-7-7 7-7"
            />
          </svg>
        </button>

        <button
          type="button"
          onClick={() => scrollShelf(1)}
          disabled={!canScrollRight}
          aria-label="Scroll skills right"
          className="w-9 h-9 rounded-full bg-black/[0.08] hover:bg-black/[0.14] dark:bg-white/[0.12] dark:hover:bg-white/[0.2] text-[#1d1d1f] dark:text-white flex items-center justify-center transition-all active:scale-90 disabled:opacity-30 disabled:pointer-events-none"
        >
          <svg
            className="w-4 h-4"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2.2}
              d="M9 5l7 7-7 7"
            />
          </svg>
        </button>
      </div>
    </div>
  );
});

export default AppleSkillsBento;
