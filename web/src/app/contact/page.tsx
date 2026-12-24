import type { Metadata } from "next";

import { InfoPage } from "@/components/home/info-page";

export const metadata: Metadata = {
  title: "Contact & Support — PixelMart",
  description: "Where to get help with PixelMart orders, listings, and seller payouts.",
};

export default function ContactPage() {
  return (
    <InfoPage
      eyebrow="Contact & Support"
      title="Get help with your account or order"
      intro="Use the right dashboard for your request so our team can locate the relevant order, listing, or application quickly."
      sections={[
        {
          heading: "Buyer order issues",
          paragraphs: [
            "Sign in and open My Purchases in your buyer dashboard to review order status, receipts, and download links. Include the order ID when reporting a missing download or requesting a refund.",
          ],
        },
        {
          heading: "Seller and payout questions",
          paragraphs: [
            "Sellers can review sales, order statuses, and the 10% platform fee breakdown in Seller Studio → Orders and Earnings. Product edits and resubmissions for moderation are handled from Seller Studio → Products.",
          ],
        },
        {
          heading: "Applications and account access",
          paragraphs: [
            "Seller application status and rejection reasons are shown on the Become a Seller page. Password and profile changes are managed in Profile Settings.",
            "If your deployment has a dedicated support inbox, configure it in your deployment settings; this site does not publish an unmonitored contact address.",
          ],
        },
      ]}
    />
  );
}
