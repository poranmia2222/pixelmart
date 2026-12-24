import mongoose from "mongoose";

import { badRequest, conflict, forbidden, notFound } from "../../lib/errors/AppError.js";
import { generateSlug } from "../../lib/slug.js";
import { resolveUploadReference } from "../uploads/upload.service.js";
import { Category } from "../categories/category.model.js";
import type { ProductStatus } from "./product.interface.js";
import { Product } from "./product.model.js";
import type {
  CreateProductInput,
  ListProductsInput,
  RejectProductInput,
  UpdateProductInput,
} from "./product.validation.js";

type Viewer = { userId: string; role: string };

const escapeRegex = (value: string): string =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const stripStorageKey = (product: unknown) => {
  const plain =
    typeof product === "object" &&
    product !== null &&
    "toObject" in product &&
    typeof (product as { toObject: unknown }).toObject === "function"
      ? (product as { toObject: () => Record<string, unknown> }).toObject()
      : { ...(product as Record<string, unknown>) };
  delete plain.fileStorageKey;
  return plain;
};

const isDuplicateKeyError = (
  error: unknown
): error is { code: number; keyValue?: Record<string, unknown> } =>
  typeof error === "object" &&
  error !== null &&
  "code" in error &&
  (error as { code?: unknown }).code === 11000;

const assertActiveCategory = async (categoryId: string) => {
  const category = await Category.findOne({
    _id: categoryId,
    isActive: true,
  })
    .select("_id")
    .lean();

  if (!category) {
    throw notFound("Category not found or inactive");
  }
};

const assertUniqueSlug = async (slug: string, excludeId?: string) => {
  const existing = await Product.findOne({
    slug,
    ...(excludeId ? { _id: { $ne: excludeId } } : {}),
  })
    .select("_id")
    .lean();

  if (existing) {
    throw conflict("Product name is already taken", "DUPLICATE_SLUG");
  }
};

const assertDiscountIsValid = (price: number, discountPrice?: number) => {
  if (discountPrice !== undefined && discountPrice >= price) {
    throw badRequest("Discount price must be lower than price", [
      { path: "discountPrice", message: "Discount price must be lower than price" },
    ]);
  }
};

const FORMAT_TERMS: Record<string, string[]> = {
  figma: ["figma"],
  "react / next": ["react", "next.js", "javascript"],
  "html / css": ["html", "css", "tailwind"],
  "svg / png": ["svg", "png", "vector", "illustration"],
  "pdf / epub": ["pdf", "epub", "deck", "presentation", "pitch"],
};

const buildFormatCondition = (format: string): Record<string, unknown> | null => {
  const requested = format
    .split(",")
    .map((value) => value.trim().toLowerCase())
    .filter(Boolean);
  if (!requested.length) return null;

  const conditions = requested
    .map((name) => FORMAT_TERMS[name])
    .filter((terms): terms is string[] => Boolean(terms))
    .flat()
    .map((term) => {
      const pattern = escapeRegex(term);
      return {
        $or: [
          { tags: { $regex: pattern, $options: "i" } },
          { fileType: { $regex: pattern, $options: "i" } },
        ],
      };
    });

  if (!conditions.length) return null;
  return { $or: conditions };
};

const buildListFilter = async (
  options: ListProductsInput,
  forcedStatus?: ProductStatus
): Promise<Record<string, unknown> | null> => {
  const filter: Record<string, unknown> = {};
  const andConditions: Record<string, unknown>[] = [];
  const status = forcedStatus ?? options.status;
  if (status) filter.status = status;

  const search = options.q ?? options.name;
  if (search) {
    const pattern = escapeRegex(search);
    andConditions.push({
      $or: [
        { name: { $regex: pattern, $options: "i" } },
        { shortDescription: { $regex: pattern, $options: "i" } },
        { description: { $regex: pattern, $options: "i" } },
        { tags: { $regex: pattern, $options: "i" } },
      ],
    });
  }

  if (options.minRating !== undefined) {
    filter.averageRating = { $gte: options.minRating };
  }

  if (options.format) {
    const formatCondition = buildFormatCondition(options.format);
    if (formatCondition) andConditions.push(formatCondition);
  }

  if (andConditions.length) filter.$and = andConditions;

  if (options.category) {
    if (/^[0-9a-fA-F]{24}$/.test(options.category)) {
      filter.categoryId = options.category;
    } else {
      const normalized = generateSlug(options.category);
      const slugCandidates = [
        normalized,
        normalized.endsWith("s") ? normalized.slice(0, -1) : `${normalized}s`,
      ].filter((value, index, values) => value && values.indexOf(value) === index);
      const nameCandidates = [
        options.category,
        options.category.endsWith("s")
          ? options.category.slice(0, -1)
          : `${options.category}s`,
      ].filter((value, index, values) => value && values.indexOf(value) === index);
      const category = await Category.findOne({
        isActive: true,
        $or: [
          { slug: { $in: slugCandidates } },
          ...nameCandidates.map((name) => ({
            name: { $regex: `^${escapeRegex(name)}$`, $options: "i" },
          })),
        ],
      })
        .select("_id")
        .lean();
      if (!category) return null;
      filter.categoryId = category._id;
    }
  }

  if (options.minPrice !== undefined || options.maxPrice !== undefined) {
    filter.price = {
      ...(options.minPrice !== undefined ? { $gte: options.minPrice } : {}),
      ...(options.maxPrice !== undefined ? { $lte: options.maxPrice } : {}),
    };
  }

  if (options.tags) {
    const tags = options.tags
      .split(",")
      .map((tag) => tag.trim())
      .filter(Boolean);
    if (tags.length) filter.tags = { $in: tags };
  }

  return filter;
};

const sortFor = (sort: ListProductsInput["sort"]): Record<string, 1 | -1> => {
  switch (sort) {
    case "oldest":
      return { createdAt: 1 };
    case "price_asc":
      return { price: 1, createdAt: -1 };
    case "price_desc":
      return { price: -1, createdAt: -1 };
    case "popular":
      return { totalSales: -1, createdAt: -1 };
    case "rating":
      return { averageRating: -1, createdAt: -1 };
    default:
      return { createdAt: -1 };
  }
};

const paginate = async (
  filter: Record<string, unknown> | null,
  options: ListProductsInput
) => {
  if (!filter) {
    return {
      items: [],
      meta: {
        page: options.page,
        limit: options.limit,
        total: 0,
        totalPages: 0,
      },
    };
  }

  const skip = (options.page - 1) * options.limit;
  const [items, total] = await Promise.all([
    Product.find(filter)
      .select("-fileStorageKey")
      .sort(sortFor(options.sort))
      .skip(skip)
      .limit(options.limit)
      .lean(),
    Product.countDocuments(filter),
  ]);

  return {
    items,
    meta: {
      page: options.page,
      limit: options.limit,
      total,
      totalPages: Math.ceil(total / options.limit),
    },
  };
};

const createProduct = async (
  userId: string,
  role: string,
  input: CreateProductInput
) => {
  if (role !== "seller") {
    throw forbidden("Only approved sellers can create products");
  }

  await assertActiveCategory(input.categoryId);
  const slug = generateSlug(input.name);
  await assertUniqueSlug(slug);
  const resolvedFile = resolveUploadReference(input.fileStorageKey, userId);

  try {
    const product = await Product.create({
      sellerId: userId,
      categoryId: input.categoryId,
      name: input.name.trim(),
      slug,
      shortDescription: input.shortDescription.trim(),
      description: input.description.trim(),
      thumbnail: input.thumbnail,
      previewImages: input.previewImages,
      fileStorageKey: resolvedFile.fileStorageKey,
      fileType: resolvedFile.fileType ?? input.fileType,
      fileSize: resolvedFile.fileSize ?? input.fileSize,
      price: input.price,
      discountPrice: input.discountPrice,
      tags: input.tags,
      status: "pending",
      totalSales: 0,
      averageRating: 0,
    });
    return stripStorageKey(product);
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      throw conflict("Product name is already taken", "DUPLICATE_SLUG");
    }
    throw error;
  }
};

const listPublicProducts = async (options: ListProductsInput) => {
  const filter = await buildListFilter(options, "approved");
  return paginate(filter, options);
};

const listSellerProducts = async (userId: string, options: ListProductsInput) => {
  const baseFilter = await buildListFilter(options);
  if (!baseFilter) {
    return paginate(null, options);
  }
  return paginate({ ...baseFilter, sellerId: userId }, options);
};

const listAdminProducts = async (options: ListProductsInput) => {
  const filter = await buildListFilter(options);
  return paginate(filter, options);
};

const loadSellerDisplay = async (sellerId: string) => {
  const db = mongoose.connection.db;
  if (!db || !sellerId) return null;
  try {
    const objectId = mongoose.Types.ObjectId.isValid(sellerId)
      ? new mongoose.Types.ObjectId(sellerId)
      : sellerId;
    const user = await db
      .collection<{
        _id: mongoose.Types.ObjectId | string;
        id?: string;
        name?: string;
        image?: string | null;
      }>("user")
      .findOne(
        { $or: [{ _id: objectId }, { _id: sellerId }, { id: sellerId }] },
        { projection: { name: 1, image: 1 } }
      );
    if (!user) return null;
    return { name: user.name || "PixelMart Creator", image: user.image ?? null };
  } catch {
    return null;
  }
};

const getProductBySlug = async (slug: string) => {
  const product = await Product.findOne({ slug, status: "approved" })
    .select("-fileStorageKey")
    .lean();

  if (!product) {
    throw notFound("Product not found");
  }
  return {
    ...product,
    seller: await loadSellerDisplay(String(product.sellerId ?? "")),
  };
};

const getProductById = async (id: string, viewer?: Viewer) => {
  const product = await Product.findById(id).select("-fileStorageKey").lean();
  if (!product) {
    throw notFound("Product not found");
  }

  if (
    product.status === "approved" ||
    viewer?.role === "admin" ||
    viewer?.userId === product.sellerId
  ) {
    return product;
  }

  throw notFound("Product not found");
};

const getOwnedProduct = async (userId: string, id: string) => {
  const product = await Product.findOne({ _id: id, sellerId: userId }).select(
    "-fileStorageKey"
  );
  if (!product) {
    throw notFound("Product not found");
  }
  return product;
};

const updateProduct = async (
  userId: string,
  id: string,
  input: UpdateProductInput
) => {
  const product = await Product.findOne({ _id: id, sellerId: userId }).select(
    "+fileStorageKey"
  );
  if (!product) {
    throw notFound("Product not found");
  }

  if (input.categoryId !== undefined) {
    await assertActiveCategory(input.categoryId);
  }

  const nextPrice = input.price ?? product.price;
  const nextDiscount = input.discountPrice ?? product.discountPrice;
  assertDiscountIsValid(nextPrice, nextDiscount);

  if (input.name !== undefined) {
    const slug = generateSlug(input.name);
    await assertUniqueSlug(slug, id);
    product.slug = slug;
  }

  Object.assign(product, input);
  if (input.fileStorageKey !== undefined) {
    const resolvedFile = resolveUploadReference(input.fileStorageKey, userId);
    product.fileStorageKey = resolvedFile.fileStorageKey;
    product.fileType = resolvedFile.fileType ?? input.fileType ?? product.fileType;
    product.fileSize = resolvedFile.fileSize ?? input.fileSize ?? product.fileSize;
  }
  if (input.name !== undefined) product.name = input.name.trim();
  if (input.shortDescription !== undefined) {
    product.shortDescription = input.shortDescription.trim();
  }
  if (input.description !== undefined) product.description = input.description.trim();

  // Approved edits must return to moderation before they become public again.
  if (product.status === "approved") {
    product.status = "pending";
    product.rejectionReason = undefined;
  }

  try {
    await product.save();
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      throw conflict("Product name is already taken", "DUPLICATE_SLUG");
    }
    throw error;
  }

  return stripStorageKey(product);
};

const submitProduct = async (userId: string, id: string) => {
  const product = await getOwnedProduct(userId, id);
  if (product.status === "pending") {
    throw conflict("Product is already pending review", "ALREADY_PENDING");
  }
  if (product.status === "approved") {
    throw conflict("Approved products are already live", "ALREADY_APPROVED");
  }

  product.status = "pending";
  product.rejectionReason = undefined;
  await product.save();
  return product;
};

const archiveOwnProduct = async (userId: string, id: string) => {
  const product = await getOwnedProduct(userId, id);
  if (product.status === "archived") {
    throw conflict("Product is already archived", "ALREADY_ARCHIVED");
  }

  product.status = "archived";
  await product.save();
  return product;
};

const assertReviewFailure = async (id: string): Promise<never> => {
  const product = await Product.findById(id).select("_id status").lean();
  if (!product) {
    throw notFound("Product not found");
  }
  throw conflict("Only pending products can be reviewed", "PRODUCT_NOT_PENDING");
};

const claimForReview = async (id: string) => {
  const product = await Product.findOneAndUpdate(
    { _id: id, status: "pending" },
    {
      $set: { status: "approved" },
      $unset: { rejectionReason: "" },
    },
    { returnDocument: "after" }
  )
    .select("-fileStorageKey")
    .lean();

  if (!product) {
    return assertReviewFailure(id);
  }
  return product;
};

const approveProduct = async (id: string) => claimForReview(id);

const rejectProduct = async (id: string, input: RejectProductInput) => {
  const product = await Product.findOneAndUpdate(
    { _id: id, status: "pending" },
    {
      $set: {
        status: "rejected",
        rejectionReason: input.rejectionReason.trim(),
      },
    },
    { returnDocument: "after" }
  )
    .select("-fileStorageKey")
    .lean();

  if (!product) {
    return assertReviewFailure(id);
  }
  return product;
};

const adminArchiveProduct = async (id: string) => {
  const product = await Product.findOneAndUpdate(
    { _id: id, status: { $ne: "archived" } },
    { $set: { status: "archived" } },
    { returnDocument: "after" }
  )
    .select("-fileStorageKey")
    .lean();

  if (!product) {
    const existing = await Product.findById(id).select("_id status").lean();
    if (!existing) throw notFound("Product not found");
    throw conflict("Product is already archived", "ALREADY_ARCHIVED");
  }
  return product;
};

export const productService = {
  createProduct,
  listPublicProducts,
  listSellerProducts,
  listAdminProducts,
  getProductBySlug,
  getProductById,
  updateProduct,
  submitProduct,
  archiveOwnProduct,
  approveProduct,
  rejectProduct,
  adminArchiveProduct,
};
