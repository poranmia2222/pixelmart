import Stripe from "stripe";

import env from "../config/env.js";
import { AppError, serviceUnavailable, upstream } from "./errors/AppError.js";

type StripeConfig = NonNullable<ConstructorParameters<typeof Stripe>[1]>;

export type CreateStripeCheckoutInput = {
  orderId: string;
  orderNumber: string;
  buyerId: string;
  productId: string;
  productName: string;
  amount: number;
  currency: string;
  successUrl: string;
  cancelUrl: string;
  idempotencyKey?: string;
};

let apiClient: Stripe | null = null;

const clientConfig = (): StripeConfig => {
  if (!env.STRIPE_API_BASE_URL) return {};

  const url = new URL(env.STRIPE_API_BASE_URL);
  return {
    host: url.hostname,
    port: url.port || undefined,
    protocol: url.protocol.replace(":", "") as "http" | "https",
    telemetry: false,
  };
};

const getApiClient = (): Stripe => {
  if (!env.STRIPE_SECRET_KEY) {
    throw serviceUnavailable("Stripe payments are not configured", "STRIPE_NOT_CONFIGURED");
  }
  if (!apiClient) {
    apiClient = new Stripe(env.STRIPE_SECRET_KEY, clientConfig());
  }
  return apiClient;
};

const sanitizeError = (error: unknown): AppError => {
  if (error instanceof AppError) return error;
  return upstream("Payment provider request failed");
};

export const createStripeCheckoutSession = async (
  input: CreateStripeCheckoutInput
): Promise<Stripe.Checkout.Session> => {
  const metadata = {
    orderId: input.orderId,
    orderNumber: input.orderNumber,
    buyerId: input.buyerId,
    productId: input.productId,
  };

  try {
    const requestOptions = input.idempotencyKey
      ? { idempotencyKey: input.idempotencyKey }
      : undefined;
    return await getApiClient().checkout.sessions.create(
      {
        mode: "payment",
        managed_payments: { enabled: false },
        line_items: [
          {
            price_data: {
              currency: input.currency,
              product_data: { name: input.productName },
              unit_amount: input.amount,
            },
            quantity: 1,
          },
        ],
        success_url: input.successUrl,
        cancel_url: input.cancelUrl,
        client_reference_id: input.orderId,
        metadata,
        payment_intent_data: { metadata },
      },
      requestOptions
    );
  } catch (error) {
    throw sanitizeError(error);
  }
};

export const retrieveStripeCheckoutSession = async (
  sessionId: string
): Promise<Stripe.Checkout.Session> => {
  try {
    return await getApiClient().checkout.sessions.retrieve(sessionId);
  } catch (error) {
    throw sanitizeError(error);
  }
};

export const verifyStripeWebhook = (
  rawBody: Buffer,
  signature: string
): Stripe.Event => {
  if (!env.STRIPE_WEBHOOK_SECRET) {
    throw serviceUnavailable("Stripe webhook is not configured", "STRIPE_NOT_CONFIGURED");
  }

  try {
    return Stripe.webhooks.constructEvent(
      rawBody,
      signature,
      env.STRIPE_WEBHOOK_SECRET
    );
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError("Invalid Stripe webhook signature", 400, "INVALID_WEBHOOK_SIGNATURE");
  }
};
