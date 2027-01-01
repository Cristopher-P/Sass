import type { Metadata, Viewport } from "next";
import { Barlow, Barlow_Condensed, Fira_Code } from "next/font/google";
import { PwaRegistrar } from "@/components/PwaRegistrar";
import "./globals.css";

const barlow = Barlow({
  variable: "--font-barlow",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const barlowCondensed = Barlow_Condensed({
  variable: "--font-barlow-condensed",
  subsets: ["latin"],
  weight: ["600", "700", "800"],
});

const firaCode = Fira_Code({
  variable: "--font-fira-code",
  subsets: ["latin"],
  weight: ["500", "700"],
});

export const metadata: Metadata = {
  title: "Kualli AutoTrack — Telemetría de Piso y Custodia Fotográfica Automotriz",
  description:
    "Sistema operativo de bahía y rastreo fotográfico en vivo por WhatsApp para estudios de Detailing, PPF, Cerámico, Hojalatería y Mecánica en México.",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "AutoTrack",
  },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#0B0E13" },
    { media: "(prefers-color-scheme: dark)", color: "#0B0E13" },
  ],
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="es-MX"
      className={`${barlow.variable} ${barlowCondensed.variable} ${firaCode.variable} h-full antialiased`}
    >
      <body className="min-h-svh flex flex-col bg-[#ECEEF2] text-[#0B0E13]">
        <PwaRegistrar />
        {children}
      </body>
    </html>
  );
}
