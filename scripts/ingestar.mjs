// Ingesta de documentos a la base de conocimiento.
// Uso:
//   node --env-file=.env.local scripts/ingestar.mjs <carpeta> --tipo norma [--modulo normatividad] [--empleos docente-matematicas,docente-primaria]
// Lee PDF, TXT y MD de la carpeta (y subcarpetas), los corta en fragmentos y los guarda en sources/chunks.
// Tipos: norma, guia, pedagogia, disciplinar, simulacro, otro.
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, extname, basename } from "node:path";
import { createClient } from "@supabase/supabase-js";
import pdf from "pdf-parse/lib/pdf-parse.js";

const args = process.argv.slice(2);
const carpeta = args.find((a) => !a.startsWith("--"));
const opt = (k, d) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : d; };
const tipo = opt("tipo", "norma");
const modulo = opt("modulo", null);
const empleos = opt("empleos", null)?.split(",").map((s) => s.trim()).filter(Boolean) ?? null;

if (!carpeta) {
  console.error("Indica la carpeta. Ejemplo: node --env-file=.env.local scripts/ingestar.mjs ./drive/Normatividad --tipo norma");
  process.exit(1);
}
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const llave = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !llave) { console.error("Faltan NEXT_PUBLIC_SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY en .env.local"); process.exit(1); }
const sb = createClient(url, llave, { auth: { persistSession: false } });

function listar(dir) {
  return readdirSync(dir).flatMap((n) => {
    const r = join(dir, n);
    return statSync(r).isDirectory() ? listar(r) : [r];
  }).filter((f) => [".pdf", ".txt", ".md"].includes(extname(f).toLowerCase()));
}

function limpiar(t) {
  return t.replace(/\r/g, "").replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").replace(/-\n(\w)/g, "$1").trim();
}

/** Corta por artículos cuando los hay; si no, por párrafos de ~1.200 caracteres. */
function fragmentar(texto, max = 1200) {
  const partes = texto.split(/(?=\n\s*ART[IÍ]CULO\s+[\d.]+)/i);
  const salida = [];
  for (const parte of partes) {
    if (parte.length <= max * 1.5) { if (parte.trim().length > 80) salida.push(parte.trim()); continue; }
    let actual = "";
    for (const p of parte.split(/\n\n+/)) {
      if ((actual + "\n\n" + p).length > max && actual) { salida.push(actual.trim()); actual = ""; }
      actual += (actual ? "\n\n" : "") + p;
    }
    if (actual.trim().length > 80) salida.push(actual.trim());
  }
  return salida.flatMap((s) => (s.length > max * 2 ? s.match(new RegExp(`[\\s\\S]{1,${max}}`, "g")) : [s]));
}

const archivos = listar(carpeta);
console.log(`Archivos encontrados: ${archivos.length}`);
for (const f of archivos) {
  const titulo = basename(f, extname(f)).replace(/[_]+/g, " ").trim();
  const { data: existe } = await sb.from("sources").select("id").eq("titulo", titulo).maybeSingle();
  if (existe) { console.log(`- Ya existe, se omite: ${titulo}`); continue; }
  let texto = "";
  try {
    texto = extname(f).toLowerCase() === ".pdf" ? (await pdf(readFileSync(f))).text : readFileSync(f, "utf8");
  } catch (e) {
    console.log(`- No se pudo leer ${titulo}: ${e.message}`);
    continue;
  }
  texto = limpiar(texto);
  if (texto.length < 200) { console.log(`- Sin texto extraíble (¿PDF escaneado?): ${titulo}`); continue; }
  const trozos = fragmentar(texto);
  const { data: src, error } = await sb.from("sources").insert({ titulo, tipo, module_slug: modulo, empleos }).select("id").single();
  if (error) { console.log(`- Error guardando ${titulo}: ${error.message}`); continue; }
  for (let i = 0; i < trozos.length; i += 200) {
    const lote = trozos.slice(i, i + 200).map((t, k) => ({ source_id: src.id, orden: i + k, texto: t }));
    const { error: e2 } = await sb.from("chunks").insert(lote);
    if (e2) console.log(`  error en lote: ${e2.message}`);
  }
  console.log(`✓ ${titulo}: ${trozos.length} fragmentos`);
}
console.log("Listo.");
