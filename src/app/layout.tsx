import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Geist_Mono } from "next/font/google";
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
  title: "Qweenel | PG & Mess WhatsApp Automation",
  description:
    "Automated WhatsApp meal polls, weekly menu planner, room occupancy, and electricity billing for PGs by Qwintech Devs.",
  applicationName: "Qweenel",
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
      </body>
    </html>
  );
}
