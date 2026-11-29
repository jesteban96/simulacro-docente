import type { Metadata, Viewport } from "next";
import "./globals.css";
import Encabezado from "@/components/Encabezado";
import PieAviso from "@/components/PieAviso";
import RegistrarSW from "@/components/RegistrarSW";
import { obtenerAjustes } from "@/lib/datos";
import { AVISO_CORTO } from "@/lib/aviso";

export async function generateMetadata(): Promise<Metadata> {
  const { nombre_app } = await obtenerAjustes();
  return {
    title: { default: `${nombre_app} · práctica independiente`, template: `%s · ${nombre_app}` },
    description: `Simulacros de práctica para el concurso docente. ${AVISO_CORTO}`,
    applicationName: nombre_app,
    appleWebApp: { capable: true, title: nombre_app, statusBarStyle: "default" },
    openGraph: { description: `Simulacros de práctica para el concurso docente. ${AVISO_CORTO}` },
  };
}

export const viewport: Viewport = { themeColor: "#0f766e", width: "device-width", initialScale: 1 };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { nombre_app } = await obtenerAjustes();
  return (
    <html lang="es">
      <body className="flex min-h-dvh flex-col antialiased">
        <Encabezado nombreApp={nombre_app} />
        <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-6">{children}</main>
        <PieAviso />
        <RegistrarSW />
      </body>
    </html>
  );
}
