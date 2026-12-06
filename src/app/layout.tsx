import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Inter } from "next/font/google";
import "./globals.css";

// latin-ext is required for Turkish characters (ğ ş ı İ ö ü ç).
const serif = Cormorant_Garamond({
  variable: "--font-serif-display",
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600"],
});

const sans = Inter({
  variable: "--font-sans-body",
  subsets: ["latin", "latin-ext"],
});

export const metadata: Metadata = {
  title: "Küp Testi — bir hayal oyunu",
  description:
    "1995'te çıkan bir kitabın hayal oyunu. Çölde, kendi hayal gücünle yürü; bilimsel bir test değil, kendine bakmak için bir davet.",
  openGraph: {
    title: "Küp Testi — bir hayal oyunu",
    description: "Çölde bir küp, bir bahçe, bir at, bir fırtına. Zihninde ne çiziyorsun?",
    locale: "tr_TR",
    type: "website",
    // TODO: static share image from the art director -> /og.png
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#f4e9e1",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="tr" className={`${serif.variable} ${sans.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
