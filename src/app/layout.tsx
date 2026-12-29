import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Portal del Colaborador | Cesi Cake",
  description: "Portal institucional del equipo de Cesi Cake."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
