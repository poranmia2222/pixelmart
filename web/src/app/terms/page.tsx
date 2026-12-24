import type { Metadata } from "next";

import { InfoPage } from "@/components/home/info-page";

export const metadata: Metadata = {
  title: "Terms of Service — PixelMart",
  description: "Marketplace rules for buyers and sellers on PixelMart.",
};

export default function TermsPage() {
  return (
    <InfoPage
      eyebrow="Terms"
      title="Terms of Service"
      intro="These terms govern purchases, listings, and creator participation on PixelMart."
      sections={[
        {
          heading: "Accounts and eligibility",
          paragraphs: [
            "You must be able to enter into a binding agreement and provide accurate account information. Administrators may suspend or block accounts that violate these terms, attempt to bypass download controls, or interfere with marketplace operations.",
          ],
        },
        {
          heading: "Licensing and deliveries",
          paragraphs: [
            "Each purchase grants the license selected at checkout (Standard/Personal or Commercial). Digital files are delivered through signed download links after a completed payment. Redistribution, resale, or sharing of purchased files outside the scope of the selected license is prohibited.",
          ],
        },
        {
          heading: "Seller listings and revenue",
          paragraphs: [
            "Sellers must own or have rights to distribute the assets they upload and must submit accurate previews and file metadata. Listings require administrative approval before publication and return to moderation after substantive edits.",
            "PixelMart retains a 10% platform fee from each completed sale; sellers receive 90%. Payouts and refunds are processed according to the payment status recorded for each order.",
          ],
        },
        {
          heading: "Refunds and availability",
          paragraphs: [
            "Refund eligibility is evaluated for the specific order and processed through the original payment provider. Marketplace features and availability may change as the service is maintained and improved.",
          ],
        },
      ]}
    />
  );
}
