import type { Metadata, Viewport } from "next";
import { Tomorrow, Space_Grotesk, Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import "./komando-ui.css";
import "./light.css";
import "./light-controls.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const tomorrow = Tomorrow({
  variable: "--font-komando-display",
  subsets: ["latin"],
  weight: "900",
  style: "italic",
  display: "swap",
});

const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains",
  subsets: ["latin"],
  weight: ["400", "500"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "KOMANDO BATAM",
  description:
    "Komunitas Andalan Driver Online (Komando) Batam — Tidak Harus Sedarah Untuk Bersaudara, Salam Satu Aspal",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    title: "KOMANDO",
    statusBarStyle: "black-translucent",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#f4f8ff",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="id"
      className={`${inter.variable} ${tomorrow.variable} ${spaceGrotesk.variable} ${jetbrainsMono.variable} antialiased`}
    >
      <body>{children}</body>
    </html>
  );
}
