import type { Metadata } from "next";

import { InfoPage } from "@/components/home/info-page";

export const metadata: Metadata = {
  title: "Privacy Policy — PixelMart",
  description: "How PixelMart handles account, order, and payment data.",
};

export default function PrivacyPage() {
  return (
    <InfoPage
      eyebrow="Privacy"
      title="Privacy Policy"
      intro="This policy summarizes the data PixelMart processes to operate accounts, digital deliveries, and creator payouts."
      sections={[
        {
          heading: "Account information",
          paragraphs: [
            "Authentication is handled by Better Auth. We store your name, email address, profile photo, and optional profile fields you choose to provide, along with active session records.",
            "Passwords are never stored in plain text. Sign-in sessions can be revoked by signing out or by an administrator blocking an account.",
          ],
        },
        {
          heading: "Orders and payments",
          paragraphs: [
            "Checkout and payment processing are performed by Stripe. PixelMart stores order records, purchased product references, license type, payment status, and Stripe identifiers needed to fulfill downloads and issue refunds.",
          ],
        },
        {
          heading: "Uploaded assets",
          paragraphs: [
            "Public preview images are stored with the configured image host. Private digital product files are stored in the configured S3-compatible private bucket and are delivered through short-lived signed download links only to verified buyers.",
          ],
        },
        {
          heading: "Your controls",
          paragraphs: [
            "You can update your profile, photo, and password from Profile Settings. Contact the deployment operator for data deletion or export requests, subject to order and tax record obligations.",
          ],
        },
      ]}
    />
  );
}
