import Link from "next/link";
import { requerirUsuario, obtenerAjustes, formatoPesos } from "@/lib/datos";
import { AccionPago, AccionPregunta, AccionReporte, FormAjustes } from "./Acciones";

export const metadata = { title: "Administración" };

const TABS = [
  ["resumen", "Resumen"], ["pagos", "Pagos"], ["preguntas", "Preguntas"], ["reportes", "Reportes"], ["ajustes", "Ajustes"],
] as const;

export default async function Admin({ searchParams }: { searchParams: Promise<{ tab?: string; estado?: string }> }) {
  const { supabase } = await requerirUsuario({ soloAdmin: true });
  const { tab = "resumen", estado = "borrador" } = await searchParams;

  return (
    <div className="space-y-4">
      <h1 className="titulo">Administración</h1>
      <nav className="flex gap-2 overflow-x-auto text-sm">
        {TABS.map(([k, t]) => (
          <Link key={k} href={`/admin?tab=${k}`} className={`rounded-full px-3 py-1.5 ${tab === k ? "bg-acento text-white" : "bg-white border border-linea"}`}>{t}</Link>
        ))}
      </nav>
      {tab === "resumen" && <Resumen supabase={supabase} />}
      {tab === "pagos" && <Pagos supabase={supabase} />}
      {tab === "preguntas" && <Preguntas supabase={supabase} estado={estado} />}
      {tab === "reportes" && <Reportes supabase={supabase} />}
      {tab === "ajustes" && <FormAjustes ajustes={await obtenerAjustes()} />}
    </div>
  );
}

type SB = Awaited<ReturnType<typeof requerirUsuario>>["supabase"];

async function Resumen({ supabase }: { supabase: SB }) {
  const [u, a, s, pv, pp, q] = await Promise.all([
    supabase.from("profiles").select("*", { count: "exact", head: true }),
    supabase.from("attempts").select("*", { count: "exact", head: true }),
    supabase.from("attempts").select("*", { count: "exact", head: true }).eq("modo", "simulacro"),
    supabase.from("payments").select("valor").eq("estado", "verificado"),
    supabase.from("payments").select("*", { count: "exact", head: true }).eq("estado", "pendiente"),
    supabase.from("questions").select("module_slug, estado"),
  ]);
  const ingresos = (pv.data ?? []).reduce((s, p) => s + p.valor, 0);
  const banco = new Map<string, Record<string, number>>();
  (q.data ?? []).forEach((x) => {
    const m = banco.get(x.module_slug) ?? {};
    m[x.estado] = (m[x.estado] ?? 0) + 1;
    banco.set(x.module_slug, m);
  });
  const tarjetas = [
    ["Usuarios", u.count ?? 0], ["Intentos", a.count ?? 0], ["Simulacros", s.count ?? 0],
    ["Pagos verificados", (pv.data ?? []).length], ["Pagos pendientes", pp.count ?? 0], ["Ingresos", formatoPesos(ingresos)],
  ];
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {tarjetas.map(([t, v]) => (
          <div key={t} className="tarjeta"><p className="text-xs text-suave">{t}</p><p className="text-2xl font-bold">{v}</p></div>
        ))}
      </div>
      <div className="tarjeta">
        <h2 className="mb-2 font-semibold">Banco de preguntas</h2>
        <table className="w-full text-sm">
          <thead><tr className="text-left text-suave"><th>Módulo</th><th>Aprobadas</th><th>Borrador</th><th>Retiradas</th></tr></thead>
          <tbody>
            {[...banco.entries()].map(([m, c]) => (
              <tr key={m} className="border-t border-linea"><td className="py-1">{m}</td><td>{c.aprobada ?? 0}</td><td>{c.borrador ?? 0}</td><td>{c.retirada ?? 0}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

async function Pagos({ supabase }: { supabase: SB }) {
  const { data: pagos } = await supabase.from("payments").select("*").order("created_at", { ascending: false }).limit(100);
  const ids = [...new Set((pagos ?? []).map((p) => p.user_id))];
  const { data: perfiles } = ids.length ? await supabase.from("profiles").select("id, email, nombre").in("id", ids) : { data: [] };
  const quien = new Map((perfiles ?? []).map((p) => [p.id, p]));
  return (
    <div className="space-y-3">
      <p className="text-sm text-suave">Busca cada pago en tu app del banco (valor, nombre y hora) antes de aprobarlo.</p>
      {(pagos ?? []).length === 0 && <p className="text-suave">No hay pagos.</p>}
      {(pagos ?? []).map((p) => (
        <div key={p.id} className="tarjeta space-y-1 text-sm">
          <div className="flex justify-between"><strong>{p.referencia}</strong><span>{formatoPesos(p.valor)}</span></div>
          <p>{quien.get(p.user_id)?.nombre} · {quien.get(p.user_id)?.email}</p>
          <p className="text-suave">Pagó: {p.nombre_pagador} · {p.banco} · {new Date(p.created_at).toLocaleString("es-CO")}</p>
          {p.nota && <p className="text-suave">{p.nota}</p>}
          {p.estado === "pendiente" ? <AccionPago id={p.id} /> : <p className={p.estado === "verificado" ? "text-ok" : "text-error"}>{p.estado}</p>}
        </div>
      ))}
    </div>
  );
}

async function Preguntas({ supabase, estado }: { supabase: SB; estado: string }) {
  const { data } = await supabase.from("questions").select("*, topics(nombre)").eq("estado", estado).order("created_at", { ascending: false }).limit(40);
  return (
    <div className="space-y-3">
      <nav className="flex gap-2 text-sm">
        {["borrador", "aprobada", "retirada"].map((e) => (
          <Link key={e} href={`/admin?tab=preguntas&estado=${e}`} className={estado === e ? "font-semibold text-acento underline" : "text-suave"}>{e}</Link>
        ))}
      </nav>
      {(data ?? []).length === 0 && <p className="text-suave">No hay preguntas en estado {estado}.</p>}
      {(data ?? []).map((q) => (
        <div key={q.id} className="tarjeta space-y-2 text-sm">
          <p className="text-xs text-suave">{q.module_slug} · {q.topics?.nombre} · {q.empleos?.join(", ") ?? "todos"} · dificultad {q.dificultad} · {q.origen}</p>
          <p className="whitespace-pre-line">{q.enunciado}</p>
          <ul>{(q.opciones as { id: string; texto: string }[]).map((o) => (
            <li key={o.id} className={o.id === q.correcta ? "font-semibold text-ok" : ""}>{o.id}. {o.texto}</li>
          ))}</ul>
          <p className="text-suave">{q.explicacion}</p>
          <p className="text-xs text-suave">Fuente: {q.fuentes}</p>
          {q.notas_revision && <p className="rounded-lg bg-stone-50 p-2 text-xs">{q.notas_revision}</p>}
          <AccionPregunta id={q.id} estado={q.estado} />
        </div>
      ))}
    </div>
  );
}

async function Reportes({ supabase }: { supabase: SB }) {
  const { data } = await supabase.from("question_reports").select("*, questions(id, enunciado, estado)").eq("resuelto", false).order("created_at", { ascending: false }).limit(50);
  return (
    <div className="space-y-3">
      {(data ?? []).length === 0 && <p className="text-suave">No hay reportes pendientes.</p>}
      {(data ?? []).map((r) => (
        <div key={r.id} className="tarjeta space-y-2 text-sm">
          <p><strong>Motivo:</strong> {r.motivo}</p>
          <p className="line-clamp-4 whitespace-pre-line text-suave">{r.questions?.enunciado}</p>
          <AccionReporte id={r.id} preguntaId={r.question_id} />
        </div>
      ))}
    </div>
  );
}
