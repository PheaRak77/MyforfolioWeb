import { useMemo, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import api from "../api/axios";
import { AppleSpinner } from "../components/AppleLoader";
import AppleFieldError from "../components/AppleFieldError";
import ThemeToggle from "../components/ThemeToggle";

const ResetPassword = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const token = searchParams.get("token") || "";
  const email = searchParams.get("email") || "";

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [shakeKey, setShakeKey] = useState(0);

  const newPasswordRef = useRef(null);
  const confirmPasswordRef = useRef(null);

  const passwordStrength = useMemo(() => {
    const pw = newPassword;
    if (!pw) return { level: 0, label: "" };
    let score = 0;
    if (pw.length >= 6) score += 1;
    if (pw.length >= 10 || (/[A-Z]/.test(pw) && /[0-9]/.test(pw))) score += 1;
    if (/[^A-Za-z0-9]/.test(pw) && pw.length >= 8) score += 1;
    const labels = ["Too short", "Fair", "Good", "Strong"];
    return { level: score, label: labels[score] };
  }, [newPassword]);

  const passwordsMatch =
    confirmPassword.length > 0 && newPassword === confirmPassword;

  const clearFieldError = (key) => {
    if (fieldErrors[key]) {
      setFieldErrors((prev) => ({ ...prev, [key]: "" }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");

    if (!token || !email) {
      setError(
        "Invalid or missing reset link. Please request a new password reset.",
      );
      return;
    }

    const nextErrors = {};
    if (!newPassword) {
      nextErrors.newPassword = "Enter a new password.";
    } else if (newPassword.length < 6) {
      nextErrors.newPassword = "Password must be at least 6 characters.";
    }

    if (!confirmPassword) {
      nextErrors.confirmPassword = "Confirm your new password.";
    } else if (newPassword !== confirmPassword) {
      nextErrors.confirmPassword = "Passwords do not match.";
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      setShakeKey((k) => k + 1);
      if (nextErrors.newPassword) newPasswordRef.current?.focus();
      else confirmPasswordRef.current?.focus();
      return;
    }

    setFieldErrors({});
    setLoading(true);

    try {
      const { data } = await api.post("/auth/reset-password", {
        token,
        email,
        newPassword,
      });

      setMessage(
        data.message || "Password updated. Redirecting you to Sign In…",
      );
      window.setTimeout(() => {
        navigate("/login");
      }, 1600);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Failed to reset password. Link may have expired.",
      );
    } finally {
      setLoading(false);
    }
  };

  const hasPwError = Boolean(
    fieldErrors.newPassword || fieldErrors.confirmPassword,
  );

  return (
    <div className="min-h-[100dvh] bg-[#fafafa] dark:bg-[#070b14] text-[#1d1d1f] dark:text-[#f5f5f7] flex flex-col pt-safe-top pb-safe-bottom selection:bg-[#0071e3] selection:text-white">
      {/* Minimal Apple Account Top Bar */}
      <header className="sticky top-0 z-20 h-14 px-4 sm:px-8 border-b border-black/[0.06] dark:border-white/[0.08] bg-[#fafafa]/90 dark:bg-[#070b14]/90 backdrop-blur-md">
        <div className="max-w-5xl mx-auto h-full flex items-center justify-between gap-3">
          <Link
            to="/login"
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
            <span>Sign In</span>
          </Link>

          <ThemeToggle size="sm" />
        </div>
      </header>

      {/* Main Centered Apple Sheet */}
      <main className="flex-1 flex items-center justify-center px-4 py-10 sm:py-16">
        <div className="w-full max-w-[430px] relative rounded-[28px] bg-white dark:bg-[#0e121b] border border-black/[0.08] dark:border-white/[0.1] shadow-[0_24px_70px_-24px_rgba(0,0,0,0.14)] dark:shadow-[0_28px_80px_-24px_rgba(0,0,0,0.72)] p-7 sm:p-10">
          {/* Header */}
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
                  d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
                />
              </svg>
            </div>
            <h1 className="text-[26px] sm:text-[29px] font-semibold tracking-[-0.025em] leading-tight text-[#1d1d1f] dark:text-[#f5f5f7]">
              Reset Password
            </h1>
            <p className="text-[14px] text-[#6e6e73] dark:text-slate-400 mt-1.5 leading-relaxed">
              {email ? (
                <>
                  Choose a new password for{" "}
                  <span className="font-medium text-[#1d1d1f] dark:text-white">
                    {email}
                  </span>
                </>
              ) : (
                "Choose a strong new password below."
              )}
            </p>
          </div>

          {message && (
            <div className="mb-5 px-4 py-3 rounded-2xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/25 text-emerald-700 dark:text-emerald-300 text-[13px] font-medium flex items-center gap-2">
              <svg
                className="w-4 h-4 flex-shrink-0"
                viewBox="0 0 20 20"
                fill="currentColor"
              >
                <path
                  fillRule="evenodd"
                  d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                  clipRule="evenodd"
                />
              </svg>
              <span>{message}</span>
            </div>
          )}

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

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div>
              <div
                key={hasPwError ? `reset-err-${shakeKey}` : "reset-ok"}
                className={`rounded-2xl border overflow-hidden transition-all ${
                  hasPwError
                    ? "apple-field-shake border-[#d70015] dark:border-[#ff453a] bg-[#fff5f5] dark:bg-[#ff453a]/[0.07]"
                    : "border-[#d2d2d7] dark:border-white/[0.14] bg-white dark:bg-white/[0.03] focus-within:border-[#0071e3] dark:focus-within:border-[#2997ff] focus-within:ring-[3px] focus-within:ring-[#0071e3]/15"
                }`}
              >
                <div className="relative border-b border-[#e5e5ea] dark:border-white/[0.1]">
                  <label
                    htmlFor="reset-new-password"
                    className={`block px-4 pt-2.5 text-[11px] font-medium ${
                      fieldErrors.newPassword
                        ? "text-[#d70015] dark:text-[#ff453a]"
                        : "text-[#6e6e73] dark:text-slate-400"
                    }`}
                  >
                    New Password
                  </label>
                  <input
                    ref={newPasswordRef}
                    id="reset-new-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    value={newPassword}
                    onChange={(e) => {
                      setNewPassword(e.target.value);
                      clearFieldError("newPassword");
                    }}
                    className="w-full pl-4 pr-14 pb-3 pt-0.5 bg-transparent text-[#1d1d1f] dark:text-white placeholder-[#86868b] dark:placeholder-slate-500 text-base sm:text-[15px] focus:outline-none"
                    placeholder="At least 6 characters"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 bottom-2.5 px-1.5 py-0.5 text-xs font-medium text-[#0066cc] dark:text-[#2997ff] hover:underline"
                  >
                    {showPassword ? "Hide" : "Show"}
                  </button>
                </div>

                <div>
                  <label
                    htmlFor="reset-confirm-password"
                    className={`block px-4 pt-2.5 text-[11px] font-medium ${
                      fieldErrors.confirmPassword
                        ? "text-[#d70015] dark:text-[#ff453a]"
                        : "text-[#6e6e73] dark:text-slate-400"
                    }`}
                  >
                    Confirm New Password
                  </label>
                  <input
                    ref={confirmPasswordRef}
                    id="reset-confirm-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => {
                      setConfirmPassword(e.target.value);
                      clearFieldError("confirmPassword");
                    }}
                    className="w-full px-4 pb-3 pt-0.5 bg-transparent text-[#1d1d1f] dark:text-white placeholder-[#86868b] dark:placeholder-slate-500 text-base sm:text-[15px] focus:outline-none"
                    placeholder="Re-enter new password"
                  />
                </div>
              </div>

              <AppleFieldError
                message={fieldErrors.newPassword || fieldErrors.confirmPassword}
              />

              {newPassword.length > 0 && (
                <div className="flex items-center justify-between gap-3 px-1 mt-2">
                  <div className="flex items-center gap-1.5 flex-1">
                    {[1, 2, 3].map((bar) => (
                      <span
                        key={bar}
                        className={`h-1 flex-1 rounded-full transition-colors duration-200 ${
                          passwordStrength.level >= bar
                            ? passwordStrength.level === 1
                              ? "bg-amber-500"
                              : passwordStrength.level === 2
                                ? "bg-[#0071e3]"
                                : "bg-emerald-500"
                            : "bg-black/10 dark:bg-white/10"
                        }`}
                      />
                    ))}
                    <span className="ml-1.5 text-[11px] font-medium text-[#6e6e73] dark:text-slate-400">
                      {passwordStrength.label}
                    </span>
                  </div>

                  {confirmPassword.length > 0 && (
                    <span
                      className={`text-[11px] font-medium ${
                        passwordsMatch
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-[#d70015] dark:text-[#ff453a]"
                      }`}
                    >
                      {passwordsMatch ? "Matches ✓" : "Doesn't match"}
                    </span>
                  )}
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full h-[50px] px-6 rounded-2xl bg-[#0071e3] hover:bg-[#0077ed] active:scale-[0.99] text-white text-[15px] font-medium tracking-[-0.01em] disabled:opacity-70 transition-all duration-150 flex items-center justify-center gap-2.5 cursor-pointer"
            >
              {loading ? (
                <>
                  <AppleSpinner size={18} className="text-white" />
                  <span>Updating Password…</span>
                </>
              ) : (
                <span>Update Password</span>
              )}
            </button>
          </form>

          <p className="mt-7 text-center text-[13px] text-[#6e6e73] dark:text-slate-400">
            Remember your password?{" "}
            <Link
              to="/login"
              className="text-[#0066cc] dark:text-[#2997ff] font-medium hover:underline inline-flex items-center gap-0.5"
            >
              <span>Sign in</span>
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

export default ResetPassword;
