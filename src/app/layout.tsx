import type { Metadata } from "next";
import { Bricolage_Grotesque, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { Navbar } from "@/components/Navbar";
import { AuthMinimalHeader } from "@/components/auth/AuthMinimalHeader";
import { Footer } from "@/components/Footer";
import { MobileBottomNav } from "@/components/MobileBottomNav";
import { GlobalModals } from "@/components/GlobalModals";
import { getDonationLeaderboard } from "@/lib/queries";
import { SITE_URL } from "@/lib/constants";

const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  weight: ["700", "800"],
  variable: "--font-bricolage",
  display: "swap",
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "600", "700"],
  variable: "--font-jakarta",
  display: "swap",
});

const DEFAULT_TITLE =
  "Pasa Prelove — Jual Beli Barang Bekas Berkualitas Kota Padang";
const DEFAULT_DESCRIPTION =
  "Pasa Prelove adalah marketplace barang preloved Kota Padang. Temukan barang bekas berkualitas di 11 kecamatan Padang, cek kondisi langsung, COD aman, dan jual beli mudah via WhatsApp.";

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
      </body>
    </html>
  );
}
