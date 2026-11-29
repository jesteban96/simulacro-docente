"use server";
import { redirect } from "next/navigation";
import { crearClienteServidor } from "@/lib/supabase/server";

export async function guardarPerfil(formData: FormData) {
  const nombre = String(formData.get("nombre") || "").trim().slice(0, 80);
  const empleo = String(formData.get("empleo") || "");
  const acepto = formData.get("acepto") === "on";
  if (!nombre || !empleo || !acepto) redirect("/bienvenida?error=1");
  const supabase = await crearClienteServidor();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/entrar");
  const { data: actual } = await supabase.from("profiles").select("acepto_aviso_at").eq("id", user.id).single();
  await supabase.from("profiles").update({
    nombre,
    empleo_slug: empleo,
    acepto_aviso_at: actual?.acepto_aviso_at ?? new Date().toISOString(),
  }).eq("id", user.id);
  redirect("/inicio");
}
