import type { Metadata, Viewport } from "next";
import { Outfit } from "next/font/google";
import { ClerkProvider } from "@clerk/nextjs";
import Navigation from "@/components/Navigation";
import PwaRegister from "@/components/PwaRegister";
import "./globals.css";

const outfit = Outfit({
  subsets: ["latin"],
  variable: "--font-outfit",
});

export const metadata: Metadata = {
  title: "Manage My Garage | AI-Powered Expense Tracker",
  description: "Eliminate manual data entry. Scan automotive receipts and track expenses with multimodal AI.",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "MyGarage",
  },
};

export const viewport: Viewport = {
  themeColor: "#08090d",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <ClerkProvider>
      <html lang="en" className={`${outfit.variable} h-full antialiased dark`}>
        <head>
          <link rel="icon" href="/favicon.ico" />
          <meta name="apple-mobile-web-app-capable" content="yes" />
        </head>
        <body className="min-h-full bg-background text-foreground font-sans flex flex-col antialiased">
          {/* PWA Service Worker & FCM Client Registration */}
          <PwaRegister />

          {/* Mobile-first centered layout */}
          <div className="flex-1 flex flex-col w-full max-w-md mx-auto relative px-4 pt-20 pb-24 min-h-screen">
            <Navigation />
            <main className="flex-1 w-full flex flex-col">
              {children}
            </main>
          </div>
        </body>
      </html>
    </ClerkProvider>
  );
}
