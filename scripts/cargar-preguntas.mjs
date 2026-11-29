// Carga en Supabase las preguntas de uno o varios archivos JSON (mismo formato que seed/*.json).
//
//   node --env-file=.env.local scripts/cargar-preguntas.mjs seed/banco/lc-literal.json
//   node --env-file=.env.local scripts/cargar-preguntas.mjs seed/banco/*.json --simular
//   node --env-file=.env.local scripts/cargar-preguntas.mjs archivo.json --estado borrador
//
// Formato de cada pregunta:
//   { "topic": "lc-literal", "module": "lectura_critica", "empleos": [...] (opcional),
//     "dificultad": 1|2|3, "enunciado": str, "opciones": [4 textos], "correcta": "A"-"D",
//     "explicacion": str, "fuentes": str, "notas_revision": str (opcional),
//     "estado": "aprobada"|"borrador" (opcional; si falta, se usa --estado) }
//
// - Usa la llave de servicio (SUPABASE_SERVICE_ROLE_KEY): solo se corre en local, nunca en Vercel.
// - Baraja las opciones al cargar, así que la letra «correcta» del archivo solo indica cuál es la buena.
// - No inserta enunciados que ya existan (en la base o repetidos en los archivos), comparados sin mayúsculas,
//   tildes ni espacios extra.
// - Si el archivo no trae «empleos», se usan los del eje.
// - --simular valida y muestra lo que haría, sin escribir nada.
import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";

const args = process.argv.slice(2);
const flag = (k) => args.includes(`--${k}`);
const opt = (k, d) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : d; };
const conValor = new Set(["--estado", "--origen"]);
const archivos = args.filter((a, i) => !a.startsWith("--") && !conValor.has(args[i - 1]));
const ESTADO = opt("estado", "aprobada");
const ORIGEN = opt("origen", "ia");
const SIMULAR = flag("simular");

if (!archivos.length) { console.error("Uso: node --env-file=.env.local scripts/cargar-preguntas.mjs <archivo.json> [...] [--simular] [--estado aprobada|borrador]"); process.exit(1); }
if (!["aprobada", "borrador"].includes(ESTADO)) { console.error("--estado debe ser aprobada o borrador"); process.exit(1); }
if (!["semilla", "ia", "manual"].includes(ORIGEN)) { console.error("--origen debe ser semilla, ia o manual"); process.exit(1); }

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const llave = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !llave) { console.error("Faltan NEXT_PUBLIC_SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY en .env.local"); process.exit(1); }
const sb = createClient(url, llave, { auth: { persistSession: false } });

const letras = ["A", "B", "C", "D"];
const normalizar = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();

function barajar(opciones, correctaIdx) {
  const items = opciones.map((t, i) => ({ t: t.trim(), ok: i === correctaIdx }));
  for (let k = items.length - 1; k > 0; k--) {
    const j = Math.floor(Math.random() * (k + 1));
    [items[k], items[j]] = [items[j], items[k]];
  }
  return { opciones: items.map((o, k) => ({ id: letras[k], texto: o.t })), correcta: letras[items.findIndex((o) => o.ok)] };
}

function problemas(p) {
  const e = [];
  if (!p.topic || !p.module) e.push("falta topic o module");
  if (!p.enunciado?.trim()) e.push("falta enunciado");
  if (!Array.isArray(p.opciones) || p.opciones.length !== 4 || p.opciones.some((o) => typeof o !== "string" || !o.trim())) e.push("debe tener exactamente 4 opciones de texto");
  else if (new Set(p.opciones.map((o) => o.toLowerCase().replace(/\s+/g, " ").trim())).size !== 4) e.push("hay opciones repetidas");
  else if (p.opciones.some((o) => /^(todas|ninguna) (las|de las) anteriores/i.test(o.trim()))) e.push("usa «todas/ninguna de las anteriores»");
  if (!letras.includes(p.correcta)) e.push("correcta debe ser A, B, C o D");
  if (!p.explicacion?.trim()) e.push("falta explicación");
  // Solo referencias explícitas («opción B», «respuesta C»): A y B pueden ser variables en lógica o álgebra.
  else if (/\b([Oo]pci[oó]n|[Oo]pciones|[Ll]iteral|[Rr]espuesta|[Aa]lternativa)\s+[A-D]\b/.test(p.explicacion)) e.push("la explicación menciona letras de opciones");
  if (p.dificultad != null && ![1, 2, 3].includes(p.dificultad)) e.push("dificultad debe ser 1, 2 o 3");
  if (p.estado != null && !["aprobada", "borrador"].includes(p.estado)) e.push("estado debe ser aprobada o borrador");
  return e;
}

// Ejes y módulos
const { data: topics, error: eT } = await sb.from("topics").select("id, slug, module_slug, empleos");
if (eT) { console.error(`No se pudieron leer los ejes: ${eT.message}. ¿Ya corriste supabase/001 y 002?`); process.exit(1); }
const ejePorSlug = Object.fromEntries(topics.map((t) => [t.slug, t]));

// Enunciados existentes (paginado)
const vistos = new Set();
for (let desde = 0; ; desde += 1000) {
  const { data, error } = await sb.from("questions").select("enunciado").range(desde, desde + 999);
  if (error) { console.error(`No se pudieron leer las preguntas: ${error.message}`); process.exit(1); }
  data.forEach((q) => vistos.add(normalizar(q.enunciado)));
  if (data.length < 1000) break;
}
console.log(`En la base hay ${vistos.size} enunciados distintos.`);

let totalOk = 0, totalDup = 0, totalMal = 0;
const distrib = { A: 0, B: 0, C: 0, D: 0 };
let totalBorrador = 0;
for (const archivo of archivos) {
  let preguntas;
  try { preguntas = JSON.parse(readFileSync(archivo, "utf8")); }
  catch (e) { console.error(`✗ ${archivo}: no es un JSON válido (${e.message})`); totalMal++; continue; }
  if (!Array.isArray(preguntas)) { console.error(`✗ ${archivo}: debe ser un arreglo de preguntas`); totalMal++; continue; }

  const filas = [];
  let dup = 0, mal = 0;
  preguntas.forEach((p, i) => {
    const eje = ejePorSlug[p.topic];
    const errs = problemas(p);
    if (p.topic && !eje) errs.push(`el eje «${p.topic}» no existe`);
    if (eje && p.module && eje.module_slug !== p.module) errs.push(`el eje «${p.topic}» es del módulo ${eje.module_slug}, no de ${p.module}`);
    if (errs.length) { console.log(`   ✗ #${i + 1}: ${errs.join("; ")}`); mal++; return; }
    const clave = normalizar(p.enunciado);
    if (vistos.has(clave)) { dup++; return; }
    vistos.add(clave);
    const b = barajar(p.opciones, letras.indexOf(p.correcta));
    distrib[b.correcta]++;
    if ((p.estado ?? ESTADO) === "borrador") totalBorrador++;
    filas.push({
      module_slug: p.module, topic_id: eje.id, empleos: p.empleos ?? eje.empleos ?? null,
      enunciado: p.enunciado.trim(), opciones: b.opciones, correcta: b.correcta,
      explicacion: p.explicacion.trim(), fuentes: p.fuentes?.trim() || null,
      dificultad: p.dificultad ?? 2, estado: p.estado ?? ESTADO, origen: ORIGEN, notas_revision: p.notas_revision ?? null,
    });
  });

  let insertadas = 0;
  if (!SIMULAR) {
    for (let k = 0; k < filas.length; k += 100) {
      const lote = filas.slice(k, k + 100);
      const { error } = await sb.from("questions").insert(lote);
      if (error) { console.error(`   ✗ error guardando: ${error.message}`); break; }
      insertadas += lote.length;
    }
  }
  console.log(`${SIMULAR ? "◦" : "✓"} ${archivo}: ${SIMULAR ? `${filas.length} se cargarían` : `${insertadas} cargadas`}, ${dup} repetidas omitidas, ${mal} con errores.`);
  totalOk += SIMULAR ? filas.length : insertadas; totalDup += dup; totalMal += mal;
}
console.log(`\n${SIMULAR ? "Simulación" : "Listo"}: ${totalOk} ${SIMULAR ? "por cargar" : "cargadas"} (${totalBorrador} como borrador), ${totalDup} repetidas, ${totalMal} con errores. Correctas por letra:`, distrib);
if (totalMal) process.exitCode = 1;
