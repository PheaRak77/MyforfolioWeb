const { Pool } = require("pg");
require("dotenv").config();

const isProduction = process.env.NODE_ENV === "production";
const isCloudDb =
  process.env.DATABASE_URL &&
  (process.env.DATABASE_URL.includes("neon.tech") ||
    process.env.DATABASE_URL.includes("supabase.co") ||
    process.env.DATABASE_URL.includes("render.com") ||
    process.env.DATABASE_URL.includes("aivencloud.com") ||
    process.env.DATABASE_URL.includes("sslmode=require"));

const isServerless = Boolean(process.env.VERCEL);

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: isProduction || isCloudDb ? { rejectUnauthorized: false } : false,
  // Keep a small warm pool on serverless hosts without exhausting Neon/Postgres
  // connection limits during traffic bursts.
  max: Number(process.env.DB_POOL_MAX || (isServerless ? 3 : 10)),
  idleTimeoutMillis: isServerless ? 10_000 : 30_000,
  connectionTimeoutMillis: 8_000,
  statement_timeout: 8_000,
  query_timeout: 8_000,
  keepAlive: !isServerless,
  keepAliveInitialDelayMillis: 10_000,
  allowExitOnIdle: !isProduction || isServerless,
});

module.exports = pool;
