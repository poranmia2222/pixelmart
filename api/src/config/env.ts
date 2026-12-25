import dotenv from "dotenv";

dotenv.config({ path: new URL("../../.env", import.meta.url) });

interface EnvConfig {
  PORT: number;
  NODE_ENV: string;
  DATABASE_URL: string;
  BETTER_AUTH_SECRET: string;
  BETTER_AUTH_URL: string;
  WEB_URL: string;
  TRUSTED_ORIGINS: string[];
  STRIPE_SECRET_KEY: string;
  STRIPE_WEBHOOK_SECRET: string;
  STRIPE_SUCCESS_URL: string;
  STRIPE_CANCEL_URL: string;
  STRIPE_CURRENCY: string;
  STRIPE_API_BASE_URL: string;
  STORAGE_ENDPOINT: string;
  STORAGE_REGION: string;
  STORAGE_BUCKET: string;
  STORAGE_ACCESS_KEY_ID: string;
  STORAGE_SECRET_ACCESS_KEY: string;
  STORAGE_FORCE_PATH_STYLE: boolean;
  DOWNLOAD_TOKEN_SECRET: string;
  IMGBB_API_KEY: string;
  AI_API_KEY: string;
  AI_API_BASE_URL: string;
  AI_MODEL: string;
  GEMINI_API_KEY: string;
}

const requiredEnv = (name: string): string => {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
};

const requiredEnvForProduction = (name: string, devFallback: string): string => {
  const value = process.env[name];
  if (value) return value;
  if ((process.env.NODE_ENV || "development") === "production") {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  console.warn(`[env] ${name} is not set. Using development fallback. Set it in .env before production.`);
  return devFallback;
};

const optionalProductionEnv = (name: string): string => {
  const value = process.env[name] || "";
  if ((process.env.NODE_ENV || "development") === "production" && !value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
};

const parseTrustedOrigins = (): string[] => {
  const raw = process.env.TRUSTED_ORIGINS || process.env.WEB_URL || "http://localhost:3000";
  return raw
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
};

export const getGeminiKey = (): string => {
  return (process.env.GEMINI_API_KEY || "").trim();
};

const nodeEnv = process.env.NODE_ENV || "development";
const stripeApiBaseUrl = process.env.STRIPE_API_BASE_URL || "";
if (stripeApiBaseUrl && nodeEnv === "production") {
  throw new Error("STRIPE_API_BASE_URL is only allowed in development/test environments");
}

const env: EnvConfig = {
  PORT: Number(process.env.PORT) || 8080,
  NODE_ENV: nodeEnv,
  DATABASE_URL: requiredEnv("DATABASE_URL"),
  BETTER_AUTH_SECRET: requiredEnvForProduction(
    "BETTER_AUTH_SECRET",
    "pixelmart-dev-secret-change-me-please-32-chars"
  ),
  BETTER_AUTH_URL: requiredEnvForProduction("BETTER_AUTH_URL", "http://localhost:8080"),
  WEB_URL: process.env.WEB_URL || "http://localhost:3000",
  TRUSTED_ORIGINS: parseTrustedOrigins(),
  STRIPE_SECRET_KEY: optionalProductionEnv("STRIPE_SECRET_KEY"),
  STRIPE_WEBHOOK_SECRET: optionalProductionEnv("STRIPE_WEBHOOK_SECRET"),
  STRIPE_SUCCESS_URL:
    process.env.STRIPE_SUCCESS_URL || `${process.env.WEB_URL || "http://localhost:3000"}/checkout/success`,
  STRIPE_CANCEL_URL:
    process.env.STRIPE_CANCEL_URL || `${process.env.WEB_URL || "http://localhost:3000"}/checkout/cancel`,
  STRIPE_CURRENCY: (process.env.STRIPE_CURRENCY || "usd").toLowerCase(),
  STRIPE_API_BASE_URL: stripeApiBaseUrl,
  STORAGE_ENDPOINT: process.env.STORAGE_ENDPOINT || "",
  STORAGE_REGION: process.env.STORAGE_REGION || "",
  STORAGE_BUCKET: process.env.STORAGE_BUCKET || "",
  STORAGE_ACCESS_KEY_ID: process.env.STORAGE_ACCESS_KEY_ID || "",
  STORAGE_SECRET_ACCESS_KEY: process.env.STORAGE_SECRET_ACCESS_KEY || "",
  STORAGE_FORCE_PATH_STYLE: process.env.STORAGE_FORCE_PATH_STYLE === "true",
  DOWNLOAD_TOKEN_SECRET: process.env.DOWNLOAD_TOKEN_SECRET || "",
  IMGBB_API_KEY: process.env.IMGBB_API_KEY || "",
  AI_API_KEY: process.env.AI_API_KEY || "",
  AI_API_BASE_URL: process.env.AI_API_BASE_URL || "https://api.openai.com/v1",
  AI_MODEL: process.env.AI_MODEL || "gpt-4o-mini",
  GEMINI_API_KEY: getGeminiKey(),
};

export default env;
