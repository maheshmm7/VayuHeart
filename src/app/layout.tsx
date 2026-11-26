import type { Metadata } from "next";
import { InitialSplashGate } from "@/components/brand/InitialSplashGate";
import "./globals.css";

export const metadata: Metadata = {
  title: "VayuHearth — Winter Smog & Urban Air Studio",
  description:
    "GenAI-powered assistant helping families and communities navigate severe winter smog with low-emission daily routines, indoor air quality hacks, and sustainable alternatives.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased selection:bg-blue-100 selection:text-[#1E3A8A]">
        <a
          href="#main-workspace"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-[10px] focus:bg-[#1E3A8A] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
        >
          Skip to main workspace
        </a>
        <InitialSplashGate>{children}</InitialSplashGate>
      </body>
    </html>
  );
}
