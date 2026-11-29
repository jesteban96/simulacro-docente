import { NextResponse } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { crearClienteServidor } from "@/lib/supabase/server";

// Para plantillas de correo que usan token_hash: /auth/confirmar?token_hash=...&type=email
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const token_hash = searchParams.get("token_hash");
  const type = (searchParams.get("type") || "email") as EmailOtpType;
  if (token_hash) {
    const supabase = await crearClienteServidor();
    const { error } = await supabase.auth.verifyOtp({ token_hash, type });
    if (!error) return NextResponse.redirect(`${origin}/inicio`);
  }
  return NextResponse.redirect(`${origin}/entrar?error=enlace`);
}
