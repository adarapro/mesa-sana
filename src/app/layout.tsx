import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, Playfair_Display } from "next/font/google";
import "./globals.css";
import { PwaRegistrar } from "@/components/pwa/PwaRegistrar";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-jakarta",
  display: "swap",
});

const playfair = Playfair_Display({
  subsets: ["latin"],
  weight: ["600", "700"],
  style: ["normal", "italic"],
  variable: "--font-editorial",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Mesa Sana — Recetario Interactivo Sin Gluten, Sin Azúcar y Antiinflamatorio",
  description:
    "105 recetas chilenas reales (Diabéticos, Antiinflamatorio & Hígado Graso y Panadería Sin Gluten), Menú Semanal de 5 comidas y Mi Libreta de Control en tu celular.",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: "/icons/app-icon-64.png",
    apple: "/icons/app-icon-180.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#113726",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-CL" className={`${jakarta.variable} ${playfair.variable}`}>
      <body className="font-[family-name:var(--font-jakarta)] antialiased selection:bg-[#b7e567] selection:text-[#113726]">
        <PwaRegistrar />
        {children}
      </body>
    </html>
  );
}
