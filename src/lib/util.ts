import type { Perfil } from "./datos";

export type Ajustes = {
  nombre_app: string;
  precio_pase: number;
  pase_vence: string;
  llave_bre_b: string;
  titular_pagos: string;
  qr_url: string;
  whatsapp_soporte: string;
  horas_acceso_provisional: number;
  limite_practica_gratis_diaria: number;
  limite_simulacros_gratis: number;
  preguntas_por_practica: number;
};

export function tienePase(p: Perfil) {
  const hoy = new Date().toISOString().slice(0, 10);
  const pase = p.plan === "pase" && (!p.plan_vence || p.plan_vence >= hoy);
  const provisional = !!p.provisional_hasta && new Date(p.provisional_hasta) > new Date();
  return pase || provisional;
}

export function formatoPesos(v: number) {
  return new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 }).format(v);
}

export const MENSAJES_ERROR: Record<string, string> = {
  limite_diario: "Ya usaste las preguntas de práctica gratis de hoy. Vuelve mañana o activa el pase.",
  limite_simulacro: "Ya usaste el simulacro completo gratis. Activa el pase para hacer simulacros ilimitados.",
  sin_preguntas: "Todavía no hay preguntas aprobadas para este módulo y tu empleo. Estamos ampliando el banco.",
  sin_empleo: "Primero elige tu empleo.",
  pago_pendiente: "Ya tienes un pago en verificación. Te avisaremos cuando se confirme.",
};

export function traducirError(msg?: string) {
  if (!msg) return "Ocurrió un error. Intenta de nuevo.";
  const clave = Object.keys(MENSAJES_ERROR).find((k) => msg.includes(k));
  return clave ? MENSAJES_ERROR[clave] : "Ocurrió un error. Intenta de nuevo.";
}

/** Zona del puntaje según el mínimo aprobatorio del empleo. */
export function zona(puntaje: number, minimo: number) {
  if (puntaje < minimo) return { texto: `Por debajo del mínimo de ${minimo}`, color: "text-error", fondo: "bg-red-50" };
  if (puntaje < Math.max(minimo, 70) + (minimo >= 70 ? 5 : 0))
    return { texto: `Por encima del mínimo de ${minimo}, sin mucho margen`, color: "text-alerta", fondo: "bg-amber-50" };
  return { texto: `Con margen sobre el mínimo de ${minimo}`, color: "text-ok", fondo: "bg-green-50" };
}
