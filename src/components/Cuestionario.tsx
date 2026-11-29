"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { crearClienteNavegador } from "@/lib/supabase/client";
import { ETIQUETA_PREGUNTA } from "@/lib/aviso";
import TextoPregunta from "./TextoPregunta";

export type Pregunta = {
  id: string;
  module_slug: string;
  modulo: string;
  eje: string | null;
  enunciado: string;
  opciones: { id: string; texto: string }[];
};
export type DatosIntento = {
  attempt_id: string;
  modo: "practica" | "simulacro";
  inicio: string;
  fin: string | null;
  limite_minutos: number | null;
  preguntas: Pregunta[];
  respondidas: Record<string, string>;
};
type Retro = { acierto: boolean; elegida: string; correcta: string; explicacion: string; fuentes: string | null };

export default function Cuestionario({ intento }: { intento: DatosIntento }) {
  const router = useRouter();
  const supabase = useMemo(() => crearClienteNavegador(), []);
  const { preguntas, modo } = intento;
  const [respuestas, setRespuestas] = useState<Record<string, string>>(intento.respondidas ?? {});
  const primeraPendiente = Math.max(0, preguntas.findIndex((p) => !intento.respondidas?.[p.id]));
  const [i, setI] = useState(modo === "practica" ? primeraPendiente : 0);
  const [retro, setRetro] = useState<Record<string, Retro>>({});
  const [enviando, setEnviando] = useState(false);
  const [terminando, setTerminando] = useState(false);
  const [error, setError] = useState("");
  const [reportada, setReportada] = useState<Record<string, boolean>>({});
  const [restante, setRestante] = useState<number | null>(null);

  const p = preguntas[i];
  const total = preguntas.length;
  const contestadas = Object.keys(respuestas).length;

  const terminar = useCallback(async () => {
    setTerminando(true);
    const { error } = await supabase.rpc("finish_attempt", { p_attempt: intento.attempt_id });
    if (error) {
      setTerminando(false);
      return setError("No se pudo cerrar el intento. Revisa tu conexión e intenta de nuevo.");
    }
    router.replace(`/resultado/${intento.attempt_id}`);
  }, [supabase, intento.attempt_id, router]);

  // Cronómetro del simulacro
  useEffect(() => {
    if (modo !== "simulacro" || !intento.limite_minutos) return;
    const fin = new Date(intento.inicio).getTime() + intento.limite_minutos * 60_000;
    const tick = () => setRestante(Math.max(0, Math.floor((fin - Date.now()) / 1000)));
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [modo, intento.inicio, intento.limite_minutos]);

  useEffect(() => {
    if (restante === 0 && !terminando) terminar();
  }, [restante, terminando, terminar]);

  async function elegir(opcion: string) {
    if (!p || enviando) return;
    if (modo === "practica" && (retro[p.id] || intento.respondidas?.[p.id])) return;
    setError("");
    setEnviando(true);
    const anterior = respuestas[p.id];
    setRespuestas((r) => ({ ...r, [p.id]: opcion }));
    const { data, error } = await supabase.rpc("answer_question", {
      p_attempt: intento.attempt_id, p_question: p.id, p_elegida: opcion,
    });
    setEnviando(false);
    if (error) {
      setRespuestas((r) => {
        const n = { ...r };
        if (anterior) n[p.id] = anterior; else delete n[p.id];
        return n;
      });
      return setError("No se guardó la respuesta. Revisa tu conexión e intenta de nuevo.");
    }
    if (modo === "practica") setRetro((r) => ({ ...r, [p.id]: data as Retro }));
  }

  async function reportar() {
    const motivo = window.prompt("¿Qué problema tiene esta pregunta? (respuesta dudosa, error de redacción, norma desactualizada…)");
    if (!motivo?.trim()) return;
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    await supabase.from("question_reports").insert({ question_id: p.id, user_id: user.id, motivo: motivo.trim().slice(0, 500) });
    setReportada((r) => ({ ...r, [p.id]: true }));
  }

  if (!p) return null;
  const r = retro[p.id];
  const elegida = respuestas[p.id];
  const bloqueada = modo === "practica" && (!!r || !!intento.respondidas?.[p.id]);
  const ultima = i === total - 1;

  function claseOpcion(id: string) {
    const base = "w-full rounded-xl border p-4 text-left transition";
    if (modo === "practica" && r) {
      if (id === r.correcta) return `${base} border-ok bg-green-50`;
      if (id === r.elegida) return `${base} border-error bg-red-50`;
      return `${base} border-linea bg-white opacity-70`;
    }
    if (elegida === id) return `${base} border-acento bg-acento-claro`;
    return `${base} border-linea bg-white hover:border-acento`;
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between text-sm text-suave">
        <span>
          {modo === "simulacro" ? "Simulacro" : "Práctica"} · Pregunta {i + 1} de {total}
        </span>
        {restante !== null && (
          <span className={`font-mono font-semibold ${restante < 300 ? "text-error" : "text-tinta"}`}>
            {String(Math.floor(restante / 60)).padStart(2, "0")}:{String(restante % 60).padStart(2, "0")}
          </span>
        )}
      </div>
      <div className="h-1.5 rounded-full bg-stone-100">
        <div className="h-1.5 rounded-full bg-acento" style={{ width: `${(contestadas / total) * 100}%` }} />
      </div>

      <article className="tarjeta space-y-4">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="rounded-full bg-acento-claro px-2 py-0.5 font-medium text-acento">{p.modulo}</span>
          {p.eje && <span className="rounded-full bg-stone-100 px-2 py-0.5 text-suave">{p.eje}</span>}
          <span className="text-suave">{ETIQUETA_PREGUNTA}</span>
        </div>
        <TextoPregunta texto={p.enunciado} />
        <div className="space-y-2">
          {p.opciones.map((o) => (
            <button key={o.id} onClick={() => elegir(o.id)} disabled={bloqueada || enviando} className={claseOpcion(o.id)}>
              <span className="mr-2 font-bold">{o.id}.</span>
              {o.texto}
            </button>
          ))}
        </div>
        {modo === "practica" && !r && intento.respondidas?.[p.id] && (
          <p className="text-sm text-suave">Ya respondiste esta pregunta. Verás la explicación en el resultado.</p>
        )}
        {r && (
          <div className={`rounded-xl p-4 text-sm ${r.acierto ? "bg-green-50" : "bg-red-50"}`}>
            <p className={`font-semibold ${r.acierto ? "text-ok" : "text-error"}`}>
              {r.acierto ? "Correcta" : `Incorrecta. La respuesta es la ${r.correcta}.`}
            </p>
            <p className="mt-1 leading-relaxed">{r.explicacion}</p>
            {r.fuentes && <p className="mt-2 text-xs text-suave">Referencia: {r.fuentes}</p>}
          </div>
        )}
        <div className="flex items-center justify-between text-xs">
          <button onClick={reportar} disabled={reportada[p.id]} className="text-suave underline">
            {reportada[p.id] ? "Reporte enviado, gracias" : "Reportar un problema con esta pregunta"}
          </button>
        </div>
      </article>

      {error && <p className="text-sm text-error">{error}</p>}

      <div className="flex gap-3">
        {modo === "simulacro" && (
          <button className="btn-secundario flex-1" disabled={i === 0} onClick={() => setI(i - 1)}>Anterior</button>
        )}
        {!ultima ? (
          <button className="btn-primario flex-1" disabled={modo === "practica" && !bloqueada} onClick={() => setI(i + 1)}>
            Siguiente
          </button>
        ) : (
          <button className="btn-primario flex-1" disabled={terminando || (modo === "practica" && !bloqueada)}
            onClick={() => {
              if (modo === "simulacro" && contestadas < total &&
                !window.confirm(`Tienes ${total - contestadas} preguntas sin responder. Cuentan como incorrectas. ¿Terminar?`)) return;
              terminar();
            }}>
            {terminando ? "Calificando…" : "Terminar y ver resultado"}
          </button>
        )}
      </div>

      {modo === "simulacro" && (
        <div className="tarjeta">
          <p className="mb-2 text-sm text-suave">Ir a la pregunta ({contestadas}/{total} respondidas)</p>
          <div className="grid grid-cols-8 gap-1.5 sm:grid-cols-12">
            {preguntas.map((q, k) => (
              <button key={q.id} onClick={() => setI(k)}
                className={`h-9 rounded-lg text-xs font-semibold ${k === i ? "ring-2 ring-acento" : ""} ${respuestas[q.id] ? "bg-acento text-white" : "bg-stone-100"}`}>
                {k + 1}
              </button>
            ))}
          </div>
          <button className="btn-secundario mt-3 w-full" disabled={terminando}
            onClick={() => {
              if (window.confirm(contestadas < total
                ? `Tienes ${total - contestadas} preguntas sin responder. Cuentan como incorrectas. ¿Terminar?`
                : "¿Terminar el simulacro y ver el resultado?")) terminar();
            }}>
            Terminar simulacro
          </button>
        </div>
      )}
    </div>
  );
}
