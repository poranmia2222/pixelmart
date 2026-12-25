import mongoose from "mongoose";

import env from "../config/env.js";
import { generateSlug } from "../lib/slug.js";
import { Category } from "../modules/categories/category.model.js";
import { Product } from "../modules/products/product.model.js";

const desiredCategories = [
  "Website Templates",
  "UI Kits & Apps",
  "Presentation & Marketing",
  "Code & Development",
  "Photography Presets",
  "Brand & Identity",
  "Print & Invitations",
  "Social Media Templates",
];

const categoryRules: Array<[RegExp, string]> = [
  [/code|react|next\.js|node\.js|typescript|component library/i, "Code & Development"],
  [/pitch deck|presentation|report/i, "Presentation & Marketing"],
  [/lightroom|photography|presets|golden hour|urban street|forest/i, "Photography Presets"],
  [/brand|skincare|coffee shop/i, "Brand & Identity"],
  [/business card|invitation/i, "Print & Invitations"],
  [/social media|instagram|promotion|story templates/i, "Social Media Templates"],
  [/ui kit|dashboard|mobile app|ordering ui|education platform ui|finance dashboard ui/i, "UI Kits & Apps"],
  [/website|landing page|storefront|blog|travel booking|restaurant ordering|fitness|ecommerce/i, "Website Templates"],
];

await mongoose.connect(env.DATABASE_URL);

try {
  const existing = await Category.find({
    $or: [
      { name: /Phase (5|6) Smoke/i },
      { name: { $in: desiredCategories } },
    ],
  }).sort({ createdAt: 1, _id: 1 });

  const categories = new Map<string, mongoose.Document & { _id: mongoose.Types.ObjectId }>();

  for (let index = 0; index < desiredCategories.length; index += 1) {
    const name = desiredCategories[index];
    let category =
      existing.find((item) => item.name === name) ||
      (index < existing.length ? existing[index] : null);

    if (!category) {
      category = await Category.create({ name, slug: generateSlug(name), isActive: true });
    } else {
      category.name = name;
      category.slug = generateSlug(name);
      category.isActive = true;
      await category.save();
    }

    categories.set(name, category as mongoose.Document & { _id: mongoose.Types.ObjectId });
  }

  const products = await Product.find({}).select("_id name");
  for (const product of products) {
    const rule = categoryRules.find(([pattern]) => pattern.test(product.name));
    const categoryName = rule?.[1] || "Website Templates";
    const category = categories.get(categoryName);
    if (category) {
      product.categoryId = category._id;
      await product.save();
    }
  }

  console.log(`Updated ${categories.size} categories and ${products.length} products.`);
} finally {
  await mongoose.disconnect();
}
