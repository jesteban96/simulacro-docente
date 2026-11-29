// Conteo del banco de preguntas por eje (aprobadas, borradores y retiradas).
//
//   node --env-file=.env.local scripts/conteo-banco.mjs              # todos los ejes
//   node --env-file=.env.local scripts/conteo-banco.mjs --modulo pedagogia
//   node --env-file=.env.local scripts/conteo-banco.mjs --faltan 20  # solo ejes con menos de 20 aprobadas
//   node --env-file=.env.local scripts/conteo-banco.mjs --empleo docente-ingles
//
// Usa la llave de servicio (lee también los borradores, que la llave pública no ve). Solo en local.
import { createClient } from "@supabase/supabase-js";

const args = process.argv.slice(2);
const opt = (k) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : undefined; };
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const llave = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !llave) { console.error("Faltan NEXT_PUBLIC_SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY en .env.local"); process.exit(1); }
const sb = createClient(url, llave, { auth: { persistSession: false } });

const { data: ejes, error } = await sb.from("topics").select("id, slug, nombre, module_slug, empleos").order("id");
if (error) { console.error(`No se pudieron leer los ejes: ${error.message}`); process.exit(1); }

// Todas las preguntas (paginado), solo las columnas necesarias
const preguntas = [];
for (let desde = 0; ; desde += 1000) {
  const { data, error: e } = await sb.from("questions").select("topic_id, estado").range(desde, desde + 999);
  if (e) { console.error(`No se pudieron leer las preguntas: ${e.message}`); process.exit(1); }
  preguntas.push(...data);
  if (data.length < 1000) break;
}
const cuenta = new Map();
for (const q of preguntas) {
  const c = cuenta.get(q.topic_id) ?? { aprobada: 0, borrador: 0, retirada: 0 };
  c[q.estado] = (c[q.estado] ?? 0) + 1;
  cuenta.set(q.topic_id, c);
}

const modulo = opt("modulo"), empleo = opt("empleo"), faltan = opt("faltan") ? Number(opt("faltan")) : null;
const filas = ejes
  .filter((e) => !modulo || e.module_slug === modulo)
  .filter((e) => !empleo || !e.empleos || e.empleos.includes(empleo))
  .map((e) => ({ ...e, ...(cuenta.get(e.id) ?? { aprobada: 0, borrador: 0, retirada: 0 }) }))
  .filter((e) => faltan == null || e.aprobada < faltan);

const ancho = Math.max(4, ...filas.map((f) => f.slug.length));
console.log(`${"eje".padEnd(ancho)}  aprob.  borr.  retir.  módulo / nombre`);
for (const f of filas) {
  console.log(`${f.slug.padEnd(ancho)}  ${String(f.aprobada).padStart(6)}  ${String(f.borrador).padStart(5)}  ${String(f.retirada).padStart(6)}  ${f.module_slug} / ${f.nombre}`);
}
const sum = (k) => filas.reduce((a, f) => a + f[k], 0);
console.log(`\n${filas.length} ejes · aprobadas ${sum("aprobada")} · borradores ${sum("borrador")} · retiradas ${sum("retirada")} · total en la base ${preguntas.length}`);
