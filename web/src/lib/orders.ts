const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";

// Must match the maximum `limit` accepted by the backend order list schemas.
export const MAX_ORDERS_PAGE_LIMIT = 50;

const safeOrderPagination = (page: number, limit: number) => ({
  page: Number.isFinite(page) ? Math.max(1, Math.floor(page)) : 1,
  limit: Number.isFinite(limit)
    ? Math.min(MAX_ORDERS_PAGE_LIMIT, Math.max(1, Math.floor(limit)))
    : 20,
});

export interface CheckoutOrder {
  _id: string;
  [key: string]: unknown;
}

export interface CheckoutResult {
  order: CheckoutOrder;
  checkoutUrl: string | null;
  sessionId: string;
}

export interface OrderDetail {
  _id: string;
  orderNumber: string;
  items: Array<{
    productId: string;
    productName: string;
    productSlug: string;
    thumbnail?: string;
    price: number;
    quantity: number;
  }>;
  subtotal: number;
  totalAmount: number;
  platformFee: number;
  sellerEarning: number;
  refundedAmount: number;
  currency: string;
  paymentStatus: string;
  orderStatus: string;
  buyerId?: string;
  sellerId?: string;
  stripeCheckoutSessionId?: string;
  /** Admin order responses only. */
  stripePaymentIntentId?: string;
  /** Admin order responses only. */
  stripeChargeId?: string;
  createdAt: string;
  updatedAt?: string;
  paidAt?: string | null;
  failedAt?: string | null;
  partialRefundedAt?: string | null;
  refundedAt?: string | null;
  failureReason?: string | null;
  [key: string]: unknown;
}

export interface DownloadGrant {
  orderId: string;
  orderNumber: string;
  productId: string;
  fileName: string;
  fileType: string;
  fileSize: number;
  downloadUrl: string;
  expiresAt: string;
}

export interface PaginatedOrders {
  items: OrderDetail[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface SellerEarningsSummary {
  currency: string;
  totalOrders: number;
  paid: { count: number; grossAmount: number; platformFee: number; sellerEarning: number };
  partiallyRefunded: {
    count: number;
    grossAmount: number;
    refundedAmount: number;
    netGrossAmount: number;
    netPlatformFee: number;
    netSellerEarning: number;
  };
  refunded: { count: number; grossAmount: number; refundedAmount: number };
  pending: { count: number; grossAmount: number; platformFee: number; sellerEarning: number };
  failed: { count: number; grossAmount: number };
  totals: {
    grossPaidAmount: number;
    totalRefundedAmount: number;
    netGrossAmount: number;
    netPlatformFee: number;
    netSellerEarning: number;
  };
}

async function requestApi<T>(path: string): Promise<T> {
  const response = await fetch(`${apiUrl}${path}`, {
    credentials: "include",
    headers: { Accept: "application/json" },
  });
  const payload = (await response.json()) as {
    success?: boolean;
    message?: string;
    code?: string;
    data?: T;
  };

  if (!response.ok || !payload.success) {
    throw new Error(payload.message || "Request failed");
  }

  return payload.data as T;
}

export async function createCheckout(productId: string): Promise<CheckoutResult> {
  const response = await fetch(`${apiUrl}/api/v1/orders/checkout`, {
    method: "POST",
    credentials: "include",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ productId }),
  });

  const payload = (await response.json()) as {
    success?: boolean;
    message?: string;
    data?: CheckoutResult;
  };

  if (!response.ok || !payload.success || !payload.data) {
    throw new Error(payload.message || "Could not start checkout");
  }

  return payload.data;
}

export async function getOrderDetail(orderId: string): Promise<OrderDetail> {
  return requestApi<OrderDetail>(`/api/v1/orders/${orderId}`);
}

export async function getMyOrders(
  page = 1,
  limit = 20
): Promise<PaginatedOrders> {
  const { page: safePage, limit: safeLimit } = safeOrderPagination(page, limit);
  const query = new URLSearchParams({ page: String(safePage), limit: String(safeLimit) });
  const response = await fetch(`${apiUrl}/api/v1/orders/me?${query.toString()}`, {
    credentials: "include",
    headers: { Accept: "application/json" },
  });
  const payload = (await response.json()) as {
    success?: boolean;
    message?: string;
    data?: OrderDetail[];
    meta?: PaginatedOrders["meta"];
  };
  if (!response.ok || !payload.success || !Array.isArray(payload.data)) {
    throw new Error(payload.message || "Could not load orders");
  }
  return {
    items: payload.data,
    meta:
      payload.meta ??
      ({
        page: safePage,
        limit: safeLimit,
        total: payload.data.length,
        totalPages: payload.data.length ? 1 : 0,
      } as PaginatedOrders["meta"]),
  };
}

async function getPaginatedApiOrders(path: string): Promise<PaginatedOrders> {
  const response = await fetch(`${apiUrl}${path}`, {
    credentials: "include",
    headers: { Accept: "application/json" },
  });
  const payload = (await response.json()) as {
    success?: boolean;
    message?: string;
    data?: OrderDetail[];
    meta?: PaginatedOrders["meta"];
  };
  if (!response.ok || !payload.success || !Array.isArray(payload.data) || !payload.meta) {
    throw new Error(payload.message || "Could not load orders");
  }
  return { items: payload.data, meta: payload.meta };
}

export async function getSellerOrders(
  page = 1,
  limit = 20
): Promise<PaginatedOrders> {
  const { page: safePage, limit: safeLimit } = safeOrderPagination(page, limit);
  const query = new URLSearchParams({ page: String(safePage), limit: String(safeLimit) });
  return getPaginatedApiOrders(`/api/v1/seller/orders?${query.toString()}`);
}

export async function getSellerEarnings(): Promise<SellerEarningsSummary> {
  return requestApi<SellerEarningsSummary>("/api/v1/seller/earnings");
}

export async function getSellerOrderDetail(orderId: string): Promise<OrderDetail> {
  return requestApi<OrderDetail>(`/api/v1/seller/orders/${orderId}`);
}

export async function getAdminOrders(
  page = 1,
  limit = 20,
  filters: { paymentStatus?: string; status?: string } = {}
): Promise<PaginatedOrders & { items: Array<OrderDetail & { buyerId?: string; sellerId?: string }> }> {
  const { page: safePage, limit: safeLimit } = safeOrderPagination(page, limit);
  const query = new URLSearchParams({ page: String(safePage), limit: String(safeLimit) });
  if (filters.paymentStatus) query.set("paymentStatus", filters.paymentStatus);
  if (filters.status) query.set("status", filters.status);
  const response = await fetch(`${apiUrl}/api/v1/admin/orders?${query.toString()}`, {
    credentials: "include",
    headers: { Accept: "application/json" },
  });
  const payload = (await response.json()) as {
    success?: boolean;
    message?: string;
    data?: Array<OrderDetail & { buyerId?: string; sellerId?: string }>;
    meta?: PaginatedOrders["meta"];
  };
  if (!response.ok || !payload.success || !Array.isArray(payload.data) || !payload.meta) {
    throw new Error(payload.message || "Could not load admin orders");
  }
  return { items: payload.data, meta: payload.meta };
}

export async function getAdminOrderDetail(
  orderId: string
): Promise<OrderDetail & { buyerId?: string; sellerId?: string }> {
  return requestApi<OrderDetail & { buyerId?: string; sellerId?: string }>(
    `/api/v1/admin/orders/${orderId}`
  );
}

export async function getOrderBySession(sessionId: string): Promise<OrderDetail> {
  return requestApi<OrderDetail>(
    `/api/v1/orders/session/${encodeURIComponent(sessionId)}`
  );
}

export async function getDownloadGrant(orderId: string): Promise<DownloadGrant> {
  return requestApi<DownloadGrant>(`/api/v1/orders/${orderId}/download`);
}

export async function getDownloadFile(downloadUrl: string): Promise<{
  url: string;
  expiresAt: string;
}> {
  return requestApi<{ url: string; expiresAt: string }>(downloadUrl);
}
