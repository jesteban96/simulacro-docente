import { NextResponse } from "next/server";
import { crearClienteServidor } from "@/lib/supabase/server";
import { recomendacionesPorReglas, type Revision } from "@/lib/recomendaciones";

// Las recomendaciones se calculan por reglas en el servidor; no se envían datos a ningún proveedor de IA.
export async function POST(request: Request) {
  const { attemptId } = await request.json().catch(() => ({}));
  if (!attemptId) return NextResponse.json({ error: "falta_intento" }, { status: 400 });

  const supabase = await crearClienteServidor();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "no_autenticado" }, { status: 401 });

  const { data, error } = await supabase.rpc("get_review", { p_attempt: attemptId });
  if (error || !data) return NextResponse.json({ error: "intento_no_encontrado" }, { status: 404 });
  const r = data as Revision;
  if (r.recomendaciones) return NextResponse.json(r.recomendaciones);

  const { data: perfil } = await supabase.from("profiles").select("empleo_slug").eq("id", user.id).single();
  const { data: empleo } = await supabase.from("empleos").select("minimo_aprobatorio").eq("slug", perfil?.empleo_slug ?? "").single();
  const minimo = empleo?.minimo_aprobatorio ?? 60;

  const rec = recomendacionesPorReglas(r, minimo);
  await supabase.rpc("save_recommendations", { p_attempt: attemptId, p_rec: rec });
  return NextResponse.json(rec);
}
