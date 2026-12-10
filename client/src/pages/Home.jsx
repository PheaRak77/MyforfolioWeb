import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Link } from "react-router-dom";
import publicApi from "../api/publicApi";
import { useAuth } from "../context/AuthContext";
import useScrollReveal from "../hooks/useScrollReveal";
import PortfolioImage from "../components/PortfolioImage";
import VerifiedBadge, { VerifiedName } from "../components/VerifiedBadge";
import MotionBackground from "../components/MotionBackground";
import ThemeToggle from "../components/ThemeToggle";
import AppleProjectShowcase from "../components/AppleProjectShowcase";
import ProjectDetailsModal from "../components/ProjectDetailsModal";
import AppleCertificateGallery from "../components/AppleCertificateGallery";
import HeroName3D from "../components/HeroName3D";
import HeroLanyardCard from "../components/HeroLanyardCard";
import TechMarquee from "../components/TechMarquee";
import {
  consumeFreshBypassFlag,
  fetchPublicPortfolioData,
  hydrateFromCache,
} from "../utils/publicDataCache";
import { formatDisplayDate } from "../utils/formatDate";
import AppleSkillsBento from "../components/AppleSkillsBento";
import { prefetchRoute } from "../utils/prefetchRoute";

// The CV modal statically imports a full-page CV render. Nobody sees it until
// they click "Look CV", so it stays out of the first-load bundle.
const CvModal = lazy(() => import("../components/CvModal"));

const Home = () => {
  const { user: authUser, isAuthenticated, logout } = useAuth();
  const [cached] = useState(() => hydrateFromCache());
  const [activeSection, setActiveSection] = useState("hero");

  const [profile, setProfile] = useState(
    () =>
      cached.portfolio?.user ??
      cached.profile?.user ?? {
        name: "Yorn Pheareak",
        role: "Full-Stack Developer",
        email: "renpearak6666@gmail.com",
        phone: "0883930493",
        bio: "Full-Stack Developer passionate about building high-performance, modern web applications.",
      },
  );
  const [projects, setProjects] = useState(
    () => cached.portfolio?.projects ?? cached.projects?.projects ?? [],
  );
  const [certificates, setCertificates] = useState(
    () =>
      cached.portfolio?.certificates ?? cached.certificates?.certificates ?? [],
  );
  const [skills, setSkills] = useState(
    () => cached.portfolio?.skills ?? cached.skills?.skills ?? [],
  );
  const [loading, setLoading] = useState(
    () => !cached.portfolio && !cached.profile,
  );
  const [_error, setError] = useState("");

  // Scroll Reveal Hooks for each section
  const [revealAboutRef, isAboutVisible] = useScrollReveal({ threshold: 0.1 });
  const [revealSkillsRef, isSkillsVisible] = useScrollReveal({ threshold: 0.08 });
  const [revealProjectsRef, isProjectsVisible] = useScrollReveal({ threshold: 0.06 });
  const [revealCertsRef, isCertsVisible] = useScrollReveal({ threshold: 0.06 });
  const [revealContactRef, isContactVisible] = useScrollReveal({ threshold: 0.08 });

  // Filter and Modal States
  const [selectedTech, setSelectedTech] = useState("all");
  const [selectedSkillCategory, setSelectedSkillCategory] = useState("all");
  const [selectedProject, setSelectedProject] = useState(null);
  const [selectedCertificate, setSelectedCertificate] = useState(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [cvModalOpen, setCvModalOpen] = useState(false);
  const scrollProgressRef = useRef(null);

  // Contact Form State & Validation
  const [contactForm, setContactForm] = useState({
    name: "",
    email: "",
    subject: "",
    message: "",
    website_url: "", // Anti-spam honeypot (bots fill this, humans cannot see it)
  });
  const [contactErrors, setContactErrors] = useState({});
  const [sendingMessage, setSendingMessage] = useState(false);
  const [contactSubmitted, setContactSubmitted] = useState(false);
  const [copiedField, setCopiedField] = useState("");
  const [profileImgError, setProfileImgError] = useState(false);
  const [headerImgError, setHeaderImgError] = useState(false);
  const [contactApiError, setContactApiError] = useState("");

  const handleCopy = useCallback((text, fieldName) => {
    navigator.clipboard.writeText(text);
    setCopiedField(fieldName);
    setTimeout(() => setCopiedField(""), 2500);
  }, []);

  const handleNavClick = useCallback((e, targetId) => {
    e.preventDefault();
    setMobileMenuOpen(false);
    const element = document.querySelector(targetId);
    if (element) {
      element.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, []);

  const validateContact = useCallback(() => {
    const errors = {};
    if (!contactForm.name.trim()) {
      errors.name = "Please enter your name";
    } else if (contactForm.name.trim().length < 2) {
      errors.name = "Name must be at least 2 characters";
    }

    if (!contactForm.email.trim()) {
      errors.email = "Please enter your email address";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactForm.email.trim())) {
      errors.email = "Please enter a valid email address";
    }

    if (!contactForm.subject.trim()) {
      errors.subject = "Please enter a subject";
    } else if (contactForm.subject.trim().length < 2) {
      errors.subject = "Subject must be at least 2 characters";
    }

    if (!contactForm.message.trim()) {
      errors.message = "Please write a message";
    } else if (contactForm.message.trim().length < 10) {
      errors.message = "Message must be at least 10 characters";
    }

    setContactErrors(errors);
    return Object.keys(errors).length === 0;
  }, [contactForm]);

  const handleContactFocus = useCallback(() => {
    // Silently pre-warm Render API when user starts typing
    publicApi.get("/health").catch(() => {});
  }, []);

  const handleContactSubmit = useCallback(
    async (e) => {
      e.preventDefault();
      // Honeypot check: if bot filled this hidden field, fake success and exit immediately
      if (contactForm.website_url) {
        setContactSubmitted(true);
        setContactForm({ name: "", email: "", subject: "", message: "", website_url: "" });
        return;
      }

      if (!validateContact()) return;

      setSendingMessage(true);
      setContactApiError("");

      try {
        const { data } = await publicApi.post("/contact", {
          name: contactForm.name.trim(),
          email: contactForm.email.trim(),
          subject: contactForm.subject.trim(),
          message: contactForm.message.trim(),
        });

        if (data.success) {
          setContactSubmitted(true);
          setContactForm({ name: "", email: "", subject: "", message: "", website_url: "" });
          setContactErrors({});
        } else {
          setContactApiError(
            data.message || "Failed to send message. Please try again.",
          );
        }
      } catch (err) {
        const serverMessage = err.response?.data?.message;
        setContactApiError(
          serverMessage ||
            "Something went wrong. Please try again or contact directly via email.",
        );
      } finally {
        setSendingMessage(false);
      }
    },
    [contactForm, validateContact],
  );

  useEffect(() => {
    const fetchPublicData = async () => {
      // If we already have initial data (from cache or initial state), do NOT set loading to true!
      // This eliminates layout shift and provides instant 0ms first paint with stale-while-revalidate.
      const hasInitialData = Boolean(cached.portfolio || cached.profile);

      try {
        if (!hasInitialData) {
          setLoading(true);
        }
        setError("");

        const portfolioEndpoint = consumeFreshBypassFlag()
          ? "/portfolio?fresh=1"
          : "/portfolio";
        const responses = await fetchPublicPortfolioData(publicApi, {
          portfolio: portfolioEndpoint,
        });

        const portfolio = responses.portfolio?.value?.data;
        if (responses.portfolio?.status === "fulfilled" && portfolio) {
          if (portfolio.user) setProfile(portfolio.user);
          if (Array.isArray(portfolio.projects)) setProjects(portfolio.projects);
          if (Array.isArray(portfolio.certificates)) setCertificates(portfolio.certificates);
          if (Array.isArray(portfolio.skills)) setSkills(portfolio.skills);
        } else {
          // Keep the public site compatible until the Render service receives
          // the matching server deployment. Once /portfolio is available this
          // fallback is not requested at all.
          const legacy = await fetchPublicPortfolioData(publicApi, {
            profile: "/users/public-profile",
            projects: "/projects",
            certificates: "/certificates",
            skills: "/skills",
          });

          if (legacy.profile?.status === "fulfilled" && legacy.profile.value.data?.user) {
            setProfile(legacy.profile.value.data.user);
          }
          if (legacy.projects?.status === "fulfilled" && legacy.projects.value.data?.projects) {
            setProjects(legacy.projects.value.data.projects);
          }
          if (legacy.certificates?.status === "fulfilled" && legacy.certificates.value.data?.certificates) {
            setCertificates(legacy.certificates.value.data.certificates);
          }
          if (legacy.skills?.status === "fulfilled" && legacy.skills.value.data?.skills) {
            setSkills(legacy.skills.value.data.skills);
          }
        }
      } catch (err) {
        console.error("Error loading portfolio data:", err);
        // Only show error message if we don't even have cached data to display
        if (!hasInitialData) {
          setError("Unable to load portfolio details at this time.");
        }
      } finally {
        setLoading(false);
      }
    };

    fetchPublicData();
  }, [cached]);

  // Zero-re-render 60-120fps GPU top scroll progress hairline
  useEffect(() => {
    let rafId = 0;
    const updateProgress = () => {
      rafId = 0;
      const bar = scrollProgressRef.current;
      if (!bar) return;
      const scrollHeight =
        document.documentElement.scrollHeight - window.innerHeight;
      const ratio =
        scrollHeight > 0
          ? Math.max(0, Math.min(1, window.scrollY / scrollHeight))
          : 0;
      bar.style.transform = `scaleX(${ratio.toFixed(4)})`;
    };

    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(updateProgress);
    };

    updateProgress();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  // Smooth Scroll-Spy for Liquid Glass Navbar active indicator (zero scroll-event jank)
  useEffect(() => {
    const ids = ["hero", "about", "skills", "projects", "certificates", "contact"];
    const elements = ids.map((id) => document.getElementById(id)).filter(Boolean);
    if (!elements.length || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setActiveSection(entry.target.id);
          }
        });
      },
      { rootMargin: "-35% 0px -55% 0px", threshold: 0 },
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  // Close mobile drawer on Escape key & lock body scroll while Apple mobile menu is open
  useEffect(() => {
    if (!mobileMenuOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e) => {
      if (e.key === "Escape") setMobileMenuOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [mobileMenuOpen]);

  // Lock background page scroll & allow Escape key when certificate modal is open
  useEffect(() => {
    if (!selectedCertificate) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e) => {
      if (e.key === "Escape") setSelectedCertificate(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [selectedCertificate]);

  // Display user priority: authenticated user if looking at own portfolio, else fetched public profile
  // ALWAYS show the admin/owner's public profile on the portfolio page
  // regardless of who is currently logged in
  const displayUser = profile;

  // Extract all unique tech stack tags from projects
  const allTechStacks = useMemo(
    () =>
      Array.from(
        new Set(
          projects.flatMap((p) =>
            Array.isArray(p.tech_stack) ? p.tech_stack : [],
          ),
        ),
      ),
    [projects],
  );

  // Extract all unique categories from skills
  const skillCategories = useMemo(
    () => Array.from(new Set(skills.map((s) => s.category).filter(Boolean))),
    [skills],
  );

  // Filter skills by category
  const filteredSkills = useMemo(
    () =>
      selectedSkillCategory === "all"
        ? skills
        : selectedSkillCategory === "featured"
          ? skills.filter((s) => s.is_featured)
          : skills.filter((s) => s.category === selectedSkillCategory),
    [skills, selectedSkillCategory],
  );

  // Filter projects by tech
  const filteredProjects = useMemo(
    () =>
      selectedTech === "all"
        ? projects
        : selectedTech === "featured"
          ? projects.filter((p) => p.is_featured)
          : projects.filter((p) => p.tech_stack?.includes(selectedTech)),
    [projects, selectedTech],
  );

  // Stable identities so the memoised cards below don't re-render when
  // unrelated page state (contact form, theme, modals) changes.
  const handleSelectProject = useCallback(
    (project) => setSelectedProject(project),
    [],
  );
  const handleSelectCertificate = useCallback(
    (cert) => setSelectedCertificate(cert),
    [],
  );

  return (
    <div className="portfolio-page relative min-h-[100dvh] bg-slate-50 text-slate-900 dark:bg-[#070b14] dark:text-slate-100 selection:bg-amber-400 selection:text-black font-sans antialiased overflow-x-clip pt-16 sm:pt-[4.5rem]">
      {/* Motion-style Parametric Matrix Wave & Ambient Aurora Glow */}
      <MotionBackground />

      {/* Top Apple-Style Liquid Glass Navigation Bar */}
      <header className="fixed inset-x-0 top-0 z-40 w-full liquid-glass-nav pt-safe-top transition-all duration-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-[4.5rem] flex items-center justify-between gap-3 sm:gap-4">
          <a
            href="#hero"
            className="flex items-center gap-3 group transition-transform hover:scale-105 flex-shrink-0"
          >
            <div className="relative flex-shrink-0">
              <div className="absolute -inset-1 bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 rounded-full blur-sm opacity-70 group-hover:opacity-100 transition duration-300" />
              {displayUser?.profile_image && !headerImgError ? (
                <PortfolioImage
                  src={displayUser.profile_image}
                  alt={displayUser.name || "Portfolio"}
                  variant="avatar"
                  priority={true}
                  sizes="40px"
                  onError={() => setHeaderImgError(true)}
                  className="relative w-9 h-9 sm:w-10 sm:h-10 rounded-full object-cover ring-2 ring-white dark:ring-slate-900 shadow-md"
                  fallback={
                    <div className="relative w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-gradient-to-tr from-amber-500 via-orange-500 to-yellow-500 flex items-center justify-center font-bold text-slate-900 shadow-md text-base">
                      {displayUser?.name
                        ? displayUser.name.charAt(0).toUpperCase()
                        : "P"}
                    </div>
                  }
                />
              ) : (
                <div className="relative w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-gradient-to-tr from-amber-500 via-orange-500 to-yellow-500 flex items-center justify-center font-bold text-slate-900 shadow-md text-base">
                  {displayUser?.name
                    ? displayUser.name.charAt(0).toUpperCase()
                    : "P"}
                </div>
              )}
            </div>
            <div className="min-w-0 flex flex-col justify-center">
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="font-bold text-sm sm:text-base tracking-tight text-neutral-900 dark:text-white group-hover:text-amber-500 dark:group-hover:text-amber-300 transition-colors truncate max-w-[130px] sm:max-w-[170px]">
                  {displayUser?.name || "Yorn Pheareak"}
                </span>
                <VerifiedBadge size="sm" className="flex-shrink-0" />
              </div>
              <span className="block text-[11px] text-neutral-500 dark:text-neutral-400 font-medium capitalize truncate">
                {displayUser?.role || "Full-Stack Developer"}
              </span>
            </div>
          </a>

          {/* Apple-Style Liquid Glass Desktop Nav Links (Visible on LG screens) */}
          <nav className="hidden lg:flex items-center gap-1 xl:gap-1.5 px-2 py-1 rounded-full liquid-glass-pill text-xs font-semibold text-neutral-700 dark:text-neutral-200">
            {[
              { id: "about", label: "About" },
              { id: "skills", label: "Skills" },
              { id: "projects", label: "Projects" },
              { id: "certificates", label: "Certificates" },
              { id: "contact", label: "Contact" },
            ].map((item) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                onClick={(e) => handleNavClick(e, `#${item.id}`)}
                className={`px-3.5 py-1.5 rounded-full transition-all ${
                  activeSection === item.id
                    ? "bg-white/95 dark:bg-white/20 text-neutral-950 dark:text-white shadow-sm"
                    : "hover:bg-white/75 dark:hover:bg-white/12 hover:text-neutral-950 dark:hover:text-white"
                }`}
              >
                {item.label}
              </a>
            ))}
            <button
              type="button"
              onClick={() => setCvModalOpen(true)}
              className="ml-1 text-neutral-950 font-bold transition-all hover:scale-105 flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 shadow-md shadow-amber-500/25"
              title="Look and Download CV"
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
                  strokeWidth={2.2}
                  d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                />
              </svg>
              <span>Look CV</span>
            </button>
          </nav>

          {/* Right Action / Mobile Hamburger Toggle */}
          <div className="flex items-center gap-2 sm:gap-2.5 flex-shrink-0">
            {/* Theme Toggle Button (Light / Dark) with View Transition & Morphing Sun/Moon */}
            <ThemeToggle size="md" />

            {/* Desktop Auth Action */}
            <div className="hidden lg:flex items-center gap-2">
              {isAuthenticated ? (
                <>
                  {authUser?.role === "admin" && (
                    <Link
                      to="/dashboard"
                      onMouseEnter={() => prefetchRoute("/dashboard")}
                      onTouchStart={() => prefetchRoute("/dashboard")}
                      className="px-3.5 py-1.5 text-xs font-semibold rounded-full bg-neutral-900 text-white dark:bg-white dark:text-neutral-900 hover:scale-105 transition-all flex items-center gap-1.5 shadow-sm"
                    >
                      Dashboard
                    </Link>
                  )}
                  <button
                    onClick={logout}
                    className="liquid-glass-pill px-3.5 py-1.5 text-xs font-semibold rounded-full text-neutral-700 dark:text-neutral-200 hover:text-black dark:hover:text-white transition-all"
                    title="Logout"
                  >
                    Logout
                  </button>
                </>
              ) : (
                <Link
                  to="/login"
                  onMouseEnter={() => prefetchRoute("/login")}
                  onTouchStart={() => prefetchRoute("/login")}
                  className="liquid-glass-pill px-4 py-1.5 text-xs font-semibold rounded-full text-neutral-800 dark:text-neutral-100 hover:text-black dark:hover:text-white hover:scale-105 transition-all flex items-center gap-1.5"
                >
                  Sign In
                </Link>
              )}
            </div>

            {/* Apple-Style Minimal 2-Line Hamburger Button */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="lg:hidden w-10 h-10 rounded-full flex flex-col items-center justify-center gap-[5px] text-neutral-900 dark:text-white hover:bg-black/[0.05] dark:hover:bg-white/[0.08] focus:outline-none transition-colors active:scale-90"
              aria-label="Toggle Navigation Menu"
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
        {/* Apple-subtle GPU scroll progress hairline */}
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-[2px] pointer-events-none overflow-hidden"
        >
          <div
            ref={scrollProgressRef}
            style={{ transform: "scaleX(0)", transformOrigin: "0% 50%", willChange: "transform" }}
            className="h-full w-full bg-[#1d1d1f]/65 dark:bg-white/75"
          />
        </div>
      </header>

      {/* Apple.com-Inspired Full-Screen Clean Mobile Dropdown Menu */}
      <div
        role="dialog"
        aria-modal={mobileMenuOpen ? "true" : undefined}
        aria-label="Mobile Navigation"
        aria-hidden={!mobileMenuOpen}
        className={`lg:hidden fixed inset-0 z-50 bg-white dark:bg-[#0b0d12] apple-menu-sheet ${
          mobileMenuOpen ? "apple-menu-open" : "apple-menu-closed"
        }`}
      >
        {/* Minimal Top Bar with Theme Toggle & Crisp Apple '×' Close */}
        <div className="pt-safe-top px-5 sm:px-8 h-16 flex items-center justify-end gap-3">
          <ThemeToggle size="sm" />
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            tabIndex={mobileMenuOpen ? 0 : -1}
            aria-label="Close Navigation Menu"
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

        {/* Clean Spacious Vertical Menu List (Apple Typography Rhythm) */}
        <nav className="h-[calc(100dvh-4rem)] overflow-y-auto px-10 sm:px-14 pt-4 pb-12 pb-safe-bottom flex flex-col">
          <ul className="flex flex-col space-y-1">
            {[
              { id: "about", label: "About" },
              { id: "skills", label: "Skills" },
              { id: "projects", label: "Projects" },
              { id: "certificates", label: "Certificates" },
              { id: "contact", label: "Contact" },
            ].map((item, idx) => {
              const isActive = activeSection === item.id;
              return (
                <li
                  key={item.id}
                  style={{
                    transitionDelay: mobileMenuOpen ? `${60 + idx * 35}ms` : "0ms",
                  }}
                  className={`apple-menu-item ${
                    mobileMenuOpen ? "apple-menu-item-in" : ""
                  }`}
                >
                  <a
                    href={`#${item.id}`}
                    tabIndex={mobileMenuOpen ? 0 : -1}
                    onClick={(e) => handleNavClick(e, `#${item.id}`)}
                    className={`group flex items-center justify-between py-2 text-[28px] sm:text-[32px] font-semibold tracking-[-0.02em] leading-[1.3] transition-colors ${
                      isActive
                        ? "text-[#1d1d1f] dark:text-white"
                        : "text-[#333336] dark:text-[#e5e5ea] hover:text-black dark:hover:text-white"
                    }`}
                  >
                    <span>{item.label}</span>
                    <svg
                      className="w-5 h-5 text-neutral-400 dark:text-neutral-500 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 group-active:opacity-100 transition-all duration-200"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                      aria-hidden="true"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={1.8}
                        d="M9 5l7 7-7 7"
                      />
                    </svg>
                  </a>
                </li>
              );
            })}

            {/* Look CV (same crisp Apple scale + subtle PDF badge) */}
            <li
              style={{ transitionDelay: mobileMenuOpen ? "235ms" : "0ms" }}
              className={`apple-menu-item ${
                mobileMenuOpen ? "apple-menu-item-in" : ""
              }`}
            >
              <button
                type="button"
                tabIndex={mobileMenuOpen ? 0 : -1}
                onClick={() => {
                  setMobileMenuOpen(false);
                  setCvModalOpen(true);
                }}
                className="group w-full flex items-center justify-between py-2 text-left text-[28px] sm:text-[32px] font-semibold tracking-[-0.02em] leading-[1.3] text-[#333336] dark:text-[#e5e5ea] hover:text-black dark:hover:text-white transition-colors"
              >
                <span className="inline-flex items-center gap-3">
                  <span>Look CV</span>
                  <span className="text-[11px] font-bold tracking-wider uppercase px-2.5 py-0.5 rounded-full bg-amber-400/20 text-amber-700 dark:text-amber-300 border border-amber-400/30">
                    PDF
                  </span>
                </span>
                <svg
                  className="w-5 h-5 text-neutral-400 dark:text-neutral-500 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 group-active:opacity-100 transition-all duration-200"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.8}
                    d="M9 5l7 7-7 7"
                  />
                </svg>
              </button>
            </li>

            {/* Auth / Admin Actions — same clean Apple rhythm */}
            {isAuthenticated ? (
              <>
                {authUser?.role === "admin" && (
                  <li
                    style={{ transitionDelay: mobileMenuOpen ? "270ms" : "0ms" }}
                    className={`apple-menu-item ${
                      mobileMenuOpen ? "apple-menu-item-in" : ""
                    }`}
                  >
                    <Link
                      to="/dashboard"
                      tabIndex={mobileMenuOpen ? 0 : -1}
                      onClick={() => setMobileMenuOpen(false)}
                      className="group flex items-center justify-between py-2 text-[28px] sm:text-[32px] font-semibold tracking-[-0.02em] leading-[1.3] text-[#333336] dark:text-[#e5e5ea] hover:text-black dark:hover:text-white transition-colors"
                    >
                      <span>Dashboard</span>
                      <svg
                        className="w-5 h-5 text-neutral-400 dark:text-neutral-500 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-200"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                        aria-hidden="true"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={1.8}
                          d="M9 5l7 7-7 7"
                        />
                      </svg>
                    </Link>
                  </li>
                )}
                <li
                  style={{ transitionDelay: mobileMenuOpen ? "305ms" : "0ms" }}
                  className={`apple-menu-item ${
                    mobileMenuOpen ? "apple-menu-item-in" : ""
                  }`}
                >
                  <button
                    type="button"
                    tabIndex={mobileMenuOpen ? 0 : -1}
                    onClick={() => {
                      logout();
                      setMobileMenuOpen(false);
                    }}
                    className="w-full text-left py-2 text-[28px] sm:text-[32px] font-semibold tracking-[-0.02em] leading-[1.3] text-neutral-500 dark:text-neutral-400 hover:text-black dark:hover:text-white transition-colors"
                  >
                    Sign Out
                  </button>
                </li>
              </>
            ) : (
              <li
                style={{ transitionDelay: mobileMenuOpen ? "270ms" : "0ms" }}
                className={`apple-menu-item ${
                  mobileMenuOpen ? "apple-menu-item-in" : ""
                }`}
              >
                <Link
                  to="/login"
                  tabIndex={mobileMenuOpen ? 0 : -1}
                  onClick={() => setMobileMenuOpen(false)}
                  className="group flex items-center justify-between py-2 text-[28px] sm:text-[32px] font-semibold tracking-[-0.02em] leading-[1.3] text-[#333336] dark:text-[#e5e5ea] hover:text-black dark:hover:text-white transition-colors"
                >
                  <span>Sign In</span>
                  <svg
                    className="w-5 h-5 text-neutral-400 dark:text-neutral-500 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-200"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={1.8}
                      d="M9 5l7 7-7 7"
                    />
                  </svg>
                </Link>
              </li>
            )}
          </ul>
        </nav>
      </div>

      {/* Main Content Area */}
      <main className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16 sm:space-y-20 lg:space-y-24 py-8 sm:py-12">
        {/* HERO / PROFILE SECTION */}
        <section
          id="hero"
          className="relative pt-6 pb-12 flex flex-col lg:flex-row items-center justify-between gap-8 lg:gap-10 xl:gap-12 rounded-3xl"
        >
          {/* Left Text Column */}
          <div className="flex-1 min-w-0 space-y-6 text-center lg:text-left z-10 w-full">
            {/* Modern Availability Badge */}
            <div className="liquid-glass-pill inline-flex items-center gap-2.5 px-4 py-2 rounded-full border-emerald-500/35 text-emerald-600 dark:text-emerald-300 shadow-lg shadow-emerald-500/10 animate-role-pill">
              <span className="relative flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
              </span>
              <span className="text-xs font-bold tracking-wide uppercase">
                Full-Stack Developer
              </span>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl xl:text-7xl font-black tracking-tight text-neutral-900 dark:text-white leading-[1.12] animate-hero-1">
              <span className="inline-flex items-center gap-3 font-extrabold text-neutral-800 dark:text-slate-100 animate-greeting-shimmer">
                Hi, I'm{" "}
                <span className="animate-hand-wave text-3xl sm:text-4xl lg:text-5xl drop-shadow-md">
                  👋
                </span>
              </span>{" "}
              <br className="hidden sm:inline" />
              <HeroName3D name={displayUser?.name || "Yorn Pheareak"} />
            </h1>

            <p className="text-base sm:text-lg text-neutral-600 dark:text-slate-300 max-w-2xl mx-auto lg:mx-0 leading-relaxed font-normal animate-hero-2">
              Welcome to my portfolio! Explore my latest completed projects,
              verified credentials, and technical skills below.
            </p>

            {/* Badges Info */}
            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-3 sm:gap-4 pt-2 text-sm animate-hero-3">
              {displayUser?.email && (
                <div className="liquid-glass-pill flex items-center gap-2 px-4 py-2.5 rounded-2xl hover:border-amber-500/50 transition-all group">
                  <div className="w-6 h-6 rounded-lg bg-amber-500/10 text-amber-500 dark:text-amber-400 flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform">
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
                        d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                      />
                    </svg>
                  </div>
                  <span className="text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 truncate">
                    {displayUser.email}
                  </span>
                </div>
              )}

              {displayUser?.phone && (
                <div className="liquid-glass-pill flex items-center gap-2 px-4 py-2.5 rounded-2xl hover:border-emerald-500/50 transition-all group">
                  <div className="w-6 h-6 rounded-lg bg-emerald-500/10 text-emerald-500 dark:text-emerald-400 flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform">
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
                        d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"
                      />
                    </svg>
                  </div>
                  <span className="text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200">
                    {displayUser.phone}
                  </span>
                </div>
              )}

              {displayUser?.dob && (
                <div className="liquid-glass-pill flex items-center gap-2 px-4 py-2.5 rounded-2xl hover:border-purple-500/50 transition-all group">
                  <div className="w-6 h-6 rounded-lg bg-purple-500/10 text-purple-500 dark:text-purple-400 flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform">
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
                        d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                      />
                    </svg>
                  </div>
                  <span className="text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200">
                    Born {formatDisplayDate(displayUser.dob)}
                  </span>
                </div>
              )}
            </div>

            {/* Quick Actions */}
            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-3 sm:gap-4 pt-4 animate-hero-4">
              <button
                type="button"
                onClick={() => setCvModalOpen(true)}
                className="relative group overflow-hidden px-6 sm:px-7 py-3.5 rounded-full bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-neutral-950 font-bold shadow-xl shadow-amber-500/25 hover:shadow-2xl hover:shadow-amber-500/40 hover:-translate-y-0.5 active:translate-y-0 transition-all text-sm sm:text-base flex items-center gap-3"
              >
                <div className="absolute inset-0 w-1/2 h-full bg-white/30 skew-x-12 -translate-x-full group-hover:translate-x-[300%] transition-transform duration-1000" />
                <svg
                  className="w-4 h-4 group-hover:scale-110 transition-transform"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2.2}
                    d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                  />
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2.2}
                    d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                  />
                </svg>
                <span>Look CV</span>
                <span className="text-[10px] uppercase font-extrabold px-2 py-0.5 rounded-full bg-black/10 text-neutral-950">
                  PDF
                </span>
              </button>

              <a
                href="#projects"
                onClick={(e) => handleNavClick(e, "#projects")}
                className="liquid-glass-pill px-5 py-3.5 rounded-full text-neutral-800 dark:text-white font-semibold hover:border-amber-400/60 transition-all hover:-translate-y-0.5 active:scale-95 text-sm"
              >
                View Projects
              </a>
              <a
                href="#certificates"
                onClick={(e) => handleNavClick(e, "#certificates")}
                className="liquid-glass-pill px-5 py-3.5 rounded-full text-neutral-700 dark:text-slate-100 font-semibold hover:border-amber-400/60 transition-all hover:-translate-y-0.5 active:scale-95 text-sm"
              >
                Certificates
              </a>
              <a
                href="#contact"
                onClick={(e) => handleNavClick(e, "#contact")}
                className="px-5 py-3.5 rounded-full bg-transparent hover:bg-black/5 dark:hover:bg-white/10 text-neutral-600 dark:text-slate-300 hover:text-neutral-950 dark:hover:text-white font-semibold active:scale-95 transition-all text-sm"
              >
                Contact Me &rarr;
              </a>
            </div>
          </div>

          {/* Right — Interactive 3D Swinging Lanyard ID Card */}
          <div className="flex-shrink-0 z-10 lg:self-start mt-2 lg:-mt-[4.75rem] animate-hero-avatar relative">
            <HeroLanyardCard
              user={displayUser}
              loading={loading}
              profileImgError={profileImgError}
              onImageError={() => setProfileImgError(true)}
            />
          </div>
        </section>

        {/* ANIMATED LIQUID GLASS TECH STACK MARQUEE */}
        <TechMarquee onJumpToSkills={(e) => handleNavClick(e, "#skills")} />

        {/* CV / RESUME TIMELINE SECTION (Directly after Banner UI) */}
        <section id="experience" className="relative pt-4 pb-8 space-y-10">
          <div className="border-b border-black/[0.08] dark:border-white/[0.08] pb-4 flex items-center justify-between">
            <div>
              <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-300 text-xs font-bold mb-2">
                Resume & Profile
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-neutral-900 dark:text-white tracking-tight">
                Work Experience, Skills & Education
              </h2>
              <p className="text-neutral-500 dark:text-neutral-400 text-sm mt-1">
                Detailed breakdown from my official curriculum vitae
              </p>
            </div>
          </div>

          {/* Timeline Container */}
          <div className="relative border-l-2 border-amber-400/40 dark:border-amber-400/30 ml-3 sm:ml-6 pl-5 sm:pl-8 space-y-8 sm:space-y-12">
            {/* 1. WORK EXPERIENCE */}
            <div className="relative group">
              {/* Timeline Icon Badge */}
              <div className="absolute -left-[39px] sm:-left-[51px] top-0 w-9 h-9 sm:w-11 sm:h-11 rounded-2xl bg-amber-400 text-neutral-950 font-bold flex items-center justify-center shadow-lg shadow-amber-400/25 ring-4 ring-white dark:ring-[#070b14] group-hover:scale-110 transition-transform">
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
                    d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                  />
                </svg>
              </div>

              <div className="liquid-glass-card p-4 sm:p-7 rounded-2xl sm:rounded-3xl hover:border-amber-400/60 transition-all duration-300">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-black/5 dark:border-white/10 pb-4 mb-4">
                  <div>
                    <span className="text-xs uppercase font-extrabold tracking-wider text-amber-500 dark:text-amber-300">
                      Work Experience
                    </span>
                    <h3 className="text-xl sm:text-2xl font-bold text-neutral-900 dark:text-white mt-0.5">
                      Technical Support & Sales Specialist
                    </h3>
                    <p className="text-sm font-semibold text-neutral-600 dark:text-neutral-300">
                      Pov Thyda Phone Shop | Phnom Penh
                    </p>
                  </div>
                  <div className="inline-flex items-center px-3 py-1 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-300 text-xs font-bold self-start sm:self-center border border-amber-500/20">
                    Feb 2024 – Present
                  </div>
                </div>

                <ul className="space-y-3 text-sm text-neutral-600 dark:text-neutral-300">
                  <li className="flex items-start gap-2.5">
                    <span className="text-amber-500 font-bold mt-0.5">•</span>
                    <span>
                      Manage device diagnostics, cross-platform data migration,
                      and mobile operating system troubleshooting for diverse
                      client devices.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="text-amber-500 font-bold mt-0.5">•</span>
                    <span>
                      Provide direct technical support to users, resolving
                      application configuration, network connectivity, and
                      hardware issues.
                    </span>
                  </li>
                </ul>
              </div>
            </div>

            {/* 2. TECHNICAL SKILLS & PROFICIENCY */}
            <div className="relative group">
              {/* Timeline Icon Badge */}
              <div className="absolute -left-[39px] sm:-left-[51px] top-0 w-9 h-9 sm:w-11 sm:h-11 rounded-2xl bg-amber-400 text-neutral-950 font-bold flex items-center justify-center shadow-lg shadow-amber-400/25 ring-4 ring-white dark:ring-[#070b14] group-hover:scale-110 transition-transform">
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
                    d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4"
                  />
                </svg>
              </div>

              <div className="liquid-glass-card p-4 sm:p-7 rounded-2xl sm:rounded-3xl hover:border-amber-400/60 transition-all duration-300 space-y-5 sm:space-y-6">
                <div className="border-b border-black/5 dark:border-white/10 pb-4">
                  <span className="text-xs uppercase font-extrabold tracking-wider text-amber-500 dark:text-amber-300">
                    Core Competencies
                  </span>
                  <h3 className="text-xl sm:text-2xl font-bold text-neutral-900 dark:text-white mt-0.5">
                    Technical Skills Overview
                  </h3>
                </div>

                {/* Categorized Skills Grid */}
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="liquid-glass-box p-4 rounded-2xl">
                    <h4 className="font-bold text-xs uppercase text-amber-600 dark:text-amber-300 tracking-wide mb-1.5">
                      Frontend
                    </h4>
                    <p className="text-xs sm:text-sm font-medium text-neutral-800 dark:text-neutral-200">
                      Vue.js, React.js, JavaScript, HTML, CSS, Tailwind CSS,
                      Bootstrap.
                    </p>
                  </div>

                  <div className="liquid-glass-box p-4 rounded-2xl">
                    <h4 className="font-bold text-xs uppercase text-amber-600 dark:text-amber-300 tracking-wide mb-1.5">
                      Backend & APIs
                    </h4>
                    <p className="text-xs sm:text-sm font-medium text-neutral-800 dark:text-neutral-200">
                      Node.js (In Progress), Express.js (In Progress), PHP,
                      RESTful APIs
                    </p>
                  </div>

                  <div className="liquid-glass-box p-4 rounded-2xl">
                    <h4 className="font-bold text-xs uppercase text-amber-600 dark:text-amber-300 tracking-wide mb-1.5">
                      Databases
                    </h4>
                    <p className="text-xs sm:text-sm font-medium text-neutral-800 dark:text-neutral-200">
                      MySQL, PostgreSQL.
                    </p>
                  </div>

                  <div className="liquid-glass-box p-4 rounded-2xl">
                    <h4 className="font-bold text-xs uppercase text-amber-600 dark:text-amber-300 tracking-wide mb-1.5">
                      Tools & Technologies
                    </h4>
                    <p className="text-xs sm:text-sm font-medium text-neutral-800 dark:text-neutral-200">
                      Git, GitHub, Vercel, C / C++ / OOP.
                    </p>
                  </div>
                </div>

                {/* Technical Proficiency Breakdown */}
                <div className="pt-2">
                  <h4 className="font-bold text-base text-neutral-900 dark:text-white mb-3">
                    Technical Proficiency & Focus Areas
                  </h4>
                  <div className="space-y-3 text-sm text-neutral-600 dark:text-neutral-300">
                    <div className="liquid-glass-box p-3.5 rounded-2xl">
                      <strong className="text-neutral-900 dark:text-white font-semibold">
                        Clean & Beautiful User Interfaces:
                      </strong>{" "}
                      Passionate about crafting visually appealing, modern, and
                      intuitive user interfaces that deliver exceptional user
                      experiences across all digital touchpoints.
                    </div>
                    <div className="liquid-glass-box p-3.5 rounded-2xl">
                      <strong className="text-neutral-900 dark:text-white font-semibold">
                        Fully Responsive Web Development:
                      </strong>{" "}
                      Expert in designing and building fully responsive websites
                      that adapt seamlessly to any screen size—from mobile
                      phones and tablets to desktop monitors—ensuring optimal
                      layout consistency and accessibility.
                    </div>
                    <div className="liquid-glass-box p-3.5 rounded-2xl">
                      <strong className="text-neutral-900 dark:text-white font-semibold">
                        Modern Styling Frameworks:
                      </strong>{" "}
                      Proficient in leveraging Tailwind CSS and Bootstrap to
                      create fast-loading, clean, and pixel-perfect layouts with
                      custom styling and animations.
                    </div>
                    <div className="liquid-glass-box p-3.5 rounded-2xl">
                      <strong className="text-neutral-900 dark:text-white font-semibold">
                        Framework Mastery:
                      </strong>{" "}
                      Strong hands-on experience building dynamic,
                      component-driven single-page applications (SPAs) using
                      Vue.js and React.js.
                    </div>
                    <div className="liquid-glass-box p-3.5 rounded-2xl">
                      <strong className="text-neutral-900 dark:text-white font-semibold">
                        Server-Side Development:
                      </strong>{" "}
                      Actively expanding backend engineering expertise in
                      building scalable server-side applications using Node.js
                      PHP and Express.js (In Progress).
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* 3. EDUCATION */}
            <div className="relative group">
              {/* Timeline Icon Badge */}
              <div className="absolute -left-[39px] sm:-left-[51px] top-0 w-9 h-9 sm:w-11 sm:h-11 rounded-2xl bg-amber-400 text-neutral-950 font-bold flex items-center justify-center shadow-lg shadow-amber-400/25 ring-4 ring-white dark:ring-[#070b14] group-hover:scale-110 transition-transform">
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
                    d="M12 14l9-5-9-5-9 5 9 5z"
                  />
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0112 20.055a11.952 11.952 0 01-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z"
                  />
                </svg>
              </div>

              <div className="liquid-glass-card p-4 sm:p-7 rounded-2xl sm:rounded-3xl hover:border-amber-400/60 transition-all duration-300">
                <div className="border-b border-black/5 dark:border-white/10 pb-4 mb-4">
                  <span className="text-xs uppercase font-extrabold tracking-wider text-amber-500 dark:text-amber-300">
                    Education
                  </span>
                  <h3 className="text-xl sm:text-2xl font-bold text-neutral-900 dark:text-white mt-0.5">
                    National University of Management (NUM)
                  </h3>
                  <p className="text-sm font-semibold text-neutral-600 dark:text-neutral-300">
                    Phnom Penh, Cambodia
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <p className="text-sm sm:text-base font-semibold text-neutral-800 dark:text-neutral-200">
                    Bachelor's Degree in Information Technology
                  </p>
                  <span className="inline-flex items-center px-3 py-1 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-300 text-xs font-bold self-start sm:self-center border border-amber-500/20">
                    Current (4th-Year Student)
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ABOUT & SKILLS SUMMARY */}
        <section
          id="about"
          ref={revealAboutRef}
          className={`scroll-mt-24 sm:scroll-mt-28 space-y-8 reveal reveal-up reveal-slow ${isAboutVisible ? "visible" : ""}`}
        >
          <div className="border-b border-slate-200/80 dark:border-slate-800/80 pb-4 flex items-center justify-between">
            <div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-400 text-xs font-semibold mb-2">
                Overview
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
                About & Overview
              </h2>
              <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">
                Background, full-stack development, and professional summaries
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            <div
              className="portfolio-reveal-item liquid-glass-card relative p-5 sm:p-7 rounded-2xl sm:rounded-3xl hover:border-blue-400/70 dark:hover:border-blue-400/50 hover:shadow-xl hover:shadow-blue-500/15 transition-all duration-300 group hover:-translate-y-1 reveal reveal-scale reveal-delay-1"
              style={{
                opacity: isAboutVisible ? 1 : 0,
                transform: isAboutVisible ? "none" : "scale(0.95) translate3d(0, 14px, 0)",
                transitionProperty: "opacity, transform",
                transitionTimingFunction: "cubic-bezier(0.22, 1, 0.36, 1)",
                transitionDuration: "500ms",
                transitionDelay: "45ms",
              }}
            >
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-blue-600/20 via-cyan-500/20 to-indigo-600/20 border border-blue-500/30 text-blue-500 dark:text-blue-400 flex items-center justify-center mb-5 group-hover:scale-110 group-hover:shadow-lg group-hover:shadow-blue-500/25 transition-all">
                <svg
                  className="w-7 h-7"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4"
                  />
                </svg>
              </div>
              <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2 group-hover:text-blue-500 dark:group-hover:text-blue-400 transition-colors">
                Full-Stack Architecture
              </h3>
              <p className="text-slate-600 dark:text-slate-400 text-sm leading-relaxed">
                Building responsive frontend user interfaces, robust REST APIs,
                secure authentication workflows, and scalable relational
                database schemas.
              </p>
            </div>

            <div
              className="portfolio-reveal-item liquid-glass-card relative p-5 sm:p-7 rounded-2xl sm:rounded-3xl hover:border-indigo-400/70 dark:hover:border-indigo-400/50 hover:shadow-xl hover:shadow-indigo-500/15 transition-all duration-300 group hover:-translate-y-1"
              style={{
                opacity: isAboutVisible ? 1 : 0,
                transform: isAboutVisible
                  ? "none"
                  : "scale(0.95) translate3d(0, 14px, 0)",
                transitionProperty: "opacity, transform",
                transitionTimingFunction: "cubic-bezier(0.22, 1, 0.36, 1)",
                transitionDuration: "500ms",
                transitionDelay: "110ms",
              }}
            >
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-indigo-600/20 via-purple-500/20 to-pink-600/20 border border-indigo-500/30 text-indigo-500 dark:text-indigo-400 flex items-center justify-center mb-5 group-hover:scale-110 group-hover:shadow-lg group-hover:shadow-indigo-500/25 transition-all">
                <svg
                  className="w-7 h-7"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"
                  />
                </svg>
              </div>
              <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2 group-hover:text-indigo-500 dark:group-hover:text-indigo-400 transition-colors">
                Projects & Deliverables
              </h3>
              <p className="text-slate-600 dark:text-slate-400 text-sm leading-relaxed">
                {projects.length > 0
                  ? `Featuring ${projects.length} curated project${projects.length > 1 ? "s" : ""} built with modern frameworks and practical full-stack integrations.`
                  : "Continuous development of modern web applications and real-world tools."}
              </p>
            </div>

            <div
              className="portfolio-reveal-item sm:col-span-2 lg:col-span-1 liquid-glass-card relative p-5 sm:p-7 rounded-2xl sm:rounded-3xl hover:border-purple-400/70 dark:hover:border-purple-400/50 hover:shadow-xl hover:shadow-purple-500/15 transition-all duration-300 group hover:-translate-y-1"
              style={{
                opacity: isAboutVisible ? 1 : 0,
                transform: isAboutVisible
                  ? "none"
                  : "scale(0.95) translate3d(0, 14px, 0)",
                transitionProperty: "opacity, transform",
                transitionTimingFunction: "cubic-bezier(0.22, 1, 0.36, 1)",
                transitionDuration: "500ms",
                transitionDelay: "175ms",
              }}
            >
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-purple-600/20 via-pink-500/20 to-fuchsia-600/20 border border-purple-500/30 text-purple-500 dark:text-purple-400 flex items-center justify-center mb-5 group-hover:scale-110 group-hover:shadow-lg group-hover:shadow-purple-500/25 transition-all">
                <svg
                  className="w-7 h-7"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138z"
                  />
                </svg>
              </div>
              <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2 group-hover:text-purple-500 dark:group-hover:text-purple-400 transition-colors">
                Certified & Verified
              </h3>
              <p className="text-slate-600 dark:text-slate-400 text-sm leading-relaxed">
                {certificates.length > 0
                  ? `Holds ${certificates.length} completed course certification${certificates.length > 1 ? "s" : ""} validating web development and software principles.`
                  : "Committed to ongoing education, certifications, and technical mastery."}
              </p>
            </div>
          </div>

          {/* Quick CV Highlight Card */}
          <div className="liquid-glass-card p-5 sm:p-8 rounded-2xl sm:rounded-3xl flex flex-col md:flex-row items-center justify-between gap-5 sm:gap-6">
            <div className="flex flex-col sm:flex-row items-center gap-4 sm:gap-5 text-center sm:text-left">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-purple-600 flex items-center justify-center text-white shadow-lg shadow-indigo-500/30 flex-shrink-0">
                <svg
                  className="w-7 h-7"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                  />
                </svg>
              </div>
              <div>
                <h4 className="text-lg font-extrabold text-slate-900 dark:text-white">
                  Looking for my Full Curriculum Vitae?
                </h4>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1">
                  Detailed background, technical proficiency, NUM academic
                  education, and contact references.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3 flex-shrink-0 w-full md:w-auto">
              <button
                type="button"
                onClick={() => setCvModalOpen(true)}
                className="px-6 py-3 rounded-xl bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 text-white font-bold text-xs shadow-lg shadow-indigo-500/25 transition-all flex items-center gap-2 hover:scale-[1.03] active:scale-100"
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
                    strokeWidth={2}
                    d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                  />
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                  />
                </svg>
                <span>Look CV</span>
              </button>
              <a
                href="/Yorn_Pheareak_CV.pdf"
                download="Yorn_Pheareak_CV.pdf"
                className="liquid-glass-pill px-5 py-3 rounded-xl text-slate-800 dark:text-slate-100 font-bold text-xs transition-all flex items-center gap-1.5 hover:scale-[1.03]"
              >
                <svg
                  className="w-4 h-4 text-blue-500"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
                  />
                </svg>
                <span>Download PDF</span>
              </a>
            </div>
          </div>
        </section>

        {/* TECHNICAL SKILLS SECTION */}
        <section
          id="skills"
          ref={revealSkillsRef}
          className={`scroll-mt-24 sm:scroll-mt-28 space-y-8 reveal reveal-up ${isSkillsVisible ? "visible" : ""}`}
        >
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200/80 dark:border-slate-800/80 pb-4">
            <div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-400 text-xs font-semibold mb-2">
                Technical Expertise
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
                <span className="text-[#1d1d1f] dark:text-white">
                  Skills & Technologies.
                </span>{" "}
                <span className="text-slate-500 dark:text-slate-400">
                  The full stack.
                </span>
              </h2>
            </div>

            {/* Category Filter Pills (Apple-Grade Rounded Pills — swipeable on mobile) */}
            <div className="flex flex-nowrap sm:flex-wrap items-center gap-2 overflow-x-auto no-scrollbar -mx-1 px-1 pb-1 sm:pb-0">
              <button
                onClick={() => setSelectedSkillCategory("all")}
                className={`flex-shrink-0 px-4 py-2 rounded-full text-xs font-semibold transition-all ${
                  selectedSkillCategory === "all"
                    ? "bg-neutral-900 text-white dark:bg-white dark:text-neutral-950 shadow-md"
                    : "liquid-glass-pill text-neutral-700 dark:text-neutral-200 hover:scale-[1.03]"
                }`}
              >
                All ({skills.length})
              </button>

              {skills.some((s) => s.is_featured) && (
                <button
                  onClick={() => setSelectedSkillCategory("featured")}
                  className={`flex-shrink-0 px-4 py-2 rounded-full text-xs font-semibold transition-all ${
                    selectedSkillCategory === "featured"
                      ? "bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 text-neutral-950 font-bold shadow-md shadow-amber-500/25"
                      : "liquid-glass-pill text-neutral-700 dark:text-neutral-200 hover:scale-[1.03]"
                  }`}
                >
                  ★ Featured
                </button>
              )}

              {skillCategories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedSkillCategory(cat)}
                  className={`flex-shrink-0 px-4 py-2 rounded-full text-xs font-semibold transition-all ${
                    selectedSkillCategory === cat
                      ? "bg-neutral-900 text-white dark:bg-white dark:text-neutral-950 shadow-md"
                      : "liquid-glass-pill text-neutral-700 dark:text-neutral-200 hover:scale-[1.03]"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <div className="liquid-glass-card p-12 text-center text-neutral-400 rounded-3xl">
              <div className="w-8 h-8 mx-auto mb-3 border-2 border-amber-500 border-t-transparent rounded-full animate-spin" />
              <p>Loading skills...</p>
            </div>
          ) : filteredSkills.length === 0 ? (
            <div className="liquid-glass-card p-12 text-center text-neutral-400 rounded-3xl">
              <p className="text-neutral-600 dark:text-slate-300">
                No skills found in this category.
              </p>
            </div>
          ) : (
            <AppleSkillsBento skills={filteredSkills} />
          )}
        </section>

        {/* PROJECTS SECTION */}
        <section
          id="projects"
          ref={revealProjectsRef}
          className={`scroll-mt-24 sm:scroll-mt-28 space-y-8 reveal reveal-up ${isProjectsVisible ? "visible" : ""}`}
        >
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200/80 dark:border-slate-800/80 pb-4">
            <div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-400 text-xs font-semibold mb-2">
                Portfolio Showcase
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
                <span className="text-[#1d1d1f] dark:text-white">
                  Featured Projects.
                </span>{" "}
                <span className="text-slate-500 dark:text-slate-400">
                  Built to ship.
                </span>
              </h2>
            </div>

            {/* Tech Stack Filter Pills (swipeable on mobile) */}
            <div className="flex flex-nowrap sm:flex-wrap items-center gap-2 overflow-x-auto no-scrollbar -mx-1 px-1 pb-1 sm:pb-0">
              <button
                onClick={() => setSelectedTech("all")}
                className={`flex-shrink-0 px-4 py-2 rounded-full text-xs font-semibold transition-all ${
                  selectedTech === "all"
                    ? "bg-neutral-900 text-white dark:bg-white dark:text-neutral-950 shadow-md"
                    : "liquid-glass-pill text-neutral-700 dark:text-neutral-200 hover:scale-[1.03]"
                }`}
              >
                All ({projects.length})
              </button>

              {projects.some((p) => p.is_featured) && (
                <button
                  onClick={() => setSelectedTech("featured")}
                  className={`flex-shrink-0 px-4 py-2 rounded-full text-xs font-semibold transition-all ${
                    selectedTech === "featured"
                      ? "bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 text-neutral-950 font-bold shadow-md shadow-amber-500/25"
                      : "liquid-glass-pill text-neutral-700 dark:text-neutral-200 hover:scale-[1.03]"
                  }`}
                >
                  ★ Featured
                </button>
              )}

              {allTechStacks.map((tech) => (
                <button
                  key={tech}
                  onClick={() => setSelectedTech(tech)}
                  className={`flex-shrink-0 px-4 py-2 rounded-full text-xs font-semibold transition-all ${
                    selectedTech === tech
                      ? "bg-neutral-900 text-white dark:bg-white dark:text-neutral-950 shadow-md"
                      : "liquid-glass-pill text-neutral-700 dark:text-neutral-200 hover:scale-[1.03]"
                  }`}
                >
                  {tech}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <div className="liquid-glass-card p-12 text-center text-slate-400 rounded-3xl">
              <div className="w-8 h-8 mx-auto mb-3 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
              <p>Loading projects...</p>
            </div>
          ) : filteredProjects.length === 0 ? (
            <div className="liquid-glass-card p-12 text-center text-slate-400 rounded-3xl">
              <svg
                className="w-12 h-12 mx-auto mb-3 text-slate-400 dark:text-slate-600"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.5}
                  d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"
                />
              </svg>
              <p className="text-lg font-medium text-slate-700 dark:text-slate-300">
                No projects found in this category.
              </p>
              <p className="text-sm text-slate-500 mt-1">
                Check back soon or select "All" to view available projects.
              </p>
            </div>
          ) : (
            <AppleProjectShowcase
              projects={filteredProjects}
              onSelect={handleSelectProject}
            />
          )}
        </section>

        {/* CERTIFICATES SECTION */}
        <section
          id="certificates"
          ref={revealCertsRef}
          className={`scroll-mt-24 sm:scroll-mt-28 space-y-8 reveal reveal-up ${isCertsVisible ? "visible" : ""}`}
        >
          <div className="border-b border-slate-200/80 dark:border-slate-800/80 pb-4">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-500/10 text-purple-600 dark:text-purple-400 text-xs font-semibold mb-2">
              Credentials
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
              Certifications & Courses
            </h2>
            <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">
              Verified certifications, academy achievements, and completed
              training courses.
            </p>
          </div>

          {loading ? (
            <div className="liquid-glass-card p-12 text-center text-slate-400 rounded-3xl">
              <div className="w-8 h-8 mx-auto mb-3 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
              <p>Loading certificates...</p>
            </div>
          ) : certificates.length === 0 ? (
            <div className="liquid-glass-card p-12 text-center text-slate-400 rounded-3xl">
              <svg
                className="w-12 h-12 mx-auto mb-3 text-slate-400 dark:text-slate-600"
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
              <p className="text-lg font-medium text-slate-700 dark:text-slate-300">
                No certificates published yet.
              </p>
              <p className="text-sm text-slate-500 mt-1">
                Completed certificates will appear here.
              </p>
            </div>
          ) : (
            <AppleCertificateGallery
              certificates={certificates}
              onSelect={handleSelectCertificate}
            />
          )}
        </section>

        {/* CONTACT SECTION (100% Smartphone Responsive) */}
        <section
          id="contact"
          ref={revealContactRef}
          className={`scroll-mt-24 sm:scroll-mt-28 reveal reveal-scale-up ${isContactVisible ? "visible" : ""}`}
        >
          <div className="liquid-glass-card rounded-2xl sm:rounded-3xl p-4 sm:p-8 lg:p-12 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-72 sm:w-96 h-72 sm:h-96 bg-amber-400/15 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute bottom-0 left-0 w-72 sm:w-96 h-72 sm:h-96 bg-purple-600/15 rounded-full blur-3xl pointer-events-none" />

            <div className="relative z-10 grid md:grid-cols-2 lg:grid-cols-12 gap-6 sm:gap-8 lg:gap-12">
              {/* Left Column: Direct Info & Quick Copy */}
              <div className="md:col-span-1 lg:col-span-5 space-y-4 sm:space-y-6">
                <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-300 text-xs font-bold">
                  Get In Touch
                </div>

                <h2 className="text-2xl sm:text-4xl lg:text-5xl font-black text-neutral-900 dark:text-white tracking-tight leading-tight">
                  Let's Build Something Great Together
                </h2>

                <p className="text-neutral-600 dark:text-neutral-300 text-xs sm:text-base leading-relaxed">
                  Have a project inquiry, job opportunity, or question? Send a
                  message directly or connect through email and phone.
                </p>

                {/* Direct Contact Cards */}
                <div className="space-y-3 pt-1">
                  {displayUser?.email && (
                    <div className="liquid-glass-box p-3.5 sm:p-4 rounded-2xl hover:border-amber-400/50 flex items-center justify-between gap-2.5 group transition-all min-w-0">
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-300 flex items-center justify-center flex-shrink-0 group-hover:scale-105 transition-transform">
                          <svg
                            className="w-4 h-4 sm:w-5 sm:h-5"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                            />
                          </svg>
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider">
                            Email Address
                          </p>
                          <p className="text-xs sm:text-sm font-bold text-neutral-900 dark:text-white truncate">
                            {displayUser.email}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleCopy(displayUser.email, "email")}
                        className="px-3 py-1.5 rounded-xl bg-black/5 dark:bg-white/10 hover:bg-black/10 dark:hover:bg-white/15 text-neutral-800 dark:text-neutral-200 text-[11px] font-bold flex-shrink-0 transition-colors border border-black/5 dark:border-white/10"
                      >
                        {copiedField === "email" ? "✓ Copied!" : "Copy"}
                      </button>
                    </div>
                  )}

                  {displayUser?.phone && (
                    <div className="liquid-glass-box p-3.5 sm:p-4 rounded-2xl hover:border-emerald-500/50 flex items-center justify-between gap-2.5 group transition-all min-w-0">
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-300 flex items-center justify-center flex-shrink-0 group-hover:scale-105 transition-transform">
                          <svg
                            className="w-4 h-4 sm:w-5 sm:h-5"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"
                            />
                          </svg>
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider">
                            Phone / Telegram
                          </p>
                          <p className="text-xs sm:text-sm font-bold text-neutral-900 dark:text-white truncate">
                            {displayUser.phone}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleCopy(displayUser.phone, "phone")}
                        className="px-3 py-1.5 rounded-xl bg-black/5 dark:bg-white/10 hover:bg-black/10 dark:hover:bg-white/15 text-neutral-800 dark:text-neutral-200 text-[11px] font-bold flex-shrink-0 transition-colors border border-black/5 dark:border-white/10"
                      >
                        {copiedField === "phone" ? "✓ Copied!" : "Copy"}
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Right Column: Interactive Send Message Form */}
              <div className="md:col-span-1 lg:col-span-7 liquid-glass-box rounded-2xl sm:rounded-3xl p-4 sm:p-8 shadow-xl min-w-0">
                {contactSubmitted ? (
                  <div className="text-center py-8 space-y-4 animate-in zoom-in-95 duration-300">
                    <div className="w-14 h-14 mx-auto rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shadow-lg shadow-emerald-500/20">
                      <svg
                        className="w-7 h-7"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M5 13l4 4L19 7"
                        />
                      </svg>
                    </div>
                    <h3 className="text-xl sm:text-2xl font-bold text-neutral-900 dark:text-white">
                      Message Sent Successfully!
                    </h3>
                    <p className="text-neutral-600 dark:text-neutral-400 text-xs sm:text-sm max-w-sm mx-auto leading-relaxed">
                      Thank you for reaching out. Your message has been recorded
                      and I will respond to your email shortly!
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setContactSubmitted(false);
                        setContactApiError("");
                      }}
                      className="px-5 py-2.5 rounded-full bg-black/5 dark:bg-white/10 hover:bg-black/10 dark:hover:bg-white/15 text-neutral-800 dark:text-neutral-200 text-xs font-bold transition-all mt-4 border border-black/5 dark:border-white/10"
                    >
                      Send Another Message
                    </button>
                  </div>
                ) : (
                  <form
                    onSubmit={handleContactSubmit}
                    className="space-y-4 sm:space-y-5"
                  >
                    {/* Anti-spam honeypot field — invisible to real users, traps bots */}
                    <input
                      type="text"
                      name="website_url"
                      value={contactForm.website_url || ""}
                      onChange={(e) =>
                        setContactForm({ ...contactForm, website_url: e.target.value })
                      }
                      tabIndex={-1}
                      autoComplete="off"
                      aria-hidden="true"
                      className="hidden pointer-events-none opacity-0 absolute w-0 h-0 -z-50"
                    />
                    <h3 className="text-lg sm:text-xl font-bold text-neutral-900 dark:text-white mb-2">
                      Send a Message
                    </h3>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-neutral-700 dark:text-neutral-300 mb-1.5">
                          Your Name
                        </label>
                        <input
                          type="text"
                          value={contactForm.name}
                          onFocus={handleContactFocus}
                          onChange={(e) => {
                            setContactForm({
                              ...contactForm,
                              name: e.target.value,
                            });
                            if (contactErrors.name)
                              setContactErrors({ ...contactErrors, name: "" });
                          }}
                          placeholder="John Doe"
                          className={`w-full text-base sm:text-sm px-3.5 py-2.5 rounded-xl sm:rounded-2xl liquid-glass-input text-neutral-900 dark:text-white focus:outline-none ${
                            contactErrors.name
                              ? "border-red-500 focus:ring-red-500 bg-red-500/5"
                              : ""
                          }`}
                        />
                        {contactErrors.name && (
                          <p className="text-red-500 text-[11px] mt-1 font-medium">
                            ⚠ {contactErrors.name}
                          </p>
                        )}
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-neutral-700 dark:text-neutral-300 mb-1.5">
                          Your Email
                        </label>
                        <input
                          type="email"
                          value={contactForm.email}
                          onFocus={handleContactFocus}
                          onChange={(e) => {
                            setContactForm({
                              ...contactForm,
                              email: e.target.value,
                            });
                            if (contactErrors.email)
                              setContactErrors({ ...contactErrors, email: "" });
                          }}
                          placeholder="john@example.com"
                          className={`w-full text-base sm:text-sm px-3.5 py-2.5 rounded-xl sm:rounded-2xl liquid-glass-input text-neutral-900 dark:text-white focus:outline-none ${
                            contactErrors.email
                              ? "border-red-500 focus:ring-red-500 bg-red-500/5"
                              : ""
                          }`}
                        />
                        {contactErrors.email && (
                          <p className="text-red-500 text-[11px] mt-1 font-medium">
                            ⚠ {contactErrors.email}
                          </p>
                        )}
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-neutral-700 dark:text-neutral-300 mb-1.5">
                        Subject
                      </label>
                      <input
                        type="text"
                        value={contactForm.subject}
                        onFocus={handleContactFocus}
                        onChange={(e) => {
                          setContactForm({
                            ...contactForm,
                            subject: e.target.value,
                          });
                          if (contactErrors.subject)
                            setContactErrors({ ...contactErrors, subject: "" });
                        }}
                        placeholder="Project Discussion / Collaboration"
                        className={`w-full text-base sm:text-sm px-3.5 py-2.5 rounded-xl sm:rounded-2xl liquid-glass-input text-neutral-900 dark:text-white focus:outline-none ${
                          contactErrors.subject
                            ? "border-red-500 focus:ring-red-500 bg-red-500/5"
                            : ""
                        }`}
                      />
                      {contactErrors.subject && (
                        <p className="text-red-500 text-[11px] mt-1 font-medium">
                          ⚠ {contactErrors.subject}
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-neutral-700 dark:text-neutral-300 mb-1.5">
                        Your Message
                      </label>
                      <textarea
                        rows={3}
                        value={contactForm.message}
                        onFocus={handleContactFocus}
                        onChange={(e) => {
                          setContactForm({
                            ...contactForm,
                            message: e.target.value,
                          });
                          if (contactErrors.message)
                            setContactErrors({ ...contactErrors, message: "" });
                        }}
                        placeholder="Hi, I would like to discuss a project..."
                        className={`w-full text-base sm:text-sm px-3.5 py-2.5 rounded-xl sm:rounded-2xl liquid-glass-input text-neutral-900 dark:text-white focus:outline-none ${
                          contactErrors.message
                            ? "border-red-500 focus:ring-red-500 bg-red-500/5"
                            : ""
                        }`}
                      />
                      {contactErrors.message && (
                        <p className="text-red-500 text-[11px] mt-1 font-medium">
                          ⚠ {contactErrors.message}
                        </p>
                      )}
                    </div>

                    {contactApiError && (
                      <div className="flex items-start gap-2 p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-500 text-xs font-medium">
                        <span className="flex-shrink-0 mt-0.5">⚠</span>
                        <span>{contactApiError}</span>
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={sendingMessage}
                      className="w-full min-h-touch py-3.5 px-6 rounded-full bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-neutral-950 font-bold shadow-xl shadow-amber-500/25 hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-60 transition-all text-xs sm:text-sm flex items-center justify-center gap-2"
                    >
                      {sendingMessage ? (
                        <>
                          <div className="w-4 h-4 border-2 border-neutral-950 border-t-transparent rounded-full animate-spin" />
                          <span>Sending Message...</span>
                        </>
                      ) : (
                        <span>Send Message &rarr;</span>
                      )}
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* LIQUID GLASS FOOTER */}
      <footer className="liquid-glass-footer py-12 sm:py-16 pb-safe-bottom text-center text-slate-500 dark:text-slate-400 text-sm transition-colors duration-300 relative z-10">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 flex flex-col items-center justify-center gap-5 text-center">
          {/* Centered Action Links */}
          <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-4 text-xs font-semibold text-neutral-600 dark:text-neutral-300">
            <button
              type="button"
              onClick={() => setCvModalOpen(true)}
              className="px-4 py-2 rounded-full bg-gradient-to-r from-amber-400/20 via-yellow-400/20 to-amber-500/20 border border-amber-400/35 text-amber-600 dark:text-amber-300 hover:scale-105 transition-all font-bold shadow-sm backdrop-blur-md"
            >
              Look CV
            </button>
            <a
              href="#hero"
              onClick={(e) => handleNavClick(e, "#hero")}
              className="liquid-glass-pill px-4 py-2 rounded-full hover:text-slate-900 dark:hover:text-white hover:scale-105 transition-all"
            >
              Back to top &uarr;
            </a>
            {!isAuthenticated && (
              <Link
                to="/login"
                className="liquid-glass-pill px-4 py-2 rounded-full hover:text-amber-600 dark:hover:text-amber-400 hover:scale-105 transition-all text-neutral-700 dark:text-neutral-200"
              >
                Admin Sign In
              </Link>
            )}
          </div>

          {/* Centered Copyright & Verified Name */}
          <p className="flex items-center justify-center gap-1.5 flex-wrap text-xs sm:text-sm text-neutral-500 dark:text-neutral-400">
            <span>&copy; {new Date().getFullYear()}</span>
            <VerifiedName
              name={displayUser?.name || "Yorn Pheareak"}
              badgeSize="xs"
              nameClassName="font-bold text-slate-800 dark:text-slate-200"
            />
            <span>. All rights reserved.</span>
          </p>
        </div>
      </footer>

      {/* PROJECT DETAILS MODAL (READ-ONLY) */}
      <ProjectDetailsModal
        project={selectedProject}
        onClose={() => setSelectedProject(null)}
      />

      {/* APPLE-STYLE CERTIFICATE SHEET MODAL (READ-ONLY) */}
      {selectedCertificate && (
        <div
          onClick={() => setSelectedCertificate(null)}
          role="dialog"
          aria-modal="true"
          aria-label={selectedCertificate.course}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-6 bg-black/55 dark:bg-black/75 backdrop-blur-md animate-in fade-in duration-200"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="apple-modal-enter relative w-full sm:max-w-2xl max-h-[92dvh] sm:max-h-[90dvh] rounded-t-[28px] sm:rounded-[32px] bg-white dark:bg-[#111520] border border-black/[0.06] dark:border-white/[0.1] shadow-[0_32px_90px_-16px_rgba(0,0,0,0.45)] overflow-hidden flex flex-col"
          >
            {/* Sticky Minimal Apple Top Bar */}
            <div className="flex items-center justify-between gap-3 px-5 sm:px-8 pt-4 pb-3 bg-white/95 dark:bg-[#111520]/95 border-b border-black/[0.05] dark:border-white/[0.07] flex-shrink-0">
              <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#0066cc] dark:text-sky-400 truncate">
                Verified Certificate
              </span>
              <button
                type="button"
                onClick={() => setSelectedCertificate(null)}
                aria-label="Close certificate preview"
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

            {/* Scrollable Body (Hidden Scrollbar) */}
            <div className="flex-1 overflow-y-auto no-scrollbar px-5 sm:px-8 py-5 sm:py-7 space-y-5 sm:space-y-6 pb-safe-bottom">
              {selectedCertificate.image && (
                <div className="rounded-[20px] overflow-hidden bg-[#f5f5f7] dark:bg-[#0a0d16] border border-black/[0.06] dark:border-white/[0.08] p-2 sm:p-3 flex items-center justify-center">
                  <PortfolioImage
                    src={selectedCertificate.image}
                    alt={selectedCertificate.course}
                    variant="certificate"
                    className="w-full max-h-[54dvh] sm:max-h-[420px] object-contain rounded-xl"
                  />
                </div>
              )}

              <div className="space-y-2">
                <h3 className="text-xl sm:text-[26px] font-bold tracking-[-0.02em] leading-snug text-[#1d1d1f] dark:text-white">
                  {selectedCertificate.course}
                </h3>

                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:text-sm font-medium text-[#6e6e73] dark:text-slate-400">
                  {selectedCertificate.instructor && (
                    <span className="font-semibold text-[#1d1d1f] dark:text-slate-200">
                      {selectedCertificate.instructor}
                    </span>
                  )}
                  {selectedCertificate.instructor && selectedCertificate.issued_on && (
                    <span aria-hidden="true">·</span>
                  )}
                  {selectedCertificate.issued_on && (
                    <span>
                      Issued {formatDisplayDate(selectedCertificate.issued_on)}
                    </span>
                  )}
                </div>

                <p className="text-sm sm:text-[15px] text-[#6e6e73] dark:text-slate-300/90 pt-2 whitespace-pre-line leading-relaxed">
                  {selectedCertificate.description ||
                    "Certificate of completion."}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CURRICULUM VITAE (CV) VIEWER & DOWNLOAD MODAL */}
      {cvModalOpen && (
        <Suspense fallback={null}>
          <CvModal
            isOpen={cvModalOpen}
            onClose={() => setCvModalOpen(false)}
            user={displayUser}
          />
        </Suspense>
      )}
    </div>
  );
};

export default Home;
