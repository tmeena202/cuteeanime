import type { Metadata } from "next";
import Script from "next/script";
import { Space_Grotesk, Plus_Jakarta_Sans, Geist_Mono } from "next/font/google";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { AppShell } from "@/components/AppShell";
import { BackToTop } from "@/components/BackToTop";
import "./globals.css";

const spaceGrotesk = Space_Grotesk({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "cuteeanime — Anime Bookmarks, Editorial Reviews & Catalog",
    template: "%s — cuteeanime",
  },
  description:
    "Discover anime, track your watchlist with bookmarks, and read spoiler-safe community reviews on cuteeanime.",
  openGraph: {
    type: "website",
    siteName: "cuteeanime",
    title: "cuteeanime — Anime Bookmarks, Editorial Reviews & Catalog",
    description:
      "Discover anime, track your watchlist with bookmarks, and read spoiler-safe community reviews on cuteeanime.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

const themeInitScript = `
  (function() {
    try {
      var saved = localStorage.getItem('cutee_theme');
      if (saved !== 'paper') document.documentElement.classList.add('dark');
    } catch (e) {
      document.documentElement.classList.add('dark');
    }
  })();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${spaceGrotesk.variable} ${jakarta.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body
        suppressHydrationWarning
        className="flex min-h-full flex-col bg-paper text-ink"
      >
        <Script id="theme-init" strategy="beforeInteractive">
          {themeInitScript}
        </Script>
        <Header />
        <AppShell>{children}</AppShell>
        <Footer />
        <BackToTop />
      </body>
    </html>
  );
}
