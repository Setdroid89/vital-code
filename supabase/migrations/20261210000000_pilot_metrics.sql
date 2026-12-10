-- Vital Code · Indicadores del piloto en Supabase.
--
-- Diseño de privacidad:
--   * private.pilot_metrics guarda UNA fila por instalación anónima (auth.uid()).
--   * Ningún rol del cliente (anon / authenticated) tiene acceso directo a la tabla:
--     el esquema "private" no está expuesto por la Data API.
--   * La app solo puede llamar a tres funciones:
--       - save_my_metrics(p_metrics)  → guarda/une los contadores de SU instalación.
--       - get_my_metrics()           → lee los contadores de SU instalación.
--       - get_global_indicators()    → devuelve SOLO totales y porcentajes agregados.
--   * save_my_metrics reconstruye el JSON a partir de una lista blanca de contadores
--     numéricos: aunque un cliente envíe emociones, notas o teléfonos, nunca se guardan.
--   * Los contadores solo pueden aumentar (se usa el máximo entre lo guardado y lo recibido),
--     igual que exigían las reglas de Firestore.

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table if not exists private.pilot_metrics (
  uid uuid primary key references auth.users (id) on delete cascade,
  schema_version integer not null default 1,
  metrics jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table private.pilot_metrics enable row level security;
revoke all on private.pilot_metrics from public, anon, authenticated;

-- Entero no negativo y acotado (evita valores absurdos enviados a mano).
create or replace function private.clean_int(value jsonb)
returns bigint
language sql
immutable
set search_path = ''
as $$
  select case
    when jsonb_typeof(value) = 'number' and (value #>> '{}')::numeric > 0
      then least(floor((value #>> '{}')::numeric), 1000000)::bigint
    else 0
  end
$$;

-- Normaliza un objeto de métricas a la forma permitida (lista blanca).
create or replace function private.clean_metrics(m jsonb)
returns jsonb
language plpgsql
immutable
set search_path = ''
as $$
declare
  features constant text[] := array['breathing', 'orientation', 'feelings', 'resources'];
  f text;
  uses jsonb := '{}'::jsonb;
  feedback jsonb := '{}'::jsonb;
  pos bigint;
  tot bigint;
begin
  m := coalesce(m, '{}'::jsonb);
  if jsonb_typeof(m) <> 'object' then m := '{}'::jsonb; end if;
  foreach f in array features loop
    uses := uses || jsonb_build_object(f, private.clean_int(m -> 'featureUses' -> f));
    tot := private.clean_int(m -> 'feedback' -> f -> 'total');
    pos := least(private.clean_int(m -> 'feedback' -> f -> 'positive'), tot);
    feedback := feedback || jsonb_build_object(f, jsonb_build_object('positive', pos, 'total', tot));
  end loop;
  return jsonb_build_object(
    'version', 1,
    'derivationLogicVersion', 2,
    'sessionCount', private.clean_int(m -> 'sessionCount'),
    'resourcesVisits', private.clean_int(m -> 'resourcesVisits'),
    'resourceVisitsWithContact', private.clean_int(m -> 'resourceVisitsWithContact'),
    'contactsSelected', private.clean_int(m -> 'contactsSelected'),
    'intenseCheckins', private.clean_int(m -> 'intenseCheckins'),
    'intenseRedirects', private.clean_int(m -> 'intenseRedirects'),
    'resourcesUser', coalesce(m -> 'resourcesUser' = 'true'::jsonb, false),
    'legacyDerivation', jsonb_build_object(
      'checkins', private.clean_int(m -> 'legacyDerivation' -> 'checkins'),
      'redirects', private.clean_int(m -> 'legacyDerivation' -> 'redirects')
    ),
    'featureUses', uses,
    'feedback', feedback,
    'createdAt', case when jsonb_typeof(m -> 'createdAt') = 'string' then left(m ->> 'createdAt', 40) end,
    'lastSeenAt', case when jsonb_typeof(m -> 'lastSeenAt') = 'string' then left(m ->> 'lastSeenAt', 40) end
  );
end;
$$;

-- Une dos instantáneas ya normalizadas: los contadores nunca disminuyen.
create or replace function private.merge_metrics(a jsonb, b jsonb)
returns jsonb
language plpgsql
immutable
set search_path = ''
as $$
declare
  k text;
  f text;
  result jsonb;
  pos bigint;
  tot bigint;
begin
  result := b;
  foreach k in array array['sessionCount', 'resourcesVisits', 'resourceVisitsWithContact',
                           'contactsSelected', 'intenseCheckins', 'intenseRedirects'] loop
    result := jsonb_set(result, array[k], to_jsonb(greatest((a ->> k)::bigint, (b ->> k)::bigint)));
  end loop;
  result := jsonb_set(result, '{resourcesUser}',
    to_jsonb(coalesce((a ->> 'resourcesUser')::boolean, false) or coalesce((b ->> 'resourcesUser')::boolean, false)));
  foreach k in array array['checkins', 'redirects'] loop
    result := jsonb_set(result, array['legacyDerivation', k],
      to_jsonb(greatest((a #>> array['legacyDerivation', k])::bigint, (b #>> array['legacyDerivation', k])::bigint)));
  end loop;
  foreach f in array array['breathing', 'orientation', 'feelings', 'resources'] loop
    result := jsonb_set(result, array['featureUses', f],
      to_jsonb(greatest((a #>> array['featureUses', f])::bigint, (b #>> array['featureUses', f])::bigint)));
    tot := greatest((a #>> array['feedback', f, 'total'])::bigint, (b #>> array['feedback', f, 'total'])::bigint);
    pos := least(greatest((a #>> array['feedback', f, 'positive'])::bigint, (b #>> array['feedback', f, 'positive'])::bigint), tot);
    result := jsonb_set(result, array['feedback', f], jsonb_build_object('positive', pos, 'total', tot));
  end loop;
  -- Conserva la fecha de creación más antigua conocida.
  if a ->> 'createdAt' is not null and (b ->> 'createdAt' is null or a ->> 'createdAt' < b ->> 'createdAt') then
    result := jsonb_set(result, '{createdAt}', a -> 'createdAt');
  end if;
  return result;
end;
$$;

-- Guarda los contadores de la instalación que llama (usuario anónimo).
create or replace function public.save_my_metrics(p_metrics jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  incoming jsonb;
  stored jsonb;
begin
  if me is null then
    raise exception 'Se requiere una sesión anónima.' using errcode = '42501';
  end if;
  if pg_column_size(p_metrics) > 8192 then
    raise exception 'Métricas demasiado grandes.' using errcode = '22023';
  end if;
  incoming := private.clean_metrics(p_metrics);
  insert into private.pilot_metrics as t (uid, metrics)
  values (me, incoming)
  on conflict (uid) do update
    set metrics = private.merge_metrics(t.metrics, excluded.metrics),
        updated_at = now()
  returning t.metrics into stored;
  return stored;
end;
$$;

-- Lee únicamente los contadores de la instalación que llama.
create or replace function public.get_my_metrics()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select metrics from private.pilot_metrics where uid = auth.uid()
$$;

-- Indicador con la misma forma que public_metrics/current en Firebase.
create or replace function private.indicator(num bigint, den bigint, target numeric default null)
returns jsonb
language sql
immutable
set search_path = ''
as $$
  select jsonb_build_object(
    'numerator', coalesce(num, 0),
    'denominator', coalesce(den, 0),
    'percentage', case when coalesce(den, 0) > 0 then round(num::numeric * 100 / den, 2) end
  ) || case when target is null then '{}'::jsonb else jsonb_build_object(
    'targetPercentage', target,
    'targetMet', coalesce(den, 0) > 0 and num = den and round(num::numeric * 100 / den, 2) = target
  ) end
$$;

-- Indicadores globales: SOLO totales y porcentajes, nunca filas individuales.
create or replace function public.get_global_indicators()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with m as (
    select metrics as d, updated_at from private.pilot_metrics
  ), s as (
    select
      count(*)::bigint as installations,
      coalesce(sum((d ->> 'sessionCount')::bigint), 0)::bigint as sessions,
      count(*) filter (where (d ->> 'sessionCount')::bigint > 1)::bigint as returning_installations,
      count(*) filter (where (d ->> 'resourcesUser')::boolean)::bigint as resources_users,
      coalesce(sum((d ->> 'resourcesVisits')::bigint), 0)::bigint as resources_visits,
      coalesce(sum((d ->> 'resourceVisitsWithContact')::bigint), 0)::bigint as visits_with_contact,
      coalesce(sum((d ->> 'intenseCheckins')::bigint), 0)::bigint as intense_checkins,
      coalesce(sum((d ->> 'intenseRedirects')::bigint), 0)::bigint as intense_redirects,
      coalesce(sum((d #>> '{feedback,breathing,positive}')::bigint), 0)::bigint as fb_breathing_pos,
      coalesce(sum((d #>> '{feedback,breathing,total}')::bigint), 0)::bigint as fb_breathing_tot,
      coalesce(sum((d #>> '{feedback,orientation,positive}')::bigint), 0)::bigint as fb_orientation_pos,
      coalesce(sum((d #>> '{feedback,orientation,total}')::bigint), 0)::bigint as fb_orientation_tot,
      coalesce(sum((d #>> '{feedback,feelings,positive}')::bigint), 0)::bigint as fb_feelings_pos,
      coalesce(sum((d #>> '{feedback,feelings,total}')::bigint), 0)::bigint as fb_feelings_tot,
      coalesce(sum((d #>> '{feedback,resources,positive}')::bigint), 0)::bigint as fb_resources_pos,
      coalesce(sum((d #>> '{feedback,resources,total}')::bigint), 0)::bigint as fb_resources_tot,
      max(updated_at) as last_update
    from m
  )
  select jsonb_build_object(
    'schemaVersion', 2,
    'source', 'supabase-live-aggregate',
    'installationsCount', installations,
    'sessionCount', sessions,
    'updatedAt', coalesce(last_update, now()),
    'indicators', jsonb_build_object(
      'intenseDistressReferrals', private.indicator(intense_redirects, intense_checkins, 100),
      'helpResourceAccess', private.indicator(resources_users, installations),
      'contactsUsed', private.indicator(visits_with_contact, resources_visits),
      'returningUsers', private.indicator(returning_installations, installations),
      'perceivedUtilityByFeature', jsonb_build_object(
        'breathing', private.indicator(fb_breathing_pos, fb_breathing_tot),
        'orientation', private.indicator(fb_orientation_pos, fb_orientation_tot),
        'feelings', private.indicator(fb_feelings_pos, fb_feelings_tot),
        'resources', private.indicator(fb_resources_pos, fb_resources_tot)
      )
    )
  )
  from s
$$;

-- Permisos: solo las tres funciones públicas son invocables desde la app.
revoke all on function private.clean_int(jsonb) from public, anon, authenticated;
revoke all on function private.clean_metrics(jsonb) from public, anon, authenticated;
revoke all on function private.merge_metrics(jsonb, jsonb) from public, anon, authenticated;
revoke all on function private.indicator(bigint, bigint, numeric) from public, anon, authenticated;

revoke all on function public.save_my_metrics(jsonb) from public, anon;
revoke all on function public.get_my_metrics() from public, anon;
revoke all on function public.get_global_indicators() from public;

grant execute on function public.save_my_metrics(jsonb) to authenticated;
grant execute on function public.get_my_metrics() to authenticated;
grant execute on function public.get_global_indicators() to anon, authenticated;
