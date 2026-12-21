import env from "../config/env.js";
import { serviceUnavailable } from "./errors/AppError.js";

export const isPrivateStorageConfigured = (): boolean =>
  Boolean(
    env.STORAGE_ENDPOINT &&
      env.STORAGE_REGION &&
      env.STORAGE_BUCKET &&
      env.STORAGE_ACCESS_KEY_ID &&
      env.STORAGE_SECRET_ACCESS_KEY
  );

/**
 * Placeholder boundary for private object storage.
 *
 * No S3-compatible driver exists in the project yet. Product `fileStorageKey`
 * values are identifiers only and must never be returned to clients as if they
 * were downloadable URLs.
 */
export const getPrivateDownloadUrl = async (
  _storageKey: string,
  _expiresAt: Date
): Promise<{ url: string; expiresAt: Date }> => {
  if (!isPrivateStorageConfigured()) {
    throw serviceUnavailable(
      "Private file storage is not configured",
      "STORAGE_NOT_CONFIGURED"
    );
  }

  throw serviceUnavailable(
    "Private file storage driver is not implemented",
    "STORAGE_NOT_CONFIGURED"
  );
};
