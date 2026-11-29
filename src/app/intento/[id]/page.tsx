import { redirect } from "next/navigation";
import { requerirUsuario } from "@/lib/datos";
import Cuestionario, { type DatosIntento } from "@/components/Cuestionario";

export const metadata = { title: "Intento" };

export default async function Intento({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase } = await requerirUsuario();
  const { data, error } = await supabase.rpc("get_attempt", { p_attempt: id });
  if (error || !data) redirect("/inicio");
  const intento = data as DatosIntento;
  if (intento.fin) redirect(`/resultado/${id}`);
  return <Cuestionario intento={intento} />;
}
