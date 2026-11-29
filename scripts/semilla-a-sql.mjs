// Convierte seed/*.json en supabase/003_preguntas_semilla.sql
// Baraja las opciones de forma determinista para repartir la respuesta correcta entre A, B, C y D.
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");
const letras = ["A", "B", "C", "D", "E"];

function prng(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Opciones que deben quedar al final («ninguna», «todas», etc.) no se barajan
const fija = (t) => /^(los tres|todas|ninguna|las dos)/i.test(t);

function barajar(preg, i) {
  const rand = prng(1000 + i * 7919);
  const correctaIdx = letras.indexOf(preg.correcta);
  const items = preg.opciones.map((texto, idx) => ({ texto, ok: idx === correctaIdx }));
  if (items.some((o) => fija(o.texto))) return items;
  for (let k = items.length - 1; k > 0; k--) {
    const j = Math.floor(rand() * (k + 1));
    [items[k], items[j]] = [items[j], items[k]];
  }
  return items;
}

const q = (s) => (s == null ? "null" : "'" + String(s).replace(/'/g, "''") + "'");

const archivos = readdirSync(join(raiz, "seed")).filter((f) => f.endsWith(".json")).sort();
let sql = "-- Banco semilla de preguntas (elaboración propia). Generado por scripts/semilla-a-sql.mjs\n";
sql += "-- Preguntas de práctica: no son preguntas oficiales ni de exámenes reales.\n\n";
const conteo = {};
let n = 0;
const distrib = {};

for (const f of archivos) {
  const preguntas = JSON.parse(readFileSync(join(raiz, "seed", f), "utf8"));
  for (const p of preguntas) {
    if (!letras.includes(p.correcta) || letras.indexOf(p.correcta) >= p.opciones.length)
      throw new Error("Respuesta correcta inválida: " + p.enunciado.slice(0, 60));
    const items = barajar(p, n);
    const opciones = items.map((o, k) => ({ id: letras[k], texto: o.texto }));
    const correcta = letras[items.findIndex((o) => o.ok)];
    distrib[correcta] = (distrib[correcta] || 0) + 1;
    const explicacion = p.explicacion; // se mantiene; no menciona letras
    sql += `insert into public.questions (module_slug, topic_id, empleos, enunciado, opciones, correcta, explicacion, fuentes, dificultad, estado, origen) values (${q(p.module)}, (select id from public.topics where slug = ${q(p.topic)}), ${p.empleos ? "array[" + p.empleos.map(q).join(",") + "]" : "null"}, ${q(p.enunciado)}, ${q(JSON.stringify(opciones))}::jsonb, ${q(correcta)}, ${q(explicacion)}, ${q(p.fuentes)}, ${p.dificultad || 2}, 'aprobada', 'semilla');\n`;
    conteo[p.module] = (conteo[p.module] || 0) + 1;
    n++;
  }
}

writeFileSync(join(raiz, "supabase", "003_preguntas_semilla.sql"), sql);
console.log(`Preguntas: ${n}`, conteo, "Respuestas correctas por letra:", distrib);
