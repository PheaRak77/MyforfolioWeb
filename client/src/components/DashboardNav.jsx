import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { getLivePortfolioUrl } from "../config/site";
import PortfolioImage from "./PortfolioImage";
import VerifiedBadge, { VerifiedName } from "./VerifiedBadge";
import ThemeToggle from "./ThemeToggle";
import { prefetchRoute } from "../utils/prefetchRoute";

const NAV_LINKS = [
  { to: "/dashboard", label: "Dashboard" },
  { to: "/projects", label: "Projects" },
  { to: "/certificates", label: "Certificates" },
  { to: "/skills", label: "Skills" },
  { to: "/messages", label: "Messages" },
  { to: "/profile", label: "Profile" },
];

const DashboardNav = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e) => {
      if (e.key === "Escape") setMobileMenuOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [mobileMenuOpen]);

  const handleLogout = () => {
    setMobileMenuOpen(false);
    logout();
    navigate("/");
  };

  return (
    <>
      <header className="sticky top-0 z-40 apple-nav-blur liquid-glass-nav border-b border-black/[0.06] dark:border-white/[0.08]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
          {/* Brand / Admin Profile */}
          <Link
            to="/dashboard"
            className="flex items-center gap-3 min-w-0 group"
          >
            <div className="relative flex-shrink-0">
              {user?.profile_image ? (
                <PortfolioImage
                  src={user.profile_image}
                  alt={user.name || "Admin"}
                  variant="avatar"
                  priority
                  sizes="40px"
                  className="w-9 h-9 sm:w-10 sm:h-10 rounded-full object-cover ring-2 ring-white dark:ring-slate-900 shadow-sm"
                  fallback={
                    <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-[#1d1d1f] dark:bg-white text-white dark:text-[#1d1d1f] flex items-center justify-center font-bold text-sm">
                      {user?.name?.charAt(0)?.toUpperCase() || "A"}
                    </div>
                  }
                />
              ) : (
                <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-[#1d1d1f] dark:bg-white text-white dark:text-[#1d1d1f] flex items-center justify-center font-bold text-sm">
                  {user?.name?.charAt(0)?.toUpperCase() || "A"}
                </div>
              )}
              <span className="absolute -bottom-0.5 -right-0.5 z-10 ring-2 ring-white dark:ring-[#0b101d] rounded-full">
                <VerifiedBadge size="xs" />
              </span>
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-1.5 min-w-0">
                <VerifiedName
                  name={user?.name || "Yorn Pheareak"}
                  badgeSize="sm"
                  nameClassName="font-bold text-sm text-[#1d1d1f] dark:text-white truncate max-w-[130px] sm:max-w-[175px]"
                />
                <span className="hidden sm:inline-flex text-[10px] uppercase font-bold tracking-[0.06em] px-2.5 py-0.5 rounded-full bg-[#0071e3]/15 dark:bg-[#0071e3]/25 border border-[#0071e3]/25 dark:border-[#60a5fa]/35 text-[#0066cc] dark:text-[#60a5fa]">
                  {user?.role || "Admin"}
                </span>
              </div>
              <p className="text-[11px] text-[#6e6e73] dark:text-slate-400 truncate max-w-[155px] sm:max-w-[200px]">
                {user?.email || "Admin Studio"}
              </p>
            </div>
          </Link>

          {/* Center Floating Apple Pill Nav (Desktop lg+) */}
          <nav
            aria-label="Dashboard navigation"
            className="hidden lg:flex items-center gap-1 px-1.5 py-1 rounded-full liquid-glass-pill text-xs font-semibold text-[#6e6e73] dark:text-slate-300"
          >
            {NAV_LINKS.map((link) => {
              const isActive = location.pathname === link.to;
              return (
                <Link
                  key={link.to}
                  to={link.to}
                  onMouseEnter={() => prefetchRoute(link.to)}
                  onTouchStart={() => prefetchRoute(link.to)}
                  className={`px-3.5 py-1.5 rounded-full transition-all ${
                    isActive
                      ? "bg-[#0071e3] text-white shadow-sm shadow-[#0071e3]/30"
                      : "hover:bg-[#0071e3]/10 hover:text-[#0066cc] dark:hover:text-[#60a5fa]"
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          {/* Right Actions: Live Portfolio, ThemeToggle, Logout, Apple 2-Line Menu */}
          <div className="flex items-center gap-1 sm:gap-2 flex-shrink-0">
            <a
              href={getLivePortfolioUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden md:inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-gradient-to-r from-[#0071e3] to-indigo-600 hover:from-[#0077ed] hover:to-indigo-500 text-white text-xs font-semibold shadow-md shadow-[#0071e3]/25 active:scale-95 transition-all"
            >
              <span>Live Portfolio</span>
              <span aria-hidden="true">↗</span>
            </a>

            <ThemeToggle variant="flat" size="sm" className="sm:hidden" />
            <ThemeToggle size="sm" className="hidden sm:flex" />

            <button
              type="button"
              onClick={handleLogout}
              className="hidden lg:inline-flex items-center px-3.5 py-1.5 rounded-full bg-black/[0.05] hover:bg-red-500/15 dark:bg-white/[0.08] dark:hover:bg-red-500/20 text-[#1d1d1f] hover:text-[#d70015] dark:text-slate-200 dark:hover:text-[#ff453a] text-xs font-semibold transition-colors active:scale-95 cursor-pointer"
              title="Sign Out"
            >
              Sign Out
            </button>

            {/* Apple-Style Minimal 2-Line Menu Button */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="lg:hidden w-9 h-9 sm:w-10 sm:h-10 rounded-full flex flex-col items-center justify-center gap-[5px] text-[#1d1d1f] dark:text-white hover:bg-black/[0.05] dark:hover:bg-white/[0.08] focus:outline-none transition-colors active:scale-90"
              aria-label="Toggle Dashboard Menu"
              aria-expanded={mobileMenuOpen}
            >
              <span
                className={`w-[18px] h-[1.5px] bg-current rounded-full transform transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] origin-center ${
                  mobileMenuOpen ? "rotate-45 translate-y-[3.25px]" : ""
                }`}
              />
              <span
                className={`w-[18px] h-[1.5px] bg-current rounded-full transform transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] origin-center ${
                  mobileMenuOpen ? "-rotate-45 -translate-y-[3.25px]" : ""
                }`}
              />
            </button>
          </div>
        </div>
      </header>

      {/* Apple.com Full-Screen Mobile Admin Menu Sheet */}
      <div
        role="dialog"
        aria-modal={mobileMenuOpen ? "true" : undefined}
        aria-label="Dashboard Navigation"
        aria-hidden={!mobileMenuOpen}
        className={`lg:hidden fixed inset-0 z-50 bg-white dark:bg-[#0b0d12] apple-menu-sheet ${
          mobileMenuOpen ? "apple-menu-open" : "apple-menu-closed"
        }`}
      >
        <div className="pt-safe-top px-5 sm:px-8 h-16 flex items-center justify-end gap-3">
          <ThemeToggle variant="flat" size="sm" />
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            tabIndex={mobileMenuOpen ? 0 : -1}
            aria-label="Close Dashboard Menu"
            className="w-10 h-10 -mr-2 rounded-full flex items-center justify-center text-[#1d1d1f] dark:text-[#f5f5f7] hover:bg-black/[0.05] dark:hover:bg-white/[0.08] transition-colors active:scale-90"
          >
            <svg
              className="w-6 h-6"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.6}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>

        <nav className="h-[calc(100dvh-4rem)] overflow-y-auto px-10 sm:px-14 pt-4 pb-12 pb-safe-bottom flex flex-col">
          <ul className="flex flex-col space-y-1">
            {NAV_LINKS.map((link, idx) => {
              const isActive = location.pathname === link.to;
              return (
                <li
                  key={link.to}
                  style={{
                    transitionDelay: mobileMenuOpen
                      ? `${55 + idx * 32}ms`
                      : "0ms",
                  }}
                  className={`apple-menu-item ${
                    mobileMenuOpen ? "apple-menu-item-in" : ""
                  }`}
                >
                  <Link
                    to={link.to}
                    tabIndex={mobileMenuOpen ? 0 : -1}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`group flex items-center justify-between py-2 text-[28px] sm:text-[32px] font-semibold tracking-[-0.02em] leading-[1.3] transition-colors ${
                      isActive
                        ? "text-[#0071e3] dark:text-[#2997ff]"
                        : "text-[#333336] dark:text-[#e5e5ea] hover:text-black dark:hover:text-white"
                    }`}
                  >
                    <span>{link.label}</span>
                    <span
                      aria-hidden="true"
                      className="text-xl text-neutral-400 dark:text-neutral-500"
                    >
                      ›
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>

          <div className="mt-8 pt-6 border-t border-black/[0.08] dark:border-white/[0.1] flex flex-wrap items-center gap-3">
            <a
              href={getLivePortfolioUrl()}
              target="_blank"
              rel="noopener noreferrer"
              tabIndex={mobileMenuOpen ? 0 : -1}
              onClick={() => setMobileMenuOpen(false)}
              className="px-5 py-2.5 rounded-full bg-[#0071e3] hover:bg-[#0077ed] text-white text-sm font-medium transition-colors"
            >
              View Live Portfolio ↗
            </a>
            <button
              type="button"
              tabIndex={mobileMenuOpen ? 0 : -1}
              onClick={handleLogout}
              className="px-5 py-2.5 rounded-full bg-black/[0.06] dark:bg-white/[0.09] text-[#d70015] dark:text-[#ff453a] text-sm font-medium transition-colors"
            >
              Sign Out
            </button>
          </div>
        </nav>
      </div>
    </>
  );
};

export default DashboardNav;
