"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { crearClienteNavegador } from "@/lib/supabase/client";
import { traducirError } from "@/lib/util";

export default function BotonIniciar({ modo, modulo, texto }: { modo: "practica" | "simulacro"; modulo?: string; texto: string }) {
  const router = useRouter();
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState("");
  async function iniciar() {
    setCargando(true);
    setError("");
    const supabase = crearClienteNavegador();
    const { data, error } = await supabase.rpc("start_attempt", { p_modo: modo, p_module: modulo ?? null });
    if (error) {
      setCargando(false);
      return setError(error.message);
    }
    router.push(`/intento/${data.attempt_id}`);
  }
  const limite = error.includes("limite");
  return (
    <div className="space-y-2">
      <button onClick={iniciar} disabled={cargando} className="btn-primario w-full">
        {cargando ? "Preparando preguntas…" : texto}
      </button>
      {error && (
        <p className="text-sm text-error">
          {traducirError(error)} {limite && <Link href="/plan" className="font-semibold underline">Ver el pase</Link>}
        </p>
      )}
    </div>
  );
}
