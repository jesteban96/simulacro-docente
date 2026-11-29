import { requerirUsuario, obtenerAjustes, tienePase, formatoPesos } from "@/lib/datos";
import { AVISO_PAGO } from "@/lib/aviso";
import AvisoBreve from "@/components/AvisoBreve";
import FormPago from "./FormPago";

export const metadata = { title: "Plan y pago" };

export default async function Plan() {
  const { supabase, perfil } = await requerirUsuario();
  const ajustes = await obtenerAjustes();
  const { data: pagos } = await supabase.from("payments").select("*").eq("user_id", perfil.id).order("created_at", { ascending: false });
  const activo = tienePase(perfil);
  const provisional = perfil.plan !== "pase" && activo;
  const pendiente = (pagos ?? []).find((p) => p.estado === "pendiente");
  const codigo = perfil.id.slice(0, 6).toUpperCase();
  const vence = perfil.plan_vence ?? ajustes.pase_vence;

  return (
    <div className="space-y-5">
      <h1 className="titulo">Plan y pago</h1>

      <section className="tarjeta">
        <p className="text-sm text-suave">Tu plan actual</p>
        <p className="text-2xl font-bold">
          {perfil.plan === "pase" && activo ? "Pase activo" : provisional ? "Acceso provisional mientras verificamos tu pago" : "Gratis"}
        </p>
        {perfil.plan === "pase" && activo && vence && <p className="text-sm text-suave">Vigente hasta {vence}.</p>}
      </section>

      <section className="tarjeta overflow-x-auto">
        <table className="w-full text-sm">
          <thead><tr className="text-left text-suave"><th className="py-1"></th><th>Gratis</th><th>Pase</th></tr></thead>
          <tbody className="divide-y divide-linea">
            <tr><td className="py-2">Práctica por módulo</td><td>{ajustes.limite_practica_gratis_diaria} preguntas al día</td><td>Ilimitada</td></tr>
            <tr><td className="py-2">Simulacro completo</td><td>{ajustes.limite_simulacros_gratis}</td><td>Ilimitados</td></tr>
            <tr><td className="py-2">Recomendaciones</td><td>Sí</td><td>Sí</td></tr>
            <tr><td className="py-2">Checklist y estimador</td><td>Sí</td><td>Sí</td></tr>
            <tr><td className="py-2">Vigencia</td><td>—</td><td>Hasta {ajustes.pase_vence || "la fecha de la prueba"}</td></tr>
          </tbody>
        </table>
      </section>

      {!(perfil.plan === "pase" && activo) && (
        <section className="tarjeta space-y-4">
          <h2 className="font-semibold">Pagar el pase por transferencia (Bre-B)</h2>
          {ajustes.precio_pase > 0 && ajustes.llave_bre_b ? (
            <>
              <ol className="list-decimal space-y-2 pl-5 text-sm">
                <li>Abre la app de tu banco o billetera y elige transferir con <strong>llave Bre-B</strong> o escanea el QR.</li>
                <li>
                  Valor: <strong>{formatoPesos(ajustes.precio_pase)}</strong>. Llave:{" "}
                  <strong className="select-all rounded bg-stone-100 px-2 py-0.5">{ajustes.llave_bre_b}</strong>
                </li>
                <li>Antes de confirmar, verifica que el titular que te muestra tu banco coincida con <strong>{ajustes.titular_pagos}</strong>.</li>
                <li>Si tu banco permite mensaje o descripción, escribe tu código: <strong className="select-all">{codigo}</strong></li>
                <li>Cuando termines, pulsa «Ya pagué» y llena los datos.</li>
              </ol>
              {ajustes.qr_url && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={ajustes.qr_url} alt={`Código QR Bre-B de ${ajustes.titular_pagos}`} className="mx-auto w-56 rounded-xl border border-linea" />
              )}
              <AvisoBreve texto={AVISO_PAGO} />
              {pendiente ? (
                <p className="rounded-xl bg-acento-claro p-3 text-sm">
                  Tu pago {pendiente.referencia} está en verificación. {provisional && "Mientras tanto tienes acceso provisional."}
                </p>
              ) : (
                <FormPago codigo={codigo} valor={ajustes.precio_pase} horas={ajustes.horas_acceso_provisional} />
              )}
            </>
          ) : (
            <p className="text-sm text-suave">El pago todavía no está habilitado. Mientras tanto puedes usar el plan gratis.</p>
          )}
          {ajustes.whatsapp_soporte && (
            <a className="block text-sm text-acento underline" href={`https://wa.me/${ajustes.whatsapp_soporte.replace(/\D/g, "")}`} target="_blank" rel="noopener noreferrer">
              ¿Dudas con el pago? Escríbenos por WhatsApp
            </a>
          )}
        </section>
      )}

      {pagos && pagos.length > 0 && (
        <section className="tarjeta">
          <h2 className="mb-2 font-semibold">Tus pagos</h2>
          <ul className="divide-y divide-linea text-sm">
            {pagos.map((p) => (
              <li key={p.id} className="flex justify-between py-2">
                <span>{p.referencia} · {new Date(p.created_at).toLocaleDateString("es-CO")}</span>
                <span className={p.estado === "verificado" ? "text-ok" : p.estado === "rechazado" ? "text-error" : "text-alerta"}>
                  {p.estado === "verificado" ? "Verificado" : p.estado === "rechazado" ? "No encontrado" : "En verificación"}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
