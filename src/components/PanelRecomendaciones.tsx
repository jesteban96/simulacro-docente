"use client";
import { useEffect, useState } from "react";
import type { Recomendaciones } from "@/lib/recomendaciones";

export default function PanelRecomendaciones({ attemptId, iniciales }: { attemptId: string; iniciales: Recomendaciones | null }) {
  const [rec, setRec] = useState<Recomendaciones | null>(iniciales);
  const [error, setError] = useState(false);
  useEffect(() => {
    if (rec) return;
    fetch("/api/recomendaciones", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ attemptId }) })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(setRec)
      .catch(() => setError(true));
  }, [attemptId, rec]);

  if (error) return <p className="text-sm text-suave">No se pudieron generar las recomendaciones. Recarga la página.</p>;
  if (!rec) return <p className="animate-pulse text-sm text-suave">Analizando tus respuestas…</p>;
  return (
    <div className="space-y-4 text-sm leading-relaxed">
      <p>{rec.resumen}</p>
      {rec.fortalezas.length > 0 && (
        <div>
          <h3 className="font-semibold text-ok">Lo que está muy bien</h3>
          <ul className="mt-1 list-disc space-y-1 pl-5">{rec.fortalezas.map((f) => <li key={f}>{f}</li>)}</ul>
        </div>
      )}
      {rec.reforzar.length > 0 && (
        <div>
          <h3 className="font-semibold text-error">Lo que debes reforzar</h3>
          <ul className="mt-1 space-y-2">
            {rec.reforzar.map((x) => (
              <li key={x.tema} className="rounded-xl bg-red-50 p-3"><strong>{x.tema}.</strong> {x.que_hacer}</li>
            ))}
          </ul>
        </div>
      )}
      {rec.plan.length > 0 && (
        <div>
          <h3 className="font-semibold">Plan para los próximos días</h3>
          <ol className="mt-1 list-decimal space-y-1 pl-5">{rec.plan.map((x) => <li key={x}>{x}</li>)}</ol>
        </div>
      )}
      <p className="text-xs text-suave">
        Recomendaciones automáticas a partir de tus respuestas. Son orientaciones propias, no oficiales.
      </p>
    </div>
  );
}
