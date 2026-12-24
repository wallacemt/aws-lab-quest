import type { Metadata } from "next";
import { Instrument_Serif, Inter, Nunito_Sans, Press_Start_2P } from "next/font/google";
import "./globals.css";
import { Providers } from "@/stores/providers";
import { cn } from "@/lib/utils";
import { TooltipProvider } from "@/components/ui/tooltip";
import { TownCursor } from "@/components/town/TownCursor";
import { CookieBanner } from "@/components/ui/cookie-banner";
import Script from "next/script";

const inter = Inter({ subsets: ["latin"], variable: "--font-sans" });
const umamiWebsiteId = process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID;
const umamiScriptUrl =
  process.env.NEXT_PUBLIC_UMAMI_SCRIPT_URL || "https://analytics.wallacedev.com.br/script.js";

const pixelFont = Press_Start_2P({
  variable: "--font-pixel",
  subsets: ["latin"],
  weight: "400",
});

const bodyFont = Nunito_Sans({
  variable: "--font-body",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const displayFont = Instrument_Serif({
  variable: "--font-display",
  subsets: ["latin"],
  weight: "400",
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.APP_URL || "http://localhost:3000"),
  title: {
    default: "AWS Quest",
    template: "%s | AWS Quest",
  },
  description: "Gamificacao retro para AWS, quests, badges, historico e leaderboard.",
  applicationName: "AWS Quest",
  keywords: [
    "aws",
    "aws labs",
    "gamificacao",
    "cloud learning",
    "certificacao aws",
    "quest",
    "leaderboard",
    "badges",
    "retro learning",
  ],
  authors: [{ name: "AWS  Quest Team" }],
  creator: "AWS  Quest",
  publisher: "AWS  Quest",
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  openGraph: {
    type: "website",
    locale: "pt_BR",
    url: "/",
    title: "AWS Quest - Gamificacao Retro para Labs AWS",
    description: "Treine laboratorios AWS com quests tematicas, XP, badges e ranking.",
    siteName: "AWS Quest",
  },
  twitter: {
    card: "summary_large_image",
    title: "AWS Quest",
    description: "Estude AWS em formato de jogo com quests, XP e leaderboard.",
    images: ["/icon.png"],
  },
  icons: {
    icon: [
      {
        url: "/android-chrome-512x512.png",
        sizes: "512x512",
        type: "image/png",
      },
      {
        url: "/favicon.ico",
      },
    ],
    apple: [
      {
        url: "/icon.png",
        sizes: "180x180",
        type: "image/png",
      },
    ],
    shortcut: "/favicon.ico",
  },
  manifest: "/manifest.webmanifest",
  alternates: {
    canonical: "/",
  },
  category: "education",
  classification: "AWS Learning Gamification",
  referrer: "origin-when-cross-origin",
  other: {
    "mobile-web-app-capable": "yes",
    "apple-mobile-web-app-capable": "yes",
    "apple-mobile-web-app-status-bar-style": "black-translucent",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR" suppressHydrationWarning className={cn("font-sans", inter.variable)}>
      <body
        className={`${pixelFont.variable} ${bodyFont.variable} ${displayFont.variable} antialiased`}
      >
        <TooltipProvider>
          <Providers>{children}</Providers>
        </TooltipProvider>
        <CookieBanner />
        <TownCursor />
        {umamiWebsiteId && (
          <Script
            src={umamiScriptUrl}
            data-website-id={umamiWebsiteId}
            data-domains="awslq.wallacedev.com.br"
            data-do-not-track="true"
            data-exclude-search="true"
            data-exclude-hash="true"
            strategy="afterInteractive"
          />
        )}
        {umamiWebsiteId && (
          <Script
            src="https://analytics.wallacedev.com.br/recorder.js"
            data-website-id={umamiWebsiteId}
            strategy="afterInteractive"
          />
        )}
      </body>
    </html>
  );
}
