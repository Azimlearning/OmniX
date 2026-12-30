import type { Metadata } from "next";
import { Archivo_Black, Space_Mono, Work_Sans } from "next/font/google";
import Link from "next/link";
import { LogoMark } from "@/components/brand/Logo";
import { LogoutButton } from "@/components/auth/LogoutButton";
import { Onboarding } from "@/components/onboarding/Onboarding";
import { PUBLIC_SITE } from "@/lib/site";
import { ShellNav } from "@/components/shell/ShellNav";
import { ScrollProgress } from "@/components/shell/ScrollProgress";
import "./globals.css";

const archivoBlack = Archivo_Black({
  variable: "--font-archivo-black",
  weight: "400",
  subsets: ["latin"],
});

const workSans = Work_Sans({
  variable: "--font-work-sans",
  subsets: ["latin"],
});

const spaceMono = Space_Mono({
  variable: "--font-space-mono",
  weight: ["400", "700"],
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000"),
  title: "OmniX",
  description: PUBLIC_SITE
    ? "Free PDF, video and image tools. No account, and no watermark on your files."
    : "PDF, video, image and face tools in one private workspace.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${archivoBlack.variable} ${workSans.variable} ${spaceMono.variable} h-full antialiased`}
    >
      {/* suppressHydrationWarning: browser extensions (e.g. Grammarly) inject attributes like
          data-gr-ext-installed onto <body> before React hydrates, causing a harmless SSR/client
          attribute mismatch. This suppresses the warning for <body>'s own attributes ONLY — it does
          not hide real hydration bugs in the component tree below. */}
      <body className="omnix-app min-h-full flex flex-col" suppressHydrationWarning>
        <ScrollProgress />
        <header className="omnix-topbar">
          <Link className="omnix-brand" href="/"><LogoMark size={30} />OMNIX</Link>
          <ShellNav />
          <span className="omnix-spend">{PUBLIC_SITE ? "FREE, NO ACCOUNT" : "PERSONAL WORKSPACE"}</span>
          <LogoutButton />
        </header>
        {children}
        {PUBLIC_SITE && (
          <footer className="site-foot">
            <p><strong>Your files.</strong> Video, canvas and camera tools work inside your browser. PDF tools send your file to our server to do the work, and it is deleted within two days. Please keep very private documents off any public site.</p>
          </footer>
        )}
        <Onboarding />
      </body>
    </html>
  );
}
