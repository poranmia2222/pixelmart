import type { Request, Response } from "express";

import { recommendationService } from "./recommendation.service.js";

const getRecommendations = async (req: Request, res: Response) => {
  const validated = req.validatedQuery ?? {};
  const result = await recommendationService.getRecommendations({
    productId: validated.productId,
    category: validated.category,
    limit: Number(validated.limit ?? 8),
  });

  res.status(200).json({
    success: true,
    data: result.items,
    source: result.source,
  });
};

const getProductRecommendations = async (req: Request, res: Response) => {
  const result = await recommendationService.getProductRecommendations(
    req.params.id as string,
    Number(req.validatedQuery?.limit ?? 8)
  );

  res.status(200).json({
    success: true,
    data: result.items,
    source: result.source,
  });
};

export const RecommendationsController = {
  getRecommendations,
  getProductRecommendations,
};
