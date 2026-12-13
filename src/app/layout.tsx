import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Sidebar } from "@/components/layout/Sidebar";
import { ToastProvider } from "@/components/Toasts";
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
  title: "SponsorHub — Sponsorship Management & Fulfillment Analytics",
  description:
    "SponsorHub is a demonstration platform for managing sponsors, agreements, committed benefits, and fulfillment analytics. All data is synthetic and fictional.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} bg-slate-100 font-sans antialiased`}
      >
        <ToastProvider>
          <div className="flex min-h-screen">
            <Sidebar />
            <div className="flex min-w-0 flex-1 flex-col">
              <main className="flex-1 p-8">{children}</main>
              <footer className="border-t border-slate-200 px-8 py-3">
                <p className="text-xs text-slate-500">
                  Demo data is fictional. SponsorHub is an independent educational
                  software project.
                </p>
              </footer>
            </div>
          </div>
        </ToastProvider>
      </body>
    </html>
  );
}
