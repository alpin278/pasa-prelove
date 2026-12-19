import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { Navbar } from "@/components/Navbar";
import { AuthMinimalHeader } from "@/components/auth/AuthMinimalHeader";
import { Footer } from "@/components/Footer";
import { MobileBottomNav } from "@/components/MobileBottomNav";
import { GlobalModals } from "@/components/GlobalModals";
import { PwaInstall } from "@/components/PwaInstall";
import { getDonationLeaderboard } from "@/lib/queries";
import { SITE_URL } from "@/lib/constants";

const bricolage = localFont({
  src: "../fonts/bricolage-grotesque.woff2",
  weight: "200 800",
  variable: "--font-bricolage",
  display: "swap",
});

const plusJakarta = localFont({
  src: "../fonts/plus-jakarta-sans.woff2",
  weight: "200 800",
  variable: "--font-jakarta",
  display: "swap",
});

const DEFAULT_TITLE =
  "Pasa Prelove — Jual Beli Barang Bekas Berkualitas Kota Padang";
const DEFAULT_DESCRIPTION =
  "Pasa Prelove adalah marketplace barang preloved Kota Padang. Temukan barang bekas berkualitas di 11 kecamatan Padang, cek kondisi langsung, COD dan cek barang langsung, dan jual beli mudah via WhatsApp.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: DEFAULT_TITLE,
    template: "%s | Pasa Prelove",
  },
  description: DEFAULT_DESCRIPTION,
  alternates: {
    canonical: SITE_URL,
  },
  openGraph: {
    type: "website",
    locale: "id_ID",
    url: SITE_URL,
    siteName: "Pasa Prelove",
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
    images: [
      {
        url: "/opengraph-image",
        width: 1200,
        height: 630,
        alt: "Pasa Prelove — Marketplace Barang Preloved Kota Padang",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
    images: ["/twitter-image"],
  },
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    title: "Pasa",
    statusBarStyle: "default",
  },
  icons: {
    apple: "/apple-touch-icon.png",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#3aa3ae" },
    { media: "(prefers-color-scheme: dark)", color: "#0c1b1e" },
  ],
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const leaderboard = await getDonationLeaderboard(10);

  return (
    <html
      lang="id"
      className={`${bricolage.variable} ${plusJakarta.variable}`}
    >
      <body className="min-h-screen flex flex-col bg-page text-ink antialiased">
        <Navbar />
        <AuthMinimalHeader />
        <main className="flex-1">{children}</main>
        <Footer />
        <MobileBottomNav />
        <GlobalModals leaderboard={leaderboard} />
        <PwaInstall />
      </body>
    </html>
  );
}
