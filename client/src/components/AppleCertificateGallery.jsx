import { memo, useCallback, useEffect, useRef, useState } from "react";
import PortfolioImage from "./PortfolioImage";
import { formatDisplayDate } from "../utils/formatDate";

const CertificateFallback = () => (
  <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-slate-800 via-indigo-950 to-purple-950 text-purple-300 p-6 text-center">
    <svg
      className="w-12 h-12 mb-2 opacity-70"
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={1.5}
        d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138z"
      />
    </svg>
    <span className="text-xs uppercase tracking-widest font-semibold text-white/80">
      Verified Certificate
    </span>
  </div>
);

/**
 * Apple.com-inspired full-width horizontal showcase carousel for Certificates.
 * - Full-bleed edge-to-edge landscape cards with peeking neighbors
 * - Top-right issuer badge, bottom-left title + date, bottom-right white pill CTA
 * - Centered Apple pagination dots (active dot elongates into a pill)
 * - Bottom-right circular Play / Pause toggle + auto-advance (pauses offscreen/hover)
 * - Native 60fps touch swipe + scroll-snap on smartphones, hover arrows on desktop
 */
const AppleCertificateGallery = memo(function AppleCertificateGallery({
  certificates = [],
  onSelect,
}) {
  const containerRef = useRef(null);
  const trackRef = useRef(null);
  const slideRefs = useRef([]);
  const isProgrammaticScrollRef = useRef(false);
  const scrollTimerRef = useRef(null);

  const [activeIndex, setActiveIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isHovered, setIsHovered] = useState(false);
  const [isInView, setIsInView] = useState(false);

  const total = certificates.length;

  const scrollToIndex = useCallback(
    (index, behavior = "smooth") => {
      const track = trackRef.current;
      const slide = slideRefs.current[index];
      if (!track || !slide) return;

      const targetLeft =
        slide.offsetLeft - (track.clientWidth - slide.offsetWidth) / 2;

      isProgrammaticScrollRef.current = true;
      window.clearTimeout(scrollTimerRef.current);
      setActiveIndex(index);

      track.scrollTo({
        left: Math.max(0, targetLeft),
        behavior,
      });

      scrollTimerRef.current = window.setTimeout(() => {
        isProgrammaticScrollRef.current = false;
      }, 520);
    },
    [],
  );

  const handlePrev = useCallback(() => {
    if (total <= 1) return;
    const next = (activeIndex - 1 + total) % total;
    scrollToIndex(next);
  }, [activeIndex, scrollToIndex, total]);

  const handleNext = useCallback(() => {
    if (total <= 1) return;
    const next = (activeIndex + 1) % total;
    scrollToIndex(next);
  }, [activeIndex, scrollToIndex, total]);

  // Sync active dot cleanly when user swipes or scrolls horizontally
  const handleTrackScroll = useCallback(() => {
    if (isProgrammaticScrollRef.current) return;
    const track = trackRef.current;
    if (!track || total <= 1) return;

    const viewportCenter = track.scrollLeft + track.clientWidth / 2;
    let closestIdx = 0;
    let closestDist = Infinity;

    for (let i = 0; i < total; i += 1) {
      const slide = slideRefs.current[i];
      if (!slide) continue;
      const slideCenter = slide.offsetLeft + slide.offsetWidth / 2;
      const dist = Math.abs(slideCenter - viewportCenter);
      if (dist < closestDist) {
        closestDist = dist;
        closestIdx = i;
      }
    }

    setActiveIndex((prev) => (prev === closestIdx ? prev : closestIdx));
  }, [total]);

  // Pause auto-play whenever gallery is scrolled out of viewport
  useEffect(() => {
    const node = containerRef.current;
    if (!node || typeof IntersectionObserver === "undefined") {
      setIsInView(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        setIsInView(Boolean(entries[0]?.isIntersecting));
      },
      { threshold: 0.2 },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  // Apple-style gentle auto-advance every 4 seconds when playing & visible
  useEffect(() => {
    if (!isPlaying || !isInView || isHovered || total <= 1) return;

    const id = window.setInterval(() => {
      if (document.hidden) return;
      setActiveIndex((prev) => {
        const next = (prev + 1) % total;
        scrollToIndex(next);
        return next;
      });
    }, 4000);

    return () => window.clearInterval(id);
  }, [isPlaying, isInView, isHovered, total, scrollToIndex]);

  useEffect(
    () => () => {
      window.clearTimeout(scrollTimerRef.current);
    },
    [],
  );

  if (total === 0) return null;

  return (
    <div
      ref={containerRef}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className="relative w-screen left-1/2 -translate-x-1/2 select-none"
      role="region"
      aria-roledescription="carousel"
      aria-label="Certifications Showcase"
    >
      {/* Full-Width Horizontal Showcase Track */}
      <div className="relative group/gallery">
        <div
          ref={trackRef}
          onScroll={handleTrackScroll}
          className={`flex items-stretch gap-3 sm:gap-4 overflow-x-auto no-scrollbar snap-x snap-mandatory py-1 px-4 sm:px-8 lg:px-14 ${
            total <= 2 ? "lg:justify-center" : ""
          }`}
          style={{ WebkitOverflowScrolling: "touch" }}
        >
          {certificates.map((cert, idx) => {
            const isActive = idx === activeIndex;
            return (
              <article
                key={cert.id}
                ref={(el) => {
                  slideRefs.current[idx] = el;
                }}
                onClick={() => onSelect(cert)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onSelect(cert);
                  }
                }}
                aria-label={`View certificate: ${cert.course}`}
                className={`group relative flex-shrink-0 snap-center w-[84vw] max-w-[370px] sm:max-w-none sm:w-[430px] lg:w-[490px] xl:w-[550px] h-[268px] sm:h-[310px] lg:h-[342px] xl:h-[369px] rounded-xl sm:rounded-2xl overflow-hidden cursor-pointer bg-slate-900 shadow-lg shadow-black/10 dark:shadow-black/40 border border-black/[0.06] dark:border-white/[0.1] transition-transform duration-300 active:scale-[0.985] focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                  isActive ? "ring-1 ring-black/10 dark:ring-white/20" : ""
                }`}
              >
                {/* Full-Bleed Certificate Image */}
                {cert.image ? (
                  <PortfolioImage
                    src={cert.image}
                    alt={cert.course}
                    variant="certificate"
                    loading="eager"
                    fetchPriority="low"
                    sizes="(max-width: 639px) 84vw, (max-width: 1023px) 430px, 550px"
                    className="w-full h-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04]"
                    fallback={<CertificateFallback />}
                  />
                ) : (
                  <CertificateFallback />
                )}

                {/* Subtle Top Vignette + Bottom Gradient Scrim for Apple-Grade Legibility */}
                <div
                  aria-hidden="true"
                  className="absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-black/45 via-black/15 to-transparent pointer-events-none"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-x-0 bottom-0 h-36 bg-gradient-to-t from-black/85 via-black/45 to-transparent pointer-events-none"
                />

                {/* Top-Right Apple-Style Service / Org Label */}
                {cert.instructor && (
                  <div className="absolute top-3 right-3 sm:top-4 sm:right-4 z-10 max-w-[75%] inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/45 text-white text-[11px] sm:text-xs font-semibold tracking-tight shadow-sm border border-white/15">
                    <svg
                      className="w-3.5 h-3.5 text-sky-400 flex-shrink-0"
                      viewBox="0 0 24 24"
                      fill="currentColor"
                      aria-hidden="true"
                    >
                      <path d="M12 2l2.39 1.93 3.05-.35 1.15 2.85 2.68 1.51-.6 3.01L22 13.5l-1.93 2.39.35 3.05-2.85 1.15-1.51 2.68-3.01-.6L10.5 24l-2.39-1.93-3.05.35-1.15-2.85-2.68-1.51.6-3.01L0 13.5l1.93-2.39-.35-3.05 2.85-1.15 1.51-2.68 3.01.6L12 2zm-1.46 13.2l6.23-6.77-1.47-1.36-4.81 5.23-2.19-2.19-1.41 1.42 3.65 3.67z" />
                    </svg>
                    <span className="truncate">{cert.instructor}</span>
                  </div>
                )}

                {/* Bottom Overlay Bar: Title + Date (Left) & White Apple Pill CTA (Right) */}
                <div className="absolute inset-x-0 bottom-0 z-10 p-3.5 sm:p-5 flex items-end justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <h3 className="text-sm sm:text-[17px] font-bold text-white leading-snug line-clamp-2 tracking-[-0.01em] drop-shadow-[0_1px_2px_rgba(0,0,0,0.5)]">
                      {cert.course}
                    </h3>
                    <p className="text-[11px] sm:text-xs text-white/80 font-medium mt-0.5 truncate">
                      {cert.issued_on
                        ? `Issued ${formatDisplayDate(cert.issued_on)}`
                        : "Verified Credential"}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelect(cert);
                    }}
                    className="flex-shrink-0 px-4 sm:px-5 py-1.5 sm:py-2 rounded-full bg-white text-[#1d1d1f] hover:bg-neutral-100 active:scale-95 text-xs sm:text-[13px] font-semibold tracking-tight shadow-lg shadow-black/25 transition-all whitespace-nowrap"
                  >
                    View full
                  </button>
                </div>
              </article>
            );
          })}
        </div>

        {/* Desktop Subtle Floating Prev / Next Arrows (Visible on Hover) */}
        {total > 1 && (
          <>
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Previous certificate"
              className="hidden md:flex absolute left-4 lg:left-6 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-white/85 dark:bg-neutral-900/85 text-neutral-900 dark:text-white border border-black/10 dark:border-white/15 shadow-lg items-center justify-center opacity-0 group-hover/gallery:opacity-100 hover:scale-105 active:scale-95 transition-all duration-200 backdrop-blur-md"
            >
              <svg
                className="w-5 h-5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M15 19l-7-7 7-7"
                />
              </svg>
            </button>
            <button
              type="button"
              onClick={handleNext}
              aria-label="Next certificate"
              className="hidden md:flex absolute right-4 lg:right-6 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-white/85 dark:bg-neutral-900/85 text-neutral-900 dark:text-white border border-black/10 dark:border-white/15 shadow-lg items-center justify-center opacity-0 group-hover/gallery:opacity-100 hover:scale-105 active:scale-95 transition-all duration-200 backdrop-blur-md"
            >
              <svg
                className="w-5 h-5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 5l7 7-7 7"
                />
              </svg>
            </button>
          </>
        )}
      </div>

      {/* Apple Bottom Control Strip: Centered Elongating Dots + Bottom-Right Play/Pause */}
      {total > 1 && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-4 sm:mt-5 relative flex items-center justify-center min-h-[32px]">
          {/* Centered Pagination Dots */}
          <div
            className="flex items-center justify-center gap-2"
            role="tablist"
            aria-label="Certificate slides"
          >
            {certificates.map((cert, idx) => {
              const isActive = idx === activeIndex;
              return (
                <button
                  key={cert.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-label={`Go to certificate ${idx + 1}: ${cert.course}`}
                  onClick={() => scrollToIndex(idx)}
                  className={`h-2 rounded-full transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    isActive
                      ? "w-7 bg-[#1d1d1f] dark:bg-white"
                      : "w-2 bg-neutral-400/60 dark:bg-white/30 hover:bg-neutral-600 dark:hover:bg-white/60"
                  }`}
                />
              );
            })}
          </div>

          {/* Bottom-Right Circular Play / Pause Control (Exact Apple.com Detail) */}
          <button
            type="button"
            onClick={() => setIsPlaying((prev) => !prev)}
            aria-label={isPlaying ? "Pause certificate slideshow" : "Play certificate slideshow"}
            title={isPlaying ? "Pause" : "Play"}
            className="absolute right-4 sm:right-6 lg:right-8 w-8 h-8 rounded-full bg-black/[0.08] hover:bg-black/[0.14] dark:bg-white/[0.12] dark:hover:bg-white/[0.2] text-[#1d1d1f] dark:text-white flex items-center justify-center transition-all active:scale-90"
          >
            {isPlaying ? (
              <svg
                className="w-3.5 h-3.5"
                viewBox="0 0 24 24"
                fill="currentColor"
                aria-hidden="true"
              >
                <rect x="6" y="5" width="4" height="14" rx="1" />
                <rect x="14" y="5" width="4" height="14" rx="1" />
              </svg>
            ) : (
              <svg
                className="w-3.5 h-3.5 translate-x-[1px]"
                viewBox="0 0 24 24"
                fill="currentColor"
                aria-hidden="true"
              >
                <path d="M8 5.14v13.72a1 1 0 001.52.85l11-6.86a1 1 0 000-1.7l-11-6.86A1 1 0 008 5.14z" />
              </svg>
            )}
          </button>
        </div>
      )}
    </div>
  );
});

export default AppleCertificateGallery;

