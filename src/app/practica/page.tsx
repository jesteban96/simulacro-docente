import Link from "next/link";
import { requerirUsuario, type Modulo } from "@/lib/datos";

export const metadata = { title: "Practicar" };

export default async function Practica() {
  const { supabase } = await requerirUsuario();
  const { data: modulos } = await supabase.from("modules").select("*").eq("activo", true).order("orden");
  return (
    <div className="space-y-4">
      <h1 className="titulo">Practicar por módulo</h1>
      <p className="text-suave">Preguntas con retroalimentación inmediata: ves la respuesta correcta, la explicación y la norma de referencia.</p>
      <div className="grid gap-3 sm:grid-cols-2">
        {(modulos as Modulo[] ?? []).map((m) => (
          <Link key={m.slug} href={`/practica/${m.slug}`} className="tarjeta block hover:border-acento">
            <h2 className="font-semibold">{m.nombre}</h2>
            <p className="mt-1 text-sm text-suave">{m.descripcion}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
