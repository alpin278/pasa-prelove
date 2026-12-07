import type { Metadata } from "next";
import { Bricolage_Grotesque, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { WelcomeModal } from "@/components/WelcomeModal";
import { FeedbackModal } from "@/components/FeedbackModal";
import {
  GlobalDonationConfirmModal,
  QrisZoomModal,
  SupportModal,
} from "@/components/SupportExperience";
import { MobileBottomNav } from "@/components/MobileBottomNav";
import { getCurrentUserAndProfile } from "@/lib/auth";
import { getDonationLeaderboard } from "@/lib/queries";
import { isAdminRole } from "@/lib/constants";

const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  variable: "--font-bricolage",
  display: "swap",
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-jakarta",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Pasa Prelove — Jual Beli Barang Bekas Berkualitas Kota Padang",
    template: "%s | Pasa Prelove",
  },
  description:
    "Platform jual beli barang preloved khusus Kota Padang. Cari barang dekat, bisa COD, dan hubungi penjual langsung lewat WhatsApp.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [{ user, profile }, leaderboard] = await Promise.all([
    getCurrentUserAndProfile(),
    getDonationLeaderboard(10),
  ]);
  const isAdminAccount = isAdminRole(profile?.role ?? profile?.peran);

  return (
    <html
      lang="id"
      className={`${bricolage.variable} ${plusJakarta.variable}`}
    >
      <body className="min-h-screen flex flex-col bg-page text-ink antialiased">
        <Navbar />
        <main className="flex-1">{children}</main>
        <Footer />
        <MobileBottomNav
          isLoggedIn={Boolean(user)}
          isAdmin={isAdminAccount}
        />
        <WelcomeModal />
        <FeedbackModal />
        <SupportModal leaderboard={leaderboard} />
        <GlobalDonationConfirmModal />
        <QrisZoomModal />
      </body>
    </html>
  );
}
