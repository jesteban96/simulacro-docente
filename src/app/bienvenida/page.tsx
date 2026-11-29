import { requerirUsuario, type Empleo } from "@/lib/datos";
import { guardarPerfil } from "./acciones";
import { AVISO_ACEPTAR, AVISO_LARGO } from "@/lib/aviso";
import BotonEnviar from "@/components/BotonEnviar";

export const metadata = { title: "Bienvenida" };

export default async function Bienvenida({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { supabase, perfil } = await requerirUsuario({ permitirIncompleto: true });
  const { error } = await searchParams;
  const { data: empleos } = await supabase.from("empleos").select("*").order("orden");
  const grupos = new Map<string, Empleo[]>();
  (empleos as Empleo[] | null ?? []).forEach((e) => grupos.set(e.grupo, [...(grupos.get(e.grupo) ?? []), e]));

  return (
    <div className="mx-auto max-w-lg space-y-5">
      <h1 className="titulo">Configura tu práctica</h1>
      <p className="text-suave">
        Elige el empleo al que te vas a presentar. Los módulos comunes son iguales para todos; el componente del empleo
        cambia según lo que elijas. Puedes cambiarlo después.
      </p>
      <form action={guardarPerfil} className="tarjeta space-y-4">
        <div>
          <label className="etiqueta" htmlFor="nombre">Tu nombre</label>
          <input id="nombre" name="nombre" className="campo" defaultValue={perfil.nombre ?? ""} required maxLength={80} />
        </div>
        <div>
          <label className="etiqueta" htmlFor="empleo">Empleo</label>
          <select id="empleo" name="empleo" className="campo" defaultValue={perfil.empleo_slug ?? ""} required>
            <option value="" disabled>Selecciona…</option>
            {[...grupos.entries()].map(([g, lista]) => (
              <optgroup key={g} label={g}>
                {lista.map((e) => (
                  <option key={e.slug} value={e.slug}>{e.nombre}</option>
                ))}
              </optgroup>
            ))}
          </select>
        </div>
        <div className="rounded-xl bg-amber-50 p-3 text-sm text-amber-950">
          <ul className="mb-3 list-disc space-y-1 pl-5 text-xs">
            {AVISO_LARGO.map((t) => <li key={t}>{t}</li>)}
          </ul>
          <label className="flex items-start gap-3">
            <input type="checkbox" name="acepto" required className="mt-1 size-5 shrink-0 accent-acento"
              defaultChecked={!!perfil.acepto_aviso_at} />
            <span>{AVISO_ACEPTAR}</span>
          </label>
        </div>
        {error && <p className="text-sm text-error">Completa todos los campos y acepta el aviso.</p>}
        <BotonEnviar className="btn-primario w-full">Guardar y continuar</BotonEnviar>
      </form>
    </div>
  );
}
