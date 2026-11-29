import { AVISO_LARGO } from "@/lib/aviso";
import { obtenerAjustes } from "@/lib/datos";

export const metadata = { title: "Acerca de esta herramienta" };

export default async function Acerca() {
  const { nombre_app } = await obtenerAjustes();
  return (
    <article className="space-y-5 leading-relaxed">
      <h1 className="titulo">Acerca de {nombre_app}</h1>
      <section className="rounded-2xl border-2 border-amber-300 bg-amber-50 p-5 text-amber-950">
        <h2 className="mb-2 font-bold">Qué no es</h2>
        <ul className="list-disc space-y-1 pl-5 text-sm">{AVISO_LARGO.map((t) => <li key={t}>{t}</li>)}</ul>
      </section>
      <section className="space-y-2">
        <h2 className="text-lg font-semibold">Qué es</h2>
        <p>
          Una herramienta de práctica para preparar la prueba escrita del concurso de ingreso a la carrera docente en Colombia.
          Ofrece preguntas tipo caso por módulo, simulacros cronometrados, un diagnóstico por eje y un checklist para organizar
          la inscripción.
        </p>
      </section>
      <section className="space-y-2">
        <h2 className="text-lg font-semibold">De dónde salen las preguntas</h2>
        <p>
          Las preguntas son elaboradas por el equipo de la herramienta, con apoyo de inteligencia artificial, a partir de
          normas y documentos públicos del sector educativo (por ejemplo, la Ley 115 de 1994, el Decreto 1075 de 2015, el
          Decreto 1290 de 2009 o la Ley 1620 de 2013). Cada pregunta indica la norma o documento de referencia. Pueden contener
          errores: si encuentras uno, usa «Reportar un problema».
        </p>
        <p>No usamos preguntas de exámenes reales ni material confidencial de ninguna prueba.</p>
      </section>
      <section className="space-y-2">
        <h2 className="text-lg font-semibold">De dónde salen las recomendaciones</h2>
        <p>
          Al terminar cada intento, la herramienta calcula tus aciertos por eje y, con reglas fijas, te indica qué norma o
          documento estudiar en los ejes más débiles y cuántas preguntas practicar. Tus respuestas no se envían a ningún
          servicio externo para producirlas.
        </p>
      </section>
      <section className="space-y-2">
        <h2 className="text-lg font-semibold">Cómo se calcula el puntaje</h2>
        <p>
          Es el porcentaje de respuestas correctas, por módulo y en total (ponderado por módulo en el simulacro). Es un cálculo
          propio: no reproduce la metodología de calificación oficial, que define el operador de la prueba, y no es verificable.
        </p>
      </section>
      <section className="space-y-2">
        <h2 className="text-lg font-semibold">Información oficial</h2>
        <p>
          La convocatoria, los requisitos, las fechas y los resultados oficiales se publican únicamente en{" "}
          <a className="underline" href="https://www.cnsc.gov.co" target="_blank" rel="noopener noreferrer">cnsc.gov.co</a> y en SIMO.
        </p>
      </section>
    </article>
  );
}
