import { useCallback, useEffect, useRef, useState } from "react";
import PortfolioImage from "./PortfolioImage";
import { getProjectValidImages } from "../utils/projectImages";
import { getSafeExternalUrl } from "../utils/safeUrl";

/**
 * Apple.com-inspired Project Details Sheet Modal:
 * - Pure crisp White (Light Mode) / Deep Obsidian (Dark Mode) rounded sheet
 * - Sticky minimal Apple top bar with circular close '×' (never overlaps artwork)
 * - Clean full-fit media stage with swipe support, thumbnail strip, & fullscreen lightbox
 * - Editorial Apple typography, monochrome tech pills, & Apple-style CTA buttons
 */
export default function ProjectDetailsModal({ project, onClose }) {
  const images = project ? getProjectValidImages(project) : [];
  const [activeIndex, setActiveIndex] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const touchStartXRef = useRef(null);

  const total = images.length;
  const safeIndex = total > 0 ? Math.min(activeIndex, total - 1) : 0;
  const currentImage = images[safeIndex] || null;

  const goPrev = useCallback(() => {
    if (total <= 1) return;
    setActiveIndex((prev) => (prev - 1 + total) % total);
  }, [total]);

  const goNext = useCallback(() => {
    if (total <= 1) return;
    setActiveIndex((prev) => (prev + 1) % total);
  }, [total]);

  // Reset to first image whenever a different project is opened
  useEffect(() => {
    setActiveIndex(0);
    setIsFullscreen(false);
  }, [project?.id]);

  // Lock body scroll while project modal is open
  useEffect(() => {
    if (!project) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [project]);

  // Keyboard navigation: Left/Right arrows + Escape
  useEffect(() => {
    if (!project) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        if (isFullscreen) {
          setIsFullscreen(false);
        } else {
          onClose();
        }
      } else if (e.key === "ArrowLeft") {
        goPrev();
      } else if (e.key === "ArrowRight") {
        goNext();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [project, isFullscreen, goPrev, goNext, onClose]);

  const handleGalleryTouchStart = (e) => {
    if (total <= 1) return;
    touchStartXRef.current = e.touches?.[0]?.clientX ?? null;
  };

  const handleGalleryTouchEnd = (e) => {
    if (total <= 1 || touchStartXRef.current === null) return;
    const endX = e.changedTouches?.[0]?.clientX;
    if (typeof endX === "number") {
      const delta = endX - touchStartXRef.current;
      if (Math.abs(delta) > 42) {
        if (delta > 0) goPrev();
        else goNext();
      }
    }
    touchStartXRef.current = null;
  };

  if (!project) return null;

  return (
    <>
      <div
        onClick={onClose}
        role="dialog"
        aria-modal="true"
        aria-label={project.title}
        className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-6 bg-black/55 dark:bg-black/75 backdrop-blur-md animate-in fade-in duration-200"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="apple-modal-enter relative w-full sm:max-w-[820px] max-h-[92dvh] sm:max-h-[90dvh] rounded-t-[28px] sm:rounded-[32px] bg-white dark:bg-[#111520] border border-black/[0.06] dark:border-white/[0.1] shadow-[0_32px_90px_-16px_rgba(0,0,0,0.45)] overflow-hidden flex flex-col"
        >
          {/* Sticky Apple Minimal Header Bar */}
          <div className="flex items-center justify-between gap-3 px-5 sm:px-8 pt-4 pb-3 bg-white/95 dark:bg-[#111520]/95 border-b border-black/[0.05] dark:border-white/[0.07] flex-shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#0066cc] dark:text-sky-400 truncate">
                {project.is_featured ? "★ Featured Project" : "Project Details"}
              </span>
              {total > 1 && (
                <span className="text-[11px] font-semibold text-neutral-400 dark:text-slate-500">
                  · {safeIndex + 1} of {total}
                </span>
              )}
            </div>

            {/* Iconic Apple Circular Close Button */}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close project details"
              className="w-9 h-9 rounded-full bg-[#e8e8ed] hover:bg-[#dcdce2] dark:bg-white/[0.12] dark:hover:bg-white/[0.2] text-[#1d1d1f] dark:text-white flex items-center justify-center flex-shrink-0 transition-all active:scale-90"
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
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>
          </div>

          {/* Scrollable Apple Editorial Body (Hidden Scrollbar) */}
          <div className="flex-1 overflow-y-auto no-scrollbar px-5 sm:px-8 py-5 sm:py-7 space-y-6 sm:space-y-7 pb-safe-bottom">
            {/* Editorial Headline */}
            <div className="space-y-2.5">
              <h2 className="text-2xl sm:text-[32px] font-bold tracking-[-0.025em] leading-[1.15] text-[#1d1d1f] dark:text-white">
                {project.title}
              </h2>
              {project.description && (
                <p className="text-sm sm:text-[15px] text-[#6e6e73] dark:text-slate-300/90 leading-relaxed whitespace-pre-line">
                  {project.description}
                </p>
              )}
            </div>

            {/* Clean Apple Media Showcase Stage */}
            {total > 0 && (
              <div className="space-y-3">
                <div
                  onTouchStart={handleGalleryTouchStart}
                  onTouchEnd={handleGalleryTouchEnd}
                  className="relative group rounded-[20px] sm:rounded-[24px] overflow-hidden bg-[#f5f5f7] dark:bg-[#0a0d16] border border-black/[0.06] dark:border-white/[0.08] flex items-center justify-center h-60 sm:h-[380px] p-2 sm:p-4"
                >
                  <PortfolioImage
                    src={currentImage}
                    alt={`${project.title} - photo ${safeIndex + 1}`}
                    variant="default"
                    priority
                    onClick={() => setIsFullscreen(true)}
                    className="w-full h-full object-contain rounded-xl cursor-zoom-in select-none transition-transform duration-300"
                  />

                  {/* Subtle Counter Pill */}
                  {total > 1 && (
                    <div className="absolute top-3.5 left-3.5 px-2.5 py-1 rounded-full bg-black/60 text-white text-[11px] font-semibold tracking-tight">
                      {safeIndex + 1} / {total}
                    </div>
                  )}

                  {/* Apple Full View Pill */}
                  <button
                    type="button"
                    onClick={() => setIsFullscreen(true)}
                    title="Expand to full screen"
                    className="absolute bottom-3.5 right-3.5 px-3.5 py-1.5 rounded-full bg-white/95 dark:bg-neutral-900/90 hover:scale-105 active:scale-95 text-[#1d1d1f] dark:text-white border border-black/10 dark:border-white/15 text-xs font-semibold flex items-center gap-1.5 shadow-md transition-all"
                  >
                    <svg
                      className="w-3.5 h-3.5"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5v-4m0 4h-4m4 0l-5-5"
                      />
                    </svg>
                    <span>Full view</span>
                  </button>

                  {/* Minimal Apple Prev / Next Circles */}
                  {total > 1 && (
                    <>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          goPrev();
                        }}
                        aria-label="Previous photo"
                        className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/90 dark:bg-neutral-900/85 text-[#1d1d1f] dark:text-white border border-black/10 dark:border-white/15 flex items-center justify-center shadow-md hover:scale-105 active:scale-95 transition-all"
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
                        onClick={(e) => {
                          e.stopPropagation();
                          goNext();
                        }}
                        aria-label="Next photo"
                        className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/90 dark:bg-neutral-900/85 text-[#1d1d1f] dark:text-white border border-black/10 dark:border-white/15 flex items-center justify-center shadow-md hover:scale-105 active:scale-95 transition-all"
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
                    </>
                  )}
                </div>

                {/* Clean Thumbnail Strip */}
                {total > 1 && (
                  <div className="flex gap-2.5 overflow-x-auto no-scrollbar pb-0.5">
                    {images.map((imgUrl, idx) => {
                      const isActive = idx === safeIndex;
                      return (
                        <button
                          key={`${imgUrl}-${idx}`}
                          type="button"
                          onClick={() => setActiveIndex(idx)}
                          aria-label={`View photo ${idx + 1}`}
                          className={`relative flex-shrink-0 w-20 h-14 sm:w-24 sm:h-16 rounded-xl overflow-hidden border-2 transition-all ${
                            isActive
                              ? "border-[#1d1d1f] dark:border-white scale-[1.02] opacity-100"
                              : "border-transparent opacity-55 hover:opacity-95"
                          }`}
                        >
                          <PortfolioImage
                            src={imgUrl}
                            alt={`${project.title} thumbnail ${idx + 1}`}
                            variant="project"
                            className="w-full h-full object-cover"
                          />
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* Structured Apple Info Cards: Tech Stack + Links */}
            <div className="space-y-4">
              {project.tech_stack && project.tech_stack.length > 0 && (
                <div className="rounded-2xl bg-[#f5f5f7] dark:bg-white/[0.04] border border-black/[0.04] dark:border-white/[0.07] p-4 sm:p-5">
                  <h3 className="text-[11px] uppercase tracking-[0.08em] font-bold text-neutral-500 dark:text-slate-400 mb-3">
                    Built With
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {project.tech_stack.map((tech) => (
                      <span
                        key={tech}
                        className="px-3 py-1.5 rounded-full bg-white dark:bg-white/[0.08] border border-black/[0.06] dark:border-white/[0.1] text-[#1d1d1f] dark:text-slate-100 text-xs font-semibold tracking-tight shadow-sm"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {project.links && project.links.length > 0 && (
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  {project.links.map((link, idx) => {
                    const safeHref = getSafeExternalUrl(link.url);
                    if (!safeHref) return null;
                    return idx === 0 ? (
                      <a
                        key={idx}
                        href={safeHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-6 py-2.5 rounded-full bg-[#1d1d1f] hover:bg-black text-white dark:bg-white dark:hover:bg-neutral-200 dark:text-[#1d1d1f] text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 shadow-sm transition-all active:scale-95"
                      >
                        <span>{link.label}</span>
                        <svg
                          className="w-3.5 h-3.5"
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
                      </a>
                    ) : (
                      <a
                        key={idx}
                        href={safeHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-5 py-2.5 rounded-full border border-black/15 dark:border-white/20 hover:bg-black/[0.04] dark:hover:bg-white/[0.08] text-[#0066cc] dark:text-sky-400 text-xs sm:text-sm font-semibold inline-flex items-center gap-1 transition-all active:scale-95"
                      >
                        <span>{link.label}</span>
                        <svg
                          className="w-3.5 h-3.5"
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
                      </a>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Fullscreen Lightbox Overlay */}
      {isFullscreen && currentImage && (
        <div
          onClick={() => setIsFullscreen(false)}
          className="fixed inset-0 z-[60] flex flex-col items-center justify-center bg-black/95 backdrop-blur-md p-3 sm:p-6 pt-safe-top pb-safe-bottom"
        >
          {/* Top Bar */}
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-6xl flex items-center justify-between text-white mb-3 px-1"
          >
            <div className="flex items-center gap-3 min-w-0">
              <span className="px-3 py-1 rounded-full bg-white/10 text-xs font-semibold flex-shrink-0">
                {safeIndex + 1} / {total}
              </span>
              <span className="text-sm font-semibold text-slate-200 truncate">
                {project.title}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setIsFullscreen(false)}
              aria-label="Exit fullscreen"
              className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center flex-shrink-0 transition-colors"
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
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>
          </div>

          {/* Full-Fit Image Container (supports mobile swipe) */}
          <div
            onClick={(e) => e.stopPropagation()}
            onTouchStart={handleGalleryTouchStart}
            onTouchEnd={handleGalleryTouchEnd}
            className="relative flex-1 w-full max-w-6xl flex items-center justify-center min-h-0"
          >
            <PortfolioImage
              src={currentImage}
              alt={`${project.title} - full view ${safeIndex + 1}`}
              variant="certificate-modal"
              priority
              className="max-w-full max-h-[78dvh] w-auto h-auto object-contain rounded-xl shadow-2xl select-none"
            />

            {total > 1 && (
              <>
                <button
                  type="button"
                  onClick={goPrev}
                  aria-label="Previous photo"
                  className="absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/15 hover:bg-white/30 text-white backdrop-blur-md flex items-center justify-center transition-all shadow-lg"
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
                      strokeWidth={2.2}
                      d="M15 19l-7-7 7-7"
                    />
                  </svg>
                </button>
                <button
                  type="button"
                  onClick={goNext}
                  aria-label="Next photo"
                  className="absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/15 hover:bg-white/30 text-white backdrop-blur-md flex items-center justify-center transition-all shadow-lg"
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
                      strokeWidth={2.2}
                      d="M9 5l7 7-7 7"
                    />
                  </svg>
                </button>
              </>
            )}
          </div>

          {/* Bottom Thumbnail Strip in Fullscreen */}
          {total > 1 && (
            <div
              onClick={(e) => e.stopPropagation()}
              className="mt-4 flex gap-2 overflow-x-auto no-scrollbar max-w-full px-2 py-1"
            >
              {images.map((imgUrl, idx) => (
                <button
                  key={`${imgUrl}-fs-${idx}`}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  aria-label={`View photo ${idx + 1}`}
                  className={`flex-shrink-0 w-14 h-10 rounded-lg overflow-hidden border-2 transition-all ${
                    idx === safeIndex
                      ? "border-white scale-105 opacity-100"
                      : "border-white/20 opacity-50 hover:opacity-90"
                  }`}
                >
                  <PortfolioImage
                    src={imgUrl}
                    alt=""
                    variant="project"
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </>
  );
}
