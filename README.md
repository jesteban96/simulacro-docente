# Simulacro Docente

Herramienta **independiente** de práctica para el concurso docente en Colombia. No tiene relación con la CNSC, el Ministerio de Educación ni el operador de las pruebas, no garantiza resultados y sus puntajes son estimaciones propias no verificables.

Stack: Next.js 15 (App Router) + Tailwind 4 + Supabase (Auth, Postgres, RLS). No usa la API de Anthropic: las recomendaciones se calculan por reglas. App web responsiva e instalable (PWA).

## Puesta en marcha (una sola vez)

### 1. Supabase
1. Crea un proyecto nuevo en supabase.com (región São Paulo recomendada).
2. En **SQL Editor**, ejecuta en orden el contenido de:
   - `supabase/001_esquema.sql`
   - `supabase/002_datos_base.sql`
   - `supabase/003_preguntas_semilla.sql`
3. **Authentication → URL Configuration**: Site URL = la URL de Vercel (paso 3). Agrega en Redirect URLs: `https://TU-DOMINIO/auth/callback` y `http://localhost:3000/auth/callback`.
4. **Código de 6 dígitos en el correo.** La app pide el código en `/entrar` y lo verifica con `verifyOtp({ type: "email" })`, que sirve tanto para usuarios nuevos como para los que ya existen. Supabase solo incluye el código si la plantilla tiene `{{ .Token }}`; sin él, el correo trae solo el enlace y la persona no tiene qué escribir.
   1. **Authentication → Email Templates → Magic Link** (lo reciben los usuarios que ya existen): reemplaza el cuerpo por:
      ```html
      <h2>Tu código para entrar</h2>
      <p style="font-size:28px;letter-spacing:6px"><strong>{{ .Token }}</strong></p>
      <p>O entra con este enlace: <a href="{{ .ConfirmationURL }}">Entrar</a></p>
      <p style="font-size:12px;color:#666">Herramienta independiente de práctica. No está vinculada a la CNSC ni garantiza aprobar el concurso.</p>
      ```
   2. **Authentication → Email Templates → Confirm signup** (lo recibe quien entra por primera vez): pega el mismo cuerpo. Si solo cambias Magic Link, los usuarios nuevos reciben un correo sin código.
   3. **Authentication → Providers → Email**: deja **Email OTP Length** en `6` (el campo de la app espera 6 dígitos) y una expiración razonable (por ejemplo, 3600 s).
   4. Prueba: entra con un correo nuevo y con uno existente; en ambos casos el correo debe mostrar el código y el enlace, y el código debe abrir `/inicio`.
5. Para producción, configura un SMTP propio en **Project Settings → Authentication → SMTP**. Sin él, el correo incluido de Supabase tiene un límite bajo de envíos por hora (error `over_email_send_rate_limit`) y solo envía a correos del equipo del proyecto (error `email_address_not_authorized`). La app muestra un mensaje claro para cada caso y escribe en la consola del servidor solo el código del error (`[entrar] signInWithOtp falló: code=...`), sin el correo.

### 2. Variables
Copia `.env.example` como `.env.local` y llena los valores (Supabase → Project Settings → API).

### 3. Despliegue en Vercel
1. Sube este repositorio a GitHub e impórtalo en vercel.com.
2. Variables de entorno en Vercel: `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
3. Despliega. Pon la URL resultante como Site URL en Supabase (paso 1.3).

### 4. Hacerte administrador
Entra a la app con tu correo una vez y luego ejecuta en el SQL Editor:
```sql
update public.profiles set is_admin = true where email = 'TU_CORREO';
```
En `/admin → Ajustes` configura nombre de la app, precio, llave Bre-B, titular, URL del QR y WhatsApp de soporte.

## Banco de preguntas

Trae 82 preguntas semilla (módulos comunes, normatividad, matemáticas y tecnología e informática).

### Cargar documentos (base de conocimiento)
Descarga las carpetas del Drive y ejecútalas por tipo:
```bash
npm install
node --env-file=.env.local scripts/ingestar.mjs ./drive/Normatividad --tipo norma --modulo normatividad
node --env-file=.env.local scripts/ingestar.mjs "./drive/SIMULACROS Y GUÍAS- ingreso" --tipo simulacro
node --env-file=.env.local scripts/ingestar.mjs "./drive/Inclusión y convivencia" --tipo pedagogia --modulo pedagogia
node --env-file=.env.local scripts/ingestar.mjs "./drive/Secundaria y media: áreas 6°-11°/Matemáticas" --tipo disciplinar --modulo disciplinar --empleos docente-matematicas
```
Los PDF escaneados (imagen) no tienen texto extraíble; el script los reporta y los omite.

### Cargar el banco por ejes
El banco se escribe eje por eje en `seed/banco/<eje>.json` (mismo formato que `seed/*.json`; ver `CLAUDE.md`) y cada lote se revisa resolviéndolo sin ver la clave antes de cargarlo:
```bash
node --env-file=.env.local scripts/cargar-preguntas.mjs seed/banco/lc-literal.json --simular   # valida sin escribir
node --env-file=.env.local scripts/cargar-preguntas.mjs seed/banco/lc-literal.json             # carga como «aprobada»
```
El script baraja las opciones, omite enunciados que ya existan y rechaza preguntas mal formadas. Usa `--estado borrador` para revisarlas antes en `/admin → Preguntas`. (`scripts/generar.mjs` usa la API de Anthropic y ya no hace parte del plan.)

Para regenerar el SQL de la semilla tras editar `seed/*.json`: `node scripts/semilla-a-sql.mjs`.

## Desarrollo local
```bash
npm install
npm run dev
```

## Pagos
Transferencia Bre-B a la llave configurada. El usuario pulsa «Ya pagué» y recibe acceso provisional (24 h por defecto, una sola vez si antes le rechazaron un pago). El admin verifica en su banco y aprueba o rechaza en `/admin → Pagos`.

## Aviso de independencia
Los textos están en `src/lib/aviso.ts` y aparecen en: registro (casilla obligatoria), pie de todas las páginas, inicio, resultados, cada pregunta, pago, checklist, términos, «Acerca de», metadatos al compartir, página sin conexión y correo de acceso. El nombre de la app no puede contener «CNSC» ni «oficial» (el panel lo bloquea).
