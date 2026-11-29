import { requerirUsuario, tienePase, obtenerAjustes, type Modulo } from "@/lib/datos";
import BotonIniciar from "@/components/BotonIniciar";
import AvisoBreve from "@/components/AvisoBreve";

export const metadata = { title: "Simulacro completo" };

export default async function Simulacro() {
  const { supabase, perfil, empleo } = await requerirUsuario();
  const { data: modulos } = await supabase.from("modules").select("*").eq("activo", true).order("orden");
  const ajustes = await obtenerAjustes();
  const total = (modulos as Modulo[] ?? []).reduce((s, m) => s + m.preguntas_simulacro, 0);
  return (
    <div className="space-y-4">
      <h1 className="titulo">Simulacro completo</h1>
      <p className="text-suave">
        Preguntas de todos los módulos para <strong>{empleo?.nombre}</strong>, con tiempo límite y sin ver respuestas
        hasta el final. Puedes cambiar tus respuestas antes de terminar.
      </p>
      <div className="tarjeta space-y-3">
        <ul className="space-y-1 text-sm">
          {(modulos as Modulo[] ?? []).map((m) => (
            <li key={m.slug} className="flex justify-between">
              <span>{m.nombre}</span><span className="text-suave">hasta {m.preguntas_simulacro}</span>
            </li>
          ))}
        </ul>
        <p className="text-sm text-suave">
          Hasta {total} preguntas · 2,5 minutos por pregunta como referencia. La estructura del examen real aún no ha
          sido publicada por el operador; este formato es propio.
        </p>
        {!tienePase(perfil) && (
          <p className="text-sm">Plan gratis: {ajustes.limite_simulacros_gratis} simulacro completo.</p>
        )}
        <BotonIniciar modo="simulacro" texto="Comenzar simulacro" />
      </div>
      <AvisoBreve />
    </div>
  );
}
