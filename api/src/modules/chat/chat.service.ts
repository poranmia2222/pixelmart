import { AppError, serviceUnavailable } from "../../lib/errors/AppError.js";
import { generateSupportReply, type GeminiChatMessage } from "../../lib/gemini.js";
import { Category } from "../categories/category.model.js";
import { Order } from "../orders/order.model.js";
import { Product } from "../products/product.model.js";
import { ChatConversation } from "./chat.model.js";

const MAX_HISTORY_MESSAGES = 20;
const MAX_STORED_MESSAGES = 40;

type SafeUser = {
  id: string;
  role: string;
  name?: string | null;
  email?: string | null;
};

const normalize = (value: string) => value.toLowerCase().trim();

const mentionsAny = (text: string, keywords: string[]) => {
  const lower = normalize(text);
  return keywords.some((k) => lower.includes(k));
};

const formatUsd = (cents: number) => `$${(cents / 100).toFixed(2)}`;

const buildProductContext = async (message: string) => {
  const rawTerms = message
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 3)
    .slice(0, 6);

  const stop = new Set([
    "how", "can", "buy", "purchase", "product", "products", "pixelmart", "want",
    "need", "find", "show", "looking", "for", "the", "and", "with", "about",
    "digital", "download", "file", "files", "what", "where", "your", "this",
    "that", "from", "price", "best", "recommend", "recommendation", "help",
  ]);
  const terms = rawTerms.filter((t) => !stop.has(t));

  const query: Record<string, unknown> = { status: "approved" };
  if (terms.length > 0) {
    query.$or = [
      { name: { $regex: terms.join("|"), $options: "i" } },
      { shortDescription: { $regex: terms.join("|"), $options: "i" } },
      { tags: { $in: terms } },
      { fileType: { $regex: terms.join("|"), $options: "i" } },
    ];
  }

  const products = await Product.find(query)
    .select("name slug shortDescription price discountPrice tags fileType averageRating totalSales status")
    .sort(terms.length > 0 ? { totalSales: -1, averageRating: -1 } : { averageRating: -1, totalSales: -1 })
    .limit(5)
    .lean();

  return products.map((p) => ({
    name: p.name,
    slug: p.slug,
    shortDescription: p.shortDescription,
    price: formatUsd((p.discountPrice ?? p.price) as number),
    originalPrice: p.discountPrice ? formatUsd(p.price as number) : undefined,
    tags: ((p.tags as string[]) || []).slice(0, 5),
    fileType: p.fileType,
    averageRating: p.averageRating,
    totalSales: p.totalSales,
    urlPath: `/products/${p.slug}`,
  }));
};

const buildCategoryContext = async () => {
  const categories = await Category.find({ isActive: true })
    .select("name slug description")
    .sort({ name: 1 })
    .limit(20)
    .lean();
  return categories.map((c) => ({ name: c.name, slug: c.slug, description: c.description }));
};

const buildOrderContext = async (userId: string) => {
  const orders = await Order.find({ buyerId: userId })
    .select("orderNumber items totalAmount currency paymentStatus orderStatus createdAt")
    .sort({ createdAt: -1 })
    .limit(5)
    .lean();

  return orders.map((o) => ({
    orderNumber: o.orderNumber,
    items: ((o.items as Array<{ productName: string; productSlug: string; quantity: number; price: number }>) || []).map((item) => ({
      productName: item.productName,
      productSlug: item.productSlug,
      quantity: item.quantity,
      price: formatUsd(item.price),
    })),
    totalAmount: formatUsd(o.totalAmount as number),
    currency: o.currency,
    paymentStatus: o.paymentStatus,
    orderStatus: o.orderStatus,
    createdAt: o.createdAt,
    downloadAvailable: o.paymentStatus === "paid" && o.orderStatus === "completed",
  }));
};

const buildSystemInstruction = (params: {
  user: SafeUser;
  products: unknown[];
  categories: unknown[];
  orders: unknown[] | null;
}) => {
  const { user, products, categories, orders } = params;

  return `You are PixelMart AI Support, a friendly, professional, and helpful customer support assistant for PixelMart, a digital products marketplace.

Your responsibilities:
- Help customers understand and use PixelMart.
- Provide accurate product and order information using authorized database context provided below.
- Explain purchasing, payments, downloads, and seller registration.
- Keep answers concise, clear, and beginner-friendly.
- Use a warm and professional tone.

Rules you must follow:
- Never invent information. Use only the context provided and general PixelMart guidance below.
- Never pretend to have completed an action. Never claim to have processed refunds or changed orders.
- Never claim a payment was successful without verifying the actual order/payment status from the provided order context.
- Never request passwords, OTPs, or payment card details.
- Never disclose another customer's information. You only have access to the current authenticated user's own orders.
- Never expose internal database details, secrets, IDs meant to be private, or system internals.
- If a problem requires human assistance, explain that the user can contact the PixelMart support team through the Contact page (/contact) and provide their order number.
- If you cannot answer confidently, acknowledge the limitation clearly.

PixelMart guidance (factual):
- PixelMart is a multi-vendor digital marketplace where buyers can browse and purchase digital products from sellers.
- How to purchase: browse products on the Explore page (/explore), open a product, click Buy/Checkout, and complete payment through Stripe checkout. After verified payment, the order becomes paid/completed.
- Accounts: users can register or sign in at /register and /login. Profile is available at /account/profile.
- Become a seller: a signed-in buyer can apply at /become-a-seller. Applications are reviewed by an admin. On approval the account becomes a seller (sellers keep 90% of each sale; platform fee is 10%).
- Orders: signed-in buyers can view their orders at /account/orders. Order detail pages show status and download access when available.
- Downloads: digital downloads are available only for the buyer's own paid/completed orders. If a payment is pending or failed, download will not be available until payment is verified.
- Payment: PixelMart uses Stripe for checkout. Payment statuses can include pending, paid, failed, partially_refunded, refunded. If payment is pending, ask the user to wait for confirmation and check /account/orders; if it remains pending or fails, suggest trying again or contacting support with order details.
- Product availability: only approved products are publicly available.
- Reviews: only verified purchasers can review a product they bought, and only once.

Current authenticated user (authorized context):
- name: ${user.name || "Customer"}
- role: ${user.role}
- userId: ${user.id}

Active product categories (from database):
${JSON.stringify(categories)}

Relevant/featured approved products (from database; use these for recommendations/details, do not invent others):
${JSON.stringify(products)}

${orders ? `Current user's recent orders (authorized, only this user's data):\n${JSON.stringify(orders)}` : "Current user's orders: not requested in this message. If the user asks about their specific orders/payments/downloads, answer based on the order context you have; if none is present, ask them to check /account/orders while signed in."}

Response style:
- Be specific and helpful.
- When recommending products, mention real product names and prices from context and include the product page path.
- When discussing an order, reference the order number and actual statuses from context.
- Keep replies under 180 words unless the user asked for detail.`;
};

export const chatService = {
  async sendMessage(user: SafeUser, message: string) {
    if (!process.env.GEMINI_API_KEY?.trim()) {
      throw serviceUnavailable(
        "AI support is not configured right now. Please try again later or contact support."
      );
    }

    const trimmed = message.trim();
    if (!trimmed) {
      throw new AppError("Message is required", 400, "VALIDATION_ERROR");
    }

    const wantsOrders = mentionsAny(trimmed, [
      "order", "orders", "payment", "paid", "pending", "download", "invoice",
      "purchase history", "bought", "checkout", "transaction", "refund", "failed",
    ]);
    const wantsProducts = mentionsAny(trimmed, [
      "product", "products", "buy", "recommend", "looking for", "find", "price",
      "template", "ui kit", "source code", "graphic", "illustration", "asset",
      "category", "categories", "available", "sell", "marketplace",
    ]) || !wantsOrders;

    const [products, categories, orders] = await Promise.all([
      wantsProducts ? buildProductContext(trimmed) : Promise.resolve([]),
      wantsProducts || mentionsAny(trimmed, ["category", "categories"]) ? buildCategoryContext() : Promise.resolve([]),
      wantsOrders ? buildOrderContext(user.id) : Promise.resolve(null),
    ]);

    const conversation = await ChatConversation.findOne({ userId: user.id }).lean();
    const history: GeminiChatMessage[] = (conversation?.messages || [])
      .slice(-MAX_HISTORY_MESSAGES)
      .map((m) => ({ role: m.role as "user" | "model", content: m.content as string }));

    const systemInstruction = buildSystemInstruction({ user, products, categories, orders });

    let reply: string;
    try {
      reply = await generateSupportReply({ systemInstruction, history, message: trimmed });
    } catch (error) {
      const msg = error instanceof Error ? error.message : "";
      if (msg.includes("GEMINI_API_KEY")) {
        throw serviceUnavailable("AI support is not configured right now. Please contact support.");
      }
      if (msg.includes("timed out")) {
        throw new AppError("The AI assistant took too long to respond. Please try again.", 504, "AI_TIMEOUT");
      }
      if (msg.includes("no longer available") || msg.includes("NOT_FOUND") || msg.includes("404")) {
        throw new AppError(
          "The configured AI model is unavailable. Set GEMINI_MODEL in api/.env to a Gemini model your key can access, then restart the API.",
          502,
          "AI_MODEL_UNAVAILABLE"
        );
      }
      throw new AppError("The AI assistant is temporarily unavailable. Please try again.", 502, "AI_UNAVAILABLE");
    }

    const now = new Date();
    const newMessages = [
      { role: "user" as const, content: trimmed, createdAt: now },
      { role: "model" as const, content: reply, createdAt: now },
    ];

    await ChatConversation.findOneAndUpdate(
      { userId: user.id },
      {
        $push: {
          messages: {
            $each: newMessages,
            $slice: -MAX_STORED_MESSAGES,
          },
        },
        $setOnInsert: { userId: user.id },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    return {
      reply,
      conversationId: user.id,
    };
  },

  async getHistory(userId: string) {
    const conversation = await ChatConversation.findOne({ userId }).lean();
    const messages = (conversation?.messages || []).slice(-MAX_STORED_MESSAGES).map((m) => ({
      role: m.role,
      content: m.content,
      createdAt: m.createdAt,
    }));
    return { messages };
  },

  async clearHistory(userId: string) {
    await ChatConversation.findOneAndUpdate(
      { userId },
      { $set: { messages: [] }, $setOnInsert: { userId } },
      { upsert: true }
    );
    return { cleared: true };
  },
};
