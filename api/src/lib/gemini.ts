import { GoogleGenAI } from "@google/genai";
import env from "../config/env.js";

const DEFAULT_MODEL = process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite";
const REQUEST_TIMEOUT_MS = 20_000;

let client: GoogleGenAI | null = null;

const getClient = (): GoogleGenAI => {
  const apiKey = env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured");
  }
  if (!client) {
    client = new GoogleGenAI({ apiKey });
  }
  return client;
};

const withTimeout = async <T>(promise: Promise<T>, ms: number): Promise<T> => {
  let timer: NodeJS.Timeout | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error("Gemini request timed out")), ms);
  });
  try {
    return await Promise.race([promise, timeout]);
  } finally {
    if (timer) clearTimeout(timer);
  }
};

export interface GeminiChatMessage {
  role: "user" | "model";
  content: string;
}

export interface GenerateSupportReplyInput {
  systemInstruction: string;
  history: GeminiChatMessage[];
  message: string;
}

export const generateSupportReply = async (
  input: GenerateSupportReplyInput
): Promise<string> => {
  const ai = getClient();

  const contents = [
    ...input.history.map((m) => ({
      role: m.role,
      parts: [{ text: m.content }],
    })),
    {
      role: "user" as const,
      parts: [{ text: input.message }],
    },
  ];

  const response = await withTimeout(
    ai.models.generateContent({
      model: DEFAULT_MODEL,
      contents,
      config: {
        systemInstruction: input.systemInstruction,
        temperature: 0.4,
        maxOutputTokens: 700,
      },
    }),
    REQUEST_TIMEOUT_MS
  );

  const rawText = typeof (response as { text?: unknown }).text === "function"
    ? (response as unknown as { text: () => string }).text()
    : (response as { text?: string }).text;
  const text = typeof rawText === "string" ? rawText.trim() : "";
  if (!text) {
    throw new Error("Gemini returned an empty response");
  }
  return text;
};
