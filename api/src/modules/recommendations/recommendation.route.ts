import { Router } from "express";

import validateRequest from "../../middlewares/validateRequest.js";
import { RecommendationsController } from "./recommendation.controller.js";
import {
  productRecommendationsParamSchema,
  recommendationsQuerySchema,
} from "./recommendation.validation.js";

const router = Router();

router.get(
  "/",
  validateRequest(recommendationsQuerySchema),
  RecommendationsController.getRecommendations
);

export const RecommendationsRoutes = router;

const productRouter = Router();

productRouter.get(
  "/:id/recommendations",
  validateRequest(productRecommendationsParamSchema),
  RecommendationsController.getProductRecommendations
);

export const ProductRecommendationsRoutes = productRouter;
