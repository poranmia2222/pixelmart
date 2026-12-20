import dotenv from "dotenv";

dotenv.config();

interface EnvConfig {
    PORT: number;
    NODE_ENV: string;
    DATABASE_URL: string;
}

const requiredEnv = (name: string): string => {
    const value = process.env[name];
    if (!value) {
        throw new Error(`Missing required environment variable: ${name}`);
    }
    return value;
};

const env: EnvConfig = {
    PORT: Number(process.env.PORT) || 5000,
    NODE_ENV: process.env.NODE_ENV || "development",
    DATABASE_URL: requiredEnv("DATABASE_URL"),
};

export default env;