"use client";
import { useMemo, useState } from "react";
import { crearClienteNavegador } from "@/lib/supabase/client";
import { avanceChecklist, type EstadoItem, type ItemChecklist } from "@/lib/checklist";

const OPCIONES: { valor: EstadoItem; texto: string }[] = [
  { valor: "pendiente", texto: "Pendiente" },
  { valor: "lo_tengo", texto: "Lo tengo" },
  { valor: "subido_simo", texto: "Subido a SIMO" },
];

export default function ChecklistCliente({ userId, items, iniciales, tipo }: {
  userId: string; items: ItemChecklist[]; iniciales: Record<number, EstadoItem>; tipo: string;
}) {
  const supabase = useMemo(() => crearClienteNavegador(), []);
  const [estados, setEstados] = useState(iniciales);
  const [error, setError] = useState("");
  const avance = avanceChecklist(items, estados);

  async function cambiar(id: number, estado: EstadoItem) {
    const previo = estados[id];
    setEstados((e) => ({ ...e, [id]: estado }));
    const { error } = await supabase.from("user_checklist").upsert({ user_id: userId, item_id: id, estado, updated_at: new Date().toISOString() });
    if (error) {
      setEstados((e) => ({ ...e, [id]: previo }));
      setError("No se guardó el cambio. Revisa tu conexión.");
    } else setError("");
  }

  const bloques: { clave: ItemChecklist["bloque"]; titulo: string }[] = [
    { clave: "documentos", titulo: "Documentos" },
    { clave: "inscripcion", titulo: "Inscripción en SIMO" },
  ];

  return (
    <div className="space-y-5">
      <div className="tarjeta">
        <div className="flex items-end justify-between">
          <span className="font-semibold">Tu avance</span>
          <span className="text-3xl font-bold text-acento">{avance}%</span>
        </div>
        <div className="mt-2 h-2 rounded-full bg-stone-100"><div className="h-2 rounded-full bg-acento" style={{ width: `${avance}%` }} /></div>
        <p className="mt-2 text-xs text-suave">«Lo tengo» cuenta la mitad y «Subido a SIMO» cuenta completo. Los opcionales solo cuentan si los marcas.</p>
      </div>
      {error && <p className="text-sm text-error">{error}</p>}
      {bloques.map((b) => (
        <section key={b.clave} className="tarjeta space-y-3">
          <h2 className="font-semibold">{b.titulo}</h2>
          <ul className="space-y-4">
            {items.filter((i) => i.bloque === b.clave).map((i) => (
              <li key={i.id} className="space-y-2">
                <p className="text-sm font-medium">
                  {i.texto} {i.opcional && <span className="text-xs font-normal text-suave">(opcional)</span>}
                </p>
                {i.ayuda && <p className="text-xs text-suave">{i.ayuda}</p>}
                <div className="grid grid-cols-3 gap-1 rounded-xl bg-stone-100 p-1 text-xs sm:text-sm">
                  {OPCIONES.filter((o) => b.clave === "documentos" || o.valor !== "lo_tengo").map((o) => {
                    const activo = (estados[i.id] ?? "pendiente") === o.valor;
                    const texto = b.clave === "inscripcion" && o.valor === "subido_simo" ? "Hecho" : o.texto;
                    return (
                      <button key={o.valor} onClick={() => cambiar(i.id, o.valor)}
                        className={`min-h-10 rounded-lg px-2 ${activo ? "bg-white font-semibold text-acento shadow-sm" : "text-suave"} ${b.clave === "inscripcion" && o.valor === "subido_simo" ? "col-span-2" : ""}`}>
                        {texto}
                      </button>
                    );
                  })}
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <EstimadorAntecedentes tipo={tipo} />
    </div>
  );
}

/** Estimador orientativo de valoración de antecedentes para docente de aula (máximos de referencia). */
function EstimadorAntecedentes({ tipo }: { tipo: string }) {
  const [v, setV] = useState({ requisito: true, educacion: 0, otras: 0, saberpro: 0, b2: false, formacion: 0, exp_afin: 0, exp_otra: 0, exp_gestion: 0 });
  if (tipo !== "docente") {
    return (
      <section className="tarjeta text-sm text-suave">
        La valoración de antecedentes para {tipo === "directivo" ? "directivos" : "orientadores"} usa una tabla distinta. Consulta el Anexo Técnico en cnsc.gov.co.
      </section>
    );
  }
  const total = Math.min(100,
    (v.requisito ? 5 : 0) + Math.min(25, v.educacion) + Math.min(10, v.otras) + Math.min(9, v.saberpro) + (v.b2 ? 6 : 0) +
    Math.min(5, v.formacion) + Math.min(20, v.exp_afin) + Math.min(15, v.exp_otra) + Math.min(5, v.exp_gestion));
  const num = (k: keyof typeof v, max: number, etiqueta: string) => (
    <label className="flex items-center justify-between gap-3 text-sm">
      <span>{etiqueta} <span className="text-suave">(máx. {max})</span></span>
      <input type="number" min={0} max={max} className="campo w-20 py-2" value={v[k] as number}
        onChange={(e) => setV({ ...v, [k]: Math.max(0, Math.min(max, Number(e.target.value) || 0)) })} />
    </label>
  );
  return (
    <section className="tarjeta space-y-3">
      <h2 className="font-semibold">Estimador de valoración de antecedentes (docente de aula)</h2>
      <p className="text-xs text-suave">
        Escribe los puntos que crees que te corresponden en cada factor. Los máximos son una referencia tomada de guías públicas sobre la convocatoria; la tabla oficial está en el Anexo Técnico.
      </p>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" className="size-5 accent-acento" checked={v.requisito} onChange={(e) => setV({ ...v, requisito: e.target.checked })} />
        Título que cumple el requisito (5)
      </label>
      {num("educacion", 25, "Títulos adicionales en educación")}
      {num("otras", 10, "Títulos adicionales en otras áreas")}
      {num("saberpro", 9, "Saber Pro (quintil 4 o 5)")}
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" className="size-5 accent-acento" checked={v.b2} onChange={(e) => setV({ ...v, b2: e.target.checked })} />
        Segunda lengua B2 (6)
      </label>
      {num("formacion", 5, "Formación continua")}
      {num("exp_afin", 20, "Experiencia docente afín")}
      {num("exp_otra", 15, "Otra experiencia docente")}
      {num("exp_gestion", 5, "Proyectos o gestión educativa")}
      <p className="text-lg font-bold">Estimado: {total}/100 <span className="text-sm font-normal text-suave">· pesa 30 % del puntaje final</span></p>
      <p className="text-xs text-suave">Cálculo orientativo, no verificable y sin valor oficial.</p>
    </section>
  );
}
