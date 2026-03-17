import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "TechParq — Sistema de Gestión de Parqueadero",
  description:
    "Sistema web inteligente para la gestión de parqueaderos. Controla entradas, salidas, tarifas, usuarios y reportes en tiempo real.",
  keywords: [
    "parqueadero",
    "gestión de parqueadero",
    "sistema de control",
    "parking management",
    "administración parqueadero",
    "TechParq",
  ],
  authors: [{ name: "Juan Taguado", url: "https://github.com/juantaguado" }],
  creator: "Juan Taguado",
  icons: {
    icon: "/icon-tech-tag.png",
    shortcut: "/icon-tech-tag.png",
    apple: "/icon-tech-tag.png",
  },
  openGraph: {
    title: "TechParq — Sistema de Gestión de Parqueadero",
    description:
      "Sistema web inteligente para la gestión de parqueaderos. Controla entradas, salidas, tarifas, usuarios y reportes en tiempo real.",
    type: "website",
    locale: "es_CO",
    siteName: "TechParq",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
