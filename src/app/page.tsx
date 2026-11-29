import Link from "next/link";
import { redirect } from "next/navigation";
import { crearClienteServidor } from "@/lib/supabase/server";
import { AVISO_LARGO } from "@/lib/aviso";

export default async function Portada() {
  const supabase = await crearClienteServidor();
  const { data: { user } } = await supabase.auth.getUser();
  if (user) redirect("/inicio");

  return (
    <div className="space-y-8">
      <section className="space-y-4 pt-4">
        <h1 className="text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
          Practica para el concurso docente con simulacros por módulo
        </h1>
        <p className="text-lg text-suave">
          Preguntas tipo caso con explicación y norma de referencia, puntaje por módulo, diagnóstico de lo que debes
          reforzar y checklist de inscripción. Para docentes de aula de todas las áreas, orientadores y directivos.
        </p>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Link href="/entrar" className="btn-primario">Empezar gratis</Link>
          <Link href="/acerca" className="btn-secundario">Qué es y qué no es</Link>
        </div>
      </section>

      <section className="rounded-2xl border-2 border-amber-300 bg-amber-50 p-5 text-sm leading-relaxed text-amber-950">
        <h2 className="mb-2 font-bold">Antes de empezar, ten claro esto</h2>
        <ul className="list-disc space-y-1 pl-5">
          {AVISO_LARGO.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      </section>

      <section className="grid gap-3 sm:grid-cols-3">
        {[
          ["6 módulos", "Lectura crítica, razonamiento cuantitativo, competencias blandas, pedagogía, normatividad y el componente de tu empleo."],
          ["Diagnóstico por eje", "Al terminar ves qué está muy bien, qué reforzar y qué documento revisar."],
          ["Checklist", "Marca qué documentos ya tienes y cuáles ya subiste a SIMO, y mira tu avance."],
        ].map(([t, d]) => (
          <div key={t} className="tarjeta">
            <h3 className="font-semibold">{t}</h3>
            <p className="mt-1 text-sm text-suave">{d}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
