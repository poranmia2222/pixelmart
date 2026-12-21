const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";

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
  totalAmount: number;
  currency: string;
  paymentStatus: string;
  orderStatus: string;
  createdAt: string;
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

export async function getDownloadGrant(orderId: string): Promise<DownloadGrant> {
  return requestApi<DownloadGrant>(`/api/v1/orders/${orderId}/download`);
}

export async function getDownloadFile(downloadUrl: string): Promise<{
  url: string;
  expiresAt: string;
}> {
  return requestApi<{ url: string; expiresAt: string }>(downloadUrl);
}
