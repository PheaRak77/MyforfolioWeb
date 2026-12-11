import { memo, useEffect, useMemo, useRef, useState } from "react";
import { useTheme } from "../context/ThemeContext";

const QUICK_SECTIONS = [
  { id: "about", label: "About & Experience", sub: "Work history, core craft & NUM education", target: "#experience" },
  { id: "skills", label: "Skills & Technologies", sub: "Frontend, backend, databases & tools", target: "#skills" },
  { id: "projects", label: "Featured Projects", sub: "Production web apps & full-stack work", target: "#projects" },
  { id: "certificates", label: "Certifications & Courses", sub: "Verified academy credentials", target: "#certificates" },
  { id: "contact", label: "Contact Me", sub: "Send a message or copy email / phone", target: "#contact" },
];

/**
 * Apple.com-inspired Spotlight Quick Search Overlay (Cmd/Ctrl + K or navbar icon).
 * Searches across Projects, Certificates, Skills, and Quick Actions in real time.
 */
const AppleSpotlightSearch = memo(function AppleSpotlightSearch({
  isOpen,
  onClose,
  projects = [],
  certificates = [],
  skills = [],
  onSelectProject,
  onSelectCertificate,
  onJumpToSection,
  onOpenCv,
}) {
  const [query, setQuery] = useState("");
  const inputRef = useRef(null);
  const { isDark, toggleTheme } = useTheme();

  // Focus input & lock scroll when opened
  useEffect(() => {
    if (!isOpen) {
      setQuery("");
      return;
    }

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const focusTimer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 60);

    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isOpen, onClose]);

  const trimmed = query.trim().toLowerCase();

  const results = useMemo(() => {
    if (!trimmed) {
      return {
        projects: projects.slice(0, 3),
        certificates: certificates.slice(0, 3),
        skills: [],
        sections: QUICK_SECTIONS,
      };
    }

    const matchText = (val) =>
      typeof val === "string" && val.toLowerCase().includes(trimmed);

    const matchedProjects = projects.filter(
      (p) =>
        matchText(p.title) ||
        matchText(p.description) ||
        (Array.isArray(p.tech_stack) && p.tech_stack.some(matchText)),
    );

    const matchedCerts = certificates.filter(
      (c) =>
        matchText(c.course) ||
        matchText(c.instructor) ||
        matchText(c.description),
    );

    const matchedSkills = skills.filter(
      (s) => matchText(s.name) || matchText(s.category),
    );

    const matchedSections = QUICK_SECTIONS.filter(
      (s) => matchText(s.label) || matchText(s.sub),
    );

    return {
      projects: matchedProjects.slice(0, 5),
      certificates: matchedCerts.slice(0, 5),
      skills: matchedSkills.slice(0, 8),
      sections: matchedSections,
    };
  }, [trimmed, projects, certificates, skills]);

  const hasAnyResult =
    results.projects.length > 0 ||
    results.certificates.length > 0 ||
    results.skills.length > 0 ||
    results.sections.length > 0;

  if (!isOpen) return null;

  return (
    <div
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Spotlight Search"
      className="fixed inset-0 z-50 flex items-start justify-center pt-4 sm:pt-16 px-3 sm:px-6 bg-black/50 dark:bg-black/75 backdrop-blur-md animate-in fade-in duration-200"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="apple-modal-enter w-full max-w-2xl rounded-[24px] sm:rounded-[28px] bg-white dark:bg-[#111520] border border-black/[0.08] dark:border-white/[0.12] shadow-[0_32px_90px_-16px_rgba(0,0,0,0.45)] overflow-hidden flex flex-col max-h-[85dvh]"
      >
        {/* Apple Borderless Search Input Header */}
        <div className="flex items-center gap-3 px-4 sm:px-6 py-4 border-b border-black/[0.06] dark:border-white/[0.08]">
          <svg
            className="w-5 h-5 text-neutral-400 dark:text-slate-400 flex-shrink-0"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M21 21l-5.2-5.2m1.7-4.8a6.5 6.5 0 11-13 0 6.5 6.5 0 0113 0z"
            />
          </svg>

          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search projects, certificates, skills…"
            className="flex-1 bg-transparent text-base sm:text-lg font-medium text-[#1d1d1f] dark:text-white placeholder-neutral-400 dark:placeholder-slate-500 focus:outline-none min-w-0"
          />

          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              className="text-xs font-semibold text-neutral-400 hover:text-neutral-700 dark:hover:text-white px-2 py-1 rounded-full"
            >
              Clear
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="w-8 h-8 rounded-full bg-[#e8e8ed] hover:bg-[#dcdce2] dark:bg-white/[0.12] dark:hover:bg-white/[0.2] text-[#1d1d1f] dark:text-white flex items-center justify-center flex-shrink-0 transition-colors"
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

        {/* Instant Results Body */}
        <div className="flex-1 overflow-y-auto no-scrollbar p-4 sm:p-5 space-y-5">
          {/* Quick Actions Row */}
          {!trimmed && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenCv();
                }}
                className="px-3.5 py-2 rounded-full bg-[#1d1d1f] text-white dark:bg-white dark:text-[#1d1d1f] text-xs font-semibold inline-flex items-center gap-1.5 hover:opacity-90 active:scale-95 transition-all"
              >
                <span>Look & Download CV</span>
                <span className="text-[10px] opacity-70 uppercase">PDF</span>
              </button>
              <button
                type="button"
                onClick={(e) => toggleTheme(e)}
                className="px-3.5 py-2 rounded-full bg-[#f5f5f7] dark:bg-white/[0.08] text-[#1d1d1f] dark:text-slate-200 text-xs font-semibold hover:bg-black/[0.08] dark:hover:bg-white/[0.14] active:scale-95 transition-all"
              >
                Switch to {isDark ? "Light" : "Dark"} Mode
              </button>
            </div>
          )}

          {!hasAnyResult && (
            <div className="py-10 text-center space-y-1">
              <p className="text-sm font-semibold text-[#1d1d1f] dark:text-white">
                No results for “{query}”
              </p>
              <p className="text-xs text-neutral-500 dark:text-slate-400">
                Try searching for React, Node, PHP, MySQL, or a project name.
              </p>
            </div>
          )}

          {/* Projects Matches */}
          {results.projects.length > 0 && (
            <div>
              <h3 className="px-2.5 text-[11px] font-bold uppercase tracking-[0.08em] text-neutral-400 dark:text-slate-500 mb-1.5">
                {trimmed ? "Projects" : "Featured Projects"}
              </h3>
              <div className="space-y-1">
                {results.projects.map((proj) => (
                  <button
                    key={proj.id}
                    type="button"
                    onClick={() => {
                      onClose();
                      onSelectProject(proj);
                    }}
                    className="w-full text-left px-3 py-2.5 rounded-2xl hover:bg-[#f5f5f7] dark:hover:bg-white/[0.07] transition-colors flex items-center justify-between gap-3 group"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#1d1d1f] dark:text-white truncate">
                        {proj.title}
                      </p>
                      {proj.tech_stack?.length > 0 && (
                        <p className="text-xs text-neutral-500 dark:text-slate-400 truncate mt-0.5">
                          {proj.tech_stack.slice(0, 4).join(" · ")}
                        </p>
                      )}
                    </div>
                    <span className="text-xs font-semibold text-[#0066cc] dark:text-sky-400 flex-shrink-0 group-hover:translate-x-0.5 transition-transform">
                      Open &rsaquo;
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Skills Matches */}
          {results.skills.length > 0 && (
            <div>
              <h3 className="px-2.5 text-[11px] font-bold uppercase tracking-[0.08em] text-neutral-400 dark:text-slate-500 mb-2">
                Skills
              </h3>
              <div className="flex flex-wrap gap-2 px-1">
                {results.skills.map((skill) => (
                  <button
                    key={skill.id}
                    type="button"
                    onClick={(e) => {
                      onClose();
                      onJumpToSection(e, "#skills");
                    }}
                    className="px-3.5 py-1.5 rounded-full bg-[#f5f5f7] dark:bg-white/[0.08] hover:bg-black/[0.08] dark:hover:bg-white/[0.15] text-xs font-semibold text-[#1d1d1f] dark:text-white inline-flex items-center gap-2 transition-colors"
                  >
                    <span>{skill.name}</span>
                    <span className="text-[11px] font-mono text-neutral-500 dark:text-slate-400">
                      {skill.percentage || 80}%
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Certificates Matches */}
          {results.certificates.length > 0 && (
            <div>
              <h3 className="px-2.5 text-[11px] font-bold uppercase tracking-[0.08em] text-neutral-400 dark:text-slate-500 mb-1.5">
                {trimmed ? "Certificates" : "Recent Certificates"}
              </h3>
              <div className="space-y-1">
                {results.certificates.map((cert) => (
                  <button
                    key={cert.id}
                    type="button"
                    onClick={() => {
                      onClose();
                      onSelectCertificate(cert);
                    }}
                    className="w-full text-left px-3 py-2.5 rounded-2xl hover:bg-[#f5f5f7] dark:hover:bg-white/[0.07] transition-colors flex items-center justify-between gap-3 group"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#1d1d1f] dark:text-white truncate">
                        {cert.course}
                      </p>
                      {cert.instructor && (
                        <p className="text-xs text-neutral-500 dark:text-slate-400 truncate mt-0.5">
                          {cert.instructor}
                        </p>
                      )}
                    </div>
                    <span className="text-xs font-semibold text-[#0066cc] dark:text-sky-400 flex-shrink-0 group-hover:translate-x-0.5 transition-transform">
                      View &rsaquo;
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Quick Links */}
          {results.sections.length > 0 && (
            <div>
              <h3 className="px-2.5 text-[11px] font-bold uppercase tracking-[0.08em] text-neutral-400 dark:text-slate-500 mb-1.5">
                Quick Links
              </h3>
              <div className="grid sm:grid-cols-2 gap-1.5">
                {results.sections.map((sec) => (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={(e) => {
                      onClose();
                      onJumpToSection(e, sec.target);
                    }}
                    className="text-left px-3 py-2.5 rounded-2xl hover:bg-[#f5f5f7] dark:hover:bg-white/[0.07] transition-colors flex items-center justify-between gap-2 group"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#1d1d1f] dark:text-white truncate">
                        {sec.label}
                      </p>
                      <p className="text-[11px] text-neutral-500 dark:text-slate-400 truncate">
                        {sec.sub}
                      </p>
                    </div>
                    <span className="text-neutral-400 group-hover:translate-x-0.5 transition-transform">
                      &rarr;
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Quiet Apple Keyboard Hint Footer (Desktop) */}
        <div className="hidden sm:flex items-center justify-between px-6 py-2.5 bg-[#f5f5f7] dark:bg-white/[0.03] border-t border-black/[0.05] dark:border-white/[0.07] text-[11px] text-neutral-500 dark:text-slate-400">
          <span>Quick Search · Portfolio Index</span>
          <span className="font-mono">ESC to close</span>
        </div>
      </div>
    </div>
  );
});

export default AppleSpotlightSearch;
