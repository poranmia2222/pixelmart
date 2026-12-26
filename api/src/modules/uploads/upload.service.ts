import crypto from "node:crypto";
import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";

import env from "../../config/env.js";
import { AppError, badRequest, serviceUnavailable, upstream } from "../../lib/errors/AppError.js";
import { isPrivateStorageConfigured } from "../../lib/storage.js";

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const MAX_PRODUCT_FILE_BYTES = 25 * 1024 * 1024;

const ALLOWED_IMAGE_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/jpg",
  "image/webp",
  "image/gif",
]);

const ALLOWED_FILE_TYPES = new Set([
  "application/pdf",
  "application/zip",
  "application/x-zip-compressed",
  "application/octet-stream",
  "application/json",
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/svg+xml",
  "text/plain",
  "text/csv",
  "text/markdown",
  "audio/mpeg",
  "video/mp4",
]);

type UploadTokenPayload = {
  sellerId: string;
  fileStorageKey: string;
  fileName: string;
  fileType: string;
  fileSize: number;
  exp: number;
};

const uploadSecret = (): string => env.DOWNLOAD_TOKEN_SECRET || env.BETTER_AUTH_SECRET;

const safeFileName = (name: string): string =>
  name
    .split(/[\\/]/)
    .pop()
    ?.replace(/[^a-zA-Z0-9._-]/g, "_")
    .slice(0, 100) || "asset";

const isDirectImageUrl = (value: string): boolean => {
  try {
    const parsed = new URL(value);
    if (!/^https?:$/.test(parsed.protocol)) return false;
    // ibb.co hosts the HTML viewer page; direct images live on i.ibb.co.
    return !/^(www\.)?ibb\.co$/i.test(parsed.hostname);
  } catch {
    return false;
  }
};

const uploadImageToImgBB = async (
  buffer: Buffer,
  fileName: string,
  mimeType: string
): Promise<{ url: string }> => {
  if (!env.IMGBB_API_KEY) {
    throw serviceUnavailable(
      "ImgBB image hosting is not configured",
      "IMGBB_NOT_CONFIGURED"
    );
  }
  if (!ALLOWED_IMAGE_TYPES.has(mimeType.toLowerCase())) {
    throw badRequest("Only PNG, JPG, WebP and GIF images are supported");
  }
  if (!buffer.length || buffer.length > MAX_IMAGE_BYTES) {
    throw badRequest(`Image must be between 1 byte and ${MAX_IMAGE_BYTES / (1024 * 1024)} MB`);
  }

  const form = new FormData();
  form.append("image", new Blob([new Uint8Array(buffer)], { type: mimeType }), safeFileName(fileName));

  try {
    const response = await fetch(`https://api.imgbb.com/1/upload?key=${encodeURIComponent(env.IMGBB_API_KEY)}`, {
      method: "POST",
      body: form,
      signal: AbortSignal.timeout(15000),
    });
    if (!response.ok) {
      throw upstream("ImgBB rejected the image upload");
    }
    const payload = (await response.json()) as {
      success?: boolean;
      data?: { url?: string; display_url?: string };
      error?: { message?: string };
    };
    // `url` is the direct full-size image; `display_url` can be a smaller variant.
    // Never return `url_viewer`, which is an HTML page rather than an image.
    const url = payload.data?.url || payload.data?.display_url;
    const directUrl = typeof url === "string" ? url.replace("\\/", "/") : "";
    if (!payload.success || !isDirectImageUrl(directUrl)) {
      throw upstream(payload.error?.message || "ImgBB did not return a public image URL");
    }
    return { url: directUrl };
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw upstream("Could not upload image to ImgBB");
  }
};

const createUploadToken = (payload: Omit<UploadTokenPayload, "exp">): string => {
  const full: UploadTokenPayload = {
    ...payload,
    exp: Date.now() + 60 * 60 * 1000, // 1 hour to finish product submission
  };
  const encoded = Buffer.from(JSON.stringify(full)).toString("base64url");
  const signature = crypto
    .createHmac("sha256", uploadSecret())
    .update(encoded)
    .digest("base64url");
  return `upload:${encoded}.${signature}`;
};

const verifyUploadToken = (token: string, sellerId: string): UploadTokenPayload | null => {
  const [encoded, signature] = token.slice("upload:".length).split(".");
  if (!encoded || !signature) return null;

  const expected = crypto
    .createHmac("sha256", uploadSecret())
    .update(encoded)
    .digest("base64url");
  const provided = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expected);
  if (provided.length !== expectedBuffer.length || !crypto.timingSafeEqual(provided, expectedBuffer)) {
    return null;
  }

  try {
    const payload = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as UploadTokenPayload;
    if (payload.sellerId !== sellerId || payload.exp < Date.now()) return null;
    if (!payload.fileStorageKey || !payload.fileType || !Number.isInteger(payload.fileSize)) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
};

export const resolveUploadReference = (
  reference: string,
  sellerId: string
): { fileStorageKey: string; fileType?: string; fileSize?: number; fileName?: string } => {
  if (!reference.startsWith("upload:")) {
    return { fileStorageKey: reference };
  }
  const payload = verifyUploadToken(reference, sellerId);
  if (!payload) {
    throw badRequest("Invalid or expired file upload reference; please re-upload the file");
  }
  return {
    fileStorageKey: payload.fileStorageKey,
    fileType: payload.fileType,
    fileSize: payload.fileSize,
    fileName: payload.fileName,
  };
};

const uploadPrivateProductFile = async (
  sellerId: string,
  buffer: Buffer,
  fileName: string,
  contentType: string
) => {
  if (!isPrivateStorageConfigured()) {
    throw serviceUnavailable(
      "Private file storage is not configured",
      "STORAGE_NOT_CONFIGURED"
    );
  }

  const normalizedType = contentType.split(";")[0]?.trim().toLowerCase() || "application/octet-stream";
  if (!ALLOWED_FILE_TYPES.has(normalizedType)) {
    throw badRequest(`Unsupported file type: ${normalizedType}`);
  }
  if (!buffer.length || buffer.length > MAX_PRODUCT_FILE_BYTES) {
    throw badRequest(`File must be between 1 byte and ${MAX_PRODUCT_FILE_BYTES / (1024 * 1024)} MB`);
  }

  const storageKey = `products/${sellerId}/${crypto.randomUUID()}-${safeFileName(fileName)}`;
  const region = env.STORAGE_REGION.startsWith("s3.")
    ? env.STORAGE_REGION.slice(3)
    : env.STORAGE_REGION;
  const client = new S3Client({
    endpoint: env.STORAGE_ENDPOINT,
    region,
    forcePathStyle: env.STORAGE_FORCE_PATH_STYLE,
    credentials: {
      accessKeyId: env.STORAGE_ACCESS_KEY_ID,
      secretAccessKey: env.STORAGE_SECRET_ACCESS_KEY,
    },
  });

  try {
    await client.send(
      new PutObjectCommand({
        Bucket: env.STORAGE_BUCKET,
        Key: storageKey,
        Body: new Uint8Array(buffer),
        ContentType: normalizedType,
        CacheControl: "private, no-store",
      })
    );
  } catch {
    throw upstream("Could not upload the digital product file");
  }

  const fileAssetId = createUploadToken({
    sellerId,
    fileStorageKey: storageKey,
    fileName: safeFileName(fileName).slice(0, 60),
    fileType: normalizedType,
    fileSize: buffer.length,
  });

  return {
    fileAssetId,
    fileName: safeFileName(fileName),
    fileType: normalizedType,
    fileSize: buffer.length,
  };
};

export const uploadService = {
  uploadImageToImgBB,
  uploadPrivateProductFile,
  resolveUploadReference,
};
