import type { Metadata, Viewport } from "next";
import { DM_Sans, IBM_Plex_Mono, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/providers";
import { env } from "@/lib/env";

const dmSans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-dm-sans",
  display: "swap",
});

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-ibm-plex-mono",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(env.appUrl),
  title: {
    default: "LOOPWISE — Doorstep waste collection & recycling",
    template: "%s · LOOPWISE",
  },
  description:
    "LOOPWISE connects households and businesses with verified operators for doorstep recyclable waste collection, transparent pricing and tracked recycling.",
  applicationName: "LOOPWISE",
  keywords: ["waste collection", "recycling", "LOOPWISE", "doorstep pickup", "sustainability"],
  openGraph: {
    type: "website",
    siteName: "LOOPWISE",
    title: "LOOPWISE — Doorstep waste collection & recycling",
    description:
      "Request a pickup, track collection, pay securely and follow your waste to recycling — all in one place.",
    images: [
      {
        url: "/images/hero-green-waste-truck.jpg",
        width: 1600,
        height: 900,
        alt: "A lime-green waste collection truck and uniformed worker with a green bin on a sunny modern city street",
      },
    ],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#163B32",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${dmSans.variable} ${plusJakartaSans.variable} ${ibmPlexMono.variable}`}
      suppressHydrationWarning
    >
      <body className="min-h-screen bg-background font-sans text-foreground antialiased">
        <a
          href="#main-content"
          className="sr-only z-[100] focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:rounded-lg focus:bg-forest focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-limestone focus:outline-none focus:ring-3 focus:ring-lime"
        >
          Skip to main content
        </a>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
