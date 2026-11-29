"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { crearClienteNavegador } from "@/lib/supabase/client";
import type { Ajustes } from "@/lib/util";

function useAccion() {
  const router = useRouter();
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState("");
  async function correr(fn: () => PromiseLike<{ error: { message: string } | null }>) {
    setOcupado(true);
    setError("");
    const { error } = await fn();
    setOcupado(false);
    if (error) setError(error.message);
    else router.refresh();
  }
  return { ocupado, error, correr, supabase: crearClienteNavegador() };
}

export function AccionPago({ id }: { id: string }) {
  const { ocupado, error, correr, supabase } = useAccion();
  return (
    <div className="flex gap-2 pt-2">
      <button className="btn-primario min-h-10 flex-1" disabled={ocupado}
        onClick={() => correr(() => supabase.rpc("admin_resolve_payment", { p_payment: id, p_aprobar: true }))}>Aprobar</button>
      <button className="btn-secundario min-h-10 flex-1" disabled={ocupado}
        onClick={() => confirm("¿Rechazar este pago? Se quitará el acceso provisional.") && correr(() => supabase.rpc("admin_resolve_payment", { p_payment: id, p_aprobar: false }))}>No encontrado</button>
      {error && <p className="text-error">{error}</p>}
    </div>
  );
}

export function AccionPregunta({ id, estado }: { id: string; estado: string }) {
  const { ocupado, error, correr, supabase } = useAccion();
  const set = (e: string) => correr(() => supabase.from("questions").update({ estado: e }).eq("id", id));
  return (
    <div className="flex gap-2">
      {estado !== "aprobada" && <button className="btn-primario min-h-10" disabled={ocupado} onClick={() => set("aprobada")}>Aprobar</button>}
      {estado !== "retirada" && <button className="btn-secundario min-h-10" disabled={ocupado} onClick={() => set("retirada")}>Retirar</button>}
      {estado === "retirada" && <button className="btn-secundario min-h-10" disabled={ocupado} onClick={() => set("borrador")}>Volver a borrador</button>}
      {error && <p className="text-error">{error}</p>}
    </div>
  );
}

export function AccionReporte({ id, preguntaId }: { id: number; preguntaId: string }) {
  const { ocupado, error, correr, supabase } = useAccion();
  return (
    <div className="flex gap-2">
      <button className="btn-secundario min-h-10" disabled={ocupado}
        onClick={() => correr(async () => {
          const r = await supabase.from("questions").update({ estado: "retirada" }).eq("id", preguntaId);
          if (r.error) return r;
          return supabase.from("question_reports").update({ resuelto: true }).eq("question_id", preguntaId);
        })}>Retirar pregunta</button>
      <button className="btn-secundario min-h-10" disabled={ocupado}
        onClick={() => correr(() => supabase.from("question_reports").update({ resuelto: true }).eq("id", id))}>Descartar reporte</button>
      {error && <p className="text-error">{error}</p>}
    </div>
  );
}

const CAMPOS: { k: keyof Ajustes; t: string; tipo?: "number" }[] = [
  { k: "nombre_app", t: "Nombre de la app (sin «CNSC» ni «oficial»)" },
  { k: "precio_pase", t: "Precio del pase (COP)", tipo: "number" },
  { k: "pase_vence", t: "El pase vence el (AAAA-MM-DD)" },
  { k: "llave_bre_b", t: "Llave Bre-B" },
  { k: "titular_pagos", t: "Titular de la cuenta" },
  { k: "qr_url", t: "URL pública de la imagen del QR" },
  { k: "whatsapp_soporte", t: "WhatsApp de soporte (con indicativo, ej. 573001234567)" },
  { k: "horas_acceso_provisional", t: "Horas de acceso provisional al reportar pago", tipo: "number" },
  { k: "limite_practica_gratis_diaria", t: "Preguntas de práctica gratis por día", tipo: "number" },
  { k: "limite_simulacros_gratis", t: "Simulacros gratis", tipo: "number" },
  { k: "preguntas_por_practica", t: "Preguntas por práctica", tipo: "number" },
];

export function FormAjustes({ ajustes }: { ajustes: Ajustes }) {
  const { ocupado, error, correr, supabase } = useAccion();
  const [v, setV] = useState<Ajustes>(ajustes);
  const [ok, setOk] = useState(false);
  return (
    <form className="tarjeta space-y-3" onSubmit={async (e) => {
      e.preventDefault();
      if (/cnsc|oficial/i.test(v.nombre_app)) return alert("El nombre no puede incluir «CNSC» ni «oficial».");
      await correr(() => supabase.from("settings").upsert(CAMPOS.map(({ k, tipo }) => ({ key: k, value: tipo === "number" ? Number(v[k]) : String(v[k]) }))));
      setOk(true);
    }}>
      {CAMPOS.map(({ k, t, tipo }) => (
        <div key={k}>
          <label className="etiqueta">{t}</label>
          <input className="campo" type={tipo ?? "text"} value={String(v[k] ?? "")} onChange={(e) => { setOk(false); setV({ ...v, [k]: e.target.value }); }} />
        </div>
      ))}
      {error && <p className="text-sm text-error">{error}</p>}
      {ok && !error && <p className="text-sm text-ok">Guardado.</p>}
      <button className="btn-primario w-full" disabled={ocupado}>Guardar ajustes</button>
    </form>
  );
}
