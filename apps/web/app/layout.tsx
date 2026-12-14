import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { Brand } from "@aynik/ui";
import "./globals.css";
import { AccountNavigation } from "../components/account-navigation";
import { ServiceWorker } from "../components/service-worker";

export const metadata: Metadata = {
  title: "AYNIK | Encuestas colaborativas",
  description: "Escucha, conecta y construye con tu comunidad.",
  applicationName: "AYNIK",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    title: "AYNIK",
    statusBarStyle: "default",
  },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [
      { url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
};

export const viewport: Viewport = {
  themeColor: "#0d9488",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body>
        <a className="skip-link" href="#contenido">
          Saltar al contenido
        </a>
        <header>
          <Link href="/" aria-label="AYNIK inicio">
            <Brand />
          </Link>
          <AccountNavigation />
        </header>
        <main id="contenido" tabIndex={-1}>
          {children}
        </main>
        <footer>AYNIK · Las mejores decisiones se construyen juntos.</footer>
        <ServiceWorker />
      </body>
    </html>
  );
}
