import { memo, useState } from "react";

const TABS = [
  { id: "work", label: "Experience" },
  { id: "craft", label: "Core Craft" },
  { id: "education", label: "Education" },
];

const CRAFT_PILLARS = [
  {
    eyebrow: "Frontend",
    title: "Modern Web Interfaces",
    stack: "React.js · Vue.js · JavaScript · HTML · CSS · Tailwind CSS · Bootstrap",
    detail:
      "Crafting clean, responsive single-page applications with smooth GPU-accelerated interactions across smartphones, tablets, and desktops.",
  },
  {
    eyebrow: "Backend & APIs",
    title: "Server-Side Architecture",
    stack: "Node.js · Express.js · PHP · RESTful APIs",
    detail:
      "Designing secure authentication flows, JWT sessions, rate-limited endpoints, and fast serverless cloud deployments.",
  },
  {
    eyebrow: "Databases",
    title: "Relational Data Design",
    stack: "PostgreSQL (Neon) · MySQL",
    detail:
      "Structuring normalized schemas, indexed queries, binary image storage, and zero-downtime cloud migrations.",
  },
  {
    eyebrow: "Tools & Engineering",
    title: "Workflow & Delivery",
    stack: "Git · GitHub · Vercel · C / C++ / OOP",
    detail:
      "End-to-end CI/CD automation, performance profiling, security header hardening, and clean maintainable codebases.",
  },
];

/**
 * Apple Keynote-inspired interactive Segmented Showcase for Experience, Core Craft,
 * Education, Live Portfolio Metrics, and Curriculum Vitae callout.
 */
const AppleExperienceShowcase = memo(function AppleExperienceShowcase({
  projectsCount = 0,
  certificatesCount = 0,
  skillsCount = 0,
  onOpenCv,
  onJumpToSection,
}) {
  const [activeTab, setActiveTab] = useState("work");

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Header + Apple Sliding Segmented Control */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-black/[0.08] dark:border-white/[0.08] pb-5">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/[0.05] dark:bg-white/[0.08] text-neutral-600 dark:text-slate-300 text-xs font-semibold mb-2">
            Resume &amp; Overview
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
            <span className="text-[#1d1d1f] dark:text-white">
              Get to know me.
            </span>{" "}
            <span className="text-slate-500 dark:text-slate-400">
              Experience, craft &amp; education.
            </span>
          </h2>
        </div>

        {/* Apple Segmented Control */}
        <div
          role="tablist"
          aria-label="Resume sections"
          className="inline-flex items-center p-1 rounded-full bg-black/[0.06] dark:bg-white/[0.08] border border-black/[0.05] dark:border-white/[0.08] self-start md:self-auto"
        >
          {TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveTab(tab.id)}
                className={`px-4 sm:px-5 py-2 rounded-full text-xs sm:text-[13px] font-semibold tracking-tight transition-all duration-200 active:scale-95 ${
                  isActive
                    ? "bg-white dark:bg-[#1a2235] text-[#1d1d1f] dark:text-white shadow-sm"
                    : "text-neutral-600 dark:text-slate-300 hover:text-[#1d1d1f] dark:hover:text-white"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Apple Monochrome Feature Stage */}
      <div
        key={activeTab}
        className="apple-modal-enter rounded-[28px] sm:rounded-[34px] bg-white dark:bg-[#111623] border border-black/[0.07] dark:border-white/[0.1] shadow-[0_10px_36px_-14px_rgba(0,0,0,0.08)] dark:shadow-[0_18px_50px_-16px_rgba(0,0,0,0.65)] p-6 sm:p-10 lg:p-12"
      >
        {activeTab === "work" && (
          <div className="grid lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            <div className="lg:col-span-7 space-y-5">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#0066cc] dark:text-sky-400">
                  Work Experience
                </span>
                <span className="text-neutral-300 dark:text-slate-600">·</span>
                <span className="px-3 py-0.5 rounded-full bg-[#f5f5f7] dark:bg-white/[0.08] text-[#1d1d1f] dark:text-slate-200 text-[11px] font-semibold">
                  Feb 2024 – Present
                </span>
              </div>

              <div>
                <h3 className="text-2xl sm:text-3xl lg:text-[34px] font-bold tracking-[-0.025em] leading-[1.15] text-[#1d1d1f] dark:text-white">
                  Technical Support &amp; Sales Specialist
                </h3>
                <p className="text-sm sm:text-base font-medium text-[#6e6e73] dark:text-slate-400 mt-1.5">
                  Pov Thyda Phone Shop · Phnom Penh, Cambodia
                </p>
              </div>

              <ul className="space-y-3.5 text-sm sm:text-[15px] text-[#424245] dark:text-slate-300 leading-relaxed">
                <li className="flex items-start gap-3">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#1d1d1f] dark:bg-white mt-2.5 flex-shrink-0" />
                  <span>
                    Manage device diagnostics, cross-platform data migration,
                    and mobile operating system troubleshooting for diverse
                    client devices.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#1d1d1f] dark:bg-white mt-2.5 flex-shrink-0" />
                  <span>
                    Provide direct technical support to users, resolving
                    application configuration, network connectivity, and
                    hardware issues cleanly and reliably.
                  </span>
                </li>
              </ul>
            </div>

            {/* Apple Spec Side Tiles */}
            <div className="lg:col-span-5 grid grid-cols-2 gap-3.5">
              <div className="rounded-2xl sm:rounded-3xl bg-[#f5f5f7] dark:bg-white/[0.04] border border-black/[0.04] dark:border-white/[0.07] p-5 flex flex-col justify-between min-h-[124px]">
                <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 dark:text-slate-400">
                  Focus
                </span>
                <div>
                  <p className="text-xl sm:text-2xl font-bold tracking-tight text-[#1d1d1f] dark:text-white">
                    Diagnostics
                  </p>
                  <p className="text-xs text-neutral-500 dark:text-slate-400 mt-0.5">
                    iOS, Android &amp; Networks
                  </p>
                </div>
              </div>

              <div className="rounded-2xl sm:rounded-3xl bg-[#f5f5f7] dark:bg-white/[0.04] border border-black/[0.04] dark:border-white/[0.07] p-5 flex flex-col justify-between min-h-[124px]">
                <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 dark:text-slate-400">
                  Location
                </span>
                <div>
                  <p className="text-xl sm:text-2xl font-bold tracking-tight text-[#1d1d1f] dark:text-white">
                    Phnom Penh
                  </p>
                  <p className="text-xs text-neutral-500 dark:text-slate-400 mt-0.5">
                    On-site &amp; Remote Ready
                  </p>
                </div>
              </div>

              <div className="col-span-2 rounded-2xl sm:rounded-3xl bg-[#f5f5f7] dark:bg-white/[0.04] border border-black/[0.04] dark:border-white/[0.07] p-5 flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-bold text-[#1d1d1f] dark:text-white">
                    Open for Full-Stack Opportunities
                  </p>
                  <p className="text-xs text-neutral-500 dark:text-slate-400 mt-0.5">
                    Frontend · Backend · Cloud Deployments
                  </p>
                </div>
                <button
                  type="button"
                  onClick={(e) => onJumpToSection(e, "#contact")}
                  className="px-4 py-2 rounded-full bg-[#1d1d1f] text-white dark:bg-white dark:text-[#1d1d1f] text-xs font-semibold flex-shrink-0 hover:opacity-90 active:scale-95 transition-all"
                >
                  Let&apos;s talk
                </button>
              </div>
            </div>
          </div>
        )}

        {activeTab === "craft" && (
          <div className="grid sm:grid-cols-2 gap-4 sm:gap-5">
            {CRAFT_PILLARS.map((pillar) => (
              <div
                key={pillar.eyebrow}
                className="rounded-2xl sm:rounded-3xl bg-[#f5f5f7] dark:bg-white/[0.04] border border-black/[0.04] dark:border-white/[0.07] p-5 sm:p-6 space-y-2.5"
              >
                <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#0066cc] dark:text-sky-400">
                  {pillar.eyebrow}
                </span>
                <h3 className="text-lg sm:text-xl font-bold tracking-tight text-[#1d1d1f] dark:text-white">
                  {pillar.title}
                </h3>
                <p className="text-xs font-semibold text-[#1d1d1f]/80 dark:text-slate-200">
                  {pillar.stack}
                </p>
                <p className="text-xs sm:text-sm text-[#6e6e73] dark:text-slate-400 leading-relaxed">
                  {pillar.detail}
                </p>
              </div>
            ))}
          </div>
        )}

        {activeTab === "education" && (
          <div className="grid lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-8 space-y-4">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#0066cc] dark:text-sky-400">
                  Higher Education
                </span>
                <span className="text-neutral-300 dark:text-slate-600">·</span>
                <span className="px-3 py-0.5 rounded-full bg-[#f5f5f7] dark:bg-white/[0.08] text-[#1d1d1f] dark:text-slate-200 text-[11px] font-semibold">
                  4th-Year Student
                </span>
              </div>

              <h3 className="text-2xl sm:text-3xl lg:text-[34px] font-bold tracking-[-0.025em] leading-[1.15] text-[#1d1d1f] dark:text-white">
                National University of Management (NUM)
              </h3>
              <p className="text-base sm:text-lg font-semibold text-[#424245] dark:text-slate-200">
                Bachelor&apos;s Degree in Information Technology
              </p>
              <p className="text-sm text-[#6e6e73] dark:text-slate-400 leading-relaxed max-w-2xl">
                Phnom Penh, Cambodia — Building a strong foundation in software
                engineering, web development, database systems, algorithms, and
                real-world full-stack system design.
              </p>
            </div>

            <div className="lg:col-span-4 rounded-2xl sm:rounded-3xl bg-[#f5f5f7] dark:bg-white/[0.04] border border-black/[0.04] dark:border-white/[0.07] p-6 space-y-4">
              <p className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 dark:text-slate-400">
                Official Resume
              </p>
              <p className="text-sm font-medium text-[#424245] dark:text-slate-300 leading-relaxed">
                Inspect my complete curriculum vitae with education, technical
                skills, and references.
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={onOpenCv}
                  className="px-5 py-2 rounded-full bg-[#1d1d1f] text-white dark:bg-white dark:text-[#1d1d1f] text-xs font-semibold hover:opacity-90 active:scale-95 transition-all"
                >
                  Look CV
                </button>
                <a
                  href="/Yorn_Pheareak_CV.pdf"
                  download="Yorn_Pheareak_CV.pdf"
                  className="text-xs font-semibold text-[#0066cc] dark:text-sky-400 hover:underline inline-flex items-center gap-0.5"
                >
                  <span>Download PDF</span>
                  <span>&rsaquo;</span>
                </a>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Live Apple Monochrome Spec Strip + Minimal CV Callout */}
      <div
        id="about"
        className="scroll-mt-24 sm:scroll-mt-28 grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4"
      >
        <button
          type="button"
          onClick={(e) => onJumpToSection(e, "#projects")}
          className="text-left rounded-[22px] sm:rounded-[26px] bg-white dark:bg-[#111623] border border-black/[0.07] dark:border-white/[0.1] p-5 sm:p-6 hover:-translate-y-0.5 transition-all active:scale-[0.985]"
        >
          <p className="text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-[#1d1d1f] dark:text-white">
            {projectsCount > 0 ? `${projectsCount}+` : "—"}
          </p>
          <p className="text-xs sm:text-sm font-semibold text-[#1d1d1f] dark:text-slate-200 mt-1">
            Projects Shipped
          </p>
          <p className="text-[11px] text-neutral-500 dark:text-slate-400 mt-0.5">
            Full-stack &amp; production apps
          </p>
        </button>

        <button
          type="button"
          onClick={(e) => onJumpToSection(e, "#certificates")}
          className="text-left rounded-[22px] sm:rounded-[26px] bg-white dark:bg-[#111623] border border-black/[0.07] dark:border-white/[0.1] p-5 sm:p-6 hover:-translate-y-0.5 transition-all active:scale-[0.985]"
        >
          <p className="text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-[#1d1d1f] dark:text-white">
            {certificatesCount > 0 ? `${certificatesCount}+` : "—"}
          </p>
          <p className="text-xs sm:text-sm font-semibold text-[#1d1d1f] dark:text-slate-200 mt-1">
            Verified Certificates
          </p>
          <p className="text-[11px] text-neutral-500 dark:text-slate-400 mt-0.5">
            Academy &amp; engineering tracks
          </p>
        </button>

        <button
          type="button"
          onClick={(e) => onJumpToSection(e, "#skills")}
          className="text-left rounded-[22px] sm:rounded-[26px] bg-white dark:bg-[#111623] border border-black/[0.07] dark:border-white/[0.1] p-5 sm:p-6 hover:-translate-y-0.5 transition-all active:scale-[0.985]"
        >
          <p className="text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-[#1d1d1f] dark:text-white">
            {skillsCount > 0 ? `${skillsCount}+` : "—"}
          </p>
          <p className="text-xs sm:text-sm font-semibold text-[#1d1d1f] dark:text-slate-200 mt-1">
            Core Technologies
          </p>
          <p className="text-[11px] text-neutral-500 dark:text-slate-400 mt-0.5">
            Frontend, APIs &amp; databases
          </p>
        </button>

        <button
          type="button"
          onClick={onOpenCv}
          className="text-left rounded-[22px] sm:rounded-[26px] bg-[#1d1d1f] dark:bg-white text-white dark:text-[#1d1d1f] border border-black/10 dark:border-white/20 p-5 sm:p-6 hover:-translate-y-0.5 transition-all active:scale-[0.985] flex flex-col justify-between"
        >
          <span className="text-[10px] font-bold uppercase tracking-[0.1em] opacity-70">
            Curriculum Vitae
          </span>
          <div className="mt-2">
            <p className="text-lg sm:text-xl font-bold tracking-tight">
              View Full CV &rarr;
            </p>
            <p className="text-[11px] opacity-75 mt-0.5">
              Instant preview &amp; PDF download
            </p>
          </div>
        </button>
      </div>
    </div>
  );
});

export default AppleExperienceShowcase;
