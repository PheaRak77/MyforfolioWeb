import { memo } from "react";
import ProjectCardImage from "./ProjectCardImage";
import {
  getProjectMainImage,
  getProjectValidImages,
} from "../utils/projectImages";
import { getSafeExternalUrl } from "../utils/safeUrl";

const ACCENTS = [
  {
    eyebrow: "text-[#c41e3a] dark:text-rose-400",
    dot: "bg-[#c41e3a] dark:bg-rose-400",
    glow: "from-rose-500/15 via-pink-500/10 to-transparent",
    deckTop: "bg-gradient-to-r from-amber-200 via-rose-200 to-pink-200 dark:from-rose-500/35 dark:via-amber-400/25 dark:to-pink-500/30",
    deckMid: "bg-gradient-to-r from-sky-200 via-indigo-200 to-purple-200 dark:from-indigo-500/40 dark:via-purple-500/35 dark:to-sky-500/35",
  },
  {
    eyebrow: "text-[#0066cc] dark:text-sky-400",
    dot: "bg-[#0066cc] dark:bg-sky-400",
    glow: "from-sky-500/15 via-indigo-500/10 to-transparent",
    deckTop: "bg-gradient-to-r from-cyan-200 via-sky-200 to-indigo-200 dark:from-sky-500/35 dark:via-cyan-400/25 dark:to-indigo-500/30",
    deckMid: "bg-gradient-to-r from-violet-200 via-fuchsia-200 to-pink-200 dark:from-violet-500/40 dark:via-fuchsia-500/35 dark:to-pink-500/35",
  },
  {
    eyebrow: "text-[#5856d6] dark:text-violet-400",
    dot: "bg-[#5856d6] dark:bg-violet-400",
    glow: "from-violet-500/15 via-purple-500/10 to-transparent",
    deckTop: "bg-gradient-to-r from-emerald-200 via-teal-200 to-sky-200 dark:from-emerald-500/35 dark:via-teal-400/25 dark:to-sky-500/30",
    deckMid: "bg-gradient-to-r from-amber-200 via-orange-200 to-rose-200 dark:from-amber-500/40 dark:via-orange-500/35 dark:to-rose-500/35",
  },
  {
    eyebrow: "text-[#bf5b04] dark:text-amber-400",
    dot: "bg-[#bf5b04] dark:bg-amber-400",
    glow: "from-amber-500/15 via-orange-500/10 to-transparent",
    deckTop: "bg-gradient-to-r from-indigo-200 via-blue-200 to-cyan-200 dark:from-indigo-500/35 dark:via-blue-400/25 dark:to-cyan-500/30",
    deckMid: "bg-gradient-to-r from-rose-200 via-pink-200 to-purple-200 dark:from-rose-500/40 dark:via-pink-500/35 dark:to-purple-500/35",
  },
];

/**
 * Single Apple.com-inspired editorial split showcase banner for a project.
 * Alternates Left/Right layout on desktop, stacks cleanly (text -> visual) on mobile,
 * with Apple-style "Learn more" pill + blue chevron links and stacked deck preview.
 */
const AppleProjectBand = memo(function AppleProjectBand({
  project,
  index,
  onSelect,
}) {
  const mainImage = getProjectMainImage(project);
  const validImages = getProjectValidImages(project);
  const hasMultiplePhotos = validImages.length > 1;
  const isReversed = index % 2 === 1;
  const accent = ACCENTS[index % ACCENTS.length];
  const select = () => onSelect(project);

  const surfaceClass =
    index % 2 === 0
      ? "bg-[#f5f5f7] dark:bg-[#0f1422] border-black/[0.06] dark:border-white/[0.08]"
      : "bg-white dark:bg-[#141a2a] border-black/[0.07] dark:border-white/[0.1]";

  const primaryEyebrow = project.is_featured
    ? "Featured Project"
    : project.tech_stack?.[0] || "Software Project";

  return (
    <article
      className={`group relative rounded-[28px] sm:rounded-[34px] border overflow-hidden shadow-[0_8px_32px_-12px_rgba(0,0,0,0.08)] dark:shadow-[0_18px_50px_-16px_rgba(0,0,0,0.6)] transition-all duration-300 ${surfaceClass}`}
    >
      {/* Subtle Apple ambient spotlight behind showcase */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute -inset-y-12 w-2/3 bg-gradient-to-br ${accent.glow} blur-3xl opacity-70 ${
          isReversed ? "left-0" : "right-0"
        }`}
      />

      <div
        className={`relative z-10 flex flex-col ${
          isReversed ? "lg:flex-row-reverse" : "lg:flex-row"
        } items-center justify-between gap-8 lg:gap-12 px-6 py-8 sm:px-10 sm:py-12 lg:px-14 lg:py-14`}
      >
        {/* Editorial Text Column */}
        <div className="w-full lg:w-[44%] flex flex-col items-center lg:items-start text-center lg:text-left space-y-4 min-w-0">
          {/* Apple-style Minimal Brand / Eyebrow */}
          <div className="inline-flex items-center gap-2">
            <span
              className={`w-2 h-2 rounded-full flex-shrink-0 ${accent.dot}`}
              aria-hidden="true"
            />
            <span
              className={`text-xs sm:text-[13px] font-bold tracking-tight ${accent.eyebrow}`}
            >
              {primaryEyebrow}
            </span>
          </div>

          {/* Big Bold Apple Display Headline */}
          <h3
            onClick={select}
            className="text-2xl sm:text-4xl lg:text-[40px] font-bold tracking-[-0.028em] leading-[1.1] text-[#1d1d1f] dark:text-white hover:opacity-80 transition-opacity cursor-pointer"
          >
            {project.title}
          </h3>

          {/* Concise Editorial Copy */}
          <p className="text-sm sm:text-[15px] text-[#6e6e73] dark:text-slate-300/85 leading-relaxed line-clamp-3 max-w-lg">
            {project.description || "Modern full-stack web application built with clean architecture."}
          </p>

          {/* Quiet Minimal Tech Stack Tags */}
          {project.tech_stack && project.tech_stack.length > 0 && (
            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-1.5 pt-0.5">
              {project.tech_stack.slice(0, 6).map((tech) => (
                <span
                  key={tech}
                  className="px-2.5 py-1 rounded-full bg-black/[0.05] dark:bg-white/[0.08] text-[#1d1d1f]/80 dark:text-slate-200 text-[11px] font-semibold tracking-tight"
                >
                  {tech}
                </span>
              ))}
              {project.tech_stack.length > 6 && (
                <span className="px-2.5 py-1 rounded-full bg-black/[0.04] dark:bg-white/[0.06] text-neutral-500 dark:text-slate-400 text-[11px] font-semibold">
                  +{project.tech_stack.length - 6}
                </span>
              )}
            </div>
          )}

          {/* Signature Apple CTA Row: "Learn more" Outlined Pill + Blue Chevron Links */}
          <div className="flex flex-wrap items-center justify-center lg:justify-start gap-4 pt-2">
            <button
              type="button"
              onClick={select}
              className="px-5 py-2 rounded-full border border-[#1d1d1f] dark:border-white/75 text-[#1d1d1f] dark:text-white hover:bg-[#1d1d1f] hover:text-white dark:hover:bg-white dark:hover:text-[#1d1d1f] text-xs sm:text-[13px] font-semibold tracking-tight transition-all active:scale-95"
            >
              Learn more
            </button>

            {project.links &&
              project.links.map((link, idx) => {
                const safeHref = getSafeExternalUrl(link.url);
                if (!safeHref) return null;
                return (
                  <a
                    key={idx}
                    href={safeHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-0.5 text-xs sm:text-[13px] font-semibold text-[#0066cc] dark:text-sky-400 hover:underline active:opacity-70 transition-all"
                  >
                    <span>{link.label}</span>
                    <svg
                      className="w-3.5 h-3.5 translate-y-[0.5px]"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                      aria-hidden="true"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2.2}
                        d="M9 5l7 7-7 7"
                      />
                    </svg>
                  </a>
                );
              })}
          </div>
        </div>

        {/* Visual Showcase Stage (with Apple Music-style stacked deck for multi-photo projects) */}
        <div className="w-full lg:w-[56%] flex items-center justify-center">
          <div
            onClick={select}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                select();
              }
            }}
            aria-label={`Inspect ${project.title} showcase`}
            className={`relative w-full max-w-[560px] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 rounded-[22px] ${
              hasMultiplePhotos ? "pt-5 sm:pt-6" : ""
            }`}
          >
            {/* Apple Music-style peeking card deck behind multi-photo projects */}
            {hasMultiplePhotos && (
              <>
                <div
                  aria-hidden="true"
                  className={`absolute top-0 inset-x-10 sm:inset-x-12 h-8 rounded-t-2xl opacity-75 transition-transform duration-500 group-hover:-translate-y-1.5 ${accent.deckTop}`}
                />
                <div
                  aria-hidden="true"
                  className={`absolute top-2.5 inset-x-5 sm:inset-x-6 h-8 rounded-t-2xl opacity-90 shadow-sm transition-transform duration-500 group-hover:-translate-y-0.5 ${accent.deckMid}`}
                />
              </>
            )}

            {/* Front Floating Product Display Frame */}
            <div className="relative w-full aspect-[16/10] rounded-2xl sm:rounded-[22px] overflow-hidden bg-slate-200 dark:bg-slate-950 border border-black/[0.08] dark:border-white/[0.12] shadow-[0_22px_50px_-14px_rgba(0,0,0,0.22)] dark:shadow-[0_26px_65px_-16px_rgba(0,0,0,0.82)] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.02]">
              {mainImage ? (
                <ProjectCardImage src={mainImage} alt={project.title} />
              ) : (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200 dark:from-slate-800 dark:to-slate-900 text-slate-400 dark:text-slate-500 p-6">
                  <svg
                    className="w-12 h-12 mb-2 opacity-50 text-sky-500"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={1.5}
                      d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                    />
                  </svg>
                  <span className="text-xs uppercase tracking-wider font-semibold">
                    {project.title}
                  </span>
                </div>
              )}

              {hasMultiplePhotos && (
                <span className="absolute bottom-3 right-3 z-10 px-3 py-1 rounded-full bg-black/65 text-white text-[11px] font-semibold tracking-tight shadow-md">
                  +{validImages.length - 1} photos
                </span>
              )}
            </div>
          </div>
        </div>
      </div>
    </article>
  );
});

/**
 * Apple.com Editorial Stacked Split-Banner Showcase for Featured Projects.
 */
const AppleProjectShowcase = memo(function AppleProjectShowcase({
  projects = [],
  onSelect,
}) {
  if (!projects.length) return null;

  return (
    <div className="space-y-5 sm:space-y-6">
      {projects.map((project, index) => (
        <AppleProjectBand
          key={project.id}
          project={project}
          index={index}
          onSelect={onSelect}
        />
      ))}
    </div>
  );
});

export default AppleProjectShowcase;

