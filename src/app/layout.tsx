import type { Metadata, Viewport } from "next";
import { Fraunces, Inter } from "next/font/google";
import "./globals.css";

/** Typographie premium : Fraunces (display, éditorial) + Inter (sans, lisibilité). */
const display = Fraunces({
  subsets: ["latin"],
  weight: ["400", "600", "900"],
  style: ["normal", "italic"],
  variable: "--font-display",
  display: "swap",
});

const sans = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

// Même préfixe que les assets (voir src/lib/assets.ts) pour un déploiement
// éventuel sous un sous-chemin.
const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export const metadata: Metadata = {
  metadataBase: new URL("https://baldoria.example"),
  title: "Baldoria — Pizza al taglio au feu de bois",
  description:
    "Une pizzeria artisanale à Paris. Descendez la rue, entrez, et regardez votre pizza naître sous vos yeux avant d'être cuite au feu de bois.",
  keywords: [
    "pizzeria",
    "pizza",
    "feu de bois",
    "al taglio",
    "napolitaine",
    "Paris",
    "Baldoria",
  ],
  openGraph: {
    title: "Baldoria — Pizza al taglio au feu de bois",
    description:
      "Une expérience immersive : entrez dans la pizzeria et assistez à la préparation de votre pizza.",
    type: "website",
    locale: "fr_FR",
    images: [`${basePath}/assets/og.jpg`],
  },
  twitter: {
    card: "summary_large_image",
    title: "Baldoria — Pizza al taglio au feu de bois",
    description: "Entrez dans la pizzeria et regardez votre pizza naître.",
    images: [`${basePath}/assets/og.jpg`],
  },
};

export const viewport: Viewport = {
  themeColor: "#0a0705",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="fr" className={`${display.variable} ${sans.variable}`}>
      <body>{children}</body>
    </html>
  );
}
