import path from "node:path";

export const config = {
  host: process.env.API_HOST || "127.0.0.1",
  port: Number(process.env.API_PORT || 4000),
  database: path.resolve(process.env.DATABASE_PATH || "data/portfolio.sqlite"),
  secureCookie: process.env.COOKIE_SECURE === "true",
  origins: (process.env.FRONTEND_ORIGINS || "http://127.0.0.1:3000,http://localhost:3000")
    .split(",").map((origin) => origin.trim()).filter(Boolean),
  sessionMs: 8 * 60 * 60 * 1000,
  maxFileBytes: 20 * 1024 * 1024,
};
