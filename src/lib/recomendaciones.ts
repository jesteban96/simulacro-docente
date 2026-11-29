export type PreguntaRevision = {
  id: string;
  module_slug: string;
  modulo: string;
  eje: string | null;
  enunciado: string;
  opciones: { id: string; texto: string }[];
  correcta: string;
  elegida: string | null;
  acierto: boolean;
  explicacion: string;
  fuentes: string | null;
};
export type Revision = {
  attempt_id: string;
  modo: "practica" | "simulacro";
  module_slug: string | null;
  inicio: string;
  fin: string;
  puntaje_global: number;
  puntajes: Record<string, { nombre: string; total: number; correctas: number; puntaje: number }>;
  recomendaciones: Recomendaciones | null;
  preguntas: PreguntaRevision[];
};
export type Recomendaciones = {
  resumen: string;
  fortalezas: string[];
  reforzar: { tema: string; que_hacer: string }[];
  plan: string[];
  origen: "ia" | "reglas";
};

export type EjeResumen = { modulo: string; eje: string; total: number; correctas: number; puntaje: number; fuentes: string[] };

export function resumenPorEje(preguntas: PreguntaRevision[]): EjeResumen[] {
  const m = new Map<string, EjeResumen>();
  for (const p of preguntas) {
    const k = `${p.modulo}|${p.eje ?? "General"}`;
    const e = m.get(k) ?? { modulo: p.modulo, eje: p.eje ?? "General", total: 0, correctas: 0, puntaje: 0, fuentes: [] };
    e.total++;
    if (p.acierto) e.correctas++;
    else if (p.fuentes && !e.fuentes.includes(p.fuentes)) e.fuentes.push(p.fuentes);
    m.set(k, e);
  }
  return [...m.values()].map((e) => ({ ...e, puntaje: Math.round((e.correctas / e.total) * 100) }))
    .sort((a, b) => a.puntaje - b.puntaje);
}

/**
 * Qué estudiar en cada eje. La clave es el nombre del eje (topics.nombre, que es lo que devuelve get_review).
 * Solo se citan normas y documentos de los que hay certeza; si se agrega un eje nuevo, agrégalo aquí.
 */
const ESTUDIAR_POR_EJE: Record<string, string> = {
  // Lectura crítica
  "Comprensión literal": "textos expositivos cortos sobre educación (artículos, guías del MEN): ubica la idea de cada párrafo y los datos, causas y condiciones que el texto dice de forma explícita",
  "Comprensión inferencial": "el sentido de expresiones en contexto, los conectores (sin embargo, por tanto, en cambio) y el propósito del autor en textos argumentativos breves",
  "Lectura crítica y argumentación": "cómo identificar la tesis, los argumentos que la apoyan, las evidencias que la fortalecen o la debilitan y las falacias más comunes",
  // Razonamiento cuantitativo
  "Interpretación de tablas y gráficas": "tablas de doble entrada y gráficas de barras, líneas y circulares con datos escolares (matrícula, notas, asistencia): lee títulos, unidades y escalas antes de calcular",
  "Proporciones y porcentajes": "regla de tres directa e inversa, porcentaje de un total, aumentos y descuentos sucesivos y variación porcentual",
  "Estadística básica y probabilidad": "media, mediana, moda y rango; probabilidad simple (casos favorables sobre casos posibles) y cuándo la media engaña por datos extremos",
  "Resolución de problemas": "problemas de varios pasos con datos de la institución: plantea qué te piden, cuida las unidades y verifica que el resultado tenga sentido",
  // Competencias blandas
  "Comunicación asertiva": "la Guía 49 del MEN (Guías pedagógicas para la convivencia escolar) y el manual de convivencia de tu institución: cómo dar retroalimentación y tratar con familias sin agredir ni ceder",
  "Trabajo en equipo": "la Guía 34 del MEN (Guía para el mejoramiento institucional), sobre todo la gestión académica y la de la comunidad",
  "Manejo de conflictos": "la Ley 1620 de 2013 y el Decreto 1965 de 2013: situaciones tipo I, II y III y el protocolo de cada una, además de la Guía 49 del MEN",
  "Ética y ciudadanía": "los Estándares Básicos de Competencias Ciudadanas (Guía 6 del MEN) y los principios de la Constitución de 1991 (dignidad, igualdad, derecho a la educación)",
  "Liderazgo": "la Guía 34 del MEN (gestión directiva) y las funciones del docente frente al PEI y al gobierno escolar en la Ley 115 de 1994",
  // Competencias pedagógicas
  "Planeación y currículo": "la Ley 115 de 1994, arts. 73 y 76 a 79 (PEI, currículo y plan de estudios), y los Estándares Básicos de Competencias y los DBA de tu área",
  "Didáctica y estrategias de enseñanza": "aprendizaje basado en problemas y en proyectos, secuencias didácticas y trabajo cooperativo, contrastados con los Estándares Básicos de Competencias de tu área",
  "Evaluación formativa": "el Decreto 1290 de 2009 (compilado en el Decreto 1075 de 2015) y el Documento 11 del MEN sobre su implementación: SIEE, retroalimentación y uso de evidencias",
  "Inclusión y diversidad": "el Decreto 1421 de 2017 (PIAR y ajustes razonables) y el Diseño Universal para el Aprendizaje (DUA)",
  "Convivencia y clima de aula": "la Ley 1620 de 2013, el Decreto 1965 de 2013 y la Guía 49 del MEN: acuerdos de aula, ruta de atención y manejo de situaciones tipo I",
  "Modelos y teorías pedagógicas": "los aportes de Piaget, Vygotsky (zona de desarrollo próximo), Ausubel (aprendizaje significativo), Bruner y Freire, y cómo se ven en una clase concreta",
  // Normatividad
  "Constitución y principios": "la Constitución Política de 1991, arts. 44, 45, 67 y 68 (derechos de niños y adolescentes y derecho a la educación)",
  "Ley General de Educación (Ley 115)": "la Ley 115 de 1994: fines de la educación, niveles, áreas obligatorias, PEI y gobierno escolar",
  "Evaluación de estudiantes (Decreto 1290)": "el Decreto 1290 de 2009: escala nacional de valoración, contenido del SIEE, promoción y derechos y deberes de estudiantes y padres en la evaluación",
  "Convivencia escolar (Ley 1620 y Decreto 1965)": "la Ley 1620 de 2013 y el Decreto 1965 de 2013: comité escolar de convivencia, Ruta de Atención Integral y clasificación de situaciones tipo I, II y III",
  "Estatuto de profesionalización docente (Decreto 1278)": "el Decreto Ley 1278 de 2002: ingreso por concurso, periodo de prueba, evaluación de desempeño y de competencias y escalafón",
  "Infancia y adolescencia (Ley 1098)": "la Ley 1098 de 2006 (Código de la Infancia y la Adolescencia): interés superior, corresponsabilidad y obligaciones de las instituciones educativas (arts. 41 a 45)",
  "Educación inclusiva (Decreto 1421)": "el Decreto 1421 de 2017: acceso, permanencia, PIAR y ajustes razonables",
  "Cátedras y proyectos obligatorios": "el art. 14 de la Ley 115 de 1994, la Ley 1732 de 2014 (Cátedra de la Paz), la Ley 1874 de 2017 (historia de Colombia) y el Decreto 1122 de 1998 (Cátedra de Estudios Afrocolombianos)",
  // Matemáticas
  "Pensamiento numérico": "los Estándares Básicos de Competencias en Matemáticas (MEN, 2006), pensamiento numérico y sistemas numéricos, y los DBA de Matemáticas",
  "Pensamiento espacial y métrico": "los Estándares Básicos de Competencias en Matemáticas (MEN, 2006), pensamientos espacial y métrico: figuras, transformaciones, perímetro, área, volumen y conversión de unidades",
  "Pensamiento variacional y álgebra": "los Estándares Básicos de Competencias en Matemáticas (MEN, 2006), pensamiento variacional: patrones, ecuaciones, funciones lineales y cuadráticas y su representación",
  "Pensamiento aleatorio": "los Estándares Básicos de Competencias en Matemáticas (MEN, 2006), pensamiento aleatorio: medidas de tendencia central y dispersión, conteo y probabilidad",
  "Didáctica de las matemáticas": "los Lineamientos Curriculares de Matemáticas (MEN, 1998) y los Estándares (2006): los cinco procesos generales (resolver problemas, modelar, comunicar, razonar y ejercitar procedimientos)",
  // Tecnología e informática
  "Naturaleza y evolución de la tecnología": "la Guía 30 del MEN (Orientaciones generales para la educación en tecnología), componente «naturaleza y evolución de la tecnología»: diferencia entre técnica, tecnología y ciencia, y artefactos, procesos y sistemas",
  "Apropiación y uso de la tecnología": "la Guía 30 del MEN, componente «apropiación y uso de la tecnología»: uso seguro y pertinente de herramientas y artefactos",
  "Solución de problemas con tecnología": "la Guía 30 del MEN, componente «solución de problemas con tecnología»: proceso de diseño, restricciones, especificaciones y evaluación de prototipos",
  "Tecnología y sociedad": "la Guía 30 del MEN, componente «tecnología y sociedad»: impactos, ética, sostenibilidad y participación ciudadana",
  "Pensamiento computacional e informática": "algoritmos, diagramas de flujo, pseudocódigo, variables y estructuras de control (secuencia, condicional, ciclos), sistema binario y fundamentos de redes",
  // Directivos y orientadores
  "Gestión directiva": "la Guía 34 del MEN, área de gestión directiva: direccionamiento estratégico, gobierno escolar y cultura institucional",
  "Gestión académica": "la Guía 34 del MEN, área de gestión académica: diseño pedagógico, prácticas de aula, gestión de aula y seguimiento académico",
  "Gestión administrativa y financiera": "la Guía 34 del MEN, área de gestión administrativa y financiera, y el manejo de los Fondos de Servicios Educativos en el Decreto 1075 de 2015",
  "Gestión de la comunidad": "la Guía 34 del MEN, área de gestión de la comunidad: inclusión, proyección a la comunidad, participación y prevención de riesgos",
  "Orientación escolar y proyecto de vida": "el papel del orientador en el comité escolar de convivencia (Ley 1620 de 2013) y estrategias de orientación socio-ocupacional y proyecto de vida",
  "Rutas de atención y protección": "la Ruta de Atención Integral de la Ley 1620 de 2013 y el Decreto 1965 de 2013, y las obligaciones de reporte de la Ley 1098 de 2006",
  "Trabajo con familias y comunidad": "la corresponsabilidad de la familia en la Ley 1098 de 2006 y en la Ley 1620 de 2013, y la gestión de la comunidad en la Guía 34 del MEN",
  // Ejes genéricos de las demás áreas
  "Saberes del área": "los Estándares Básicos de Competencias, los Lineamientos Curriculares y los DBA de tu área (los que existan para ella)",
  "Didáctica del área": "los Lineamientos Curriculares de tu área y las estrategias didácticas propias de su enseñanza",
};

/** Respaldo por módulo, para ejes sin entrada propia o preguntas sin eje. */
const ESTUDIAR_POR_MODULO: Record<string, string> = {
  lectura_critica: "textos argumentativos breves: idea principal, inferencias y valoración de argumentos",
  razonamiento_cuantitativo: "porcentajes, proporciones, lectura de tablas y gráficas y estadística básica con datos escolares",
  competencias_blandas: "la Guía 49 del MEN y la Guía 34 del MEN, aplicadas a casos de la institución",
  pedagogia: "el Decreto 1290 de 2009, el Decreto 1421 de 2017 y los Estándares Básicos de Competencias de tu área",
  normatividad: "la Ley 115 de 1994, el Decreto 1290 de 2009, la Ley 1620 de 2013 y el Decreto Ley 1278 de 2002",
  disciplinar: "los Estándares Básicos de Competencias, los Lineamientos Curriculares y los DBA de tu área",
};

export const META_APP = 70;
const POR_SESION = 10; // preguntas por sesión de práctica (ajuste preguntas_por_practica)

/** Cuántas preguntas practicar según qué tan lejos está el eje de la meta (con menos de 3 preguntas el dato es poco estable). */
export function preguntasAPracticar(puntaje: number, total = 3): number {
  if (total < 3) return 10;
  if (puntaje < 40) return 30;
  if (puntaje < 60) return 20;
  return 10;
}

type EjeConModulo = EjeResumen & { module_slug: string };

function ejesConModulo(preguntas: PreguntaRevision[]): EjeConModulo[] {
  const slug = new Map(preguntas.map((p) => [p.modulo, p.module_slug]));
  return resumenPorEje(preguntas).map((e) => ({ ...e, module_slug: slug.get(e.modulo) ?? "" }));
}

function queEstudiar(e: EjeConModulo): string {
  return ESTUDIAR_POR_EJE[e.eje] ?? ESTUDIAR_POR_MODULO[e.module_slug] ?? "las explicaciones y fuentes de las preguntas que fallaste";
}

/** Recomendaciones deterministas: es el único origen de recomendaciones (la app no usa un proveedor de IA). */
export function recomendacionesPorReglas(r: Revision, minimo: number): Recomendaciones {
  const ejes = ejesConModulo(r.preguntas);
  const fuertes = ejes.filter((e) => e.puntaje >= 80).map((e) => `${e.eje} (${e.modulo}): ${e.correctas} de ${e.total}`);
  // Primero los ejes con más fallos; a igual número de fallos, el de menor porcentaje
  const debiles = ejes.filter((e) => e.puntaje < META_APP)
    .sort((a, b) => (b.total - b.correctas) - (a.total - a.correctas) || a.puntaje - b.puntaje);
  const g = Number(r.puntaje_global ?? 0);

  const reforzar = debiles.slice(0, 5).map((e) => {
    const n = preguntasAPracticar(e.puntaje, e.total);
    const sesiones = Math.ceil(n / POR_SESION);
    const citadas = e.fuentes.filter((f) => !/elaboración propia/i.test(f)).slice(0, 3);
    const partes = [
      `Acertaste ${e.correctas} de ${e.total}${e.total < 3 ? " (con tan pocas preguntas el dato todavía es poco estable)" : ""}.`,
      `Estudia ${queEstudiar(e)}.`,
      citadas.length ? `Repasa también lo que citan las preguntas que fallaste: ${citadas.join("; ")}.` : "",
      `Luego practica ${n} preguntas de ${e.modulo} (${sesiones} ${sesiones === 1 ? "sesión" : "sesiones"} en Practicar) y busca acertar al menos ${Math.ceil(n * 0.7)}.`,
    ];
    return { tema: `${e.eje} (${e.modulo})`, que_hacer: partes.filter(Boolean).join(" ") };
  });

  const plan: string[] = ["Lee la explicación de cada pregunta que fallaste antes de seguir."];
  if (debiles.length) {
    const [a, b] = debiles;
    plan.push(`Días 1 y 2: estudia ${queEstudiar(a)} y practica ${preguntasAPracticar(a.puntaje, a.total)} preguntas de ${a.modulo}.`);
    if (b) plan.push(`Días 3 y 4: haz lo mismo con ${b.eje} (${b.modulo}): ${preguntasAPracticar(b.puntaje, b.total)} preguntas.`);
    if (debiles.length > 2) plan.push(`Día 5: repasa los demás ejes débiles (${debiles.slice(2, 5).map((e) => e.eje).join(", ")}) con una sesión de práctica cada uno.`);
  } else {
    plan.push("No tienes ejes por debajo de 70 en este intento: haz una sesión de práctica en un módulo que no hayas medido todavía.");
  }
  plan.push(r.modo === "simulacro" ? "En una semana repite un simulacro completo y compara eje por eje." : "Al terminar la semana haz un simulacro completo para medir todos los módulos a la vez.");

  return {
    origen: "reglas",
    resumen:
      g >= Math.max(META_APP, minimo)
        ? `Obtuviste ${g}/100, por encima de la meta de ${META_APP}. Mantén el ritmo y cubre los ejes que aún no has practicado.`
        : g >= minimo
          ? `Obtuviste ${g}/100: por encima del mínimo de referencia (${minimo}) pero sin margen. Prioriza los ejes débiles que aparecen abajo.`
          : `Obtuviste ${g}/100, por debajo del mínimo de referencia (${minimo}). Concéntrate primero en los ejes con menos aciertos.`,
    fortalezas: fuertes.length ? fuertes.slice(0, 5) : ["Aún no hay ejes con 80 % o más en este intento."],
    reforzar,
    plan,
  };
}
