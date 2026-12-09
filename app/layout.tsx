
import type {
  Metadata,
  Viewport
} from "next";

import "./globals.css";
import {headers} from "next/headers";
export const dynamic="force-dynamic";

import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import {AnalyticsConsent} from "@/components/analytics-consent";
import { Pwa } from "@/components/pwa";

export const metadata: Metadata = {
  ...(process.env.NEXT_PUBLIC_APP_URL?{metadataBase:new URL(process.env.NEXT_PUBLIC_APP_URL)}:{}),
  title: {
    default: "Karma Curated — What You Deserve",
    template: "%s | Karma Curated"
  },

  description:
    "Karma Curated is an independent platform for music, culture, streetwear and experiences from Malawi.",

  applicationName: "Karma Curated",

  manifest: "/manifest.webmanifest",

  icons: {
    icon: "/favicon.ico",
    apple: [{ url: "/brand/icon-180.png", sizes: "180x180", type: "image/png" }]
  },

  openGraph: {
    title: "Karma Curated — What You Deserve",
    description: "Music. Style. People. Malawi.",
    type: "website"
  }
};

export const viewport: Viewport = {
  themeColor: "#101010",
  width: "device-width",
  initialScale: 1
};

export default async function RootLayout({
  children
}: {
  children: React.ReactNode;
}) {
  await headers(); // Per-request nonce requires dynamic HTML; public catalogue data is cached separately.
  return (
    <html lang="en">
      <body>
        <a className="v14-skip" href="#main-content">Skip to content</a>
        <Pwa />
        <Header />

        {!process.env.DATABASE_URL && (
          <div className="demo-banner">
            PREVIEW MODE · LIVE ORDERS REQUIRE
            DATABASE AND PAYCHANGU
          </div>
        )}

        <div id="main-content" tabIndex={-1}>{children}</div>

        <Footer />
        <AnalyticsConsent />
      </body>
    </html>
  );
}
