const router = require("express").Router();
const passport = require("passport");
const rateLimit = require("express-rate-limit");

const {
  register,
  login,
  getMe,
  forgotPassword,
  verifyResetOtp,
  resetPassword,
  googleCallback,
} = require("../controllers/auth.controller");

const { requireAuth } = require("../middleware/auth.middleware");

const CANONICAL_CLIENT_URL = "https://www.ypheareak.site";

// Strict limiter for OTP & password reset routes (counts ALL attempts to protect Brevo quota & stop OTP guessing)
const otpLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 6,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many password reset attempts. Please wait 15 minutes and try again.",
  },
});

router.post("/register", register);
router.post("/login", login);
router.get("/me", requireAuth, getMe);
router.post("/forgot-password", otpLimiter, forgotPassword);
router.post("/verify-otp", otpLimiter, verifyResetOtp);
router.post("/reset-password", otpLimiter, resetPassword);

router.get("/google", (req, res, next) => {
  passport.authenticate("google", {
    scope: ["profile", "email"],
    session: false,
    // Google returns this value unchanged to the callback. Always use the
    // official URL rather than the Vercel deployment that served this route.
    state: CANONICAL_CLIENT_URL,
  })(req, res, next);
});

router.get(
  "/google/callback",
  passport.authenticate("google", {
    session: false,
    failureRedirect: "https://www.ypheareak.site/login?error=google_failed",
  }),
  googleCallback,
);

module.exports = router;
