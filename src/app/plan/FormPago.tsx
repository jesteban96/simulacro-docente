"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { crearClienteNavegador } from "@/lib/supabase/client";
import { traducirError, formatoPesos } from "@/lib/util";

export default function FormPago({ codigo, valor, horas }: { codigo: string; valor: number; horas: number }) {
  const router = useRouter();
  const [abierto, setAbierto] = useState(false);
  const [nombre, setNombre] = useState("");
  const [banco, setBanco] = useState("");
  const [hora, setHora] = useState("");
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState("");

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setCargando(true);
    setError("");
    const supabase = crearClienteNavegador();
    const { error } = await supabase.rpc("request_payment", {
      p_nombre: nombre.trim(), p_banco: banco.trim(), p_nota: `Código ${codigo}. Hora aprox.: ${hora}. Valor esperado ${formatoPesos(valor)}.`,
    });
    setCargando(false);
    if (error) return setError(error.message.includes("precio") ? "El pago no está habilitado todavía." : traducirError(error.message));
    router.refresh();
  }

  if (!abierto) return <button className="btn-primario w-full" onClick={() => setAbierto(true)}>Ya pagué</button>;
  return (
    <form onSubmit={enviar} className="space-y-3 rounded-xl border border-linea p-4">
      <div>
        <label className="etiqueta" htmlFor="np">Nombre del titular de la cuenta que pagó</label>
        <input id="np" className="campo" value={nombre} onChange={(e) => setNombre(e.target.value)} required maxLength={100} />
      </div>
      <div>
        <label className="etiqueta" htmlFor="bc">Banco o billetera desde la que pagaste</label>
        <input id="bc" className="campo" value={banco} onChange={(e) => setBanco(e.target.value)} required maxLength={60} placeholder="Nequi, Bancolombia, Daviplata…" />
      </div>
      <div>
        <label className="etiqueta" htmlFor="hr">Fecha y hora aproximada del pago</label>
        <input id="hr" className="campo" value={hora} onChange={(e) => setHora(e.target.value)} required maxLength={60} placeholder="Hoy 3:15 p. m." />
      </div>
      {error && <p className="text-sm text-error">{error}</p>}
      <button className="btn-primario w-full" disabled={cargando}>{cargando ? "Enviando…" : "Enviar para verificación"}</button>
      <p className="text-xs text-suave">Verificamos el pago manualmente. {horas > 0 && `Mientras tanto tendrás ${horas} horas de acceso provisional.`}</p>
    </form>
  );
}
