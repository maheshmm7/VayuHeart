import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = { title: "VayuHearth — Your daily clean-air plan", description: "Practical air-quality actions for families and communities, with transparent scenarios and AI-assisted planning." };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en-GB"><body><a href="#main-workspace" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:bg-white focus:p-4">Skip to main workspace</a>{children}</body></html>;
}
