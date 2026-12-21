export interface Product {
  _id: string;
  categoryId?: string;
  name: string;
  slug: string;
  shortDescription?: string;
  description?: string;
  thumbnail?: string;
  previewImages?: string[];
  fileType?: string;
  fileSize?: number;
  price: number;
  discountPrice?: number;
  tags?: string[];
  status?: string;
  totalSales?: number;
  averageRating?: number;
}

const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";

export async function getProducts(): Promise<Product[]> {
  const response = await fetch(`${apiUrl}/api/products`, {
    cache: "no-store",
    headers: { Accept: "application/json" },
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch products (${response.status})`);
  }

  const payload = (await response.json()) as {
    success?: boolean;
    data?: Product[];
  };

  if (!payload.success || !Array.isArray(payload.data)) {
    return [];
  }

  return payload.data;
}

export function formatPrice(value?: number): string {
  const amount = Math.max(0, Number(value ?? 0)) / 100;
  const maximumFractionDigits = amount % 1 === 0 ? 0 : 2;

  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits,
  }).format(amount);
}

export function categoryLabel(product: Product): string {
  const tags = (product.tags ?? []).map((tag) => tag.toLowerCase());

  if (tags.some((tag) => ["ui kit", "dashboard", "figma", "design system"].includes(tag))) {
    return "UI Kit";
  }
  if (
    tags.some((tag) =>
      [
        "template",
        "next.js",
        "react",
        "portfolio",
        "blog",
        "ecommerce",
        "website",
        "landing page",
        "agency",
      ].includes(tag)
    )
  ) {
    return "Website Template";
  }
  if (
    tags.some((tag) =>
      ["node.js", "express", "backend", "typescript", "starter kit", "api"].includes(tag)
    )
  ) {
    return "Source Code";
  }
  if (
    tags.some((tag) =>
      ["pitch deck", "presentation", "business", "report"].includes(tag)
    )
  ) {
    return "Presentation";
  }
  if (
    tags.some((tag) =>
      [
        "instagram",
        "marketing",
        "branding",
        "logo",
        "print design",
        "social media",
      ].includes(tag)
    )
  ) {
    return "Graphics";
  }
  if (
    tags.some((tag) =>
      ["preset", "photography", "illustration", "vector", "3d"].includes(tag)
    )
  ) {
    return "Illustrations";
  }

  return product.tags?.[0] ?? "Digital Asset";
}

export function productMeta(product: Product): string {
  const tag = product.tags?.[1] ?? product.tags?.[0] ?? "Digital asset";
  const fileType = product.fileType ? ` · ${product.fileType}` : "";
  return `${tag}${fileType}`;
}
