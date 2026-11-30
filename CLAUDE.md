# Simulacro Docente — guía para Claude

Herramienta **independiente** de práctica para el concurso docente en Colombia (Next.js 15 + Tailwind 4 + Supabase). No tiene relación con la CNSC, el MEN ni el operador de la prueba. Los textos de independencia están en `src/lib/aviso.ts`; no los debilites.

## Plan vigente (cambio del 28-nov-2026): sin API de Anthropic
- La app **no usa la API de Anthropic** y debe funcionar sin `ANTHROPIC_API_KEY`. No agregues llamadas a proveedores de IA en `src/`.
- Las recomendaciones salen **solo por reglas** (`recomendacionesPorReglas` en `src/lib/recomendaciones.ts`): por cada eje por debajo de 70 indican qué norma o documento estudiar (`ESTUDIAR_POR_EJE`, con respaldo `ESTUDIAR_POR_MODULO`) y cuántas preguntas practicar (`preguntasAPracticar`). Si se crea un eje nuevo en `topics`, agrega su entrada en `ESTUDIAR_POR_EJE` (la clave es `topics.nombre`).
- Términos y «Acerca de» dicen que las recomendaciones se calculan dentro de la herramienta y que **las preguntas se elaboran con apoyo de IA**. Mantén ambas cosas coherentes con el código.
- El banco lo escribe Claude Code en la conversación, eje por eje, en `seed/banco/<slug-del-eje>.json`, y se carga con `scripts/cargar-preguntas.mjs`. `scripts/generar.mjs` (que usa la API) queda fuera del plan; no lo uses.

## Reglas para escribir preguntas
- Originales: nunca copiar preguntas de terceros ni de exámenes reales.
- Formato de caso cuando aplique (situación breve de aula o de la institución y una pregunta concreta). En lectura crítica, el enunciado empieza con `Lee el texto:\n\n`, seguido de un texto propio de 80 a 160 palabras entre «comillas latinas»; en las comillas internas usa “ ”. En razonamiento cuantitativo, datos de contexto escolar; tablas en formato `| col | col |`.
- Exactamente 4 opciones, una sola correcta y defendible, distractores plausibles y de longitud parecida (que la correcta no sea la más larga ni copie literalmente el texto cuando eso la delate). Nunca «todas/ninguna de las anteriores».
- Cita normas y artículos **solo si estás seguro**; si dudas del artículo, cita solo la norma. No presentes normas derogadas como vigentes. En lectura crítica, `fuentes` = `"Texto de la pregunta (elaboración propia)"`.
- La explicación justifica la correcta y descarta los errores comunes **sin mencionar letras** de opciones (las opciones se barajan al cargar).
- Español de Colombia, claro. Dificultad 1, 2 o 3, variada.
- Formato JSON (igual que `seed/*.json`): `{ "topic", "module", "empleos"? , "dificultad", "enunciado", "opciones": [4 textos], "correcta": "A"-"D", "explicacion", "fuentes" }`. Si se omite `empleos`, el cargador usa los del eje.

## Flujo del banco
1. Meta: hasta 20 preguntas por eje (contando las semilla). Orden: módulos comunes (lectura crítica, razonamiento cuantitativo, competencias blandas, pedagogía, normatividad), luego matemáticas y luego tecnología e informática.
2. Escribe el lote en `seed/banco/<eje>.json`.
3. Revisión ciega: un subagente resuelve el lote **sin ver la clave ni las explicaciones** (copia con solo enunciado y opciones, fuera del proyecto) y señala problemas. Descarta o corrige las que no coincidan o tengan problemas reales; si cambias la clave o el enunciado de fondo, vuelve a revisarla.
4. Carga: `node --env-file=.env.local scripts/cargar-preguntas.mjs seed/banco/<eje>.json` (prueba antes con `--simular`). Baraja las opciones, omite enunciados ya existentes y valida el formato. Usa la llave de servicio: solo en local.
5. `seed/banco/` no entra en `supabase/003_preguntas_semilla.sql` (`semilla-a-sql.mjs` solo lee `seed/*.json`).
6. En normatividad (no-*) y directivos (di-dir-*), toda pregunta que cite un número de artículo se marca en `notas_revision` con «VERIFICAR ARTÍCULO» para que el usuario la contraste con el PDF: después de cargar, corre `node --env-file=.env.local scripts/marcar-articulos.mjs`.
7. En los ejes genéricos «Saberes del área» y «Didáctica del área», basa las preguntas en los Estándares Básicos de Competencias, los Lineamientos Curriculares y los DBA del área, citando solo documentos de los que estés seguro.

## Avance del banco
Terminado el 28-nov-2026: los 35 ejes de los módulos comunes (lc-*, rc-*, cb-*, pe-*, no-*), de matemáticas (di-mat-*) y de tecnología e informática (di-tec-*) tienen 20 preguntas aprobadas cada uno en Supabase (720 en total, contando las 82 semilla). Ninguna quedó en borrador: todas coincidieron en la revisión ciega (las que se corrigieron de fondo pasaron por una segunda revisión).
- Fuente durable: `seed/banco/<eje>.json` (incluye `estado` y `notas_revision`). `pe-modelos-b.json` y `di-tec-problemas-10.json` son complementos de sus ejes.
- Las herramientas de armado (borradores .mjs, revisiones ciegas) vivían en el scratchpad de la sesión y no se conservan.
- Fase 2 (desde el 29-nov-2026), en este orden: preescolar y primaria → lengua castellana → inglés → ciencias naturales (biología, física, química) → ciencias sociales → orientador (di-ori-*) → directivos (di-dir-*) → demás áreas (economía y política, filosofía, educación física, artes plásticas, música, danzas, teatro, ética, religión).
- Hecho en fase 2: preescolar, primaria, lengua castellana, inglés, ciencias naturales (biología, física, química), ciencias sociales (saberes y didáctica), orientador (di-ori-*) y directivos (di-dir-*), 20 c/u. Demás áreas: economía y política, filosofía, educación física, artes plásticas, música, danzas, teatro, ética y religión (saberes y didáctica), 20 c/u.
- Fase 2 terminada el 29-nov-2026: `conteo-banco.mjs --faltan 20` no lista ningún eje (1540 preguntas en la base). Todas aprobadas tras revisión ciega.

## Comandos
- `npm run dev`, `npm run build`, `npm run lint`, `npx tsc --noEmit`.
- Si `npm run dev` puede estar corriendo, no ejecutes `npm run build` (escribe sobre `.next` y rompe el servidor de desarrollo). Para verificar usa `npx tsc --noEmit` y `npm run lint`; si hace falta un build completo, avisa primero al usuario para que detenga el servidor.
- Conteo del banco por eje: `node --env-file=.env.local scripts/conteo-banco.mjs` (`--faltan 20`, `--modulo`, `--empleo`).
- Secretos en `.env.local`; nunca imprimas sus valores.
