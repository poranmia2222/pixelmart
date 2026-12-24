import type { Metadata } from "next";

import { InfoPage } from "@/components/home/info-page";

export const metadata: Metadata = {
  title: "About — PixelMart",
  description: "How PixelMart connects buyers with independent digital-asset creators.",
};

export default function AboutPage() {
  return (
    <InfoPage
      eyebrow="About"
      title="A curated marketplace for digital assets"
      intro="PixelMart connects designers, developers, and teams with reviewed UI kits, website templates, source code starters, illustrations, and presentation assets."
      sections={[
        {
          heading: "How the marketplace works",
          paragraphs: [
            "Independent creators apply to sell on PixelMart. Approved sellers upload a public preview image and a private digital file, then submit each listing for administrative review before it appears in the public catalog.",
            "Buyers browse approved listings, compare ratings and formats, and pay in USD through Stripe. Completed purchases grant access to downloadable files from the buyer dashboard.",
          ],
        },
        {
          heading: "Creator revenue",
          paragraphs: [
            "Sellers keep 90% of each completed sale; PixelMart retains a 10% platform fee. Seller earnings and order-level fee breakdowns are available in the Seller Studio.",
          ],
        },
        {
          heading: "Quality and moderation",
          paragraphs: [
            "Administrators review seller applications and product submissions, manage product visibility, moderate orders and payments, and can suspend accounts that violate marketplace standards.",
          ],
        },
      ]}
    />
  );
}
