import { conflict, notFound } from "../../lib/errors/AppError.js";
import { generateSlug } from "../../lib/slug.js";
import type { CreateCategoryInput, UpdateCategoryInput } from "./category.validation.js";
import { Category } from "./category.model.js";

const escapeRegex = (value: string): string =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const assertUniqueSlug = async (slug: string, excludeId?: string) => {
  const existing = await Category.findOne({
    slug,
    ...(excludeId ? { _id: { $ne: excludeId } } : {}),
  }).lean();

  if (existing) {
    throw conflict("A category with this slug already exists", "DUPLICATE_SLUG");
  }
};

const createCategory = async (input: CreateCategoryInput) => {
  const slug = generateSlug(input.name);
  await assertUniqueSlug(slug);

  return Category.create({
    name: input.name,
    slug,
    description: input.description,
    image: input.image,
    isActive: true,
  });
};

const listCategories = async (options: {
  page: number;
  limit: number;
  name?: string;
}) => {
  const filter: Record<string, unknown> = { isActive: true };

  if (options.name) {
    filter.name = { $regex: escapeRegex(options.name), $options: "i" };
  }

  const skip = (options.page - 1) * options.limit;
  const [items, total] = await Promise.all([
    Category.find(filter)
      .collation({ locale: "en", strength: 2 })
      .sort({ name: 1, _id: 1 })
      .skip(skip)
      .limit(options.limit)
      .lean(),
    Category.countDocuments(filter),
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

const getActiveCategoryById = async (id: string) => {
  const category = await Category.findOne({ _id: id, isActive: true }).lean();
  if (!category) {
    throw notFound("Category not found");
  }
  return category;
};

const updateCategory = async (id: string, input: UpdateCategoryInput) => {
  const category = await Category.findById(id);
  if (!category) {
    throw notFound("Category not found");
  }

  const update: Partial<UpdateCategoryInput> & { slug?: string } = {};

  if (input.name !== undefined) {
    update.name = input.name;
    update.slug = generateSlug(input.name);
    await assertUniqueSlug(update.slug, id);
  }
  if (input.description !== undefined) update.description = input.description;
  if (input.image !== undefined) update.image = input.image;
  if (input.isActive !== undefined) update.isActive = input.isActive;

  Object.assign(category, update);
  await category.save();
  return category;
};

const deactivateCategory = async (id: string) => {
  const category = await Category.findById(id);
  if (!category) {
    throw notFound("Category not found");
  }

  category.isActive = false;
  await category.save();
  return category;
};

export const categoryService = {
  createCategory,
  listCategories,
  getActiveCategoryById,
  updateCategory,
  deactivateCategory,
};
