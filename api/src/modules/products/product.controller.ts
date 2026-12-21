import type { Request, Response } from "express";

import { productService } from "./product.service.js";
import type {
  CreateProductInput,
  ListProductsInput,
  RejectProductInput,
  UpdateProductInput,
} from "./product.validation.js";

const listOptions = (req: Request): ListProductsInput => {
  const validated = (req.validatedQuery ?? {}) as Partial<ListProductsInput>;
  return {
    page: validated.page ?? 1,
    limit: validated.limit ?? 20,
    q: validated.q ?? validated.name,
    category: validated.category,
    minPrice: validated.minPrice,
    maxPrice: validated.maxPrice,
    tags: validated.tags,
    sort: validated.sort ?? "newest",
    status: validated.status,
  };
};

const viewerFrom = (req: Request) =>
  req.authUser
    ? { userId: req.authUser.id, role: req.authUser.role }
    : undefined;

const listPublicProducts = async (req: Request, res: Response) => {
  const result = await productService.listPublicProducts(listOptions(req));
  res.status(200).json({ success: true, data: result.items, meta: result.meta });
};

const listSellerProducts = async (req: Request, res: Response) => {
  const result = await productService.listSellerProducts(
    req.authUser!.id,
    listOptions(req)
  );
  res.status(200).json({ success: true, data: result.items, meta: result.meta });
};

const listAdminProducts = async (req: Request, res: Response) => {
  const result = await productService.listAdminProducts(listOptions(req));
  res.status(200).json({ success: true, data: result.items, meta: result.meta });
};

const listPendingProducts = async (req: Request, res: Response) => {
  const result = await productService.listAdminProducts({
    ...listOptions(req),
    status: "pending",
  });
  res.status(200).json({ success: true, data: result.items, meta: result.meta });
};

const getProductBySlug = async (req: Request, res: Response) => {
  const { slug } = req.params as { slug: string };
  const product = await productService.getProductBySlug(slug);
  res.status(200).json({ success: true, data: product });
};

const getProductById = async (req: Request, res: Response) => {
  const { id } = req.params as { id: string };
  const product = await productService.getProductById(id, viewerFrom(req));
  res.status(200).json({ success: true, data: product });
};

const getAdminProductById = async (req: Request, res: Response) => {
  const { id } = req.params as { id: string };
  const product = await productService.getProductById(id, {
    userId: req.authUser!.id,
    role: "admin",
  });
  res.status(200).json({ success: true, data: product });
};

const createProduct = async (req: Request, res: Response) => {
  const product = await productService.createProduct(
    req.authUser!.id,
    req.authUser!.role,
    req.body as CreateProductInput
  );
  res.status(201).json({
    success: true,
    message: "Product submitted for review",
    data: product,
  });
};

const updateProduct = async (req: Request, res: Response) => {
  const { id } = req.params as { id: string };
  const product = await productService.updateProduct(
    req.authUser!.id,
    id,
    req.body as UpdateProductInput
  );
  res.status(200).json({
    success: true,
    message: "Product updated successfully",
    data: product,
  });
};

const submitProduct = async (req: Request, res: Response) => {
  const { id } = req.params as { id: string };
  const product = await productService.submitProduct(req.authUser!.id, id);
  res.status(200).json({
    success: true,
    message: "Product submitted for admin review",
    data: product,
  });
};

const archiveOwnProduct = async (req: Request, res: Response) => {
  const { id } = req.params as { id: string };
  const product = await productService.archiveOwnProduct(req.authUser!.id, id);
  res.status(200).json({
    success: true,
    message: "Product archived successfully",
    data: product,
  });
};

const approveProduct = async (req: Request, res: Response) => {
  const { id } = req.params as { id: string };
  const product = await productService.approveProduct(id);
  res.status(200).json({
    success: true,
    message: "Product approved successfully",
    data: product,
  });
};

const rejectProduct = async (req: Request, res: Response) => {
  const { id } = req.params as { id: string };
  const product = await productService.rejectProduct(
    id,
    req.body as RejectProductInput
  );
  res.status(200).json({
    success: true,
    message: "Product rejected successfully",
    data: product,
  });
};

const adminArchiveProduct = async (req: Request, res: Response) => {
  const { id } = req.params as { id: string };
  const product = await productService.adminArchiveProduct(id);
  res.status(200).json({
    success: true,
    message: "Product archived successfully",
    data: product,
  });
};

export const ProductsController = {
  listPublicProducts,
  listSellerProducts,
  listAdminProducts,
  listPendingProducts,
  getProductBySlug,
  getProductById,
  getAdminProductById,
  createProduct,
  updateProduct,
  submitProduct,
  archiveOwnProduct,
  approveProduct,
  rejectProduct,
  adminArchiveProduct,
};
