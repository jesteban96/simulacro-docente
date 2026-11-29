-- =====================================================================
-- Simulacro Docente - Esquema de base de datos (Supabase / Postgres)
-- Ejecutar completo en el SQL Editor de un proyecto NUEVO de Supabase.
-- Herramienta independiente: sin relación con la CNSC ni con el MEN.
-- =====================================================================

create extension if not exists pgcrypto;
create extension if not exists unaccent;

-- ---------------------------------------------------------------------
-- Catálogos
-- ---------------------------------------------------------------------
create table public.empleos (
  slug text primary key,
  nombre text not null,
  tipo text not null check (tipo in ('docente','orientador','directivo')),
  grupo text not null,               -- para agrupar en el selector
  minimo_aprobatorio int not null,   -- 60 docentes y orientadores, 70 directivos
  orden int not null default 0
);

create table public.modules (
  slug text primary key,
  nombre text not null,
  descripcion text not null,
  orden int not null,
  preguntas_simulacro int not null default 8,
  peso numeric not null default 1,   -- peso relativo en el puntaje global del simulacro
  activo boolean not null default true
);

create table public.topics (
  id serial primary key,
  module_slug text not null references public.modules(slug) on delete cascade,
  slug text not null unique,
  nombre text not null,
  empleos text[]                      -- null = aplica a todos los empleos
);

-- ---------------------------------------------------------------------
-- Usuarios
-- ---------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  nombre text,
  empleo_slug text references public.empleos(slug),
  acepto_aviso_at timestamptz,
  plan text not null default 'gratis' check (plan in ('gratis','pase')),
  plan_vence date,
  provisional_hasta timestamptz,
  is_admin boolean not null default false,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Base de conocimiento
-- ---------------------------------------------------------------------
create table public.sources (
  id uuid primary key default gen_random_uuid(),
  titulo text not null,
  tipo text not null check (tipo in ('norma','guia','pedagogia','disciplinar','simulacro','otro')),
  url text,
  module_slug text references public.modules(slug),
  empleos text[],
  vigente boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.chunks (
  id bigserial primary key,
  source_id uuid not null references public.sources(id) on delete cascade,
  orden int not null,
  texto text not null,
  tsv tsvector generated always as (to_tsvector('spanish', texto)) stored
);
create index chunks_tsv_idx on public.chunks using gin (tsv);

-- ---------------------------------------------------------------------
-- Banco de preguntas
-- ---------------------------------------------------------------------
create table public.questions (
  id uuid primary key default gen_random_uuid(),
  module_slug text not null references public.modules(slug),
  topic_id int references public.topics(id),
  empleos text[],                     -- null = aplica a todos
  enunciado text not null,
  opciones jsonb not null,            -- [{"id":"A","texto":"..."}]
  correcta text not null,
  explicacion text not null,
  fuentes text,                       -- norma, artículo o documento que la sustenta
  dificultad int not null default 2 check (dificultad between 1 and 3),
  estado text not null default 'borrador' check (estado in ('borrador','aprobada','retirada')),
  origen text not null default 'ia' check (origen in ('semilla','ia','manual')),
  notas_revision text,                -- resultado de la validación automática
  created_at timestamptz not null default now()
);
create index questions_lookup_idx on public.questions (module_slug, estado);

create table public.question_reports (
  id bigserial primary key,
  question_id uuid not null references public.questions(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  motivo text not null,
  resuelto boolean not null default false,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Intentos
-- ---------------------------------------------------------------------
create table public.attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  modo text not null check (modo in ('practica','simulacro')),
  module_slug text references public.modules(slug),
  question_ids uuid[] not null,
  inicio timestamptz not null default now(),
  fin timestamptz,
  limite_minutos int,
  puntaje_global numeric,
  puntajes jsonb,
  recomendaciones jsonb
);
create index attempts_user_idx on public.attempts (user_id, inicio desc);

create table public.attempt_answers (
  attempt_id uuid not null references public.attempts(id) on delete cascade,
  question_id uuid not null references public.questions(id) on delete cascade,
  elegida text not null,
  acierto boolean not null,
  respondida_at timestamptz not null default now(),
  primary key (attempt_id, question_id)
);

-- ---------------------------------------------------------------------
-- Checklist
-- ---------------------------------------------------------------------
create table public.checklist_items (
  id serial primary key,
  bloque text not null check (bloque in ('documentos','inscripcion')),
  texto text not null,
  ayuda text,
  tipos text[],                       -- null = todos; si no, 'docente','orientador','directivo'
  opcional boolean not null default false,
  orden int not null default 0
);

create table public.user_checklist (
  user_id uuid not null references auth.users(id) on delete cascade,
  item_id int not null references public.checklist_items(id) on delete cascade,
  estado text not null check (estado in ('pendiente','lo_tengo','subido_simo')),
  updated_at timestamptz not null default now(),
  primary key (user_id, item_id)
);

-- ---------------------------------------------------------------------
-- Pagos (transferencia Bre-B, verificación manual)
-- ---------------------------------------------------------------------
create table public.payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  referencia text not null unique,
  valor int not null,
  nombre_pagador text,
  banco text,
  nota text,
  estado text not null default 'pendiente' check (estado in ('pendiente','verificado','rechazado')),
  created_at timestamptz not null default now(),
  verificado_at timestamptz,
  verificado_por uuid references auth.users(id)
);

create table public.settings (
  key text primary key,
  value jsonb not null
);

-- =====================================================================
-- Funciones auxiliares
-- =====================================================================
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select is_admin from public.profiles where id = auth.uid()), false);
$$;

create or replace function public.tiene_pase(p_user uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((
    select (plan = 'pase' and (plan_vence is null or plan_vence >= current_date))
        or (provisional_hasta is not null and provisional_hasta > now())
    from public.profiles where id = p_user), false);
$$;

create or replace function public.setting_int(p_key text, p_default int)
returns int language sql stable security definer set search_path = public as $$
  select coalesce((select (value #>> '{}')::int from public.settings where key = p_key), p_default);
$$;

-- Crear perfil al registrarse
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email) values (new.id, new.email)
  on conflict (id) do nothing;
  return new;
end; $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Evitar que un usuario se cambie el plan o se haga admin
create or replace function public.proteger_perfil()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() and auth.uid() is not null
     and coalesce(current_setting('app.perfil_interno', true), '') <> 'on' then
    new.plan := old.plan;
    new.plan_vence := old.plan_vence;
    new.provisional_hasta := old.provisional_hasta;
    new.is_admin := old.is_admin;
    new.email := old.email;
  end if;
  return new;
end; $$;

create trigger proteger_perfil before update on public.profiles
  for each row execute function public.proteger_perfil();

-- =====================================================================
-- Intentos: iniciar, responder, terminar
-- Las respuestas correctas nunca se envían al navegador antes de responder.
-- =====================================================================
create or replace function public.preguntas_publicas(p_ids uuid[])
returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object(
      'id', q.id,
      'module_slug', q.module_slug,
      'modulo', m.nombre,
      'eje', t.nombre,
      'enunciado', q.enunciado,
      'opciones', q.opciones
    ) order by array_position(p_ids, q.id)), '[]'::jsonb)
  from public.questions q
  join public.modules m on m.slug = q.module_slug
  left join public.topics t on t.id = q.topic_id
  where q.id = any(p_ids);
$$;

create or replace function public.start_attempt(p_modo text, p_module text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_user uuid := auth.uid();
  v_empleo text;
  v_pase boolean;
  v_usadas int;
  v_n int;
  v_ids uuid[] := '{}';
  v_mod record;
  v_parte uuid[];
  v_attempt uuid;
  v_limite int;
  v_lim_practica int := public.setting_int('limite_practica_gratis_diaria', 10);
  v_lim_simulacro int := public.setting_int('limite_simulacros_gratis', 1);
  v_tam_practica int := public.setting_int('preguntas_por_practica', 10);
begin
  if v_user is null then raise exception 'no_autenticado'; end if;
  select empleo_slug into v_empleo from public.profiles where id = v_user;
  if v_empleo is null then raise exception 'sin_empleo'; end if;
  v_pase := public.tiene_pase(v_user);

  if p_modo = 'practica' then
    if p_module is null then raise exception 'modulo_requerido'; end if;
    v_n := v_tam_practica;
    if not v_pase then
      select count(*) into v_usadas
      from public.attempt_answers aa join public.attempts a on a.id = aa.attempt_id
      where a.user_id = v_user and a.modo = 'practica'
        and aa.respondida_at >= date_trunc('day', now() at time zone 'America/Bogota') at time zone 'America/Bogota';
      if v_usadas >= v_lim_practica then raise exception 'limite_diario'; end if;
      v_n := least(v_n, v_lim_practica - v_usadas);
    end if;

    -- Prioriza preguntas no respondidas antes por el usuario
    select array_agg(id) into v_ids from (
      select q.id from public.questions q
      where q.estado = 'aprobada' and q.module_slug = p_module
        and (q.empleos is null or v_empleo = any(q.empleos))
      order by (exists (select 1 from public.attempt_answers aa join public.attempts a on a.id = aa.attempt_id
                        where a.user_id = v_user and aa.question_id = q.id)), random()
      limit v_n) s;

  elsif p_modo = 'simulacro' then
    if not v_pase then
      select count(*) into v_usadas from public.attempts where user_id = v_user and modo = 'simulacro';
      if v_usadas >= v_lim_simulacro then raise exception 'limite_simulacro'; end if;
    end if;
    for v_mod in select * from public.modules where activo order by orden loop
      select array_agg(id) into v_parte from (
        select q.id from public.questions q
        where q.estado = 'aprobada' and q.module_slug = v_mod.slug
          and (q.empleos is null or v_empleo = any(q.empleos))
        order by (exists (select 1 from public.attempt_answers aa join public.attempts a on a.id = aa.attempt_id
                          where a.user_id = v_user and aa.question_id = q.id)), random()
        limit v_mod.preguntas_simulacro) s;
      if v_parte is not null then v_ids := v_ids || v_parte; end if;
    end loop;
    -- 2 minutos y medio por pregunta, como referencia
    v_limite := greatest(10, ceil(coalesce(array_length(v_ids,1),0) * 2.5)::int);
  else
    raise exception 'modo_invalido';
  end if;

  if v_ids is null or coalesce(array_length(v_ids,1),0) = 0 then
    raise exception 'sin_preguntas';
  end if;

  insert into public.attempts (user_id, modo, module_slug, question_ids, limite_minutos)
  values (v_user, p_modo, case when p_modo = 'practica' then p_module end, v_ids, v_limite)
  returning id into v_attempt;

  return jsonb_build_object('attempt_id', v_attempt, 'modo', p_modo,
    'limite_minutos', v_limite, 'preguntas', public.preguntas_publicas(v_ids));
end; $$;

create or replace function public.get_attempt(p_attempt uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare a record;
begin
  select * into a from public.attempts where id = p_attempt and user_id = auth.uid();
  if not found then raise exception 'intento_no_encontrado'; end if;
  return jsonb_build_object('attempt_id', a.id, 'modo', a.modo, 'inicio', a.inicio, 'fin', a.fin,
    'limite_minutos', a.limite_minutos, 'preguntas', public.preguntas_publicas(a.question_ids),
    'respondidas', (select coalesce(jsonb_object_agg(question_id, elegida), '{}'::jsonb)
                    from public.attempt_answers where attempt_id = a.id));
end; $$;

create or replace function public.answer_question(p_attempt uuid, p_question uuid, p_elegida text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  a record;
  q record;
  v_ok boolean;
begin
  select * into a from public.attempts where id = p_attempt and user_id = auth.uid();
  if not found then raise exception 'intento_no_encontrado'; end if;
  if a.fin is not null then raise exception 'intento_cerrado'; end if;
  if not (p_question = any(a.question_ids)) then raise exception 'pregunta_invalida'; end if;
  select * into q from public.questions where id = p_question;
  v_ok := (q.correcta = p_elegida);

  if a.modo = 'practica' then
    -- En práctica la primera respuesta es la que cuenta
    insert into public.attempt_answers (attempt_id, question_id, elegida, acierto)
    values (p_attempt, p_question, p_elegida, v_ok)
    on conflict (attempt_id, question_id) do nothing;
    select acierto, elegida into v_ok, p_elegida from public.attempt_answers
      where attempt_id = p_attempt and question_id = p_question;
    return jsonb_build_object('acierto', v_ok, 'elegida', p_elegida, 'correcta', q.correcta,
      'explicacion', q.explicacion, 'fuentes', q.fuentes);
  else
    -- En simulacro se puede cambiar la respuesta hasta terminar
    insert into public.attempt_answers (attempt_id, question_id, elegida, acierto)
    values (p_attempt, p_question, p_elegida, v_ok)
    on conflict (attempt_id, question_id) do update
      set elegida = excluded.elegida, acierto = excluded.acierto, respondida_at = now();
    return jsonb_build_object('guardada', true);
  end if;
end; $$;

create or replace function public.finish_attempt(p_attempt uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  a record;
  v_puntajes jsonb;
  v_global numeric;
begin
  select * into a from public.attempts where id = p_attempt and user_id = auth.uid();
  if not found then raise exception 'intento_no_encontrado'; end if;
  if a.fin is not null then return jsonb_build_object('attempt_id', a.id, 'ya_cerrado', true); end if;

  -- Puntaje por módulo = aciertos / preguntas del módulo × 100 (sin responder cuenta como error)
  with base as (
    select q.module_slug, m.nombre, m.peso, count(*) total,
           count(*) filter (where aa.acierto) correctas
    from unnest(a.question_ids) qid
    join public.questions q on q.id = qid
    join public.modules m on m.slug = q.module_slug
    left join public.attempt_answers aa on aa.attempt_id = a.id and aa.question_id = qid
    group by q.module_slug, m.nombre, m.peso, m.orden
  )
  select jsonb_object_agg(module_slug, jsonb_build_object(
           'nombre', nombre, 'total', total, 'correctas', correctas,
           'puntaje', round(correctas * 100.0 / total, 1))),
         round(sum((correctas * 100.0 / total) * peso) / nullif(sum(peso),0), 1)
    into v_puntajes, v_global
  from base;

  update public.attempts set fin = now(), puntajes = v_puntajes, puntaje_global = v_global
  where id = a.id;
  return jsonb_build_object('attempt_id', a.id, 'puntaje_global', v_global, 'puntajes', v_puntajes);
end; $$;

-- Revisión completa (solo después de terminar)
create or replace function public.get_review(p_attempt uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare a record;
begin
  select * into a from public.attempts where id = p_attempt and user_id = auth.uid();
  if not found then raise exception 'intento_no_encontrado'; end if;
  if a.fin is null then raise exception 'intento_abierto'; end if;
  return jsonb_build_object(
    'attempt_id', a.id, 'modo', a.modo, 'module_slug', a.module_slug, 'inicio', a.inicio, 'fin', a.fin,
    'puntaje_global', a.puntaje_global, 'puntajes', a.puntajes, 'recomendaciones', a.recomendaciones,
    'preguntas', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', q.id, 'module_slug', q.module_slug, 'modulo', m.nombre, 'eje', t.nombre,
        'enunciado', q.enunciado, 'opciones', q.opciones, 'correcta', q.correcta,
        'elegida', aa.elegida, 'acierto', coalesce(aa.acierto, false),
        'explicacion', q.explicacion, 'fuentes', q.fuentes)
        order by array_position(a.question_ids, q.id)), '[]'::jsonb)
      from public.questions q
      join public.modules m on m.slug = q.module_slug
      left join public.topics t on t.id = q.topic_id
      left join public.attempt_answers aa on aa.attempt_id = a.id and aa.question_id = q.id
      where q.id = any(a.question_ids)));
end; $$;

-- Desempeño por eje del usuario (todas sus respuestas)
create or replace function public.get_stats()
returns jsonb language sql stable security definer set search_path = public as $$
  with r as (
    select q.module_slug, m.nombre modulo, coalesce(t.nombre, 'General') eje, aa.acierto
    from public.attempt_answers aa
    join public.attempts a on a.id = aa.attempt_id and a.user_id = auth.uid()
    join public.questions q on q.id = aa.question_id
    join public.modules m on m.slug = q.module_slug
    left join public.topics t on t.id = q.topic_id
  ), sims as (
    select puntaje_global from public.attempts
    where user_id = auth.uid() and modo = 'simulacro' and fin is not null
    order by fin desc limit 3
  )
  select jsonb_build_object(
    'por_modulo', (select coalesce(jsonb_object_agg(module_slug, x), '{}'::jsonb) from (
        select module_slug, jsonb_build_object('nombre', min(modulo), 'respondidas', count(*),
          'correctas', count(*) filter (where acierto),
          'puntaje', round(count(*) filter (where acierto) * 100.0 / count(*), 1)) x
        from r group by module_slug) s),
    'por_eje', (select coalesce(jsonb_agg(x order by (x->>'puntaje')::numeric), '[]'::jsonb) from (
        select jsonb_build_object('module_slug', module_slug, 'modulo', min(modulo), 'eje', eje,
          'respondidas', count(*), 'correctas', count(*) filter (where acierto),
          'puntaje', round(count(*) filter (where acierto) * 100.0 / count(*), 1)) x
        from r group by module_slug, eje) s),
    'simulacros', (select count(*) from sims),
    'estimado', (select case when count(*) = 0 then null else jsonb_build_object(
        'promedio', round(avg(puntaje_global), 1),
        'min', round(least(min(puntaje_global), avg(puntaje_global) - 5), 0),
        'max', round(greatest(max(puntaje_global), avg(puntaje_global) + 5), 0)) end from sims),
    'practica_hoy', (select count(*) from public.attempt_answers aa join public.attempts a on a.id = aa.attempt_id
        where a.user_id = auth.uid() and a.modo = 'practica'
          and aa.respondida_at >= date_trunc('day', now() at time zone 'America/Bogota') at time zone 'America/Bogota'),
    'tiene_pase', public.tiene_pase(auth.uid())
  );
$$;

-- Guardar recomendaciones (las genera el servidor con IA o con reglas)
create or replace function public.save_recommendations(p_attempt uuid, p_rec jsonb)
returns void language plpgsql security definer set search_path = public as $$
begin
  update public.attempts set recomendaciones = p_rec
  where id = p_attempt and user_id = auth.uid() and fin is not null;
end; $$;

-- =====================================================================
-- Pagos
-- =====================================================================
create or replace function public.request_payment(p_nombre text, p_banco text, p_nota text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_user uuid := auth.uid();
  v_ref text;
  v_valor int := public.setting_int('precio_pase', 0);
  v_id uuid;
  v_prov int := public.setting_int('horas_acceso_provisional', 24);
begin
  if v_user is null then raise exception 'no_autenticado'; end if;
  if v_valor <= 0 then raise exception 'precio_no_definido'; end if;
  if exists (select 1 from public.payments where user_id = v_user and estado = 'pendiente') then
    raise exception 'pago_pendiente';
  end if;
  loop
    v_ref := 'DOC-' || upper(substr(md5(random()::text), 1, 5));
    exit when not exists (select 1 from public.payments where referencia = v_ref);
  end loop;
  insert into public.payments (user_id, referencia, valor, nombre_pagador, banco, nota)
  values (v_user, v_ref, v_valor, p_nombre, p_banco, p_nota) returning id into v_id;
  if v_prov > 0 and not exists (select 1 from public.payments where user_id = v_user and estado = 'rechazado') then
    perform set_config('app.perfil_interno', 'on', true);
    update public.profiles set provisional_hasta = now() + make_interval(hours => v_prov)
    where id = v_user and plan = 'gratis';
  end if;
  return jsonb_build_object('id', v_id, 'referencia', v_ref, 'valor', v_valor);
end; $$;

create or replace function public.admin_resolve_payment(p_payment uuid, p_aprobar boolean)
returns void language plpgsql security definer set search_path = public as $$
declare p record; v_vence date;
begin
  if not public.is_admin() then raise exception 'solo_admin'; end if;
  select * into p from public.payments where id = p_payment;
  if not found then raise exception 'pago_no_encontrado'; end if;
  select (value #>> '{}')::date into v_vence from public.settings where key = 'pase_vence';
  update public.payments set estado = case when p_aprobar then 'verificado' else 'rechazado' end,
    verificado_at = now(), verificado_por = auth.uid() where id = p_payment;
  if p_aprobar then
    update public.profiles set plan = 'pase', plan_vence = v_vence, provisional_hasta = null where id = p.user_id;
  else
    update public.profiles set provisional_hasta = null where id = p.user_id and plan = 'gratis';
  end if;
end; $$;

-- =====================================================================
-- Row Level Security
-- =====================================================================
alter table public.empleos enable row level security;
alter table public.modules enable row level security;
alter table public.topics enable row level security;
alter table public.profiles enable row level security;
alter table public.sources enable row level security;
alter table public.chunks enable row level security;
alter table public.questions enable row level security;
alter table public.question_reports enable row level security;
alter table public.attempts enable row level security;
alter table public.attempt_answers enable row level security;
alter table public.checklist_items enable row level security;
alter table public.user_checklist enable row level security;
alter table public.payments enable row level security;
alter table public.settings enable row level security;

-- Catálogos: lectura pública, escritura admin
create policy empleos_read on public.empleos for select using (true);
create policy empleos_admin on public.empleos for all using (public.is_admin()) with check (public.is_admin());
create policy modules_read on public.modules for select using (true);
create policy modules_admin on public.modules for all using (public.is_admin()) with check (public.is_admin());
create policy topics_read on public.topics for select using (true);
create policy topics_admin on public.topics for all using (public.is_admin()) with check (public.is_admin());
create policy checklist_items_read on public.checklist_items for select using (true);
create policy checklist_items_admin on public.checklist_items for all using (public.is_admin()) with check (public.is_admin());
create policy settings_read on public.settings for select using (true);
create policy settings_admin on public.settings for all using (public.is_admin()) with check (public.is_admin());

-- Perfil propio
create policy profiles_own_read on public.profiles for select using (id = auth.uid() or public.is_admin());
create policy profiles_own_update on public.profiles for update using (id = auth.uid() or public.is_admin())
  with check (id = auth.uid() or public.is_admin());

-- Preguntas y conocimiento: solo admin (los usuarios acceden por funciones)
create policy questions_admin on public.questions for all using (public.is_admin()) with check (public.is_admin());
create policy sources_admin on public.sources for all using (public.is_admin()) with check (public.is_admin());
create policy chunks_admin on public.chunks for all using (public.is_admin()) with check (public.is_admin());

-- Reportes de preguntas
create policy reports_insert on public.question_reports for insert with check (user_id = auth.uid());
create policy reports_admin on public.question_reports for select using (public.is_admin());
create policy reports_admin_upd on public.question_reports for update using (public.is_admin());

-- Intentos propios (lectura); escritura solo por funciones
create policy attempts_own on public.attempts for select using (user_id = auth.uid() or public.is_admin());
create policy answers_own on public.attempt_answers for select using (
  exists (select 1 from public.attempts a where a.id = attempt_id and (a.user_id = auth.uid() or public.is_admin())));

-- Checklist propio
create policy user_checklist_own on public.user_checklist for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Pagos
create policy payments_own on public.payments for select using (user_id = auth.uid() or public.is_admin());

-- Permisos de ejecución
revoke execute on function public.admin_resolve_payment(uuid, boolean) from public, anon;
grant execute on function public.start_attempt(text, text) to authenticated;
grant execute on function public.get_attempt(uuid) to authenticated;
grant execute on function public.answer_question(uuid, uuid, text) to authenticated;
grant execute on function public.finish_attempt(uuid) to authenticated;
grant execute on function public.get_review(uuid) to authenticated;
grant execute on function public.get_stats() to authenticated;
grant execute on function public.save_recommendations(uuid, jsonb) to authenticated;
grant execute on function public.request_payment(text, text, text) to authenticated;
grant execute on function public.admin_resolve_payment(uuid, boolean) to authenticated;

-- Búsqueda de fragmentos para la IA (la usa el script de generación con la llave de servicio)
create or replace function public.buscar_fragmentos(p_consulta text, p_limite int default 8, p_tipo text default null)
returns table (id bigint, source_id uuid, titulo text, texto text, rango real)
language sql stable security definer set search_path = public as $$
  select c.id, c.source_id, s.titulo, c.texto,
         ts_rank(c.tsv, websearch_to_tsquery('spanish', p_consulta)) rango
  from public.chunks c join public.sources s on s.id = c.source_id
  where s.vigente and c.tsv @@ websearch_to_tsquery('spanish', p_consulta)
    and (p_tipo is null or s.tipo = p_tipo)
  order by rango desc limit p_limite;
$$;
revoke execute on function public.buscar_fragmentos(text, int, text) from public, anon, authenticated;
grant execute on function public.buscar_fragmentos(text, int, text) to service_role;
