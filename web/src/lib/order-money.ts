import type { OrderDetail } from "./orders";

export interface NetOrderAmounts {
  grossPaid: number;
  refunded: number;
  netGross: number;
  platformFee: number;
  sellerEarning: number;
}

export const formatMoney = (amount: number, currency = "usd"): string =>
  (amount / 100).toLocaleString("en-US", {
    style: "currency",
    currency: currency.toUpperCase(),
  });

/** Mirrors calculateOrderAmounts() in api/src/modules/orders/order.service.ts. */
export const calculatePlatformFee = (totalAmount: number): number =>
  Math.floor((totalAmount + 5) / 10);

/**
 * Computes settled amounts in integer minor units using the same rules as
 * getSellerEarnings() in the backend: pending/failed orders are not settled,
 * refunded orders contribute zero net revenue, and partial refunds re-split
 * the remaining amount 10%/90% with half-up rounding.
 */
export const netOrderAmounts = (
  order: Pick<
    OrderDetail,
    | "totalAmount"
    | "platformFee"
    | "sellerEarning"
    | "refundedAmount"
    | "paymentStatus"
  >
): NetOrderAmounts => {
  const empty: NetOrderAmounts = {
    grossPaid: 0,
    refunded: 0,
    netGross: 0,
    platformFee: 0,
    sellerEarning: 0,
  };

  const total = Math.max(0, order.totalAmount || 0);

  if (order.paymentStatus === "paid") {
    return {
      grossPaid: total,
      refunded: 0,
      netGross: total,
      platformFee: order.platformFee,
      sellerEarning: order.sellerEarning,
    };
  }

  if (order.paymentStatus === "partially_refunded") {
    const refunded = Math.min(Math.max(order.refundedAmount || 0, 0), total);
    const netGross = Math.max(0, total - refunded);
    const platformFee = calculatePlatformFee(netGross);
    return {
      grossPaid: total,
      refunded,
      netGross,
      platformFee,
      sellerEarning: netGross - platformFee,
    };
  }

  if (order.paymentStatus === "refunded") {
    return {
      grossPaid: total,
      refunded: total,
      netGross: 0,
      platformFee: 0,
      sellerEarning: 0,
    };
  }

  return empty;
};

export const sumNetOrderAmounts = (
  orders: Array<
    Pick<
      OrderDetail,
      | "totalAmount"
      | "platformFee"
      | "sellerEarning"
      | "refundedAmount"
      | "paymentStatus"
    >
  >
): NetOrderAmounts =>
  orders.reduce<NetOrderAmounts>(
    (totals, order) => {
      const amounts = netOrderAmounts(order);
      return {
        grossPaid: totals.grossPaid + amounts.grossPaid,
        refunded: totals.refunded + amounts.refunded,
        netGross: totals.netGross + amounts.netGross,
        platformFee: totals.platformFee + amounts.platformFee,
        sellerEarning: totals.sellerEarning + amounts.sellerEarning,
      };
    },
    { grossPaid: 0, refunded: 0, netGross: 0, platformFee: 0, sellerEarning: 0 }
  );

export const paymentStatusHint = (status: string): string => {
  switch (status) {
    case "paid":
      return "Payment confirmed. Download available.";
    case "partially_refunded":
      return "Partial refund issued. Download access retained.";
    case "pending":
      return "Awaiting Stripe payment confirmation.";
    case "failed":
      return "Payment failed or checkout expired. No access.";
    case "refunded":
      return "Fully refunded. Download access revoked.";
    default:
      return "";
  }
};
