import Link from "next/link";
import { AVISO_CORTO } from "@/lib/aviso";

export default function PieAviso() {
  return (
    <footer className="mt-12 border-t border-linea bg-white">
      <div className="mx-auto max-w-3xl px-4 py-5 text-xs leading-relaxed text-suave">
        <p>
          <strong className="text-tinta">Aviso:</strong> {AVISO_CORTO}
        </p>
        <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
          <Link href="/acerca" className="underline">Acerca de esta herramienta</Link>
          <Link href="/terminos" className="underline">Términos y privacidad</Link>
          <a href="https://www.cnsc.gov.co" target="_blank" rel="noopener noreferrer" className="underline">
            Fuente oficial externa: cnsc.gov.co
          </a>
        </p>
      </div>
    </footer>
  );
}
