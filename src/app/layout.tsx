import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Newsreader } from "next/font/google";
import { site } from "@/data/site";
import { isConfigured } from "@/lib/links";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
const newsreader = Newsreader({
  variable: "--font-newsreader",
  subsets: ["latin"],
  style: ["normal", "italic"],
});

const title = `${site.name} — ${site.role}`;
const description =
  "David Lee is a Computer Science graduate from Wheaton College building practical software and exploring AI-powered applications.";

export const metadata: Metadata = {
  ...(isConfigured(site.url) ? { metadataBase: new URL(site.url) } : {}),
  title,
  description,
  authors: [{ name: site.name }],
  keywords: ["David Lee", "software engineer", "full-stack", "AI engineering", "portfolio"],
  openGraph: {
    type: "website",
    title,
    description,
    siteName: site.name,
    locale: "en_US",
  },
  twitter: { card: "summary", title, description },
};

export const viewport: Viewport = {
  themeColor: "#f8f7f4",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${newsreader.variable} antialiased`}
    >
      <body className="min-h-screen bg-paper font-sans text-ink">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-ink focus:px-4 focus:py-2 focus:text-sm focus:text-paper"
        >
          Skip to content
        </a>
        {children}
      </body>
    </html>
  );
}
