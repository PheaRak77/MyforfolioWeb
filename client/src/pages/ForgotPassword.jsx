import { useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../api/axios";
import { AppleSpinner } from "../components/AppleLoader";
import AppleFieldError from "../components/AppleFieldError";
import ThemeToggle from "../components/ThemeToggle";

const STEPS = [
  { id: "request", num: 1, label: "Account" },
  { id: "verify", num: 2, label: "Verify" },
  { id: "reset", num: 3, label: "Password" },
];

const ForgotPassword = () => {
  const navigate = useNavigate();

  // Step flow: "request" -> "verify" -> "reset"
  const [step, setStep] = useState("request");
  const [identifier, setIdentifier] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [shakeKey, setShakeKey] = useState(0);
  const [resetLink, setResetLink] = useState(null);

  const identifierRef = useRef(null);
  const otpRefs = useRef([]);
  const newPasswordRef = useRef(null);
  const confirmPasswordRef = useRef(null);

  const currentStepIndex = STEPS.findIndex((s) => s.id === step);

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

  const handleRequestOtp = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");
    setResetLink(null);

    const cleanIdentifier = identifier.trim();
    if (!cleanIdentifier) {
      setFieldErrors({ identifier: "Enter your email or phone number." });
      setShakeKey((k) => k + 1);
      identifierRef.current?.focus();
      return;
    }

    setFieldErrors({});
    setLoading(true);

    try {
      const { data } = await api.post("/auth/forgot-password", {
        identifier: cleanIdentifier,
        email: cleanIdentifier,
      });

      setMessage(
        data.message ||
          "A 6-digit verification code has been sent to your email.",
      );
      if (data.resetLink) setResetLink(data.resetLink);
      setStep("verify");
      window.setTimeout(() => otpRefs.current[0]?.focus(), 60);
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to send verification code.",
      );
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    setError("");
    setMessage("");
    setFieldErrors({});
    setLoading(true);
    try {
      const cleanIdentifier = identifier.trim();
      const { data } = await api.post("/auth/forgot-password", {
        identifier: cleanIdentifier,
        email: cleanIdentifier,
      });
      setOtp("");
      setMessage(
        data.message || "A new 6-digit verification code has been sent.",
      );
      window.setTimeout(() => otpRefs.current[0]?.focus(), 60);
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to resend verification code.",
      );
    } finally {
      setLoading(false);
    }
  };

  const handleOtpDigitChange = (index, rawVal) => {
    const digits = rawVal.replace(/\D/g, "");
    clearFieldError("otp");

    if (!digits) {
      const next = otp.padEnd(6, " ").split("");
      next[index] = " ";
      setOtp(next.join("").replace(/\s+$/, ""));
      return;
    }

    // Handle full 6-digit paste or multi-digit autofill
    if (digits.length > 1) {
      const pasted = digits.slice(0, 6);
      setOtp(pasted);
      const focusIdx = Math.min(5, pasted.length);
      otpRefs.current[focusIdx]?.focus();
      return;
    }

    const chars = otp.padEnd(6, " ").split("");
    chars[index] = digits[0];
    const joined = chars.join("").replace(/\s/g, "").slice(0, 6);
    setOtp(joined);
    if (index < 5) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index, e) => {
    if (e.key === "Backspace") {
      if (!otp[index] && index > 0) {
        e.preventDefault();
        const chars = otp.split("");
        chars[index - 1] = "";
        setOtp(chars.join(""));
        otpRefs.current[index - 1]?.focus();
      }
    } else if (e.key === "ArrowLeft" && index > 0) {
      e.preventDefault();
      otpRefs.current[index - 1]?.focus();
    } else if (e.key === "ArrowRight" && index < 5) {
      e.preventDefault();
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpPaste = (e) => {
    const text = e.clipboardData?.getData("text") || "";
    const digits = text.replace(/\D/g, "").slice(0, 6);
    if (!digits) return;
    e.preventDefault();
    clearFieldError("otp");
    setOtp(digits);
    const focusIdx = Math.min(5, digits.length);
    otpRefs.current[focusIdx]?.focus();
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");

    const cleanOtp = otp.replace(/\D/g, "").slice(0, 6);
    if (cleanOtp.length !== 6) {
      setFieldErrors({ otp: "Enter the complete 6-digit verification code." });
      setShakeKey((k) => k + 1);
      const firstEmpty = Math.min(5, cleanOtp.length);
      otpRefs.current[firstEmpty]?.focus();
      return;
    }

    setFieldErrors({});
    setLoading(true);
    try {
      const cleanIdentifier = identifier.trim();
      const { data } = await api.post("/auth/verify-otp", {
        identifier: cleanIdentifier,
        email: cleanIdentifier,
        otp: cleanOtp,
      });
      setOtp(cleanOtp);
      setMessage(data.message || "Code verified. Choose a new password below.");
      setStep("reset");
      window.setTimeout(() => newPasswordRef.current?.focus(), 60);
    } catch (err) {
      setError(
        err.response?.data?.message || "Invalid or expired verification code.",
      );
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");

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
      const cleanIdentifier = identifier.trim();
      const { data } = await api.post("/auth/reset-password", {
        identifier: cleanIdentifier,
        email: cleanIdentifier,
        otp,
        newPassword,
      });
      setMessage(
        data.message || "Password updated. Redirecting you to Sign In…",
      );
      window.setTimeout(() => navigate("/login"), 1500);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Failed to update password. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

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
        <div className="w-full max-w-[440px] relative rounded-[28px] bg-white dark:bg-[#0e121b] border border-black/[0.08] dark:border-white/[0.1] shadow-[0_24px_70px_-24px_rgba(0,0,0,0.14)] dark:shadow-[0_28px_80px_-24px_rgba(0,0,0,0.72)] p-7 sm:p-10">
          {/* Minimal Apple Step Indicator */}
          <div className="flex items-center justify-center gap-1.5 mb-7">
            {STEPS.map((item, idx) => {
              const isActive = idx === currentStepIndex;
              const isDone = idx < currentStepIndex;
              return (
                <div key={item.id} className="flex items-center gap-1.5">
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium transition-colors ${
                      isActive
                        ? "bg-[#1d1d1f] text-white dark:bg-white dark:text-[#1d1d1f]"
                        : isDone
                          ? "bg-emerald-500/12 text-emerald-700 dark:text-emerald-400"
                          : "bg-black/[0.05] dark:bg-white/[0.07] text-[#6e6e73] dark:text-slate-400"
                    }`}
                  >
                    {isDone ? (
                      <svg
                        className="w-3 h-3"
                        viewBox="0 0 20 20"
                        fill="currentColor"
                        aria-hidden="true"
                      >
                        <path
                          fillRule="evenodd"
                          d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                          clipRule="evenodd"
                        />
                      </svg>
                    ) : (
                      <span>{item.num}.</span>
                    )}
                    <span>{item.label}</span>
                  </span>
                </div>
              );
            })}
          </div>

          {/* Minimal Apple Header */}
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
                  d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z"
                />
              </svg>
            </div>
            <h1 className="text-[26px] sm:text-[29px] font-semibold tracking-[-0.025em] leading-tight text-[#1d1d1f] dark:text-[#f5f5f7]">
              {step === "request"
                ? "Reset Password"
                : step === "verify"
                  ? "Enter Verification Code"
                  : "Create New Password"}
            </h1>
            <p className="text-[14px] text-[#6e6e73] dark:text-slate-400 mt-1.5 leading-relaxed">
              {step === "request"
                ? "Enter your registered email or phone number to receive a 6-digit code."
                : step === "verify"
                  ? `We sent a 6-digit code to ${identifier}.`
                  : "Choose a new password with at least 6 characters."}
            </p>
          </div>

          {/* Success Alert */}
          {message && (
            <div className="mb-5 px-4 py-3 rounded-2xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/25 text-emerald-700 dark:text-emerald-300 text-[13px] font-medium space-y-2.5">
              <div className="flex items-center gap-2">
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
              {resetLink && (
                <a
                  href={resetLink}
                  className="block w-full py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-center text-xs font-semibold transition-colors"
                >
                  Open Reset Link ›
                </a>
              )}
            </div>
          )}

          {/* Server Error Alert */}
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

          {/* Step 1: Request OTP */}
          {step === "request" && (
            <form onSubmit={handleRequestOtp} noValidate className="space-y-4">
              <div>
                <div
                  key={fieldErrors.identifier ? `id-err-${shakeKey}` : "id-ok"}
                  className={`rounded-2xl border transition-all ${
                    fieldErrors.identifier
                      ? "apple-field-shake border-[#d70015] dark:border-[#ff453a] bg-[#fff5f5] dark:bg-[#ff453a]/[0.07] focus-within:ring-[3px] focus-within:ring-[#d70015]/15"
                      : "border-[#d2d2d7] dark:border-white/[0.14] bg-white dark:bg-white/[0.03] focus-within:border-[#0071e3] dark:focus-within:border-[#2997ff] focus-within:ring-[3px] focus-within:ring-[#0071e3]/15"
                  }`}
                >
                  <label
                    htmlFor="forgot-identifier"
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
                    id="forgot-identifier"
                    type="text"
                    autoComplete="username"
                    aria-invalid={Boolean(fieldErrors.identifier)}
                    aria-describedby={
                      fieldErrors.identifier ? "forgot-id-error" : undefined
                    }
                    value={identifier}
                    onChange={(e) => {
                      setIdentifier(e.target.value);
                      clearFieldError("identifier");
                    }}
                    className="w-full px-4 pb-3 pt-0.5 bg-transparent text-[#1d1d1f] dark:text-white placeholder-[#86868b] dark:placeholder-slate-500 text-base sm:text-[15px] focus:outline-none"
                    placeholder="name@example.com"
                  />
                </div>
                <AppleFieldError
                  id="forgot-id-error"
                  message={fieldErrors.identifier}
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full h-[50px] px-6 rounded-2xl bg-[#0071e3] hover:bg-[#0077ed] active:scale-[0.99] text-white text-[15px] font-medium tracking-[-0.01em] disabled:opacity-70 transition-all duration-150 flex items-center justify-center gap-2.5 cursor-pointer"
              >
                {loading ? (
                  <>
                    <AppleSpinner size={18} className="text-white" />
                    <span>Sending Code…</span>
                  </>
                ) : (
                  <span>Send Verification Code</span>
                )}
              </button>
            </form>
          )}

          {/* Step 2: 6-Digit iOS-Style OTP Boxes */}
          {step === "verify" && (
            <form onSubmit={handleVerifyOtp} noValidate className="space-y-5">
              <div>
                <div
                  key={fieldErrors.otp ? `otp-err-${shakeKey}` : "otp-ok"}
                  onPaste={handleOtpPaste}
                  className={`grid grid-cols-6 gap-2 sm:gap-2.5 ${
                    fieldErrors.otp ? "apple-field-shake" : ""
                  }`}
                >
                  {[0, 1, 2, 3, 4, 5].map((idx) => (
                    <input
                      key={idx}
                      ref={(el) => {
                        otpRefs.current[idx] = el;
                      }}
                      type="text"
                      inputMode="numeric"
                      autoComplete={idx === 0 ? "one-time-code" : "off"}
                      maxLength={idx === 0 ? 6 : 1}
                      aria-label={`Verification digit ${idx + 1}`}
                      value={otp[idx] || ""}
                      onChange={(e) =>
                        handleOtpDigitChange(idx, e.target.value)
                      }
                      onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                      className={`h-12 sm:h-14 w-full rounded-2xl border text-center text-xl sm:text-2xl font-semibold tabular-nums bg-white dark:bg-white/[0.04] text-[#1d1d1f] dark:text-white focus:outline-none transition-all ${
                        fieldErrors.otp
                          ? "border-[#d70015] dark:border-[#ff453a] bg-[#fff5f5] dark:bg-[#ff453a]/[0.07]"
                          : otp[idx]
                            ? "border-[#0071e3] dark:border-[#2997ff] ring-1 ring-[#0071e3]/20"
                            : "border-[#d2d2d7] dark:border-white/[0.14] focus:border-[#0071e3] dark:focus:border-[#2997ff] focus:ring-[3px] focus:ring-[#0071e3]/15"
                      }`}
                    />
                  ))}
                </div>
                <AppleFieldError message={fieldErrors.otp} />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full h-[50px] px-6 rounded-2xl bg-[#0071e3] hover:bg-[#0077ed] active:scale-[0.99] text-white text-[15px] font-medium tracking-[-0.01em] disabled:opacity-70 transition-all duration-150 flex items-center justify-center gap-2.5 cursor-pointer"
              >
                {loading ? (
                  <>
                    <AppleSpinner size={18} className="text-white" />
                    <span>Verifying…</span>
                  </>
                ) : (
                  <span>Verify Code</span>
                )}
              </button>

              <div className="flex items-center justify-between text-[13px] pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setStep("request");
                    setError("");
                    setMessage("");
                    setFieldErrors({});
                  }}
                  className="text-[#6e6e73] dark:text-slate-400 hover:text-[#1d1d1f] dark:hover:text-white transition-colors font-medium"
                >
                  ‹ Change account
                </button>
                <button
                  type="button"
                  onClick={handleResendOtp}
                  disabled={loading}
                  className="text-[#0066cc] dark:text-[#2997ff] hover:underline font-medium disabled:opacity-50"
                >
                  Resend code
                </button>
              </div>
            </form>
          )}

          {/* Step 3: Set New Password */}
          {step === "reset" && (
            <form
              onSubmit={handleResetPassword}
              noValidate
              className="space-y-4"
            >
              <div>
                <div
                  key={
                    fieldErrors.newPassword || fieldErrors.confirmPassword
                      ? `pw-err-${shakeKey}`
                      : "pw-ok"
                  }
                  className={`rounded-2xl border overflow-hidden transition-all ${
                    fieldErrors.newPassword || fieldErrors.confirmPassword
                      ? "apple-field-shake border-[#d70015] dark:border-[#ff453a] bg-[#fff5f5] dark:bg-[#ff453a]/[0.07]"
                      : "border-[#d2d2d7] dark:border-white/[0.14] bg-white dark:bg-white/[0.03] focus-within:border-[#0071e3] dark:focus-within:border-[#2997ff] focus-within:ring-[3px] focus-within:ring-[#0071e3]/15"
                  }`}
                >
                  <div className="relative border-b border-[#e5e5ea] dark:border-white/[0.1]">
                    <label
                      htmlFor="forgot-new-password"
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
                      id="forgot-new-password"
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
                      htmlFor="forgot-confirm-password"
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
                      id="forgot-confirm-password"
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
                  message={
                    fieldErrors.newPassword || fieldErrors.confirmPassword
                  }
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
          )}

          {/* Footer Link */}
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

export default ForgotPassword;
