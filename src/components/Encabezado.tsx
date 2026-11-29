import Link from "next/link";
import { crearClienteServidor } from "@/lib/supabase/server";

export default async function Encabezado({ nombreApp }: { nombreApp: string }) {
  const supabase = await crearClienteServidor();
  const { data: { user } } = await supabase.auth.getUser();
  let admin = false;
  if (user) {
    const { data } = await supabase.from("profiles").select("is_admin").eq("id", user.id).single();
    admin = !!data?.is_admin;
  }
  return (
    <header className="sticky top-0 z-10 border-b border-linea bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-3">
        <Link href={user ? "/inicio" : "/"} className="font-bold text-acento">
          {nombreApp}
          <span className="ml-2 rounded bg-stone-100 px-1.5 py-0.5 text-[10px] font-medium uppercase text-suave">
            independiente
          </span>
        </Link>
        {user ? (
          <nav className="flex items-center gap-3 text-sm">
            <Link href="/inicio" className="hidden sm:inline">Inicio</Link>
            <Link href="/practica">Practicar</Link>
            <Link href="/checklist">Checklist</Link>
            <Link href="/plan" className="hidden sm:inline">Plan</Link>
            {admin && <Link href="/admin" className="font-semibold text-acento">Admin</Link>}
          </nav>
        ) : (
          <Link href="/entrar" className="text-sm font-semibold text-acento">Entrar</Link>
        )}
      </div>
    </header>
  );
}
