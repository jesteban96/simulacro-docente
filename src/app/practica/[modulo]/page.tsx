import { notFound } from "next/navigation";
import Link from "next/link";
import { requerirUsuario, obtenerAjustes, tienePase, type Modulo } from "@/lib/datos";
import BotonIniciar from "@/components/BotonIniciar";
import AvisoBreve from "@/components/AvisoBreve";

export default async function PracticaModulo({ params }: { params: Promise<{ modulo: string }> }) {
  const { modulo } = await params;
  const { supabase, perfil, empleo } = await requerirUsuario();
  const { data: m } = await supabase.from("modules").select("*").eq("slug", modulo).single<Modulo>();
  if (!m) notFound();
  const { data: ejes } = await supabase.from("topics").select("nombre, empleos").eq("module_slug", modulo).order("id");
  const ajustes = await obtenerAjustes();
  const lista = (ejes ?? []).filter((e) => !e.empleos || (empleo && e.empleos.includes(empleo.slug)));
  return (
    <div className="space-y-4">
      <Link href="/practica" className="text-sm text-suave">← Módulos</Link>
      <h1 className="titulo">{m.nombre}</h1>
      <p className="text-suave">{m.descripcion}</p>
      {m.slug === "disciplinar" && <p className="text-sm">Empleo: <strong>{empleo?.nombre}</strong></p>}
      <div className="tarjeta space-y-3">
        <h2 className="font-semibold">Ejes</h2>
        <ul className="flex flex-wrap gap-2 text-sm">
          {lista.map((e) => <li key={e.nombre} className="rounded-full bg-stone-100 px-3 py-1">{e.nombre}</li>)}
        </ul>
        <p className="text-sm text-suave">
          {tienePase(perfil)
            ? `Cada práctica trae ${ajustes.preguntas_por_practica} preguntas.`
            : `Plan gratis: hasta ${ajustes.limite_practica_gratis_diaria} preguntas de práctica por día.`}
        </p>
        <BotonIniciar modo="practica" modulo={m.slug} texto="Comenzar práctica" />
      </div>
      <AvisoBreve />
    </div>
  );
}
