import Link from "next/link";
import { redirect } from "next/navigation";
import { requerirUsuario, zona } from "@/lib/datos";
import { resumenPorEje, type Revision } from "@/lib/recomendaciones";
import AvisoBreve from "@/components/AvisoBreve";
import PanelRecomendaciones from "@/components/PanelRecomendaciones";
import TextoPregunta from "@/components/TextoPregunta";

export const metadata = { title: "Resultado" };

export default async function Resultado({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, empleo } = await requerirUsuario();
  const { data, error } = await supabase.rpc("get_review", { p_attempt: id });
  if (error || !data) redirect("/inicio");
  const r = data as Revision;
  const minimo = empleo?.minimo_aprobatorio ?? 60;
  const g = Number(r.puntaje_global ?? 0);
  const z = zona(g, minimo);
  const ejes = resumenPorEje(r.preguntas);
  const correctas = r.preguntas.filter((p) => p.acierto).length;

  return (
    <div className="space-y-5">
      <Link href="/inicio" className="text-sm text-suave">← Inicio</Link>
      <section className={`tarjeta space-y-2 ${z.fondo}`}>
        <p className="text-sm text-suave">{r.modo === "simulacro" ? "Simulacro completo" : "Práctica"} · {correctas} de {r.preguntas.length} correctas</p>
        <p className={`text-5xl font-bold ${z.color}`}>{g}<span className="text-xl font-normal text-suave"> / 100</span></p>
        <p className={`font-medium ${z.color}`}>{z.texto} (referencia para {empleo?.nombre}). Meta de la app: 70.</p>
        <AvisoBreve texto="Puntaje propio de esta herramienta, calculado como porcentaje de aciertos. No equivale al puntaje oficial, no es verificable y no garantiza aprobar el concurso." />
      </section>

      {r.modo === "simulacro" && (
        <section className="tarjeta space-y-3">
          <h2 className="font-semibold">Puntaje por módulo</h2>
          {Object.entries(r.puntajes ?? {}).map(([slug, m]) => (
            <div key={slug}>
              <div className="flex justify-between text-sm"><span>{m.nombre}</span><span>{m.puntaje} · {m.correctas}/{m.total}</span></div>
              <div className="mt-1 h-2 rounded-full bg-stone-100">
                <div className={`h-2 rounded-full ${m.puntaje >= 70 ? "bg-ok" : m.puntaje >= minimo ? "bg-alerta" : "bg-error"}`} style={{ width: `${Math.max(m.puntaje, 3)}%` }} />
              </div>
            </div>
          ))}
        </section>
      )}

      <section className="tarjeta space-y-2">
        <h2 className="font-semibold">Por eje</h2>
        <ul className="divide-y divide-linea text-sm">
          {ejes.map((e) => (
            <li key={e.modulo + e.eje} className="flex justify-between gap-3 py-2">
              <span>{e.eje} <span className="text-suave">· {e.modulo}</span></span>
              <span className={`shrink-0 font-semibold ${e.puntaje >= 80 ? "text-ok" : e.puntaje < 60 ? "text-error" : "text-alerta"}`}>
                {e.correctas}/{e.total}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section className="tarjeta space-y-2">
        <h2 className="font-semibold">Recomendaciones</h2>
        <PanelRecomendaciones attemptId={r.attempt_id} iniciales={r.recomendaciones} />
      </section>

      <section className="space-y-3">
        <h2 className="font-semibold">Revisión pregunta por pregunta</h2>
        {r.preguntas.map((p, k) => (
          <details key={p.id} className="tarjeta">
            <summary className="cursor-pointer text-sm">
              <span className={p.acierto ? "text-ok" : "text-error"}>{p.acierto ? "✓" : "✗"}</span> Pregunta {k + 1} · {p.modulo}
              {p.eje ? ` · ${p.eje}` : ""}
            </summary>
            <div className="mt-3 space-y-3 text-sm">
              <TextoPregunta texto={p.enunciado} />
              <ul className="space-y-1">
                {p.opciones.map((o) => (
                  <li key={o.id} className={`rounded-lg p-2 ${o.id === p.correcta ? "bg-green-50 font-medium" : o.id === p.elegida ? "bg-red-50" : ""}`}>
                    {o.id}. {o.texto} {o.id === p.elegida && <em className="text-suave">(tu respuesta)</em>}
                  </li>
                ))}
              </ul>
              {!p.elegida && <p className="text-error">Sin responder.</p>}
              <p className="leading-relaxed">{p.explicacion}</p>
              {p.fuentes && <p className="text-xs text-suave">Referencia: {p.fuentes}</p>}
            </div>
          </details>
        ))}
      </section>

      <div className="grid gap-3 sm:grid-cols-2">
        <Link href="/practica" className="btn-secundario">Practicar otro módulo</Link>
        <Link href="/simulacro" className="btn-primario">Nuevo simulacro</Link>
      </div>
    </div>
  );
}
