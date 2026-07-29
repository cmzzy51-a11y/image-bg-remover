import type { Metadata } from "next";
import { AuthProvider } from "@/context/AuthContext";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import "./globals.css";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://bg-remover.pages.dev";

export const metadata: Metadata = {
  title: "Free Background Remover - Remove Image Background Online",
  description: "Remove background from image online. Free credits for new users. AI-powered background removal with color replacement.",
  openGraph: { title: "Free Background Remover", description: "Remove image backgrounds instantly with AI.", type: "website", url: siteUrl, siteName: "BG Remover" },
  twitter: { card: "summary_large_image", title: "Free Background Remover", description: "Remove image backgrounds instantly with AI." },
  robots: { index: true, follow: true },
  alternates: { canonical: siteUrl },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-beige-50 text-warm-900">
        <AuthProvider>
          <Header />
          <main className="flex-1">{children}</main>
          <Footer />
        </AuthProvider>
      </body>
    </html>
  );
}