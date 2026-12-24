import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond } from "next/font/google";
import "./layers.css";
import "./globals.css";
import { AstryxRoot } from "./astryx-root";
import { StoreProvider } from "@/components/store/store-provider";
import { site } from "@/lib/site";

// Fallback display face until the licensed Godber files are added to /public/fonts.
const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: `${site.name} | Luxury Fashion, Bags, Shoes & Accessories in Nigeria`, template: `%s | ${site.name}` },
  description: site.description,
  applicationName: site.name,
  openGraph: {
    type: "website",
    siteName: site.name,
    locale: "en_NG",
    images: [{ url: "/brand/og-image.jpg", width: 1200, height: 630, alt: site.name }],
  },
  twitter: { card: "summary_large_image" },
  alternates: { canonical: "/" },
};

export const viewport: Viewport = {
  themeColor: "#000000",
};

const organizationJsonLd = {
  "@context": "https://schema.org",
  "@type": "ClothingStore",
  name: site.name,
  slogan: site.tagline,
  url: site.url,
  logo: `${site.url}/brand/logo-vertical.png`,
  image: `${site.url}/brand/og-image.jpg`,
  telephone: site.phones.map((p) => `+234${p.replace(/\D/g, "").slice(1)}`),
  areaServed: "NG",
  address: [
    { "@type": "PostalAddress", addressLocality: "Yenagoa", addressRegion: "Bayelsa", addressCountry: "NG" },
    { "@type": "PostalAddress", addressLocality: "Aba", addressRegion: "Abia", addressCountry: "NG" },
  ],
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en-NG" className={cormorant.variable}>
      <body className="min-h-dvh">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd) }} />
        <AstryxRoot>
          <StoreProvider>{children}</StoreProvider>
        </AstryxRoot>
      </body>
    </html>
  );
}
