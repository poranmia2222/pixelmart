import type { Request, Response } from "express";
import { categoryService } from "./category.service.js";

const listCategories = async (req: Request, res: Response) => {
  const validated = req.validatedQuery ?? {};
  const page = Number(validated.page ?? req.query.page ?? 1);
  const limit = Number(validated.limit ?? req.query.limit ?? 20);
  const name = validated.name ?? (typeof req.query.name === "string" ? req.query.name : undefined);

  const result = await categoryService.listCategories({ page, limit, name });

  res.status(200).json({
    success: true,
    data: result.items,
    meta: result.meta,
  });
};

const getCategoryById = async (req: Request, res: Response) => {
  const { id } = req.params as { id: string };
  const category = await categoryService.getActiveCategoryById(id);

  res.status(200).json({
    success: true,
    data: category,
  });
};

const createCategory = async (req: Request, res: Response) => {
  const category = await categoryService.createCategory(req.body);

  res.status(201).json({
    success: true,
    message: "Category created successfully",
    data: category,
  });
};

const updateCategory = async (req: Request, res: Response) => {
  const { id } = req.params as { id: string };
  const category = await categoryService.updateCategory(id, req.body);

  res.status(200).json({
    success: true,
    message: "Category updated successfully",
    data: category,
  });
};

const deactivateCategory = async (req: Request, res: Response) => {
  const { id } = req.params as { id: string };
  const category = await categoryService.deactivateCategory(id);

  res.status(200).json({
    success: true,
    message: "Category deactivated successfully",
    data: category,
  });
};

export const CategoriesController = {
  listCategories,
  getCategoryById,
  createCategory,
  updateCategory,
  deactivateCategory,
};
