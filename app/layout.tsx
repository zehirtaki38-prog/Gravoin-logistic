import type { Metadata } from "next";
import { Inter, Cairo, Roboto_Mono } from "next/font/google";
import "./globals.css";
import "./rtl.css";
import { LanguageProvider } from "@/contexts/language-context";
import { AuthBypass } from "@/components/auth-bypass";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
});

const cairo = Cairo({
  subsets: ["arabic"],
  variable: "--font-cairo",
});

const robotoMono = Roboto_Mono({
  subsets: ["latin"],
  variable: "--font-roboto-mono",
  display: 'swap',
});

export const metadata: Metadata = {
  title: "Gravion - Professional Resource Management",
  description: "Gravion - Advanced Quarry & Logistics Management System",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr" dir="ltr" suppressHydrationWarning>
      <body
        className={`${inter.variable} ${cairo.variable} ${robotoMono.variable} font-sans antialiased`}
      >
        <LanguageProvider>
          <AuthBypass>
            {children}
          </AuthBypass>
        </LanguageProvider>
      </body>
    </html>
  );
}
