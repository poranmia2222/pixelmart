import express, { Router } from "express";

import requireAuth from "../../middlewares/requireAuth.js";
import requireNotBlocked from "../../middlewares/requireNotBlocked.js";
import requireRole from "../../middlewares/requireRole.js";
import { MAX_IMAGE_BYTES, MAX_PRODUCT_FILE_BYTES } from "./upload.service.js";
import { UploadsController } from "./upload.controller.js";

const router = Router();

router.post(
  "/images",
  requireAuth,
  requireNotBlocked,
  express.raw({ type: "*/*", limit: MAX_IMAGE_BYTES }),
  UploadsController.uploadImage
);

router.post(
  "/product-file",
  requireAuth,
  requireNotBlocked,
  requireRole("seller"),
  express.raw({ type: "*/*", limit: MAX_PRODUCT_FILE_BYTES }),
  UploadsController.uploadProductFile
);

export const UploadRoutes = router;
