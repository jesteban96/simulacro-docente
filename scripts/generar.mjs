// FUERA DEL PLAN ACTUAL: el proyecto ya no usa la API de Anthropic. El banco se escribe en seed/banco/
// y se carga con scripts/cargar-preguntas.mjs (ver CLAUDE.md). Se conserva solo como referencia.
//
// Generación del banco de preguntas con Claude, con validación automática.
//
// Completar TODO el banco (cada eje hasta N preguntas, para todos los empleos):
//   node --env-file=.env.local scripts/generar.mjs --completar 20 --auto-aprobar
// Solo un módulo o un eje:
//   node --env-file=.env.local scripts/generar.mjs --modulo normatividad --n 10
//   node --env-file=.env.local scripts/generar.mjs --eje di-mat-aleatorio --n 10 --auto-aprobar
// Ver qué haría sin llamar a la IA:
//   node --env-file=.env.local scripts/generar.mjs --completar 20 --simular
//
// Cada lote pasa por un segundo modelo que resuelve las preguntas sin ver la clave.
// Con --auto-aprobar, las que coinciden con la clave y no tienen observaciones quedan «aprobadas»;
// las demás quedan en «borrador» con la nota del revisor para revisarlas en /admin.
import { createClient } from "@supabase/supabase-js";
import Anthropic from "@anthropic-ai/sdk";

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : d; };
const flag = (k) => args.includes(`--${k}`);
const MODELO_GEN = process.env.MODELO_GENERACION || "claude-sonnet-5-5";
const MODELO_VAL = process.env.MODELO_VALIDACION || "claude-sonnet-5-5";
const LOTE = 5;

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const llave = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !llave) { console.error("Faltan NEXT_PUBLIC_SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY en .env.local"); process.exit(1); }
if (!process.env.ANTHROPIC_API_KEY && !flag("simular")) { console.error("Falta ANTHROPIC_API_KEY en .env.local"); process.exit(1); }
const sb = createClient(url, llave, { auth: { persistSession: false } });
const ia = flag("simular") ? null : new Anthropic();

const letras = ["A", "B", "C", "D"];

const { data: modulos } = await sb.from("modules").select("*");
const { data: empleos } = await sb.from("empleos").select("*");
let { data: ejes } = await sb.from("topics").select("*").order("id");
const nombreEmpleo = Object.fromEntries(empleos.map((e) => [e.slug, e.nombre]));
const nombreModulo = Object.fromEntries(modulos.map((m) => [m.slug, m]));

if (opt("modulo")) ejes = ejes.filter((e) => e.module_slug === opt("modulo"));
if (opt("eje")) ejes = ejes.filter((e) => e.slug === opt("eje"));
if (opt("empleo")) ejes = ejes.filter((e) => !e.empleos || e.empleos.includes(opt("empleo")));

const completar = opt("completar") ? Number(opt("completar")) : null;
const nFijo = Number(opt("n", 10));

async function conteo(eje) {
  const { count } = await sb.from("questions").select("*", { count: "exact", head: true })
    .eq("topic_id", eje.id).in("estado", ["aprobada", "borrador"]);
  return count ?? 0;
}

async function fragmentos(eje) {
  const consulta = eje.nombre.replace(/\(|\)/g, " ").split(/\s+/).filter((w) => w.length > 3).join(" or ");
  const { data } = await sb.rpc("buscar_fragmentos", { p_consulta: consulta, p_limite: 8 });
  return (data ?? []).map((f) => `[${f.titulo}]\n${f.texto}`).join("\n\n---\n\n").slice(0, 14000);
}

async function ejemplosEstilo(modulo) {
  const { data } = await sb.from("questions").select("enunciado, opciones, correcta, explicacion, fuentes")
    .eq("module_slug", modulo).eq("estado", "aprobada").limit(30);
  const muestra = (data ?? []).sort(() => Math.random() - 0.5).slice(0, 3);
  const { data: sim } = await sb.from("sources").select("id").eq("tipo", "simulacro").limit(20);
  let estiloExterno = "";
  if (sim?.length) {
    const { data: ch } = await sb.from("chunks").select("texto").in("source_id", sim.map((s) => s.id)).limit(40);
    estiloExterno = (ch ?? []).sort(() => Math.random() - 0.5).slice(0, 2).map((c) => c.texto.slice(0, 1500)).join("\n---\n");
  }
  return { muestra, estiloExterno };
}

async function existentes(eje) {
  const { data } = await sb.from("questions").select("enunciado").eq("topic_id", eje.id).limit(200);
  return (data ?? []).map((q) => q.enunciado.slice(-160));
}

function json(texto) {
  const i = texto.indexOf("["), j = texto.lastIndexOf("]");
  return JSON.parse(texto.slice(i, j + 1));
}

async function llamar(modelo, system, user, max = 6000) {
  for (let intento = 1; intento <= 3; intento++) {
    try {
      const r = await ia.messages.create({ model: modelo, max_tokens: max, system, messages: [{ role: "user", content: user }] });
      return r.content.map((b) => ("text" in b ? b.text : "")).join("");
    } catch (e) {
      console.log(`   reintento ${intento} (${e.status ?? ""} ${e.message?.slice(0, 80)})`);
      await new Promise((r) => setTimeout(r, 4000 * intento));
    }
  }
  throw new Error("La API no respondió");
}

const SISTEMA_GEN = `Eres un experto en evaluación educativa en Colombia que escribe preguntas de PRÁCTICA para aspirantes al concurso docente (prueba de aptitudes y competencias básicas). La herramienta es independiente y no tiene relación con la CNSC.
Reglas:
- Preguntas ORIGINALES. No copies preguntas de terceros ni de exámenes reales. Los ejemplos de estilo solo muestran el formato.
- Formato de juicio situacional cuando aplique: un caso breve de aula o de la institución y una pregunta concreta. En lectura crítica incluye en el enunciado un texto propio de 80 a 160 palabras entre «comillas latinas» precedido de "Lee el texto:\\n\\n". En razonamiento cuantitativo usa datos de contexto escolar; si hay tabla, escríbela con formato | col | col |.
- Exactamente 4 opciones, una sola correcta y defendible; distractores plausibles de longitud similar. Nunca uses "todas las anteriores" ni "ninguna de las anteriores".
- Cita normas y artículos SOLO si estás seguro (prioriza los fragmentos entregados). Si no estás seguro del número de artículo, cita solo la norma. Normas derogadas: no las uses como vigentes.
- La explicación justifica la correcta y descarta los errores comunes SIN mencionar letras de opciones.
- Español de Colombia, claro, sin regionalismos innecesarios. Varía la dificultad (1 fácil, 2 media, 3 difícil).
Responde SOLO con un arreglo JSON: [{"enunciado": str, "opciones": [str,str,str,str], "correcta": 0-3 (índice), "explicacion": str, "fuentes": str, "dificultad": 1|2|3}]`;

const SISTEMA_VAL = `Eres un revisor experto y exigente de preguntas de práctica para el concurso docente en Colombia. Resuelve cada pregunta por tu cuenta y revisa su calidad.
Para cada pregunta devuelve: {"n": número, "respuesta": índice 0-3 que consideras correcto, "seguro": true|false, "problemas": [strings]}. Marca como problema: más de una opción defendible, ninguna correcta, cita normativa dudosa o inexistente, norma derogada, datos numéricos inconsistentes, enunciado ambiguo, texto de lectura ausente o insuficiente, explicación que contradice la clave.
Responde SOLO con un arreglo JSON.`;

function barajar(opciones, correcta) {
  const items = opciones.map((t, i) => ({ t, ok: i === correcta }));
  for (let k = items.length - 1; k > 0; k--) {
    const j = Math.floor(Math.random() * (k + 1));
    [items[k], items[j]] = [items[j], items[k]];
  }
  return { opciones: items.map((o, k) => ({ id: letras[k], texto: o.t })), correcta: letras[items.findIndex((o) => o.ok)] };
}

let totalNuevas = 0, totalAprobadas = 0;
for (const eje of ejes) {
  const tiene = await conteo(eje);
  const faltan = completar ? Math.max(0, completar - tiene) : nFijo;
  if (faltan === 0) continue;
  const modulo = nombreModulo[eje.module_slug];
  const paraEmpleos = eje.empleos?.map((e) => nombreEmpleo[e]).join("; ") || "todos los empleos docentes y directivos";
  console.log(`\n▶ ${modulo.nombre} › ${eje.nombre} (${eje.empleos?.join(",") ?? "todos"}): tiene ${tiene}, se generarán ${faltan}`);
  if (flag("simular")) continue;

  const contexto = await fragmentos(eje);
  const { muestra, estiloExterno } = await ejemplosEstilo(eje.module_slug);
  const previas = await existentes(eje);

  for (let hechas = 0; hechas < faltan; hechas += LOTE) {
    const n = Math.min(LOTE, faltan - hechas);
    const pedido = [
      `Módulo: ${modulo.nombre} (${modulo.descripcion})`,
      `Eje: ${eje.nombre}`,
      `Empleo(s): ${paraEmpleos}`,
      `Escribe ${n} preguntas nuevas, variadas entre sí y distintas de las ya existentes.`,
      contexto ? `Fragmentos de referencia (úsalos como fuente principal):\n${contexto}` : "No hay fragmentos cargados para este eje: usa solo conocimiento firme y cita documentos de forma general.",
      muestra.length ? `Ejemplos de formato (no copiar):\n${JSON.stringify(muestra.map((q) => ({ enunciado: q.enunciado.slice(0, 600), opciones: q.opciones.map((o) => o.texto), explicacion: q.explicacion, fuentes: q.fuentes })))}` : "",
      estiloExterno ? `Muestra del estilo de simulacros públicos (solo para entender el tipo de pregunta, NO copiar):\n${estiloExterno}` : "",
      previas.length ? `Finales de preguntas ya existentes (no repetir):\n- ${previas.slice(-40).join("\n- ")}` : "",
    ].filter(Boolean).join("\n\n");

    let nuevas;
    try {
      nuevas = json(await llamar(MODELO_GEN, SISTEMA_GEN, pedido)).filter((q) =>
        q.enunciado && Array.isArray(q.opciones) && q.opciones.length === 4 && q.correcta >= 0 && q.correcta <= 3 && q.explicacion);
    } catch (e) {
      console.log(`   ✗ lote fallido: ${e.message}`);
      continue;
    }

    let revision = [];
    try {
      revision = json(await llamar(MODELO_VAL, SISTEMA_VAL,
        JSON.stringify(nuevas.map((q, i) => ({ n: i, enunciado: q.enunciado, opciones: q.opciones, fuentes_citadas: q.fuentes, explicacion: q.explicacion }))), 3000));
    } catch { revision = []; }

    const filas = nuevas.map((q, i) => {
      const r = revision.find((x) => x.n === i);
      const coincide = r && r.respuesta === q.correcta && r.seguro !== false && (!r.problemas || r.problemas.length === 0);
      const b = barajar(q.opciones, q.correcta);
      const nota = !r ? "Sin revisión automática." : coincide ? "Revisión automática: coincide con la clave, sin observaciones."
        : `Revisión automática: respondió ${letras[r.respuesta] ?? "?"} (clave original ${letras[q.correcta]}, antes de barajar). Observaciones: ${(r.problemas ?? []).join(" | ") || "ninguna"}`;
      const aprobar = flag("auto-aprobar") && coincide;
      if (aprobar) totalAprobadas++;
      return {
        module_slug: eje.module_slug, topic_id: eje.id, empleos: eje.empleos,
        enunciado: q.enunciado.trim(), opciones: b.opciones, correcta: b.correcta,
        explicacion: q.explicacion.trim(), fuentes: q.fuentes?.trim() || null,
        dificultad: [1, 2, 3].includes(q.dificultad) ? q.dificultad : 2,
        estado: aprobar ? "aprobada" : "borrador", origen: "ia", notas_revision: nota,
      };
    });
    const { error } = await sb.from("questions").insert(filas);
    if (error) console.log(`   ✗ error guardando: ${error.message}`);
    else {
      totalNuevas += filas.length;
      filas.forEach((f) => previas.push(f.enunciado.slice(-160)));
      console.log(`   ✓ ${filas.length} guardadas (${filas.filter((f) => f.estado === "aprobada").length} aprobadas)`);
    }
  }
}
console.log(`\nListo. Nuevas: ${totalNuevas}. Aprobadas automáticamente: ${totalAprobadas}. Revisa los borradores en /admin → Preguntas.`);
