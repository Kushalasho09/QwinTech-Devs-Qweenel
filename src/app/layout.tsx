import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Geist_Mono } from "next/font/google";
import Script from "next/script";
import { SplashScreen } from "@/components/splash-screen";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://qweenel.in"),
  title: "Qweenel | PG & Mess WhatsApp Automation",
  description:
    "Automated WhatsApp meal polls, weekly menu planner, room occupancy, and electricity billing for PGs by Qwintech Devs.",
  applicationName: "Qweenel",
  openGraph: {
    type: "website",
    url: "https://qweenel.in",
    siteName: "Qweenel",
    title: "Qweenel | PG & Mess WhatsApp Automation",
    description:
      "Automated WhatsApp meal polls, weekly menu planner, room occupancy, and electricity billing for PGs by Qwintech Devs.",
    images: [
      {
        url: "/og-preview.png",
        width: 1200,
        height: 630,
        alt: "Qweenel | PG & Mess WhatsApp Automation",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Qweenel | PG & Mess WhatsApp Automation",
    description:
      "Automated WhatsApp meal polls, weekly menu planner, room occupancy, and electricity billing for PGs by Qwintech Devs.",
    images: ["/og-preview.png"],
  },
  appleWebApp: {
    capable: true,
    title: "Qweenel",
    statusBarStyle: "default",
  },
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/api/pwa-icon?size=192", sizes: "192x192", type: "image/png" },
      { url: "/api/pwa-icon?size=512", sizes: "512x512", type: "image/png" },
    ],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${jakarta.variable} ${geistMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full bg-background text-foreground selection:bg-[var(--fy-soft)] selection:text-[var(--fy-text)]">
        <SplashScreen>{children}</SplashScreen>
        <Script
          src="https://checkout.razorpay.com/v1/checkout.js"
          strategy="afterInteractive"
        />
      </body>
    </html>
  );
}
