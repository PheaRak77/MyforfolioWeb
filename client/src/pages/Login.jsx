import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { AppleSpinner, AuthLoadingOverlay } from "../components/AppleLoader";
import AppleFieldError from "../components/AppleFieldError";
import ThemeToggle from "../components/ThemeToggle";

const Login = () => {
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [shakeKey, setShakeKey] = useState(0);
  const [authStatus, setAuthStatus] = useState("idle"); // "idle" | "loading" | "success"
  const loading = authStatus !== "idle";

  const identifierRef = useRef(null);
  const passwordRef = useRef(null);

  const { login, isAuthenticated, user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (isAuthenticated && authStatus === "idle") {
      navigate(user?.role === "admin" ? "/dashboard" : "/");
    }
  }, [isAuthenticated, user, navigate, authStatus]);

  const clearFieldError = (key) => {
    if (fieldErrors[key]) {
      setFieldErrors((prev) => ({ ...prev, [key]: "" }));
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    const nextErrors = {};
    if (!identifier.trim()) {
      nextErrors.identifier = "Enter your email or phone number.";
    }
    if (!password) {
      nextErrors.password = "Enter your password.";
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      setShakeKey((k) => k + 1);
      if (nextErrors.identifier) identifierRef.current?.focus();
      else passwordRef.current?.focus();
      return;
    }

    setFieldErrors({});
    setAuthStatus("loading");

    try {
      const data = await login(identifier.trim(), password);
      setAuthStatus("success");
      window.setTimeout(() => {
        navigate(data.user?.role === "admin" ? "/dashboard" : "/");
      }, 420);
    } catch (err) {
      setError(
        err.response?.data?.message || "Invalid credentials. Please try again.",
      );
      setAuthStatus("idle");
    }
  };

  // Always use the same-origin /api proxy in production so Google OAuth never
  // points to a stale legacy VITE_API_URL.
  const isLocalHost =
    window.location.hostname === "localhost" ||
    window.location.hostname === "127.0.0.1";
  const apiUrl = isLocalHost
    ? import.meta.env.VITE_API_URL || "http://localhost:5000/api"
    : "/api";

  const hasStackError = Boolean(fieldErrors.identifier || fieldErrors.password);

  return (
    <div className="min-h-[100dvh] bg-[#fafafa] dark:bg-[#070b14] text-[#1d1d1f] dark:text-[#f5f5f7] flex flex-col pt-safe-top pb-safe-bottom selection:bg-[#0071e3] selection:text-white">
      {/* Minimal Apple Account Top Bar */}
      <header className="sticky top-0 z-20 h-14 px-4 sm:px-8 border-b border-black/[0.06] dark:border-white/[0.08] bg-[#fafafa]/90 dark:bg-[#070b14]/90 backdrop-blur-md">
        <div className="max-w-5xl mx-auto h-full flex items-center justify-between gap-3">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-[13px] sm:text-sm font-medium text-[#1d1d1f] dark:text-[#f5f5f7] hover:text-[#0071e3] dark:hover:text-[#2997ff] transition-colors"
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
                d="M15 19l-7-7 7-7"
              />
            </svg>
            <span>Portfolio</span>
          </Link>

          <div className="flex items-center gap-2 sm:gap-3">
            <nav
              aria-label="Account navigation"
              className="inline-flex items-center p-0.5 rounded-full bg-black/[0.05] dark:bg-white/[0.08] text-xs font-medium"
            >
              <span className="px-3 py-1 rounded-full bg-white dark:bg-white/[0.14] text-[#1d1d1f] dark:text-white shadow-sm">
                Sign In
              </span>
              <Link
                to="/register"
                className="px-3 py-1 rounded-full text-[#6e6e73] dark:text-slate-400 hover:text-[#1d1d1f] dark:hover:text-white transition-colors"
              >
                Create Account
              </Link>
            </nav>
            <ThemeToggle size="sm" />
          </div>
        </div>
      </header>

      {/* Main Centered Apple Sheet */}
      <main className="flex-1 flex items-center justify-center px-4 py-10 sm:py-16">
        <div className="w-full max-w-[430px] relative rounded-[28px] bg-white dark:bg-[#0e121b] border border-black/[0.08] dark:border-white/[0.1] shadow-[0_24px_70px_-24px_rgba(0,0,0,0.14)] dark:shadow-[0_28px_80px_-24px_rgba(0,0,0,0.72)] p-7 sm:p-10 overflow-hidden">
          <AuthLoadingOverlay status={authStatus} mode="signin" />

          {/* Minimal Apple Account Header */}
          <div className="text-center mb-7">
            <div className="w-12 h-12 mx-auto mb-4 rounded-2xl bg-[#f5f5f7] dark:bg-white/[0.07] border border-black/[0.06] dark:border-white/[0.09] flex items-center justify-center text-[#1d1d1f] dark:text-white">
              <svg
                className="w-5 h-5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.85}
                  d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                />
              </svg>
            </div>
            <h1 className="text-[26px] sm:text-[30px] font-semibold tracking-[-0.025em] leading-tight text-[#1d1d1f] dark:text-[#f5f5f7]">
              Sign In
            </h1>
          </div>

          {/* Server Error Banner */}
          {error && (
            <div
              role="alert"
              className="mb-5 px-4 py-3 rounded-2xl bg-[#fff5f5] dark:bg-[#ff453a]/10 border border-[#d70015]/25 dark:border-[#ff453a]/30 text-[#d70015] dark:text-[#ff453a] text-[13px] font-medium flex items-center gap-2.5"
            >
              <svg
                className="w-4 h-4 flex-shrink-0"
                viewBox="0 0 20 20"
                fill="currentColor"
              >
                <path
                  fillRule="evenodd"
                  d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-8-4a.9.9 0 00-.9.9v3.6a.9.9 0 001.8 0V6.9A.9.9 0 0010 6zm0 8.2a1.1 1.1 0 100-2.2 1.1 1.1 0 000 2.2z"
                  clipRule="evenodd"
                />
              </svg>
              <span>{error}</span>
            </div>
          )}

          {/* Apple-Style Stacked Input Form (Custom Apple Validation) */}
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div>
              <div
                key={hasStackError ? `login-err-${shakeKey}` : "login-ok"}
                className={`rounded-2xl border overflow-hidden transition-all ${
                  hasStackError
                    ? "apple-field-shake border-[#d70015] dark:border-[#ff453a] focus-within:ring-[3px] focus-within:ring-[#d70015]/15"
                    : "border-[#d2d2d7] dark:border-white/[0.14] bg-white dark:bg-white/[0.03] focus-within:border-[#0071e3] dark:focus-within:border-[#2997ff] focus-within:ring-[3px] focus-within:ring-[#0071e3]/15"
                }`}
              >
                {/* Email or Phone */}
                <div
                  className={`relative border-b border-[#e5e5ea] dark:border-white/[0.1] transition-colors ${
                    fieldErrors.identifier
                      ? "bg-[#fff5f5] dark:bg-[#ff453a]/[0.07]"
                      : "bg-white dark:bg-white/[0.03]"
                  }`}
                >
                  <label
                    htmlFor="login-identifier"
                    className={`block px-4 pt-2.5 text-[11px] font-medium ${
                      fieldErrors.identifier
                        ? "text-[#d70015] dark:text-[#ff453a]"
                        : "text-[#6e6e73] dark:text-slate-400"
                    }`}
                  >
                    Email or Phone
                  </label>
                  <input
                    ref={identifierRef}
                    id="login-identifier"
                    type="text"
                    autoComplete="username"
                    aria-invalid={Boolean(fieldErrors.identifier)}
                    value={identifier}
                    onChange={(e) => {
                      setIdentifier(e.target.value);
                      clearFieldError("identifier");
                    }}
                    className="w-full px-4 pb-3 pt-0.5 bg-transparent text-[#1d1d1f] dark:text-white placeholder-[#86868b] dark:placeholder-slate-500 text-base sm:text-[15px] focus:outline-none"
                    placeholder="name@example.com"
                  />
                </div>

                {/* Password */}
                <div
                  className={`relative transition-colors ${
                    fieldErrors.password
                      ? "bg-[#fff5f5] dark:bg-[#ff453a]/[0.07]"
                      : "bg-white dark:bg-white/[0.03]"
                  }`}
                >
                  <label
                    htmlFor="login-password"
                    className={`block px-4 pt-2.5 text-[11px] font-medium ${
                      fieldErrors.password
                        ? "text-[#d70015] dark:text-[#ff453a]"
                        : "text-[#6e6e73] dark:text-slate-400"
                    }`}
                  >
                    Password
                  </label>
                  <input
                    ref={passwordRef}
                    id="login-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    aria-invalid={Boolean(fieldErrors.password)}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      clearFieldError("password");
                    }}
                    className="w-full pl-4 pr-11 pb-3 pt-0.5 bg-transparent text-[#1d1d1f] dark:text-white placeholder-[#86868b] dark:placeholder-slate-500 text-base sm:text-[15px] focus:outline-none"
                    placeholder="Enter password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 bottom-2.5 p-1 rounded-lg text-[#6e6e73] dark:text-slate-400 hover:text-[#1d1d1f] dark:hover:text-white transition-colors"
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                  >
                    {showPassword ? (
                      <svg
                        className="w-[18px] h-[18px]"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={1.85}
                          d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l18 18"
                        />
                      </svg>
                    ) : (
                      <svg
                        className="w-[18px] h-[18px]"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={1.85}
                          d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                        />
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={1.85}
                          d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                        />
                      </svg>
                    )}
                  </button>
                </div>
              </div>

              <AppleFieldError
                message={fieldErrors.identifier || fieldErrors.password}
              />
            </div>

            {/* Apple Blue Primary Action */}
            <button
              type="submit"
              disabled={loading}
              className="w-full h-[50px] px-6 rounded-2xl bg-[#0071e3] hover:bg-[#0077ed] active:scale-[0.99] text-white text-[15px] font-medium tracking-[-0.01em] disabled:opacity-70 transition-all duration-150 flex items-center justify-center gap-2.5 cursor-pointer"
            >
              {loading ? (
                <>
                  <AppleSpinner size={18} className="text-white" />
                  <span>
                    {authStatus === "success" ? "Signed In" : "Signing In…"}
                  </span>
                </>
              ) : (
                <span>Continue</span>
              )}
            </button>

            {/* Forgot Password */}
            <div className="text-center pt-1">
              <Link
                to="/forgot-password"
                className="inline-flex items-center gap-0.5 text-[13px] font-medium text-[#0066cc] dark:text-[#2997ff] hover:underline"
              >
                <span>Forgot password?</span>
                <span aria-hidden="true" className="text-base leading-none">
                  ›
                </span>
              </Link>
            </div>
          </form>

          {/* Hairline Divider */}
          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-black/[0.08] dark:border-white/[0.1]" />
            </div>
            <div className="relative flex justify-center">
              <span className="bg-white dark:bg-[#0e121b] px-3 text-[11px] font-medium uppercase tracking-[0.08em] text-[#86868b] dark:text-slate-500">
                or
              </span>
            </div>
          </div>

          {/* Apple-Style Monochrome Google Button */}
          <a
            href={`${apiUrl}/auth/google`}
            className="w-full h-[48px] px-4 rounded-2xl bg-[#f5f5f7] hover:bg-[#ebebf0] dark:bg-white/[0.06] dark:hover:bg-white/[0.11] border border-black/[0.07] dark:border-white/[0.12] text-[#1d1d1f] dark:text-[#f5f5f7] text-[14px] font-medium transition-colors flex items-center justify-center gap-2.5 active:scale-[0.99]"
          >
            <svg
              className="w-[18px] h-[18px]"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.17z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.33 24 12 24z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.18 0 9.99 0 12s.45 3.82 1.25 5.42l4.03-3.15z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z"
              />
            </svg>
            <span>Continue with Google</span>
          </a>

          {/* Bottom Create Account Link */}
          <p className="mt-7 text-center text-[13px] text-[#6e6e73] dark:text-slate-400">
            Don&apos;t have an account?{" "}
            <Link
              to="/register"
              className="text-[#0066cc] dark:text-[#2997ff] font-medium hover:underline inline-flex items-center gap-0.5"
            >
              <span>Create yours now</span>
              <span aria-hidden="true" className="text-base leading-none">
                ›
              </span>
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
};

export default Login;
