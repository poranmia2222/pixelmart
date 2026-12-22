import { createAuthClient } from "better-auth/react";

const configuredApiBaseUrl = process.env.NEXT_PUBLIC_API_URL?.trim();
const apiBaseUrl =
  configuredApiBaseUrl ||
  (process.env.NODE_ENV === "production"
    ? ""
    : "http://localhost:8080");

if (process.env.NODE_ENV === "production" && !apiBaseUrl) {
  throw new Error("NEXT_PUBLIC_API_URL is required in production.");
}

export const authClient = createAuthClient({
  baseURL: apiBaseUrl,
  fetchOptions: {
    credentials: "include",
  },
});

export const { signIn, signUp, signOut, useSession } = authClient;
