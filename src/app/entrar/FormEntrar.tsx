"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { crearClienteNavegador } from "@/lib/supabase/client";
import { AVISO_ACEPTAR } from "@/lib/aviso";
import { enviarCodigo, type ResultadoEnvio } from "./acciones";

export default function FormEntrar({ errorInicial = "" }: { errorInicial?: string }) {
  const supabase = crearClienteNavegador();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [codigo, setCodigo] = useState("");
  const [acepto, setAcepto] = useState(false);
  const [paso, setPaso] = useState<"correo" | "codigo">("correo");
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState(errorInicial);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!acepto) return setError("Debes aceptar el aviso para continuar.");
    setCargando(true);
    let r: ResultadoEnvio;
    try {
      r = await enviarCodigo(email);
    } catch {
      r = { ok: false, mensaje: "No pudimos conectar con el servidor. Revisa tu conexión e intenta de nuevo." };
    }
    setCargando(false);
    if (!r.ok) return setError(r.mensaje);
    try { localStorage.setItem("acepto_aviso", new Date().toISOString()); } catch {}
    setPaso("codigo");
  }

  async function verificar(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setCargando(true);
    const { error } = await supabase.auth.verifyOtp({ email: email.trim().toLowerCase(), token: codigo.replace(/\D/g, ""), type: "email" });
    setCargando(false);
    if (error) return setError("El código no es válido o ya venció. Pide uno nuevo.");
    router.replace("/inicio");
    router.refresh();
  }

  if (paso === "codigo") {
    return (
      <form onSubmit={verificar} className="tarjeta space-y-4">
        <p className="text-sm">
          Enviamos un correo a <strong>{email}</strong>. Escribe el código que llegó, o abre el enlace del correo en este
          mismo dispositivo.
        </p>
        <div>
          <label className="etiqueta" htmlFor="codigo">Código</label>
          <input id="codigo" inputMode="numeric" autoComplete="one-time-code" className="campo tracking-widest"
            value={codigo} onChange={(e) => setCodigo(e.target.value)} placeholder="123456" required />
        </div>
        {error && <p className="text-sm text-error">{error}</p>}
        <button className="btn-primario w-full" disabled={cargando}>{cargando ? "Verificando…" : "Entrar"}</button>
        <button type="button" className="w-full text-sm text-suave underline" onClick={() => setPaso("correo")}>
          Usar otro correo
        </button>
      </form>
    );
  }

  return (
    <form onSubmit={enviar} className="tarjeta space-y-4">
      <div>
        <label className="etiqueta" htmlFor="email">Correo electrónico</label>
        <input id="email" type="email" autoComplete="email" className="campo" value={email}
          onChange={(e) => setEmail(e.target.value)} placeholder="tucorreo@ejemplo.com" required />
      </div>
      <label className="flex items-start gap-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-950">
        <input type="checkbox" className="mt-1 size-5 shrink-0 accent-acento" checked={acepto}
          onChange={(e) => setAcepto(e.target.checked)} />
        <span>{AVISO_ACEPTAR}</span>
      </label>
      {error && <p className="text-sm text-error">{error}</p>}
      <button className="btn-primario w-full" disabled={cargando}>{cargando ? "Enviando…" : "Enviarme el código"}</button>
    </form>
  );
}
