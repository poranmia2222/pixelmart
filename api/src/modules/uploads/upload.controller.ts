import type { Request, Response } from "express";

import { badRequest } from "../../lib/errors/AppError.js";
import { uploadService } from "./upload.service.js";

const readUploadBody = (req: Request): Buffer => {
  const body = req.body;
  if (Buffer.isBuffer(body) && body.length) return body;
  throw badRequest("Expected a raw binary upload body");
};

const getHeader = (req: Request, name: string): string => {
  const value = typeof req.headers[name] === "string" ? (req.headers[name] as string).trim() : "";
  if (name === "x-file-name" && value) {
    try {
      return decodeURIComponent(value);
    } catch {
      return value;
    }
  }
  return value;
};

const uploadImage = async (req: Request, res: Response) => {
  const buffer = readUploadBody(req);
  const mimeType = getHeader(req, "x-file-type") || req.headers["content-type"] || "image/png";
  const fileName = getHeader(req, "x-file-name") || "preview.png";
  const result = await uploadService.uploadImageToImgBB(buffer, fileName, mimeType);

  res.status(201).json({
    success: true,
    message: "Image uploaded",
    data: result,
  });
};

const uploadProductFile = async (req: Request, res: Response) => {
  const buffer = readUploadBody(req);
  const mimeType =
    getHeader(req, "x-file-type") || req.headers["content-type"] || "application/octet-stream";
  const fileName = getHeader(req, "x-file-name") || "digital-asset.bin";
  const result = await uploadService.uploadPrivateProductFile(
    req.authUser!.id,
    buffer,
    fileName,
    mimeType
  );

  res.status(201).json({
    success: true,
    message: "Digital file uploaded",
    data: result,
  });
};

export const UploadsController = {
  uploadImage,
  uploadProductFile,
};
