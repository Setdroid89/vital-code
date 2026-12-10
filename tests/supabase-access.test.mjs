import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = relative => fs.readFileSync(path.join(root, relative), "utf8");
const migrationDir = path.join(root, "supabase/migrations");
const migration = fs.readdirSync(migrationDir)
  .filter(name => name.endsWith(".sql"))
  .sort()
  .map(name => fs.readFileSync(path.join(migrationDir, name), "utf8"))
  .join("\n");

test("la tabla de métricas de Supabase es privada y no se expone a la API", () => {
  assert.match(migration, /create table if not exists private\.pilot_metrics/);
  assert.match(migration, /alter table private\.pilot_metrics enable row level security;/);
  assert.match(migration, /revoke all on private\.pilot_metrics from public, anon, authenticated;/);
  assert.match(migration, /revoke all on schema private from public, anon, authenticated;/);
  assert.doesNotMatch(migration, /grant [^;]* on (table )?private\./i);
  assert.doesNotMatch(migration, /create table [^(]*public\./i);
});

test("solo el agregado global es público; guardar y leer exige sesión anónima propia", () => {
  assert.match(migration, /grant execute on function public\.get_global_indicators\(\) to anon, authenticated;/);
  assert.match(migration, /grant execute on function public\.save_my_metrics\(jsonb\) to authenticated;/);
  assert.match(migration, /revoke all on function public\.save_my_metrics\(jsonb\) from public, anon;/);
  assert.match(migration, /revoke all on function public\.get_my_metrics\(\) from public, anon;/);
  assert.doesNotMatch(migration, /grant execute on function public\.(save_my_metrics|get_my_metrics)[^;]*\banon\b/);
  assert.match(migration, /where uid = auth\.uid\(\)/);
  assert.match(migration, /me uuid := auth\.uid\(\);/);
});

test("las funciones con privilegios fijan search_path vacío", () => {
  const definers = [...migration.matchAll(/create or replace function ([\w.]+)\([^)]*\)[\s\S]*?\$\$;/g)]
    .filter(match => /security definer/.test(match[0]));
  assert.equal(definers.length, 3);
  for (const match of definers) assert.match(match[0], /set search_path = ''/, `${match[1]} sin search_path`);
});

test("el servidor guarda solo contadores de una lista blanca y nunca datos sensibles", () => {
  const start = migration.indexOf("create or replace function private.clean_metrics");
  const body = migration.slice(start, migration.indexOf("$$;", start));
  assert.match(body, /jsonb_build_object\(/);
  assert.doesNotMatch(body, /m \|\||\|\| m\b|return m;/, "No debe copiar el objeto recibido tal cual");
  assert.doesNotMatch(migration, /emotion|intensity|phone|diary|notes/i);
  assert.match(migration, /greatest\(/, "Los contadores solo pueden aumentar");
});

test("el agregado de Supabase devuelve los cinco indicadores con la forma que usa la tarjeta", () => {
  const start = migration.indexOf("create or replace function public.get_global_indicators");
  const body = migration.slice(start, migration.indexOf("$$;", migration.indexOf("as $$", start) + 5));
  for (const key of ["installationsCount", "sessionCount", "updatedAt", "intenseDistressReferrals", "helpResourceAccess",
    "contactsUsed", "returningUsers", "perceivedUtilityByFeature", "breathing", "orientation", "feelings", "resources"]) {
    assert.match(body, new RegExp(`'${key}'`), `Falta ${key}`);
  }
  assert.match(body, /private\.indicator\(intense_redirects, intense_checkins, 100\)/);
  assert.doesNotMatch(body, /'uid'|\buid\b/);
});

test("la configuración pública de Supabase no contiene claves secretas", () => {
  const config = read("www/supabase-config.js");
  const key = config.match(/publishableKey: "([^"]+)"/)?.[1] || "";
  assert.match(key, /^sb_publishable_/);
  assert.doesNotMatch(config, /"sb_secret_|"eyJ/, "No debe haber claves secretas ni JWT en la configuración");
  const index = read("www/index.html");
  assert.ok(index.indexOf("supabase-config.js") < index.indexOf("supabase-sync.js"));
  assert.ok(index.indexOf("supabase-sync.js") < index.indexOf("js/app.js"));
});

test("las métricas se envían a Supabase en paralelo con Firebase", () => {
  const metrics = read("www/js/features/metrics.js");
  assert.match(metrics, /window\.VitalFirebase\.saveMetrics\(data\)/);
  assert.match(metrics, /window\.VitalSupabase\.saveMetrics\(data\)/);
});
