require("dotenv").config();

const express = require("express");
const cors = require("cors");
const path = require("path");
const helmet = require("helmet");
const morgan = require("morgan");
const compression = require("compression");
const rateLimit = require("express-rate-limit");
const passport = require("passport");

const pool = require("./src/config/db");
const configurePassport = require("./src/config/passport");

const authRoutes = require("./src/routes/auth.routes");
const userRoutes = require("./src/routes/user.routes");
const projectRoutes = require("./src/routes/project.routes");
const certificateRoutes = require("./src/routes/certificate.routes");
const skillRoutes = require("./src/routes/skill.routes");
const uploadRoutes = require("./src/routes/upload.routes");
const imageRoutes = require("./src/routes/image.routes");
const contactRoutes = require("./src/routes/contact.routes");

const { notFound, errorHandler } = require("./src/middleware/error.middleware");
const { ensureDatabaseSchema } = require("./src/config/migrate");
const {
  cacheMiddleware,
  clearPublicCache,
  setPublicCacheEntry,
} = require("./src/middleware/cache.middleware");
const {
  getPublicPortfolio,
  buildPublicPortfolioPayload,
} = require("./src/controllers/portfolio.controller");


const app = express();

// Trust reverse proxy on cloud deployments (Render, Vercel, Heroku)
app.set("trust proxy", 1);

// Security Headers — hardened with strict CSP and XSS protections
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
    crossOriginEmbedderPolicy: false,
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "'unsafe-inline'"],
        styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
        fontSrc: ["'self'", "https://fonts.gstatic.com"],
        imgSrc: ["'self'", "data:", "blob:", "https:", "http:"],
        connectSrc: ["'self'", process.env.CLIENT_URL || "http://localhost:5173", "https://ypheareak.site", "https://www.ypheareak.site"],
        frameSrc: ["'none'"],
        objectSrc: ["'none'"],
        upgradeInsecureRequests: process.env.NODE_ENV === "production" ? [] : null,
      },
    },
    hsts: {
      maxAge: 63072000,
      includeSubDomains: true,
      preload: true,
    },
    noSniff: true,
    xssFilter: true,
    referrerPolicy: { policy: "strict-origin-when-cross-origin" },
    permittedCrossDomainPolicies: false,
  }),
);

const isVercel = Boolean(process.env.VERCEL);

// Hide server fingerprint
app.disable("x-powered-by");

// Vercel Edge handles Brotli/Gzip compression natively at the edge; only run
// Node-level compression on self-hosted/local servers to save serverless CPU.
if (!isVercel) {
  app.use(compression());
}

// CORS configuration — strict whitelist, only allow known production/dev origins
const CANONICAL_WEB_ORIGINS = new Set([
  "https://ypheareak.site",
  "https://www.ypheareak.site",
]);

const allowedOrigins = [
  process.env.CLIENT_URL,
  "https://myportfolio-web-xi.vercel.app",
  "https://ypheareak.site",
  "https://www.ypheareak.site",
  ...(process.env.NODE_ENV !== "production"
    ? ["http://localhost:5173", "http://127.0.0.1:5173"]
    : []),
].filter(Boolean);

const isAllowedOrigin = (origin) => {
  if (!origin) return true;
  if (CANONICAL_WEB_ORIGINS.has(origin)) return true;
  if (allowedOrigins.includes(origin)) return true;
  if (/^https:\/\/([a-z0-9-]+\.)*ypheareak\.site$/i.test(origin)) return true;
  // Allow only this owner's Vercel preview deployments (never arbitrary *.vercel.app sites)
  if (/^https:\/\/myportfolio-[a-z0-9-]+-phearak77s-projects\.vercel\.app$/i.test(origin)) {
    return true;
  }
  return false;
};

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow no-origin requests (mobile apps, health checks) and whitelisted origins
      if (isAllowedOrigin(origin)) {
        callback(null, true);
      } else {
        callback(new Error(`CORS policy: origin '${origin}' not allowed`));
      }
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  }),
);

// Body Parser with tight payload limit for security (multipart image uploads use Multer)
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));

// Never cache auth or private admin responses in shared proxies/browsers
const noStorePrivate = (req, res, next) => {
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, private");
  res.setHeader("Pragma", "no-cache");
  next();
};

// Rate Limiter for Auth endpoints — strict brute-force protection
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 20, // Max 20 attempts per 15 min per IP
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true, // Only count failed attempts
  message: {
    success: false,
    message: "Too many authentication attempts. Please wait 15 minutes and try again.",
  },
});

// Contact form rate limiter — generous for testing while preventing bot floods
const contactLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 30, // Max 30 messages per 15 min per IP
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many messages sent. Please wait a few minutes before sending again.",
  },
});

// General API rate limiter
const apiLimiter = rateLimit({
  windowMs: 5 * 60 * 1000,
  max: 500,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many requests. Please slow down.",
  },
});

if (process.env.NODE_ENV !== "production") {
  app.use(morgan("dev"));
}

// Static uploads directory with caching headers and cross-origin access for Vercel proxy
app.use(
  "/uploads",
  (req, res, next) => {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
    res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
    next();
  },
  express.static(path.join(__dirname, "uploads"), {
    maxAge: "30d",
    etag: true,
    immutable: true,
  }),
);

configurePassport();
app.use(passport.initialize());

// On traditional long-lived hosts (local dev / VPS), auto-migrate DB schema on
// startup and pre-warm RAM cache. On Vercel serverless, skip startup DDL to keep
// cold starts fast (schema is already migrated; upload controller ensures tables).
if (!isVercel) {
  ensureDatabaseSchema()
    .then(() => buildPublicPortfolioPayload())
    .then((payload) => {
      setPublicCacheEntry("/api/portfolio", payload, 300);
      console.log("⚡ Public portfolio cache pre-warmed");
    })
    .catch((err) => console.warn("Startup / cache-warm notice:", err.message));
}

// Expose clearPublicCache (with background re-warm on long-lived hosts)
app.locals.clearPublicCache = () => {
  clearPublicCache();
  if (!isVercel) {
    buildPublicPortfolioPayload()
      .then((payload) => setPublicCacheEntry("/api/portfolio", payload, 300))
      .catch(() => {});
  }
};

// Health check route
app.get("/api/health", async (req, res) => {
  try {
    await pool.query("SELECT 1");
    res.json({
      success: true,
      status: "ok",
      database: "connected",
      uptime: process.uptime(),
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      status: "error",
      database: "disconnected",
      message:
        process.env.NODE_ENV === "production"
          ? "Database service currently unavailable"
          : error.message,
    });
  }
});

// Homepage payload: single CTE query + 120s RAM cache + 15s CDN fresh + 24h CDN stale-while-revalidate
app.get("/api/portfolio", apiLimiter, cacheMiddleware(120, 15, 86400), getPublicPortfolio);

// Mount Routes — public GET routes get 60-second in-memory cache for speed
app.use("/api/auth", noStorePrivate, authLimiter, authRoutes);
app.use("/api/users", apiLimiter, cacheMiddleware(90), userRoutes);
app.use("/api/projects", apiLimiter, cacheMiddleware(60), projectRoutes);
app.use("/api/certificates", apiLimiter, cacheMiddleware(60), certificateRoutes);
app.use("/api/skills", apiLimiter, cacheMiddleware(60), skillRoutes);
app.use("/api/uploads", noStorePrivate, apiLimiter, uploadRoutes);
app.use("/api/images", apiLimiter, imageRoutes);
app.use("/api/contact", noStorePrivate, contactLimiter, contactRoutes);

// Error Handling
app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

if (!isVercel) {
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`🚀 Secure portfolio server running on port ${PORT}`);
  });
}

module.exports = app;
