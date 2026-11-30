// Generates supabase/migrations/20261130000000_catalog_data.sql directly from src/data/*.ts.
// Run with: node scripts/build-db-catalog.mjs
import fs from 'node:fs';
import path from 'node:path';
import Module from 'node:module';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const mobileDir = path.resolve(__dirname, '..');
const repoRoot = path.resolve(mobileDir, '..');
const dataDir = path.join(mobileDir, 'src', 'data');
const outFile = path.join(repoRoot, 'supabase', 'migrations', '20261130000000_catalog_data.sql');

const cache = new Map();

function loadTs(filePath) {
  const resolved = path.resolve(filePath);
  if (cache.has(resolved)) return cache.get(resolved).exports;
  const source = fs.readFileSync(resolved, 'utf8');
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true,
    },
  });
  const mod = { exports: {} };
  cache.set(resolved, mod);
  const localRequire = (spec) => {
    if (/\.(png|jpg|jpeg|webp|avif|jfif)$/i.test(spec)) {
      return `asset://${spec.replace(/^(\.\.\/)+assets\//, '')}`;
    }
    if (spec === 'react-native' || spec.startsWith('expo-') || spec.startsWith('@react-native')) {
      return {};
    }
    if (spec.endsWith('/state/useRates') || spec.endsWith('/lib/supabase')) {
      return { useRates: { getState: () => ({ rates: {} }) }, supabase: null };
    }
    if (spec.startsWith('.')) {
      const base = path.resolve(path.dirname(resolved), spec);
      for (const cand of [base, `${base}.ts`, `${base}.tsx`, path.join(base, 'index.ts')]) {
        if (fs.existsSync(cand) && fs.statSync(cand).isFile()) return loadTs(cand);
      }
    }
    return Module.createRequire(resolved)(spec);
  };
  const fn = new Function('require', 'module', 'exports', outputText);
  fn(localRequire, mod, mod.exports);
  return mod.exports;
}

const { countries, countryFlagUrl } = loadTs(path.join(dataDir, 'countries.ts'));
const { findCity, citiesFor } = loadTs(path.join(dataDir, 'cities.ts'));
const { dishes } = loadTs(path.join(dataDir, 'food.ts'));
const { localPlaces, familiarFor, restaurantPhotos, photoPlaceSites } = loadTs(path.join(dataDir, 'restaurants.ts'));
const { realEvents } = loadTs(path.join(dataDir, 'events.ts'));
const { eventSites } = loadTs(path.join(dataDir, 'eventSites.ts'));
const { placePhotos, dishPhotos, eventPhotos, attractionPhotos } = loadTs(path.join(dataDir, 'photos.ts'));
const { extraSpots } = loadTs(path.join(dataDir, 'extraSpots.ts'));
const { routeAreas } = loadTs(path.join(dataDir, 'routeSpots.ts'));
const { tierOf } = loadTs(path.join(dataDir, 'tiers.ts'));
const { SAMPLE_RATES_PER_USD } = loadTs(path.join(dataDir, 'money.ts'));

const sqlStr = (v) => (v === null || v === undefined ? 'null' : `'${String(v).replace(/'/g, "''")}'`);
const sqlJson = (v) => `${sqlStr(JSON.stringify(v))}::jsonb`;
const sqlArr = (arr) => (arr && arr.length ? `array[${arr.map(sqlStr).join(', ')}]::text[]` : `array[]::text[]`);
const remotePhotoUri = (src) => {
  if (!src) return null;
  if (typeof src === 'object' && typeof src.uri === 'string' && /^https?:\/\//i.test(src.uri)) return src.uri;
  return null;
};
const norm = (s) => s.toLowerCase().replace(/[’']/g, "'").trim();

// Country-level HTTPS fallback photos (verified Wikimedia Commons) for items that only have local bundled JPEGs in the mobile app.
const countryFoodFallback = new Map();
for (const [k, v] of Object.entries(dishPhotos)) {
  const uri = remotePhotoUri(v);
  const cc = k.split('-')[0];
  if (uri && !countryFoodFallback.has(cc)) countryFoodFallback.set(cc, uri);
}
const countryLandmarkFallback = new Map();
for (const [k, v] of Object.entries(attractionPhotos)) {
  const uri = remotePhotoUri(v);
  const cc = k.split('-')[0];
  if (uri && !countryLandmarkFallback.has(cc)) countryLandmarkFallback.set(cc, uri);
}
const countryEventFallback = new Map();
for (const [k, v] of Object.entries(eventPhotos)) {
  const uri = remotePhotoUri(v);
  const cc = k.split('-')[0];
  if (uri && !countryEventFallback.has(cc)) countryEventFallback.set(cc, uri);
}

const lines = [];
lines.push('-- ZeroShock — seeded catalog tables for all 30 countries (countries, dishes, places, events, attractions).');
lines.push('-- Generated from mobile/src/data/*.ts so Supabase DB holds full multilingual data, websites, and photo URLs.');
lines.push('');
lines.push(`create table if not exists public.countries (
  code char(2) primary key,
  currency char(3) not null,
  continent text not null,
  name jsonb not null,
  city_name jsonb not null,
  airport_iata char(3) not null,
  lat double precision not null,
  lng double precision not null,
  transit text not null check (transit in ('metro', 'bus')),
  fare_usd numeric not null,
  emergency text not null,
  flag_url text not null
);

create table if not exists public.dishes (
  id text primary key,
  country_iso2 char(2) not null references public.countries(code) on delete cascade,
  sort_order int not null,
  name jsonb not null,
  about jsonb not null,
  usd_min numeric not null,
  usd_max numeric not null,
  diets text[] not null default '{}',
  photo_url text
);
create index if not exists dishes_country_idx on public.dishes (country_iso2, sort_order);

create table if not exists public.places (
  id text primary key,
  country_iso2 char(2) not null references public.countries(code) on delete cascade,
  mode text not null check (mode in ('local', 'familiar')),
  cuisine text,
  homes text[] not null default '{}',
  name text not null,
  area text,
  diets text[] not null default '{}',
  website text,
  photo_url text,
  dish_index int
);
create index if not exists places_country_mode_idx on public.places (country_iso2, mode);

create table if not exists public.events (
  id text primary key,
  country_iso2 char(2) not null references public.countries(code) on delete cascade,
  start_date text not null,
  end_date text not null,
  approx boolean not null default false,
  category text not null,
  title jsonb not null,
  usd numeric not null default 0,
  website text,
  photo_url text
);
create index if not exists events_country_idx on public.events (country_iso2, start_date);

create table if not exists public.attractions (
  id text primary key,
  country_iso2 char(2) not null references public.countries(code) on delete cascade,
  city_name jsonb not null,
  city_lat double precision not null,
  city_lng double precision not null,
  transit text not null check (transit in ('metro', 'bus')),
  fare_usd numeric not null,
  tier smallint not null check (tier in (1, 2, 3)),
  category text not null check (category in ('temple', 'museum', 'park', 'landmark')),
  lat double precision not null,
  lng double precision not null,
  mins int not null,
  usd numeric not null,
  name jsonb not null,
  short_name jsonb not null,
  photo_url text,
  website text
);
create index if not exists attractions_country_idx on public.attractions (country_iso2, tier);

alter table public.countries enable row level security;
alter table public.dishes enable row level security;
alter table public.places enable row level security;
alter table public.events enable row level security;
alter table public.attractions enable row level security;

drop policy if exists "countries are public" on public.countries;
create policy "countries are public" on public.countries for select using (true);
drop policy if exists "dishes are public" on public.dishes;
create policy "dishes are public" on public.dishes for select using (true);
drop policy if exists "places are public" on public.places;
create policy "places are public" on public.places for select using (true);
drop policy if exists "events are public" on public.events;
create policy "events are public" on public.events for select using (true);
drop policy if exists "attractions are public" on public.attractions;
create policy "attractions are public" on public.attractions for select using (true);

grant select on public.countries, public.dishes, public.places, public.events, public.attractions to anon, authenticated;
grant all on public.countries, public.dishes, public.places, public.events, public.attractions to service_role;
`);

// 1. Countries
lines.push('-- Countries (30)');
lines.push('insert into public.countries (code, currency, continent, name, city_name, airport_iata, lat, lng, transit, fare_usd, emergency, flag_url) values');
lines.push(countries.map((c, idx) => {
  const mc = findCity(c.code);
  const comma = idx === countries.length - 1 ? '' : ',';
  return `  (${sqlStr(c.code)}, ${sqlStr(c.currency)}, ${sqlStr(c.continent)}, ${sqlJson(c.name)}, ${sqlJson(mc.name)}, ${sqlStr(mc.airport)}, ${mc.center.lat}, ${mc.center.lng}, ${sqlStr(mc.transit)}, ${mc.fareUsd}, ${sqlStr(mc.emergency)}, ${sqlStr(countryFlagUrl(c.code))})${comma}`;
}).join('\n'));
lines.push(`on conflict (code) do update set
  currency = excluded.currency, continent = excluded.continent, name = excluded.name,
  city_name = excluded.city_name, airport_iata = excluded.airport_iata, lat = excluded.lat, lng = excluded.lng,
  transit = excluded.transit, fare_usd = excluded.fare_usd, emergency = excluded.emergency, flag_url = excluded.flag_url;`);
lines.push('');

// 2. Dishes
const dishRows = [];
for (const c of countries) {
  const list = dishes[c.code] ?? [];
  list.forEach((d, i) => {
    const id = `${c.code}-d${i}`;
    const photo = remotePhotoUri(dishPhotos[`${c.code}-${i}`]) ?? countryFoodFallback.get(c.code) ?? countryLandmarkFallback.get(c.code) ?? countryEventFallback.get(c.code) ?? null;
    dishRows.push(`  (${sqlStr(id)}, ${sqlStr(c.code)}, ${i}, ${sqlJson(d.name)}, ${sqlJson(d.about)}, ${d.usd[0]}, ${d.usd[1]}, ${sqlArr(d.diets)}, ${sqlStr(photo)})`);
  });
}
lines.push(`-- Dishes (${dishRows.length})`);
lines.push('insert into public.dishes (id, country_iso2, sort_order, name, about, usd_min, usd_max, diets, photo_url) values');
lines.push(dishRows.join(',\n'));
lines.push(`on conflict (id) do update set
  sort_order = excluded.sort_order, name = excluded.name, about = excluded.about,
  usd_min = excluded.usd_min, usd_max = excluded.usd_max, diets = excluded.diets, photo_url = excluded.photo_url;`);
lines.push('');

// 3. Places (localPlaces + non-duplicate placePhotos + familiarPlaces across home markets)
const placeRows = [];
const homesToCheck = ['AZ', 'TR', 'GE', 'IR'];
for (const c of countries) {
  const code = c.code;
  const folderMap = new Map(
    (placePhotos[code] ?? [])
      .filter((p) => Boolean(p.name) && Boolean(remotePhotoUri(p.photo)))
      .map((p) => [norm(p.name), remotePhotoUri(p.photo)]),
  );
  const localNames = new Set();
  (localPlaces[code] ?? []).forEach((lp, i) => {
    if (!lp) return;
    localNames.add(norm(lp.name));
    const photo = remotePhotoUri(restaurantPhotos[`${code}:${lp.name}`]) ?? folderMap.get(norm(lp.name)) ?? remotePhotoUri(dishPhotos[`${code}-${i}`]) ?? countryFoodFallback.get(code) ?? countryLandmarkFallback.get(code) ?? countryEventFallback.get(code) ?? null;
    placeRows.push(`  (${sqlStr(`${code}:local:${i}`)}, ${sqlStr(code)}, 'local', null, ${sqlArr([])}, ${sqlStr(lp.name)}, ${sqlStr(lp.area)}, ${sqlArr(lp.diets)}, ${sqlStr(lp.website)}, ${sqlStr(photo)}, ${i})`);
  });
  (placePhotos[code] ?? []).forEach((pp, i) => {
    if (!pp.name || localNames.has(norm(pp.name))) return;
    const site = photoPlaceSites[`${code}:${pp.name}`] ?? null;
    const photo = remotePhotoUri(pp.photo) ?? countryFoodFallback.get(code) ?? countryLandmarkFallback.get(code) ?? null;
    placeRows.push(`  (${sqlStr(`${code}:photo:${i}`)}, ${sqlStr(code)}, 'local', null, ${sqlArr([])}, ${sqlStr(pp.name)}, null, ${sqlArr([])}, ${sqlStr(site)}, ${sqlStr(photo)}, null)`);
  });

  // Collect distinct familiar places across home countries
  const famByKey = new Map();
  for (const h of homesToCheck) {
    for (const fp of familiarFor(h, code)) {
      const k = `${norm(fp.name)}|${fp.area}`;
      const existing = famByKey.get(k);
      if (existing) {
        if (!existing.homes.includes(h)) existing.homes.push(h);
      } else {
        const photo = remotePhotoUri(fp.photo) ?? remotePhotoUri(restaurantPhotos[`${code}:${fp.name}`]) ?? countryFoodFallback.get(h) ?? countryFoodFallback.get(code) ?? null;
        famByKey.set(k, { ...fp, homes: [h], photo });
      }
    }
  }
  let fi = 0;
  for (const fp of famByKey.values()) {
    placeRows.push(`  (${sqlStr(`${code}:familiar:${fi++}`)}, ${sqlStr(code)}, 'familiar', ${sqlStr(fp.cuisine)}, ${sqlArr(fp.homes)}, ${sqlStr(fp.name)}, ${sqlStr(fp.area)}, ${sqlArr(fp.diets)}, ${sqlStr(fp.website)}, ${sqlStr(fp.photo)}, null)`);
  }
}
lines.push(`-- Places (${placeRows.length})`);
lines.push('insert into public.places (id, country_iso2, mode, cuisine, homes, name, area, diets, website, photo_url, dish_index) values');
lines.push(placeRows.join(',\n'));
lines.push(`on conflict (id) do update set
  mode = excluded.mode, cuisine = excluded.cuisine, homes = excluded.homes, name = excluded.name,
  area = excluded.area, diets = excluded.diets, website = excluded.website, photo_url = excluded.photo_url, dish_index = excluded.dish_index;`);
lines.push('');

// 4. Events
const eventRows = [];
for (const c of countries) {
  for (const ev of realEvents[c.code] ?? []) {
    const site = eventSites[ev.id] ?? null;
    const photo = remotePhotoUri(eventPhotos[ev.id]) ?? countryEventFallback.get(c.code) ?? countryLandmarkFallback.get(c.code) ?? null;
    eventRows.push(`  (${sqlStr(ev.id)}, ${sqlStr(c.code)}, ${sqlStr(ev.start)}, ${sqlStr(ev.end)}, ${Boolean(ev.approx)}, ${sqlStr(ev.category)}, ${sqlJson(ev.title)}, ${ev.usd}, ${sqlStr(site)}, ${sqlStr(photo)})`);
  }
}
lines.push(`-- Events (${eventRows.length})`);
lines.push('insert into public.events (id, country_iso2, start_date, end_date, approx, category, title, usd, website, photo_url) values');
lines.push(eventRows.join(',\n'));
lines.push(`on conflict (id) do update set
  start_date = excluded.start_date, end_date = excluded.end_date, approx = excluded.approx,
  category = excluded.category, title = excluded.title, usd = excluded.usd, website = excluded.website, photo_url = excluded.photo_url;`);
lines.push('');

// 5. Attractions (every city in routeCities for all 30 countries)
const attrRows = [];
const seenAttrIds = new Set();
for (const c of countries) {
  const cities = citiesFor(c.code);
  for (const city of cities) {
    // Retrieve USD prices approximately from base/extra/routeSpots; attractions in city already carry local converted Price,
    // so compute approximate USD or read base arrays cleanly. Let's read usd from raw spots where available.
    const rawUsdById = new Map();
    for (const s of extraSpots[c.code] ?? []) rawUsdById.set(`${c.code}-${s[0]}`, s[5]);
    for (const area of routeAreas[c.code] ?? []) {
      for (const tsItem of area.spots) {
        const s = tsItem.spot;
        rawUsdById.set(`${c.code}-${s[0]}`, s[5]);
      }
    }
    for (const a of city.attractions) {
      if (seenAttrIds.has(a.id)) continue;
      seenAttrIds.add(a.id);
      const rate = SAMPLE_RATES_PER_USD[c.currency] || 1;
      const usd = rawUsdById.get(a.id) ?? (a.price.amount === 0 ? 0 : Math.round((a.price.amount / rate) * 10) / 10);
      const tier = a.tier ?? tierOf(c.code, a.id.replace(/^[A-Z]{2}-/, ''), 2);
      const photo = remotePhotoUri(attractionPhotos[a.id]) ?? countryLandmarkFallback.get(c.code) ?? countryEventFallback.get(c.code) ?? null;
      attrRows.push(`  (${sqlStr(a.id)}, ${sqlStr(c.code)}, ${sqlJson(city.name)}, ${city.center.lat}, ${city.center.lng}, ${sqlStr(city.transit)}, ${city.fareUsd}, ${tier}, ${sqlStr(a.category)}, ${a.lat}, ${a.lng}, ${a.mins}, ${usd}, ${sqlJson(a.name)}, ${sqlJson(a.short)}, ${sqlStr(photo)}, null)`);
    }
  }
}
lines.push(`-- Attractions (${attrRows.length})`);
lines.push('insert into public.attractions (id, country_iso2, city_name, city_lat, city_lng, transit, fare_usd, tier, category, lat, lng, mins, usd, name, short_name, photo_url, website) values');
lines.push(attrRows.join(',\n'));
lines.push(`on conflict (id) do update set
  city_name = excluded.city_name, city_lat = excluded.city_lat, city_lng = excluded.city_lng,
  transit = excluded.transit, fare_usd = excluded.fare_usd, tier = excluded.tier, category = excluded.category,
  lat = excluded.lat, lng = excluded.lng, mins = excluded.mins, usd = excluded.usd,
  name = excluded.name, short_name = excluded.short_name, photo_url = excluded.photo_url, website = excluded.website;`);
lines.push('');

fs.writeFileSync(outFile, lines.join('\n'), 'utf8');
console.log(`Wrote ${path.relative(repoRoot, outFile)}: ${countries.length} countries, ${dishRows.length} dishes, ${placeRows.length} places, ${eventRows.length} events, ${attrRows.length} attractions.`);
