import type { Metadata } from "next";
import { Inter } from "next/font/google";

import { Toaster } from "@/components/ui/sonner";

import "./globals.css";

const inter = Inter({
  subsets: ["latin", "cyrillic"],
  display: "swap",
  variable: "--font-inter",
});

export const metadata: Metadata = {
  title: {
    default: "Northwind HR",
    template: "%s — Northwind HR",
  },
  description: "Internal HR panel for Northwind Labs",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${inter.variable} ${inter.className} h-full`}>
      <body className="min-h-svh bg-neutral text-on-surface antialiased">
        {children}
        <Toaster />
      </body>
    </html>
  );
}
