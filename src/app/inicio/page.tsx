import Link from "next/link";
import { requerirUsuario, tienePase, zona, type Modulo } from "@/lib/datos";
import { avanceChecklist, itemsAplicables, type EstadoItem, type ItemChecklist } from "@/lib/checklist";
import AvisoBreve from "@/components/AvisoBreve";

export const metadata = { title: "Inicio" };

type Stats = {
  por_modulo: Record<string, { nombre: string; respondidas: number; correctas: number; puntaje: number }>;
  por_eje: { modulo: string; eje: string; respondidas: number; puntaje: number }[];
  simulacros: number;
  estimado: { promedio: number; min: number; max: number } | null;
  practica_hoy: number;
};

export default async function Inicio() {
  const { supabase, perfil, empleo } = await requerirUsuario();
  const [{ data: stats }, { data: modulos }, { data: items }, { data: marcas }, { data: intentos }] = await Promise.all([
    supabase.rpc("get_stats"),
    supabase.from("modules").select("*").eq("activo", true).order("orden"),
    supabase.from("checklist_items").select("*").order("orden"),
    supabase.from("user_checklist").select("item_id, estado").eq("user_id", perfil.id),
    supabase.from("attempts").select("id, modo, module_slug, inicio, fin, puntaje_global").eq("user_id", perfil.id)
      .order("inicio", { ascending: false }).limit(5),
  ]);
  const s = stats as Stats | null;
  const minimo = empleo?.minimo_aprobatorio ?? 60;
  const estados: Record<number, EstadoItem> = {};
  (marcas ?? []).forEach((m) => (estados[m.item_id] = m.estado));
  const aplicables = itemsAplicables((items as ItemChecklist[]) ?? [], empleo?.tipo);
  const avance = avanceChecklist(aplicables, estados);
  const pase = tienePase(perfil);
  const z = s?.estimado ? zona(s.estimado.promedio, minimo) : null;
  const debiles = (s?.por_eje ?? []).filter((e) => e.respondidas >= 3 && e.puntaje < 60).slice(0, 3);

  return (
    <div className="space-y-5">
      <div>
        <p className="text-sm text-suave">Hola, {perfil.nombre?.split(" ")[0] ?? "docente"}</p>
        <h1 className="titulo">{empleo?.nombre}</h1>
        <p className="text-sm text-suave">
          Mínimo aprobatorio de referencia para tu empleo: {minimo}/100 ·{" "}
          <Link href="/bienvenida" className="underline">cambiar empleo</Link>
        </p>
      </div>

      <section className="tarjeta space-y-3">
        <h2 className="font-semibold">Puntaje estimado</h2>
        {s?.estimado && z ? (
          <>
            <p className={`text-4xl font-bold ${z.color}`}>
              {s.estimado.min}–{s.estimado.max}
              <span className="ml-2 text-base font-normal text-suave">/ 100</span>
            </p>
            <p className={`text-sm ${z.color}`}>{z.texto}. Basado en tus últimos {s.simulacros} simulacro(s).</p>
          </>
        ) : (
          <p className="text-suave">Haz un simulacro completo para ver tu rango estimado.</p>
        )}
        <AvisoBreve texto="Estimación propia y no verificable. No predice el resultado real del concurso ni tiene relación con la CNSC." />
        <div className="grid gap-3 sm:grid-cols-2">
          <Link href="/practica" className="btn-secundario">Practicar por módulo</Link>
          <Link href="/simulacro" className="btn-primario">Simulacro completo</Link>
        </div>
      </section>

      <section className="tarjeta space-y-3">
        <h2 className="font-semibold">Tu desempeño por módulo</h2>
        <ul className="space-y-3">
          {(modulos as Modulo[] ?? []).map((m) => {
            const d = s?.por_modulo?.[m.slug];
            const p = d?.puntaje ?? 0;
            return (
              <li key={m.slug}>
                <Link href={`/practica/${m.slug}`} className="block">
                  <div className="flex justify-between text-sm">
                    <span>{m.nombre}</span>
                    <span className="text-suave">{d ? `${p}% · ${d.respondidas} resp.` : "sin datos"}</span>
                  </div>
                  <div className="mt-1 h-2 rounded-full bg-stone-100">
                    <div className={`h-2 rounded-full ${p >= 70 ? "bg-ok" : p >= minimo ? "bg-alerta" : "bg-error"}`}
                      style={{ width: `${d ? Math.max(p, 3) : 0}%` }} />
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
        {debiles.length > 0 && (
          <p className="text-sm text-suave">
            Para reforzar: {debiles.map((e) => `${e.eje} (${e.modulo})`).join(", ")}.
          </p>
        )}
      </section>

      <div className="grid gap-4 sm:grid-cols-2">
        <Link href="/checklist" className="tarjeta block">
          <h2 className="font-semibold">Checklist de inscripción</h2>
          <p className="mt-1 text-3xl font-bold text-acento">{avance}%</p>
          <p className="text-sm text-suave">Marca lo que ya tienes y lo que ya subiste a SIMO.</p>
        </Link>
        <Link href="/plan" className="tarjeta block">
          <h2 className="font-semibold">Tu plan</h2>
          <p className="mt-1 text-xl font-bold">{pase ? "Pase activo" : "Gratis"}</p>
          <p className="text-sm text-suave">
            {pase ? "Práctica y simulacros ilimitados." : `Hoy llevas ${s?.practica_hoy ?? 0} preguntas de práctica.`}
          </p>
        </Link>
      </div>

      {intentos && intentos.length > 0 && (
        <section className="tarjeta">
          <h2 className="mb-2 font-semibold">Últimos intentos</h2>
          <ul className="divide-y divide-linea text-sm">
            {intentos.map((a) => (
              <li key={a.id} className="flex items-center justify-between py-2">
                <span>
                  {a.modo === "simulacro" ? "Simulacro completo" : `Práctica · ${(modulos as Modulo[] ?? []).find((m) => m.slug === a.module_slug)?.nombre ?? ""}`}
                  <span className="block text-xs text-suave">{new Date(a.inicio).toLocaleDateString("es-CO")}</span>
                </span>
                <Link className="font-semibold text-acento" href={a.fin ? `/resultado/${a.id}` : `/intento/${a.id}`}>
                  {a.fin ? `${a.puntaje_global ?? 0}` : "Continuar"}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <form action="/salir" method="post">
        <button className="text-sm text-suave underline">Cerrar sesión</button>
      </form>
    </div>
  );
}
