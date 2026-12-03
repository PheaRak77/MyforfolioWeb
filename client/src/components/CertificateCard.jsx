import { memo } from "react";
import PortfolioImage from "./PortfolioImage";
import { formatDisplayDate } from "../utils/formatDate";

const CertificateFallback = () => (
  <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-purple-100 to-indigo-100 dark:from-slate-800 dark:to-indigo-950 text-purple-500 dark:text-purple-400 p-3 sm:p-4 text-center">
    <svg
      className="w-8 h-8 sm:w-12 sm:h-12 mb-1.5 sm:mb-2 opacity-60"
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
    <span className="text-[10px] sm:text-xs uppercase tracking-wider font-bold text-slate-600 dark:text-slate-300">
      Certificate
    </span>
  </div>
);

/**
 * Single certificate card. Memoised so the certificates grid is not rebuilt by
 * unrelated page state. Optimized for 2-column mobile (1 row, 2 cols) and
 * 3-column desktop layouts.
 */
const CertificateCard = memo(function CertificateCard({
  cert,
  index,
  isRevealed,
  onSelect,
}) {
  const select = () => onSelect(cert);

  return (
    <article
      className="portfolio-scroll-card portfolio-reveal-item liquid-glass-card rounded-2xl sm:rounded-3xl hover:border-purple-400/70 dark:hover:border-purple-400/50 hover:shadow-2xl hover:shadow-purple-500/15 transition-all duration-300 flex flex-col overflow-hidden group hover:-translate-y-1.5 active:scale-[0.985] sm:active:scale-100 min-w-0"
      style={{
        opacity: isRevealed ? 1 : 0,
        transform: isRevealed ? "none" : "translateY(40px)",
        transitionProperty: "opacity, transform",
        transitionTimingFunction: "cubic-bezier(0.22, 1, 0.36, 1)",
        transitionDuration: "650ms",
        transitionDelay: `${Math.min(index * 100, 500)}ms`,
      }}
    >
      {/* Certificate Image Preview */}
      <div
        onClick={select}
        className="relative w-full aspect-[4/3] sm:aspect-auto sm:h-48 bg-slate-100 dark:bg-slate-950 overflow-hidden cursor-pointer flex-shrink-0"
      >
        {cert.image ? (
          <PortfolioImage
            src={cert.image}
            alt={cert.course}
            variant="certificate"
            loading="eager"
            fetchPriority="low"
            sizes="(max-width: 1023px) 46vw, 400px"
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
            fallback={<CertificateFallback />}
          />
        ) : (
          <CertificateFallback />
        )}

        <div className="hidden sm:flex absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity items-center justify-center">
          <span className="px-4 py-1.5 rounded-full bg-slate-900/90 text-white text-xs font-bold flex items-center gap-1.5 shadow-lg">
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
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM10 7v3m0 0v3m0-3h3m-3 0H7"
              />
            </svg>
            Click to Zoom
          </span>
        </div>
      </div>

      {/* Certificate Content */}
      <div className="p-3 sm:p-5 lg:p-6 flex-1 flex flex-col justify-between gap-2.5 sm:gap-4 min-w-0">
        <div className="min-w-0">
          <h3
            onClick={select}
            className="text-xs sm:text-base lg:text-lg font-extrabold text-slate-900 dark:text-white hover:text-purple-600 dark:hover:text-purple-400 transition-colors cursor-pointer leading-snug line-clamp-2"
          >
            {cert.course}
          </h3>

          {cert.instructor && (
            <p className="text-[10px] sm:text-xs font-bold text-purple-600 dark:text-purple-400 mt-1 flex items-start gap-1 sm:gap-1.5 min-w-0">
              <svg
                className="w-3 h-3 sm:w-3.5 sm:h-3.5 flex-shrink-0 mt-0.5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                />
              </svg>
              <span className="line-clamp-1 sm:line-clamp-2">
                <span className="hidden sm:inline">Instructor / Org: </span>
                {cert.instructor}
              </span>
            </p>
          )}

          <p className="text-slate-600 dark:text-slate-400 text-[11px] sm:text-sm mt-1.5 sm:mt-2 line-clamp-2 sm:line-clamp-3 leading-snug sm:leading-relaxed">
            {cert.description || "Course certificate completed."}
          </p>
        </div>

        <div className="pt-2 sm:pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-1.5 text-[10px] sm:text-xs text-slate-500 dark:text-slate-400 min-w-0">
          {cert.issued_on ? (
            <span className="truncate">
              <span className="hidden sm:inline">Issued: </span>
              {formatDisplayDate(cert.issued_on)}
            </span>
          ) : (
            <span className="truncate">Verified</span>
          )}

          <button
            type="button"
            onClick={select}
            className="text-purple-600 dark:text-purple-400 hover:text-purple-500 font-bold flex-shrink-0 whitespace-nowrap py-0.5"
          >
            View<span className="hidden sm:inline"> Full</span> &rarr;
          </button>
        </div>
      </div>
    </article>
  );
});

export default CertificateCard;
