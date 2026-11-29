import { redirect } from "next/navigation";
import { crearClienteServidor } from "./supabase/server";
import type { Ajustes } from "./util";
export * from "./util";

export type Perfil = {
  id: string;
  email: string | null;
  nombre: string | null;
  empleo_slug: string | null;
  acepto_aviso_at: string | null;
  plan: "gratis" | "pase";
  plan_vence: string | null;
  provisional_hasta: string | null;
  is_admin: boolean;
};

export type Empleo = {
  slug: string;
  nombre: string;
  tipo: "docente" | "orientador" | "directivo";
  grupo: string;
  minimo_aprobatorio: number;
  orden: number;
};

export type Modulo = {
  slug: string;
  nombre: string;
  descripcion: string;
  orden: number;
  preguntas_simulacro: number;
  peso: number;
  activo: boolean;
};



export async function obtenerAjustes(): Promise<Ajustes> {
  const supabase = await crearClienteServidor();
  const { data } = await supabase.from("settings").select("key, value");
  const a: Record<string, unknown> = {};
  (data ?? []).forEach((r) => (a[r.key] = r.value));
  return {
    nombre_app: (a.nombre_app as string) || "Simulacro Docente",
    precio_pase: Number(a.precio_pase ?? 0),
    pase_vence: (a.pase_vence as string) || "",
    llave_bre_b: (a.llave_bre_b as string) || "",
    titular_pagos: (a.titular_pagos as string) || "",
    qr_url: (a.qr_url as string) || "",
    whatsapp_soporte: (a.whatsapp_soporte as string) || "",
    horas_acceso_provisional: Number(a.horas_acceso_provisional ?? 24),
    limite_practica_gratis_diaria: Number(a.limite_practica_gratis_diaria ?? 10),
    limite_simulacros_gratis: Number(a.limite_simulacros_gratis ?? 1),
    preguntas_por_practica: Number(a.preguntas_por_practica ?? 10),
  };
}

/** Exige sesión, perfil completo y aceptación del aviso. */
export async function requerirUsuario(opciones?: { permitirIncompleto?: boolean; soloAdmin?: boolean }) {
  const supabase = await crearClienteServidor();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/entrar");
  const { data: perfil } = await supabase.from("profiles").select("*").eq("id", user.id).single<Perfil>();
  if (!perfil) redirect("/entrar");
  if (!opciones?.permitirIncompleto && (!perfil.empleo_slug || !perfil.acepto_aviso_at)) redirect("/bienvenida");
  if (opciones?.soloAdmin && !perfil.is_admin) redirect("/inicio");
  let empleo: Empleo | null = null;
  if (perfil.empleo_slug) {
    const { data } = await supabase.from("empleos").select("*").eq("slug", perfil.empleo_slug).single<Empleo>();
    empleo = data;
  }
  return { supabase, user, perfil, empleo };
}

