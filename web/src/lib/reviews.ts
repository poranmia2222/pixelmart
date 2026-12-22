const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";

export const MAX_REVIEWS_PAGE_LIMIT = 50;

export type RatingDistribution = Record<1 | 2 | 3 | 4 | 5, number>;

export interface RatingSummary {
  averageRating: number;
  totalReviews: number;
  distribution: RatingDistribution;
}

export interface ReviewItem {
  _id: string;
  productId: string;
  productName?: string;
  productSlug?: string;
  buyerId?: string;
  orderId?: string;
  reviewerName: string;
  rating: number;
  comment: string;
  moderationStatus: "visible" | "hidden";
  moderatedBy?: string | null;
  moderationReason?: string | null;
  moderatedAt?: string | null;
  createdAt: string;
  updatedAt?: string;
}

export interface SellerProductRating {
  _id: string;
  name: string;
  slug: string;
  averageRating: number;
  totalReviews: number;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PaginatedReviews {
  items: ReviewItem[];
  meta: PaginationMeta;
  summary?: RatingSummary;
  products?: SellerProductRating[];
}

export type ReviewSort = "newest" | "oldest" | "highest" | "lowest";

export interface ReviewQueryParams {
  page?: number;
  limit?: number;
  sort?: ReviewSort;
  q?: string;
  productId?: string;
  buyerId?: string;
  rating?: number;
  moderationStatus?: "visible" | "hidden";
}

type ReviewPayload<T> = {
  success?: boolean;
  message?: string;
  code?: string;
  data?: T;
  meta?: PaginationMeta;
  summary?: RatingSummary;
  products?: SellerProductRating[];
};

const buildQuery = (params: ReviewQueryParams = {}): string => {
  const query = new URLSearchParams();
  if (params.page) query.set("page", String(params.page));
  if (params.limit) query.set("limit", String(params.limit));
  if (params.sort) query.set("sort", params.sort);
  if (params.q?.trim()) query.set("q", params.q.trim());
  if (params.productId) query.set("productId", params.productId);
  if (params.buyerId) query.set("buyerId", params.buyerId);
  if (params.rating) query.set("rating", String(params.rating));
  if (params.moderationStatus) query.set("moderationStatus", params.moderationStatus);
  return query.toString();
};

async function apiFetch<T>(
  path: string,
  options: RequestInit = {}
): Promise<ReviewPayload<T>> {
  const response = await fetch(`${apiUrl}${path}`, {
    credentials: "include",
    headers: {
      Accept: "application/json",
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...options.headers,
    },
    ...options,
  });

  const payload = (await response.json().catch(() => ({}))) as ReviewPayload<T>;
  if (!response.ok || !payload.success) {
    throw new Error(payload.message || "Review request failed");
  }
  return payload;
}

const paginated = (payload: ReviewPayload<ReviewItem[]>): PaginatedReviews => {
  if (!Array.isArray(payload.data)) {
    throw new Error("Unexpected review list response");
  }
  return {
    items: payload.data,
    meta: payload.meta ?? {
      page: 1,
      limit: payload.data.length,
      total: payload.data.length,
      totalPages: payload.data.length ? 1 : 0,
    },
    summary: payload.summary,
    products: payload.products,
  };
};

export async function getProductReviews(
  productId: string,
  params: ReviewQueryParams = {},
  signal?: AbortSignal
): Promise<PaginatedReviews> {
  const qs = buildQuery(params);
  return paginated(
    await apiFetch<ReviewItem[]>(
      `/api/v1/reviews/product/${encodeURIComponent(productId)}${qs ? `?${qs}` : ""}`,
      { cache: "no-store", signal }
    )
  );
}

export async function getProductReviewSummary(
  productId: string
): Promise<RatingSummary> {
  const payload = await apiFetch<RatingSummary>(
    `/api/v1/reviews/product/${encodeURIComponent(productId)}/summary`,
    { cache: "no-store" }
  );
  if (!payload.data) throw new Error("Could not load rating summary");
  return payload.data;
}

export async function getMyReviews(
  params: ReviewQueryParams = {},
  signal?: AbortSignal
): Promise<PaginatedReviews> {
  const qs = buildQuery(params);
  return paginated(
    await apiFetch<ReviewItem[]>(`/api/v1/reviews/me${qs ? `?${qs}` : ""}`, {
      cache: "no-store",
      signal,
    })
  );
}

export async function createReview(input: {
  productId: string;
  rating: number;
  comment: string;
}): Promise<{ review: ReviewItem; summary?: RatingSummary }> {
  const payload = await apiFetch<ReviewItem>("/api/v1/reviews", {
    method: "POST",
    body: JSON.stringify(input),
  });
  if (!payload.data) throw new Error("Could not submit review");
  return { review: payload.data, summary: payload.summary };
}

export async function updateReview(
  reviewId: string,
  input: { rating?: number; comment?: string }
): Promise<{ review: ReviewItem; summary?: RatingSummary }> {
  const payload = await apiFetch<ReviewItem>(
    `/api/v1/reviews/${encodeURIComponent(reviewId)}`,
    {
      method: "PATCH",
      body: JSON.stringify(input),
    }
  );
  if (!payload.data) throw new Error("Could not update review");
  return { review: payload.data, summary: payload.summary };
}

export async function deleteReview(
  reviewId: string
): Promise<{ summary?: RatingSummary }> {
  const payload = await apiFetch<null>(
    `/api/v1/reviews/${encodeURIComponent(reviewId)}`,
    { method: "DELETE" }
  );
  return { summary: payload.summary };
}

export async function getSellerReviews(
  params: ReviewQueryParams = {},
  signal?: AbortSignal
): Promise<PaginatedReviews> {
  const qs = buildQuery(params);
  return paginated(
    await apiFetch<ReviewItem[]>(`/api/v1/seller/reviews${qs ? `?${qs}` : ""}`, {
      cache: "no-store",
      signal,
    })
  );
}

export async function getAdminReviews(
  params: ReviewQueryParams = {},
  signal?: AbortSignal
): Promise<PaginatedReviews> {
  const qs = buildQuery(params);
  return paginated(
    await apiFetch<ReviewItem[]>(`/api/v1/admin/reviews${qs ? `?${qs}` : ""}`, {
      cache: "no-store",
      signal,
    })
  );
}

export async function getAdminReviewDetail(reviewId: string): Promise<ReviewItem> {
  const payload = await apiFetch<ReviewItem>(
    `/api/v1/admin/reviews/${encodeURIComponent(reviewId)}`,
    { cache: "no-store" }
  );
  if (!payload.data) throw new Error("Could not load review details");
  return payload.data;
}

export async function hideReview(
  reviewId: string,
  reason: string
): Promise<{ review: ReviewItem; summary?: RatingSummary }> {
  const payload = await apiFetch<ReviewItem>(
    `/api/v1/admin/reviews/${encodeURIComponent(reviewId)}/hide`,
    {
      method: "PATCH",
      body: JSON.stringify({ reason }),
    }
  );
  if (!payload.data) throw new Error("Could not hide review");
  return { review: payload.data, summary: payload.summary };
}

export async function restoreReview(
  reviewId: string
): Promise<{ review: ReviewItem; summary?: RatingSummary }> {
  const payload = await apiFetch<ReviewItem>(
    `/api/v1/admin/reviews/${encodeURIComponent(reviewId)}/restore`,
    { method: "PATCH" }
  );
  if (!payload.data) throw new Error("Could not restore review");
  return { review: payload.data, summary: payload.summary };
}

export async function adminDeleteReview(
  reviewId: string
): Promise<{ summary?: RatingSummary }> {
  const payload = await apiFetch<null>(
    `/api/v1/admin/reviews/${encodeURIComponent(reviewId)}`,
    { method: "DELETE" }
  );
  return { summary: payload.summary };
}
