import { requerirUsuario } from "@/lib/datos";
import { itemsAplicables, type EstadoItem, type ItemChecklist } from "@/lib/checklist";
import ChecklistCliente from "./ChecklistCliente";
import AvisoBreve from "@/components/AvisoBreve";

export const metadata = { title: "Checklist" };

export default async function Checklist() {
  const { supabase, perfil, empleo } = await requerirUsuario();
  const [{ data: items }, { data: marcas }] = await Promise.all([
    supabase.from("checklist_items").select("*").order("bloque").order("orden"),
    supabase.from("user_checklist").select("item_id, estado").eq("user_id", perfil.id),
  ]);
  const estados: Record<number, EstadoItem> = {};
  (marcas ?? []).forEach((m) => (estados[m.item_id] = m.estado));
  return (
    <div className="space-y-4">
      <h1 className="titulo">Checklist de inscripción</h1>
      <p className="text-suave">
        Aquí no se sube ningún documento. Solo marca si ya lo tienes o si ya lo subiste a SIMO para llevar tu avance.
      </p>
      <ChecklistCliente userId={perfil.id} items={itemsAplicables((items as ItemChecklist[]) ?? [], empleo?.tipo)}
        iniciales={estados} tipo={empleo?.tipo ?? "docente"} />
      <AvisoBreve texto="Lista orientativa elaborada por esta herramienta independiente. Los requisitos y documentos oficiales son los del acuerdo de convocatoria y el Anexo Técnico publicados por la CNSC; verifícalos en cnsc.gov.co y en SIMO." />
    </div>
  );
}
