import { AVISO_LARGO } from "@/lib/aviso";
import { obtenerAjustes } from "@/lib/datos";

export const metadata = { title: "Términos y privacidad" };

export default async function Terminos() {
  const a = await obtenerAjustes();
  return (
    <article className="space-y-5 text-sm leading-relaxed">
      <h1 className="titulo">Términos de uso y política de datos</h1>
      <p className="text-suave">Última actualización: noviembre de 2026.</p>

      <section className="space-y-2">
        <h2 className="text-base font-semibold">1. Naturaleza del servicio</h2>
        <ul className="list-disc space-y-1 pl-5">{AVISO_LARGO.map((t) => <li key={t}>{t}</li>)}</ul>
        <p>
          {a.nombre_app} es un servicio de práctica ofrecido por {a.titular_pagos || "su titular"}, persona natural, de manera
          independiente. No se presenta como fuente oficial ni como intermediario ante ninguna entidad.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold">2. Sin garantía de resultados</h2>
        <p>
          El uso de la herramienta no garantiza superar la prueba de aptitudes y competencias básicas, ninguna otra etapa del
          concurso ni obtener un cargo. Los puntajes, rangos, porcentajes y recomendaciones son estimaciones propias, no
          verificables y sin valor oficial. El contenido puede contener errores u omisiones y puede no reflejar cambios
          normativos recientes.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold">3. Pase de pago</h2>
        <p>
          El pase da acceso ilimitado a la práctica y a los simulacros hasta la fecha indicada en la app. Se paga por
          transferencia directa (Bre-B) a la cuenta de {a.titular_pagos || "su titular"} y se activa tras verificar el pago
          manualmente. Lo que se paga es el acceso a la herramienta, no un resultado. Si un pago no se encuentra, se retira el
          acceso provisional. Para reclamos, escribe por el canal de soporte publicado en la app.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold">4. Datos personales (Ley 1581 de 2012)</h2>
        <p>
          Recogemos tu correo, tu nombre, el empleo que elijas, tus respuestas, tu avance en el checklist y los datos que
          reportes sobre tus pagos. Los usamos solo para prestar el servicio: calcular puntajes, generar recomendaciones,
          verificar pagos y mejorar las preguntas. Las recomendaciones se calculan de forma automática dentro de la
          herramienta, a partir de tus aciertos por eje. No vendemos ni compartimos tus datos con terceros, salvo los
          proveedores tecnológicos que alojan el servicio.
        </p>
        <p>
          Puedes conocer, actualizar, rectificar o pedir la eliminación de tus datos escribiendo por el canal de soporte. La
          herramienta no recibe ni almacena documentos de tu inscripción: el checklist solo guarda las marcas que haces.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold">5. Uso adecuado</h2>
        <p>
          La cuenta es personal. No está permitido copiar, revender ni publicar masivamente el banco de preguntas.
        </p>
      </section>
    </article>
  );
}
