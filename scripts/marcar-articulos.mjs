// Marca en notas_revision las preguntas de normatividad y de directivos (di-dir-*) que citan un número
// de artículo, para verificarlas a mano contra el PDF de la norma. Es idempotente (no marca dos veces).
//   node --env-file=.env.local scripts/marcar-articulos.mjs
// Actualiza Supabase y los archivos seed/banco/no-*.json y seed/banco/di-dir-*.json.
import { createClient } from "@supabase/supabase-js";
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
const MARCA = "VERIFICAR ARTÍCULO: cita un número de artículo; contrastar con el PDF de la norma.";
const citaArt = (q) => /\bart(í|i)culos?\s+\d|\barts?\.\s*\d/i.test([q.enunciado, q.fuentes, ...(q.opciones ?? []).map((o) => typeof o === "string" ? o : o.texto)].join(" "));
const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
// 1) Supabase: módulo normatividad (y, en adelante, ejes di-dir-*)
const { data: dir } = await sb.from("topics").select("id").like("slug", "di-dir-%");
const ids = (dir ?? []).map((t) => t.id);
let filas = [];
for (const filtro of [["module_slug", "normatividad"], ...(ids.length ? [["topic_id", ids]] : [])]) {
  const q = sb.from("questions").select("id, enunciado, fuentes, opciones, notas_revision");
  const { data, error } = filtro[0] === "topic_id" ? await q.in("topic_id", filtro[1]) : await q.eq(filtro[0], filtro[1]);
  if (error) throw error; filas.push(...data);
}
let marcadas = 0;
for (const f of filas) {
  if (!citaArt(f) || (f.notas_revision ?? "").includes("VERIFICAR ARTÍCULO")) continue;
  const nota = f.notas_revision ? `${f.notas_revision} | ${MARCA}` : MARCA;
  const { error } = await sb.from("questions").update({ notas_revision: nota }).eq("id", f.id);
  if (error) throw error; marcadas++;
}
console.log(`Supabase: ${filas.length} preguntas revisadas, ${marcadas} marcadas.`);
// 2) seed/banco/no-*.json
let enArchivos = 0;
for (const a of readdirSync("seed/banco").filter((x) => /^(no-|di-dir-)/.test(x))) {
  const q = JSON.parse(readFileSync(`seed/banco/${a}`, "utf8"));
  for (const x of q) if (citaArt(x) && !(x.notas_revision ?? "").includes("VERIFICAR ARTÍCULO")) { x.notas_revision = x.notas_revision ? `${x.notas_revision} | ${MARCA}` : MARCA; enArchivos++; }
  writeFileSync(`seed/banco/${a}`, JSON.stringify(q, null, 2) + "\n");
}
console.log(`Archivos: ${enArchivos} marcadas en seed/banco.`);
