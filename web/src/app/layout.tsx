import { Suspense } from "react";
import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import "react-toastify/dist/ReactToastify.css";
import { AuthNav } from "@/components/auth-nav";
import { SupportChat } from "@/components/chat/support-chat";
import { ToastProvider } from "@/components/toast-provider";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "PixelMart — Crafted digital assets for teams who ship fast",
  description:
    "Curated UI kits, website templates, source code starters, illustrations, and pitch decks from independent designers and engineers.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-zinc-50 text-zinc-950 dark:bg-black dark:text-zinc-50">
        <Suspense fallback={null}>
          <AuthNav />
        </Suspense>
        <ToastProvider />
        <div className="flex-1">{children}</div>
        <SupportChat />
      </body>
    </html>
  );
}
