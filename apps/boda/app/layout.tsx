import type { Metadata, Viewport } from "next";
import "@/visual/fuentes-base";
import "./globals.css";

export const metadata: Metadata = {
  title: "Borja & Anne · 26 de junio de 2027",
  description: "Invitación de boda de Borja y Anne.",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#f4efe6" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // algunos navegadores (p. ej. el de Google en iPhone) añaden atributos propios a <html>: no es un error de la página
    <html lang="es" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
