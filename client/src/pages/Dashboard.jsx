import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios";
import DashboardNav from "../components/DashboardNav";
import MotionBackground from "../components/MotionBackground";
import { AppleSpinner } from "../components/AppleLoader";
import { getLivePortfolioUrl } from "../config/site";
import { useAuth } from "../context/AuthContext";
import { isLegacyDiskUrl } from "../utils/imageUrl";
import { hasLegacyProjectImages } from "../utils/projectImages";
import { getSkillIconUrl } from "../utils/skillIcons";
import VerifiedBadge, { isVerifiedUser } from "../components/VerifiedBadge";
import { prefetchRoute } from "../utils/prefetchRoute";

const MONTH_FORMATTER = new Intl.DateTimeFormat("en", { month: "short" });
const DATE_FORMATTER = new Intl.DateTimeFormat("en", {
  month: "short",
  day: "numeric",
});

function buildActivityData(projects, certificates) {
  const months = Array.from({ length: 6 }, (_, index) => {
    const date = new Date();
    date.setDate(1);
    date.setMonth(date.getMonth() - (5 - index));
    return {
      label: MONTH_FORMATTER.format(date),
      year: date.getFullYear(),
      month: date.getMonth(),
      projects: 0,
      certificates: 0,
    };
  });

  const addItems = (items, key) => {
    items.forEach((item) => {
      const date = item.created_at ? new Date(item.created_at) : null;
      if (date && !Number.isNaN(date.getTime())) {
        const bucket = months.find(
          (entry) =>
            entry.year === date.getFullYear() &&
            entry.month === date.getMonth(),
        );
        if (bucket) bucket[key] += 1;
      }
    });
  };

  addItems(projects, "projects");
  addItems(certificates, "certificates");
  return months;
}

/**
 * Generates a smooth monotone-like cubic SVG path through data points.
 */
function buildSmoothPath(pts) {
  if (pts.length === 0) return "";
  if (pts.length === 1) return `M ${pts[0].x} ${pts[0].y}`;
  let d = `M ${pts[0].x} ${pts[0].y}`;
  for (let i = 0; i < pts.length - 1; i += 1) {
    const p0 = pts[i];
    const p1 = pts[i + 1];
    const cx = (p0.x + p1.x) / 2;
    d += ` C ${cx} ${p0.y}, ${cx} ${p1.y}, ${p1.x} ${p1.y}`;
  }
  return d;
}

function ActivityChart({ data, loading }) {
  const width = 620;
  const height = 225;
  const padding = { top: 24, right: 18, bottom: 32, left: 18 };
  const max = Math.max(
    1,
    ...data.flatMap((item) => [item.projects, item.certificates]),
  );
  const graphWidth = width - padding.left - padding.right;
  const graphHeight = height - padding.top - padding.bottom;
  const baselineY = height - padding.bottom;

  const projectPts = data.map((item, idx) => ({
    x: padding.left + (graphWidth / Math.max(data.length - 1, 1)) * idx,
    y: padding.top + graphHeight - (item.projects / max) * graphHeight,
    val: item.projects,
    label: item.label,
  }));

  const certPts = data.map((item, idx) => ({
    x: padding.left + (graphWidth / Math.max(data.length - 1, 1)) * idx,
    y: padding.top + graphHeight - (item.certificates / max) * graphHeight,
    val: item.certificates,
    label: item.label,
  }));

  const projectLine = buildSmoothPath(projectPts);
  const certLine = buildSmoothPath(certPts);
  const projectArea =
    projectPts.length > 0
      ? `${projectLine} L ${projectPts[projectPts.length - 1].x} ${baselineY} L ${projectPts[0].x} ${baselineY} Z`
      : "";

  return (
    <div
      className="relative h-56 sm:h-64 mt-5"
      aria-label="Content publishing activity chart"
    >
      {loading ? (
        <div className="h-full rounded-2xl bg-black/[0.03] dark:bg-white/[0.03] flex items-center justify-center">
          <AppleSpinner
            size={30}
            duration={1.6}
            className="text-[#1d1d1f] dark:text-white"
          />
        </div>
      ) : (
        <svg
          className="w-full h-full overflow-visible"
          viewBox={`0 0 ${width} ${height}`}
          role="img"
        >
          <defs>
            <linearGradient
              id="apple-project-area"
              x1="0"
              x2="0"
              y1="0"
              y2="1"
            >
              <stop offset="0%" stopColor="#0071e3" stopOpacity="0.32" />
              <stop offset="100%" stopColor="#0071e3" stopOpacity="0.02" />
            </linearGradient>
            <linearGradient
              id="apple-cert-area"
              x1="0"
              x2="0"
              y1="0"
              y2="1"
            >
              <stop offset="0%" stopColor="#8b5cf6" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0" />
            </linearGradient>
          </defs>

          {[0, 0.5, 1].map((step) => {
            const y = padding.top + graphHeight * step;
            return (
              <line
                key={step}
                x1={padding.left}
                x2={width - padding.right}
                y1={y}
                y2={y}
                stroke="currentColor"
                className="text-black/[0.08] dark:text-white/[0.1]"
                strokeDasharray="3 5"
              />
            );
          })}

          {projectArea && <path d={projectArea} fill="url(#apple-project-area)" />}

          <path
            d={projectLine}
            fill="none"
            stroke="#0071e3"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          <path
            d={certLine}
            fill="none"
            stroke="#8b5cf6"
            strokeWidth="2.8"
            strokeLinecap="round"
          />

          {data.map((item, idx) => {
            const p = projectPts[idx];
            const c = certPts[idx];
            return (
              <g key={item.label}>
                <circle
                  cx={p.x}
                  cy={p.y}
                  r="4.5"
                  className="fill-white dark:fill-[#0f1626]"
                  stroke="#0071e3"
                  strokeWidth="2.6"
                />
                <circle
                  cx={c.x}
                  cy={c.y}
                  r="4.2"
                  className="fill-white dark:fill-[#0f1626]"
                  stroke="#8b5cf6"
                  strokeWidth="2.4"
                />
                <text
                  x={p.x}
                  y={height - 8}
                  textAnchor="middle"
                  className="fill-[#6e6e73] dark:fill-slate-400"
                  fontSize="12"
                  fontWeight="600"
                >
                  {item.label}
                </text>
              </g>
            );
          })}
        </svg>
      )}
    </div>
  );
}

const Dashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState({
    projects: 0,
    certificates: 0,
    skills: 0,
    messages: 0,
    brokenImages: 0,
  });
  const [loading, setLoading] = useState(true);
  const [content, setContent] = useState({
    projects: [],
    certificates: [],
    skills: [],
    messages: [],
  });

  useEffect(() => {
    const fetchCounts = async () => {
      try {
        setLoading(true);
        const [pRes, cRes, sRes, profileRes, msgRes] = await Promise.allSettled([
          api.get("/projects/my"),
          api.get("/certificates/my"),
          api.get("/skills/my"),
          api.get("/users/profile"),
          api.get("/contact/messages"),
        ]);

        const projects =
          pRes.status === "fulfilled" ? pRes.value.data?.projects || [] : [];
        const certificates =
          cRes.status === "fulfilled"
            ? cRes.value.data?.certificates || []
            : [];
        const skills =
          sRes.status === "fulfilled" ? sRes.value.data?.skills || [] : [];
        const messages =
          msgRes.status === "fulfilled" ? msgRes.value.data?.messages || [] : [];
        const profileUser =
          profileRes.status === "fulfilled" ? profileRes.value.data?.user : null;

        const brokenProjects = projects.filter((p) =>
          hasLegacyProjectImages(p.images),
        ).length;
        const brokenCerts = certificates.filter((c) =>
          isLegacyDiskUrl(c.image),
        ).length;
        const brokenProfile = isLegacyDiskUrl(profileUser?.profile_image)
          ? 1
          : 0;

        setStats({
          projects: projects.length,
          certificates: certificates.length,
          skills: skills.length,
          messages: messages.length,
          brokenImages: brokenProjects + brokenCerts + brokenProfile,
        });
        setContent({
          projects,
          certificates,
          skills,
          messages,
        });
      } catch (err) {
        console.error("Failed to load dashboard stats:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchCounts();
  }, []);

  const activityData = useMemo(
    () => buildActivityData(content.projects, content.certificates),
    [content.certificates, content.projects],
  );

  const topSkills = useMemo(
    () =>
      [...content.skills]
        .sort(
          (first, second) =>
            Number(second.percentage || 0) - Number(first.percentage || 0),
        )
        .slice(0, 5),
    [content.skills],
  );

  const recentMessages = useMemo(
    () => content.messages.slice(0, 3),
    [content.messages],
  );

  const totalPublished = stats.projects + stats.certificates + stats.skills;

  const cards = [
    {
      title: "Projects",
      count: stats.projects,
      desc: "Showcases, galleries & live links.",
      link: "/projects",
      btnText: "Manage",
      iconClass:
        "bg-[#0071e3]/15 border-[#0071e3]/25 text-[#0071e3] dark:bg-[#0071e3]/20 dark:border-[#60a5fa]/30 dark:text-[#60a5fa] group-hover:bg-[#0071e3] group-hover:text-white",
      borderHover: "hover:border-[#0071e3]/45 dark:hover:border-[#60a5fa]/45",
      linkClass: "text-[#0066cc] dark:text-[#60a5fa]",
      topBar: "from-[#0071e3] to-sky-400",
      icon: (
        <svg
          className="w-5 h-5"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.85}
            d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"
          />
        </svg>
      ),
    },
    {
      title: "Certificates",
      count: stats.certificates,
      desc: "Verified credentials & courses.",
      link: "/certificates",
      btnText: "Manage",
      iconClass:
        "bg-violet-500/15 border-violet-500/25 text-violet-600 dark:bg-violet-500/20 dark:border-violet-400/30 dark:text-violet-300 group-hover:bg-violet-600 group-hover:text-white",
      borderHover: "hover:border-violet-500/45 dark:hover:border-violet-400/45",
      linkClass: "text-violet-600 dark:text-violet-400",
      topBar: "from-violet-600 to-indigo-400",
      icon: (
        <svg
          className="w-5 h-5"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.85}
            d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z"
          />
        </svg>
      ),
    },
    {
      title: "Skills",
      count: stats.skills,
      desc: "Stack, percentages & tech icons.",
      link: "/skills",
      btnText: "Manage",
      iconClass:
        "bg-emerald-500/15 border-emerald-500/25 text-emerald-600 dark:bg-emerald-500/20 dark:border-emerald-400/30 dark:text-emerald-300 group-hover:bg-emerald-600 group-hover:text-white",
      borderHover: "hover:border-emerald-500/45 dark:hover:border-emerald-400/45",
      linkClass: "text-emerald-600 dark:text-emerald-400",
      topBar: "from-emerald-500 to-teal-400",
      icon: (
        <svg
          className="w-5 h-5"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.85}
            d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4"
          />
        </svg>
      ),
    },
    {
      title: "Messages",
      count: stats.messages,
      desc: "Visitor contact inquiries.",
      link: "/messages",
      btnText: "Open Inbox",
      badgeDot: stats.messages > 0,
      iconClass:
        "bg-sky-500/15 border-sky-500/25 text-sky-600 dark:bg-sky-500/20 dark:border-sky-400/30 dark:text-sky-300 group-hover:bg-sky-600 group-hover:text-white",
      borderHover: "hover:border-sky-500/45 dark:hover:border-sky-400/45",
      linkClass: "text-sky-600 dark:text-sky-400",
      topBar: "from-sky-500 to-cyan-400",
      icon: (
        <svg
          className="w-5 h-5"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.85}
            d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
          />
        </svg>
      ),
    },
    {
      title: "Profile",
      count: "Verified",
      isLabel: true,
      desc: "Avatar, bio, phone & identity.",
      link: "/profile",
      btnText: "Edit Profile",
      iconClass:
        "bg-amber-500/15 border-amber-500/30 text-amber-600 dark:bg-amber-500/20 dark:border-amber-400/30 dark:text-amber-300 group-hover:bg-amber-500 group-hover:text-white",
      borderHover: "hover:border-amber-500/45 dark:hover:border-amber-400/45",
      linkClass: "text-amber-600 dark:text-amber-400",
      topBar: "from-amber-500 to-orange-400",
      icon: (
        <svg
          className="w-5 h-5"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.85}
            d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
          />
        </svg>
      ),
    },
  ];

  return (
    <div className="min-h-[100dvh] bg-[#fafafa] dark:bg-[#070b14] text-[#1d1d1f] dark:text-[#f5f5f7] relative overflow-x-clip selection:bg-[#0071e3] selection:text-white">
      {/* Same GPU-cached Binary Matrix Background as Live Portfolio */}
      <MotionBackground />

      <div className="relative z-10">
        <DashboardNav />

        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-7 sm:py-10 space-y-6 sm:space-y-8 pb-16">
          {/* APPLE STUDIO HERO WELCOME CARD */}
          <section className="relative overflow-hidden rounded-[28px] sm:rounded-[32px] bg-gradient-to-br from-white via-[#f8fbff] to-[#f3f5ff] dark:from-[#0e1526] dark:via-[#11192e] dark:to-[#151e38] border border-[#0071e3]/15 dark:border-[#60a5fa]/25 shadow-[0_20px_60px_-24px_rgba(0,113,227,0.18)] dark:shadow-[0_24px_70px_-24px_rgba(0,0,0,0.8)] p-6 sm:p-9 lg:p-10">
            <div
              aria-hidden="true"
              className="absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-[#0071e3] via-indigo-500 to-sky-400"
            />
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div className="space-y-3">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/15 dark:bg-emerald-500/20 border border-emerald-500/30 dark:border-emerald-400/35 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold tracking-[0.08em] uppercase">
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                  </span>
                  <span>Admin Studio · Live Sync</span>
                </div>

                <h1 className="text-[28px] sm:text-4xl lg:text-[42px] font-bold tracking-[-0.03em] leading-[1.12] text-[#1d1d1f] dark:text-white flex items-center gap-2.5 flex-wrap">
                  <span>Welcome, {user?.name || "Admin"}</span>
                  {isVerifiedUser(user) && <VerifiedBadge size="lg" />}
                </h1>

                <p className="text-sm sm:text-[15px] text-[#6e6e73] dark:text-slate-300/85 max-w-xl leading-relaxed">
                  Manage your projects, verified certificates, skills, and
                  visitor messages. Every update publishes immediately to{" "}
                  <span className="font-semibold text-[#0066cc] dark:text-[#60a5fa]">
                    ypheareak.site
                  </span>
                  .
                </p>
              </div>

              {/* Apple 2-Pill CTA Pair */}
              <div className="flex flex-wrap items-center gap-3">
                <a
                  href={getLivePortfolioUrl()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-11 px-6 rounded-full bg-gradient-to-r from-[#0071e3] to-indigo-600 hover:from-[#0077ed] hover:to-indigo-500 active:scale-[0.98] text-white text-sm font-semibold tracking-[-0.01em] transition-all inline-flex items-center gap-2 shadow-lg shadow-[#0071e3]/25"
                >
                  <span>View Live Portfolio</span>
                  <span aria-hidden="true">↗</span>
                </a>
                <Link
                  to="/profile"
                  onMouseEnter={() => prefetchRoute("/profile")}
                  className="h-11 px-5 rounded-full border border-[#0071e3]/30 dark:border-[#60a5fa]/35 bg-[#0071e3]/[0.06] hover:bg-[#0071e3]/[0.12] dark:bg-[#0071e3]/[0.12] dark:hover:bg-[#0071e3]/[0.2] active:scale-[0.98] text-[#0066cc] dark:text-[#60a5fa] text-sm font-semibold transition-all inline-flex items-center gap-1.5"
                >
                  <span>Edit Profile</span>
                  <span aria-hidden="true" className="text-base leading-none">
                    ›
                  </span>
                </Link>
              </div>
            </div>

            {/* Subtle Apple Metric Ribbon */}
            <div className="mt-6 pt-5 border-t border-black/[0.06] dark:border-white/[0.08] flex flex-wrap items-center gap-x-8 gap-y-3 text-xs sm:text-[13px]">
              <div className="flex items-center gap-2">
                <span className="text-[#6e6e73] dark:text-slate-400">
                  Published Items
                </span>
                <span className="font-bold tabular-nums text-[#1d1d1f] dark:text-white">
                  {loading ? "—" : totalPublished}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[#6e6e73] dark:text-slate-400">
                  Inbox Inquiries
                </span>
                <span className="font-bold tabular-nums text-[#1d1d1f] dark:text-white">
                  {loading ? "—" : stats.messages}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[#6e6e73] dark:text-slate-400">
                  Status
                </span>
                <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                  Online &amp; Verified
                </span>
              </div>
            </div>
          </section>

          {/* Legacy Image Warning (if any) */}
          {!loading && stats.brokenImages > 0 && (
            <div className="rounded-[24px] bg-amber-50/95 dark:bg-amber-500/10 border border-amber-300/60 dark:border-amber-500/30 p-5 sm:p-6">
              <p className="font-semibold text-amber-900 dark:text-amber-300 text-sm mb-1.5">
                {stats.brokenImages} image{stats.brokenImages > 1 ? "s" : ""}{" "}
                need re-upload
              </p>
              <p className="text-xs sm:text-sm text-amber-800/80 dark:text-amber-200/80 mb-4">
                Old images stored on temporary disk no longer load. Re-upload
                them below to save permanently.
              </p>
              <div className="flex flex-wrap gap-2">
                <Link
                  to="/certificates"
                  className="px-3.5 py-1.5 rounded-full bg-amber-500/15 hover:bg-amber-500/25 text-amber-900 dark:text-amber-200 text-xs font-semibold transition-colors"
                >
                  Fix Certificates ›
                </Link>
                <Link
                  to="/projects"
                  className="px-3.5 py-1.5 rounded-full bg-amber-500/15 hover:bg-amber-500/25 text-amber-900 dark:text-amber-200 text-xs font-semibold transition-colors"
                >
                  Fix Projects ›
                </Link>
                <Link
                  to="/profile"
                  className="px-3.5 py-1.5 rounded-full bg-amber-500/15 hover:bg-amber-500/25 text-amber-900 dark:text-amber-200 text-xs font-semibold transition-colors"
                >
                  Fix Profile Photo ›
                </Link>
              </div>
            </div>
          )}

          {/* APPLE STORE BENTO KPI CARDS */}
          <section aria-label="Portfolio sections">
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5 sm:gap-5">
              {cards.map((card, idx) => (
                <Link
                  key={card.title}
                  to={card.link}
                  onMouseEnter={() => prefetchRoute(card.link)}
                  onTouchStart={() => prefetchRoute(card.link)}
                  className={`group relative overflow-hidden rounded-[24px] bg-white/95 dark:bg-[#101727]/95 border border-black/[0.08] dark:border-white/[0.12] ${card.borderHover} shadow-[0_12px_34px_-18px_rgba(0,0,0,0.12)] dark:shadow-[0_18px_46px_-18px_rgba(0,0,0,0.75)] dark:ring-1 dark:ring-inset dark:ring-white/[0.04] p-5 sm:p-6 flex flex-col justify-between transition-all duration-200 hover:-translate-y-1 active:scale-[0.985] ${
                    idx === cards.length - 1 ? "col-span-2 lg:col-span-1" : ""
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r ${card.topBar} opacity-80 group-hover:opacity-100 transition-opacity`}
                  />
                  <div>
                    <div className="flex items-center justify-between gap-3 mb-5">
                      <span
                        className={`relative w-11 h-11 rounded-2xl border flex items-center justify-center transition-colors ${card.iconClass}`}
                      >
                        {card.icon}
                        {card.badgeDot && (
                          <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-sky-500 ring-2 ring-white dark:ring-[#101727]" />
                        )}
                      </span>

                      <span
                        className={`font-bold tracking-tight tabular-nums text-[#1d1d1f] dark:text-white ${
                          card.isLabel ? "text-base sm:text-lg" : "text-2xl sm:text-3xl"
                        }`}
                      >
                        {loading && !card.isLabel ? (
                          <AppleSpinner
                            size={20}
                            duration={1.6}
                            className="text-[#6e6e73] dark:text-slate-400"
                          />
                        ) : (
                          card.count
                        )}
                      </span>
                    </div>

                    <h2 className="text-[17px] sm:text-lg font-bold tracking-[-0.015em] text-[#1d1d1f] dark:text-white">
                      {card.title}
                    </h2>
                    <p className="text-[#6e6e73] dark:text-slate-400 text-xs mt-1 leading-relaxed">
                      {card.desc}
                    </p>
                  </div>

                  <div
                    className={`pt-4 mt-5 border-t border-black/[0.06] dark:border-white/[0.08] flex items-center justify-between text-xs font-semibold ${card.linkClass}`}
                  >
                    <span>{card.btnText}</span>
                    <span
                      aria-hidden="true"
                      className="text-base leading-none transition-transform group-hover:translate-x-0.5"
                    >
                      ›
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </section>

          {/* APPLE KEYNOTE ANALYTICS + TOP SKILLS */}
          <section
            className="grid xl:grid-cols-5 gap-5 sm:gap-6"
            aria-labelledby="analytics-heading"
          >
            {/* Publishing Activity Chart */}
            <div className="xl:col-span-3 rounded-[28px] bg-white/95 dark:bg-[#0f1626]/95 border border-black/[0.07] dark:border-white/[0.11] shadow-[0_14px_40px_-20px_rgba(0,0,0,0.1)] dark:shadow-[0_20px_50px_-20px_rgba(0,0,0,0.75)] dark:ring-1 dark:ring-inset dark:ring-white/[0.04] p-6 sm:p-8 overflow-hidden">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#0066cc] dark:text-[#2997ff]">
                    Portfolio Analytics
                  </p>
                  <h2
                    id="analytics-heading"
                    className="mt-1.5 text-xl sm:text-2xl font-bold tracking-[-0.02em] text-[#1d1d1f] dark:text-white"
                  >
                    Publishing activity
                  </h2>
                  <p className="mt-1 text-xs sm:text-sm text-[#6e6e73] dark:text-slate-400">
                    Projects and certificates published over the last six
                    months.
                  </p>
                </div>

                <div className="flex items-center gap-4 text-xs font-semibold shrink-0">
                  <span className="flex items-center gap-1.5 text-[#1d1d1f] dark:text-slate-200">
                    <i className="w-2.5 h-2.5 rounded-full bg-[#0071e3]" />
                    Projects
                  </span>
                  <span className="flex items-center gap-1.5 text-[#1d1d1f] dark:text-slate-200">
                    <i className="w-2.5 h-2.5 rounded-full bg-violet-500" />
                    Certificates
                  </span>
                </div>
              </div>

              <ActivityChart data={activityData} loading={loading} />
            </div>

            {/* Top Skills Capability Overview (Monochrome Apple Style) */}
            <div className="xl:col-span-2 rounded-[28px] bg-white/95 dark:bg-[#0f1626]/95 border border-black/[0.07] dark:border-white/[0.11] shadow-[0_14px_40px_-20px_rgba(0,0,0,0.1)] dark:shadow-[0_20px_50px_-20px_rgba(0,0,0,0.75)] dark:ring-1 dark:ring-inset dark:ring-white/[0.04] p-6 sm:p-8">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-emerald-600 dark:text-emerald-400">
                    Capability Overview
                  </p>
                  <h2 className="mt-1.5 text-xl sm:text-2xl font-bold tracking-[-0.02em] text-[#1d1d1f] dark:text-white">
                    Top skills
                  </h2>
                </div>
                <Link
                  to="/skills"
                  onMouseEnter={() => prefetchRoute("/skills")}
                  className="text-xs font-semibold text-[#0066cc] dark:text-[#2997ff] hover:underline inline-flex items-center gap-0.5 mt-1"
                >
                  <span>Manage</span>
                  <span aria-hidden="true" className="text-base leading-none">
                    ›
                  </span>
                </Link>
              </div>

              <div className="mt-6 space-y-4">
                {loading ? (
                  <div className="py-12 flex justify-center">
                    <AppleSpinner
                      size={28}
                      duration={1.6}
                      className="text-[#1d1d1f] dark:text-white"
                    />
                  </div>
                ) : topSkills.length > 0 ? (
                  topSkills.map((skill) => {
                    const percentage = Math.max(
                      0,
                      Math.min(100, Number(skill.percentage || 0)),
                    );
                    const iconUrl = getSkillIconUrl(skill.name);
                    return (
                      <div key={skill.id || skill.name}>
                        <div className="flex items-center justify-between gap-3 text-sm mb-2">
                          <span className="inline-flex items-center gap-2 font-semibold text-[#1d1d1f] dark:text-slate-100 truncate">
                            {iconUrl && (
                              <img
                                src={iconUrl}
                                alt=""
                                aria-hidden="true"
                                className="w-4 h-4 object-contain dark:invert opacity-85 flex-shrink-0"
                                referrerPolicy="no-referrer"
                              />
                            )}
                            <span className="truncate">{skill.name}</span>
                          </span>
                          <span className="font-mono text-xs font-semibold tabular-nums text-[#6e6e73] dark:text-slate-400">
                            {percentage}%
                          </span>
                        </div>
                        <div className="h-[7px] rounded-full bg-black/[0.07] dark:bg-white/[0.09] overflow-hidden">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-[#0071e3] via-indigo-500 to-emerald-400 transition-all duration-700"
                            style={{ width: `${percentage}%` }}
                          />
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="py-8 text-center rounded-2xl border border-dashed border-black/10 dark:border-white/15 text-sm text-[#6e6e73] dark:text-slate-400">
                    Add skills to view your capability chart.
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* BOTTOM ROW: RECENT MESSAGES PREVIEW + QUICK CREATE STUDIO */}
          <section className="grid lg:grid-cols-12 gap-5 sm:gap-6">
            {/* Recent Visitor Messages */}
            <div className="lg:col-span-7 rounded-[28px] bg-white/95 dark:bg-[#0f1626]/95 border border-black/[0.07] dark:border-white/[0.11] shadow-[0_14px_40px_-20px_rgba(0,0,0,0.1)] dark:shadow-[0_20px_50px_-20px_rgba(0,0,0,0.75)] dark:ring-1 dark:ring-inset dark:ring-white/[0.04] p-6 sm:p-8 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-4 mb-5">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-sky-600 dark:text-sky-400">
                      Inbox
                    </p>
                    <h2 className="mt-1 text-xl font-bold tracking-[-0.02em] text-[#1d1d1f] dark:text-white">
                      Recent messages
                    </h2>
                  </div>
                  <Link
                    to="/messages"
                    onMouseEnter={() => prefetchRoute("/messages")}
                    className="text-xs font-semibold text-[#0066cc] dark:text-[#2997ff] hover:underline inline-flex items-center gap-0.5"
                  >
                    <span>View all</span>
                    <span aria-hidden="true" className="text-base leading-none">
                      ›
                    </span>
                  </Link>
                </div>

                {loading ? (
                  <div className="py-10 flex justify-center">
                    <AppleSpinner
                      size={26}
                      duration={1.6}
                      className="text-[#1d1d1f] dark:text-white"
                    />
                  </div>
                ) : recentMessages.length > 0 ? (
                  <div className="divide-y divide-black/[0.06] dark:divide-white/[0.08]">
                    {recentMessages.map((msg) => {
                      const created = msg.created_at
                        ? new Date(msg.created_at)
                        : null;
                      const formattedDate =
                        created && !Number.isNaN(created.getTime())
                          ? DATE_FORMATTER.format(created)
                          : "";
                      return (
                        <Link
                          key={msg.id}
                          to="/messages"
                          className="py-3.5 first:pt-0 last:pb-0 flex items-start justify-between gap-4 group"
                        >
                          <div className="flex items-start gap-3 min-w-0">
                            <span className="w-9 h-9 rounded-full bg-sky-500/15 dark:bg-sky-500/20 border border-sky-500/25 dark:border-sky-400/30 text-sky-700 dark:text-sky-300 text-xs font-bold flex items-center justify-center flex-shrink-0">
                              {(msg.name || msg.email || "V")
                                .charAt(0)
                                .toUpperCase()}
                            </span>
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-[#1d1d1f] dark:text-white group-hover:text-[#0071e3] dark:group-hover:text-[#2997ff] transition-colors truncate">
                                {msg.name || "Visitor"}
                              </p>
                              <p className="text-xs text-[#6e6e73] dark:text-slate-400 truncate mt-0.5">
                                {msg.subject || msg.message || msg.email}
                              </p>
                            </div>
                          </div>
                          {formattedDate && (
                            <span className="text-[11px] font-medium text-[#86868b] dark:text-slate-500 flex-shrink-0 mt-0.5">
                              {formattedDate}
                            </span>
                          )}
                        </Link>
                      );
                    })}
                  </div>
                ) : (
                  <div className="py-10 text-center rounded-2xl bg-[#f5f5f7]/70 dark:bg-white/[0.03] border border-dashed border-black/10 dark:border-white/10 text-sm text-[#6e6e73] dark:text-slate-400">
                    No visitor messages yet.
                  </div>
                )}
              </div>
            </div>

            {/* Apple Settings-Style Quick Create Card */}
            <div className="lg:col-span-5 rounded-[28px] bg-white/95 dark:bg-[#0f1626]/95 border border-black/[0.07] dark:border-white/[0.11] shadow-[0_14px_40px_-20px_rgba(0,0,0,0.1)] dark:shadow-[0_20px_50px_-20px_rgba(0,0,0,0.75)] dark:ring-1 dark:ring-inset dark:ring-white/[0.04] p-6 sm:p-8">
              <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-violet-600 dark:text-violet-400">
                Shortcuts
              </p>
              <h2 className="mt-1 text-xl font-bold tracking-[-0.02em] text-[#1d1d1f] dark:text-white mb-5">
                Quick actions
              </h2>

              <div className="rounded-2xl bg-[#f5f5f7]/80 dark:bg-[#0b101d]/80 border border-black/[0.05] dark:border-white/[0.1] overflow-hidden divide-y divide-black/[0.06] dark:divide-white/[0.08]">
                {[
                  {
                    to: "/projects",
                    title: "Add New Project",
                    sub: "Publish showcase & demo links",
                    badge:
                      "bg-[#0071e3]/15 border-[#0071e3]/25 text-[#0071e3] dark:bg-[#0071e3]/20 dark:border-[#60a5fa]/30 dark:text-[#60a5fa] group-hover:bg-[#0071e3] group-hover:text-white",
                  },
                  {
                    to: "/certificates",
                    title: "Add Certificate",
                    sub: "Upload verified credential image",
                    badge:
                      "bg-violet-500/15 border-violet-500/25 text-violet-600 dark:bg-violet-500/20 dark:border-violet-400/30 dark:text-violet-300 group-hover:bg-violet-600 group-hover:text-white",
                  },
                  {
                    to: "/skills",
                    title: "Add New Skill",
                    sub: "Set proficiency & tech icon",
                    badge:
                      "bg-emerald-500/15 border-emerald-500/25 text-emerald-600 dark:bg-emerald-500/20 dark:border-emerald-400/30 dark:text-emerald-300 group-hover:bg-emerald-600 group-hover:text-white",
                  },
                  {
                    to: "/profile",
                    title: "Update Identity",
                    sub: "Edit avatar, name & contact info",
                    badge:
                      "bg-amber-500/15 border-amber-500/30 text-amber-600 dark:bg-amber-500/20 dark:border-amber-400/30 dark:text-amber-300 group-hover:bg-amber-500 group-hover:text-white",
                  },
                ].map((action) => (
                  <Link
                    key={action.to}
                    to={action.to}
                    onMouseEnter={() => prefetchRoute(action.to)}
                    className="flex items-center justify-between gap-3 px-4 py-3.5 hover:bg-black/[0.03] dark:hover:bg-white/[0.06] transition-colors group"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`w-8 h-8 rounded-xl border flex items-center justify-center text-base font-bold flex-shrink-0 transition-colors ${action.badge}`}
                      >
                        +
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#1d1d1f] dark:text-white truncate">
                          {action.title}
                        </p>
                        <p className="text-[11px] text-[#6e6e73] dark:text-slate-400 truncate">
                          {action.sub}
                        </p>
                      </div>
                    </div>
                    <span
                      aria-hidden="true"
                      className="text-lg leading-none text-[#86868b] dark:text-slate-500 group-hover:text-[#0071e3] dark:group-hover:text-[#2997ff] transition-colors"
                    >
                      ›
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          </section>
        </main>
      </div>
    </div>
  );
};

export default Dashboard;
