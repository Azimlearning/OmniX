import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "OmniX",
  description: "OmniX — local-first AI creative super-tool",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      {/* suppressHydrationWarning: browser extensions (e.g. Grammarly) inject attributes like
          data-gr-ext-installed onto <body> before React hydrates, causing a harmless SSR/client
          attribute mismatch. This suppresses the warning for <body>'s own attributes ONLY — it does
          not hide real hydration bugs in the component tree below. */}
      <body className="min-h-full flex flex-col" suppressHydrationWarning>
        <header className="border-b p-4 flex gap-6">
          <strong>OmniX</strong>
          <nav className="flex gap-4">
            <Link href="/pdf">PDF</Link>
            <Link href="/video">Video</Link>
            <Link href="/image">Image</Link>
            <Link href="/face">Face</Link>
          </nav>
        </header>
        {children}
      </body>
    </html>
  );
}
