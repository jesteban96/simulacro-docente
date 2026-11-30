"use server";
import { headers } from "next/headers";
import { crearClienteServidor } from "@/lib/supabase/server";

export type ResultadoEnvio = { ok: true } | { ok: false; mensaje: string };

const CORREO_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const MENSAJES: Record<string, string> = {
  email_address_not_authorized:
    "Por ahora no podemos enviar el código a este correo. Intenta más tarde o escríbenos por el canal de soporte.",
  over_email_send_rate_limit:
    "Se enviaron demasiados correos en poco tiempo. Intenta en unos minutos.",
  over_request_rate_limit: "Hubo demasiados intentos seguidos. Intenta en unos minutos.",
  email_address_invalid: "El correo no es válido. Revisa que esté bien escrito (por ejemplo, nombre@gmail.com).",
  validation_failed: "El correo no es válido. Revisa que esté bien escrito (por ejemplo, nombre@gmail.com).",
};

async function origen() {
  const h = await headers();
  const o = h.get("origin");
  if (o) return o;
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? "https";
  return `${proto}://${host}`;
}

// Envía el correo con el código de 6 dígitos (y el enlace). Solo registra el código del error, nunca el correo.
export async function enviarCodigo(correo: string): Promise<ResultadoEnvio> {
  const email = String(correo || "").trim().toLowerCase();
  if (!CORREO_VALIDO.test(email) || email.length > 254) {
    console.warn("[entrar] correo rechazado antes de enviar: code=correo_invalido_local");
    return { ok: false, mensaje: MENSAJES.email_address_invalid };
  }
  const supabase = await crearClienteServidor();
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: `${await origen()}/auth/callback` },
  });
  if (!error) return { ok: true };
  const code = error.code ?? "sin_codigo";
  console.error(`[entrar] signInWithOtp falló: code=${code} status=${error.status ?? "?"}`);
  return {
    ok: false,
    mensaje: MENSAJES[code] ?? "No pudimos enviar el correo. Revisa la dirección e intenta de nuevo.",
  };
}
