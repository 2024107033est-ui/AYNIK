import type { Metadata } from "next";
import Link from "next/link";
import { Brand } from "@aynik/ui";
import "./globals.css";
import { AccountNavigation } from "../components/account-navigation";
export const metadata: Metadata = {
  title: "AYNIK | Encuestas colaborativas",
  description: "Escucha, conecta y construye con tu comunidad.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body>
        <header>
          <Link href="/" aria-label="AYNIK inicio">
            <Brand />
          </Link>
          <AccountNavigation />
        </header>
        <main>{children}</main>
        <footer>AYNIK · Las mejores decisiones se construyen juntos.</footer>
      </body>
    </html>
  );
}
