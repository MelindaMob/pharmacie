import type { Metadata } from "next";
import { Bricolage_Grotesque, DM_Sans } from "next/font/google";
import Header from "@/components/Header";
import AuthRedirectHandler from "@/components/AuthRedirectHandler";
import "./globals.css";

const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  weight: ["600", "800"],
  variable: "--font-display",
});

const dmSans = DM_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  variable: "--font-body",
});

export const metadata: Metadata = {
  title: "Secretar.IA Pharmacie — la téléphoniste virtuelle de votre pharmacie",
  description:
    "Une assistante vocale qui décroche pour votre pharmacie, répond aux patients et vous transmet l'essentiel.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="fr"
      className={`${bricolage.variable} ${dmSans.variable} h-full antialiased`}
    >
      <body
        className={`${bricolage.variable} ${dmSans.variable} font-[family-name:var(--font-body)] min-h-full flex flex-col`}
      >
        <AuthRedirectHandler />
        <Header />
        {children}
      </body>
    </html>
  );
}
