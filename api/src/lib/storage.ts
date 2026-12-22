import { GetObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

import env from "../config/env.js";
import { serviceUnavailable, upstream } from "./errors/AppError.js";

export const isPrivateStorageConfigured = (): boolean =>
  Boolean(
    env.STORAGE_ENDPOINT &&
      env.STORAGE_REGION &&
      env.STORAGE_BUCKET &&
      env.STORAGE_ACCESS_KEY_ID &&
      env.STORAGE_SECRET_ACCESS_KEY
  );

let client: S3Client | null = null;

const getClient = (): S3Client => {
  if (!isPrivateStorageConfigured()) {
    throw serviceUnavailable(
      "Private file storage is not configured",
      "STORAGE_NOT_CONFIGURED"
    );
  }

  if (!client) {
    const region = env.STORAGE_REGION.startsWith("s3.")
      ? env.STORAGE_REGION.slice(3)
      : env.STORAGE_REGION;
    client = new S3Client({
      endpoint: env.STORAGE_ENDPOINT,
      region,
      forcePathStyle: env.STORAGE_FORCE_PATH_STYLE,
      credentials: {
        accessKeyId: env.STORAGE_ACCESS_KEY_ID,
        secretAccessKey: env.STORAGE_SECRET_ACCESS_KEY,
      },
    });
  }
  return client;
};

export const getPrivateDownloadUrl = async (
  storageKey: string,
  expiresAt: Date
): Promise<{ url: string; expiresAt: Date }> => {
  const key = storageKey.trim().replace(/^\/+/, "");
  if (!key) throw upstream("Private file storage key is invalid");

  const seconds = Math.max(1, Math.floor((expiresAt.getTime() - Date.now()) / 1000));
  try {
    const url = await getSignedUrl(
      getClient(),
      new GetObjectCommand({
        Bucket: env.STORAGE_BUCKET,
        Key: key,
        ResponseCacheControl: "private, no-store",
      }),
      { expiresIn: seconds }
    );
    return { url, expiresAt };
  } catch (error) {
    if (
      error &&
      typeof error === "object" &&
      "code" in error &&
      error.code === "STORAGE_NOT_CONFIGURED"
    ) {
      throw error;
    }
    throw upstream("Could not create a private file download URL");
  }
};
