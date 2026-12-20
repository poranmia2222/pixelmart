import dotenv from "dotenv";

dotenv.config();

interface EnvConfig {
    PORT: number;
    NODE_ENV: string;
    DATABASE_URL: string;
    BETTER_AUTH_SECRET: string;
    BETTER_AUTH_URL: string;
    WEB_URL: string;
    TRUSTED_ORIGINS: string[];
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

const parseTrustedOrigins = (): string[] => {
    const raw = process.env.TRUSTED_ORIGINS || process.env.WEB_URL || "http://localhost:3000";
    return raw
        .split(",")
        .map((origin) => origin.trim())
        .filter(Boolean);
};

const env: EnvConfig = {
    PORT: Number(process.env.PORT) || 5000,
    NODE_ENV: process.env.NODE_ENV || "development",
    DATABASE_URL: requiredEnv("DATABASE_URL"),
    BETTER_AUTH_SECRET: requiredEnvForProduction(
        "BETTER_AUTH_SECRET",
        "pixelmart-dev-secret-change-me-please-32-chars"
    ),
    BETTER_AUTH_URL: requiredEnvForProduction("BETTER_AUTH_URL", "http://localhost:5000"),
    WEB_URL: process.env.WEB_URL || "http://localhost:3000",
    TRUSTED_ORIGINS: parseTrustedOrigins(),
};

export default env;