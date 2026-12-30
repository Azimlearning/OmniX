import type { Metadata } from "next";
import { Archivo_Black, Space_Mono, Work_Sans } from "next/font/google";
import Link from "next/link";
import { LogoutButton } from "@/components/auth/LogoutButton";
import { Onboarding } from "@/components/onboarding/Onboarding";
import { demoMode } from "@/lib/demo";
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
  title: "OmniX",
  description: "PDF, video, image and face tools in one private workspace.",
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
          <Link className="omnix-brand" href="/">OMNIX</Link>
          <ShellNav />
          <span className="omnix-spend">PERSONAL WORKSPACE</span>
          <LogoutButton />
        </header>
        {children}
        <Onboarding demo={demoMode()} />
      </body>
    </html>
  );
}
