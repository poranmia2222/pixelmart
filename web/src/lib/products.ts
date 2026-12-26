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
  totalReviews?: number;
  seller?: { name?: string; image?: string | null } | null;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PaginatedProductsResponse {
  items: Product[];
  meta: PaginationMeta;
}

export interface CategoryOption {
  _id: string;
  name: string;
  slug: string;
}

export type ProductSortOption =
  | "newest"
  | "oldest"
  | "price_asc"
  | "price_desc"
  | "popular"
  | "rating";

export interface ProductQueryParams {
  page?: number;
  limit?: number;
  q?: string;
  category?: string;
  minPrice?: number;
  maxPrice?: number;
  minRating?: number;
  format?: string;
  tags?: string;
  sort?: ProductSortOption;
}

export const EXPLORE_PAGE_SIZE = 12;

const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";

export async function getProductsPage(
  params: ProductQueryParams = {},
  signal?: AbortSignal
): Promise<PaginatedProductsResponse> {
  const query = new URLSearchParams();
  const page = Math.max(1, Math.floor(params.page ?? 1));
  const limit = Math.min(50, Math.max(1, Math.floor(params.limit ?? EXPLORE_PAGE_SIZE)));
  query.set("page", String(page));
  query.set("limit", String(limit));

  if (params.q?.trim()) query.set("q", params.q.trim());
  if (params.category?.trim() && params.category !== "all") {
    query.set("category", params.category.trim());
  }
  if (params.minPrice !== undefined && params.minPrice >= 0) {
    query.set("minPrice", String(Math.floor(params.minPrice)));
  }
  if (params.maxPrice !== undefined && params.maxPrice >= 0) {
    query.set("maxPrice", String(Math.floor(params.maxPrice)));
  }
  if (params.minRating !== undefined && params.minRating > 0) {
    query.set("minRating", String(params.minRating));
  }
  if (params.format?.trim()) query.set("format", params.format.trim());
  if (params.tags?.trim()) query.set("tags", params.tags.trim());
  if (params.sort) query.set("sort", params.sort);

  const response = await fetch(`${apiUrl}/api/v1/products?${query.toString()}`, {
    cache: "no-store",
    headers: { Accept: "application/json" },
    signal,
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch products (${response.status})`);
  }

  const payload = (await response.json()) as {
    success?: boolean;
    data?: Product[];
    meta?: PaginationMeta;
  };

  const items = payload.success && Array.isArray(payload.data) ? payload.data : [];
  const total = payload.meta?.total ?? items.length;
  const totalPages = payload.meta?.totalPages ?? Math.ceil(total / limit);

  return {
    items,
    meta: {
      page: payload.meta?.page ?? page,
      limit: payload.meta?.limit ?? limit,
      total,
      totalPages,
    },
  };
}

export async function getCategories(): Promise<CategoryOption[]> {
  const response = await fetch(`${apiUrl}/api/v1/categories?page=1&limit=50`, {
    cache: "no-store",
    headers: { Accept: "application/json" },
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch categories (${response.status})`);
  }

  const payload = (await response.json()) as {
    success?: boolean;
    data?: CategoryOption[];
  };

  if (!payload.success || !Array.isArray(payload.data)) {
    return [];
  }

  return [...payload.data].sort((a, b) =>
    a.name.localeCompare(b.name, undefined, {
      sensitivity: "base",
      numeric: true,
    })
  );
}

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

export async function getProductBySlug(slug: string): Promise<Product | null> {
  const response = await fetch(
    `${apiUrl}/api/v1/products/slug/${encodeURIComponent(slug)}`,
    {
      cache: "no-store",
      headers: { Accept: "application/json" },
    }
  );

  if (response.status === 404) return null;
  if (!response.ok) {
    throw new Error(`Failed to fetch product (${response.status})`);
  }

  const payload = (await response.json()) as {
    success?: boolean;
    data?: Product;
  };

  return payload.success && payload.data ? payload.data : null;
}

export async function getRecommendations(
  options: { productId?: string; category?: string; limit?: number } = {}
): Promise<Product[]> {
  const query = new URLSearchParams();
  if (options.productId) query.set("productId", options.productId);
  if (options.category) query.set("category", options.category);
  query.set("limit", String(options.limit ?? 4));

  const response = await fetch(`${apiUrl}/api/v1/recommendations?${query.toString()}`, {
    cache: "no-store",
    headers: { Accept: "application/json" },
  });
  if (!response.ok) return [];
  const payload = (await response.json()) as { success?: boolean; data?: Product[] };
  return payload.success && Array.isArray(payload.data) ? payload.data : [];
}

function formatApiErrors(errors: unknown): string {
  const parts: string[] = [];
  const push = (value: unknown) => {
    if (typeof value === "string" && value.trim()) parts.push(value.trim());
  };

  if (Array.isArray(errors)) {
    for (const detail of errors) {
      if (typeof detail === "string") {
        push(detail);
      } else if (detail && typeof detail === "object") {
        const entry = detail as { path?: unknown; message?: unknown };
        const message = typeof entry.message === "string" ? entry.message : "";
        const path = typeof entry.path === "string" ? entry.path : "";
        push(path && message ? `${path}: ${message}` : message);
      }
    }
  } else if (errors && typeof errors === "object") {
    for (const value of Object.values(errors)) {
      if (typeof value === "string") push(value);
      else if (Array.isArray(value)) value.forEach(push);
    }
  } else {
    push(errors);
  }

  return [...new Set(parts)].join("; ").slice(0, 800);
}

function apiErrorMessage(message: string | undefined, errors: unknown, fallback: string): string {
  const details = formatApiErrors(errors);
  const base = message || fallback;
  return details && !base.includes(details) ? `${base}: ${details}` : base;
}

export async function uploadPublicImage(file: File): Promise<{ url: string }> {
  const response = await fetch(`${apiUrl}/api/v1/uploads/images`, {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": file.type || "image/png",
      "X-File-Name": encodeURIComponent(file.name),
      "X-File-Type": file.type || "image/png",
    },
    body: file,
  });
  const payload = (await response.json()) as {
    success?: boolean;
    data?: { url: string };
    message?: string;
    errors?: unknown;
  };
  if (!response.ok || !payload.success || !payload.data?.url) {
    throw new Error(apiErrorMessage(payload.message, payload.errors, "Could not upload image"));
  }
  return payload.data;
}

export async function uploadProductFile(file: File): Promise<{
  fileAssetId: string;
  fileName: string;
  fileType: string;
  fileSize: number;
}> {
  const response = await fetch(`${apiUrl}/api/v1/uploads/product-file`, {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": file.type || "application/octet-stream",
      "X-File-Name": encodeURIComponent(file.name),
      "X-File-Type": file.type || "application/octet-stream",
    },
    body: file,
  });
  const payload = (await response.json()) as {
    success?: boolean;
    data?: { fileAssetId: string; fileName: string; fileType: string; fileSize: number };
    message?: string;
    errors?: unknown;
  };
  if (!response.ok || !payload.success || !payload.data?.fileAssetId) {
    throw new Error(apiErrorMessage(payload.message, payload.errors, "Could not upload digital file"));
  }
  return payload.data;
}

export async function getSellerProducts(
  page = 1,
  limit = 50,
  q?: string,
): Promise<PaginatedProductsResponse> {
  const query = new URLSearchParams({ page: String(page), limit: String(limit) });
  if (q?.trim()) query.set("q", q.trim());
  const response = await fetch(`${apiUrl}/api/v1/seller/products?${query.toString()}`, {
    credentials: "include",
    headers: { Accept: "application/json" },
  });
  const payload = (await response.json()) as {
    success?: boolean;
    data?: Product[];
    meta?: PaginationMeta;
  };
  if (!response.ok || !payload.success || !Array.isArray(payload.data) || !payload.meta) {
    throw new Error("Could not load seller products");
  }
  return { items: payload.data, meta: payload.meta };
}

export async function getSellerProduct(id: string): Promise<Product> {
  const response = await fetch(`${apiUrl}/api/v1/seller/products/${id}`, {
    credentials: "include",
    headers: { Accept: "application/json" },
  });
  const payload = (await response.json()) as { success?: boolean; data?: Product; message?: string };
  if (!response.ok || !payload.success || !payload.data) throw new Error(payload.message || "Could not load product");
  return payload.data;
}

export async function saveSellerProduct(
  input: Record<string, unknown>,
  id?: string,
): Promise<Product> {
  const response = await fetch(`${apiUrl}/api/v1/products${id ? `/${id}` : ""}`, {
    method: id ? "PATCH" : "POST",
    credentials: "include",
    headers: { Accept: "application/json", "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  const payload = (await response.json()) as {
    success?: boolean;
    data?: Product;
    message?: string;
    errors?: unknown;
  };
  if (!response.ok || !payload.success || !payload.data) {
    throw new Error(apiErrorMessage(payload.message, payload.errors, "Could not save product"));
  }
  return payload.data;
}

export async function archiveSellerProduct(id: string): Promise<void> {
  const response = await fetch(`${apiUrl}/api/v1/products/${id}`, {
    method: "DELETE",
    credentials: "include",
  });
  const payload = (await response.json()) as { success?: boolean; message?: string };
  if (!response.ok || !payload.success) throw new Error(payload.message || "Could not archive product");
}

export function isValidImageUrl(url?: string | null): url is string {
  if (!url || typeof url !== "string") return false;
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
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
