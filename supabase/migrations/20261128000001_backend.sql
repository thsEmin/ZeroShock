-- ZeroShock — guide search in az/en/ru, guide rate limits, exchange rates, API grants.

-- ---------------------------------------------------------------- API grants
-- New Supabase projects may not expose tables automatically. RLS still decides which rows.
grant usage on schema public to anon, authenticated, service_role;
grant select on public.comparisons, public.kb_chunks to anon, authenticated;
grant select, insert, update on public.profiles to authenticated;
grant select, insert, update, delete on public.profiles, public.comparisons, public.kb_chunks to service_role;

-- ------------------------------------------------------------------ profiles
create or replace function public.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;
drop trigger if exists profiles_touch on public.profiles;
create trigger profiles_touch before update on public.profiles
  for each row execute function public.touch_updated_at();

-- ----------------------------------------------------- guide knowledge search
alter table public.kb_chunks add column if not exists lang text not null default 'en' check (lang in ('az', 'en', 'ru'));
-- Set when the text was written for travelers from one country; null = for everyone.
alter table public.kb_chunks add column if not exists home_iso2 char(2);
-- Stable id for rows loaded by `npm run kb`; null for rows written by hand in migrations.
alter table public.kb_chunks add column if not exists source_key text unique;
alter table public.kb_chunks add column if not exists loaded_at timestamptz;

-- Folds case and accents, so "bexsis" typed on an English keyboard finds "bəxşiş".
create or replace function public.kb_fold(t text) returns text
language sql immutable parallel safe set search_path = '' as $$
  select lower(translate(t, 'İIıƏəŞşÇçÖöÜüĞğЁё', 'iiieessccoouuggее'))
$$;

drop index if exists public.kb_chunks_fts;
alter table public.kb_chunks drop column if exists fts;
alter table public.kb_chunks add column fts tsvector generated always as (
  setweight(to_tsvector('pg_catalog.simple'::regconfig, public.kb_fold(title)), 'A') ||
  setweight(to_tsvector('pg_catalog.simple'::regconfig, public.kb_fold(text)), 'B')
) stored;
create index if not exists kb_chunks_country_lang on public.kb_chunks (country_iso2, lang);

-- Best entries for a question. Words are cut to a stem and matched as prefixes, because
-- Azerbaijani and Russian words change their endings. Rare words and title hits count more.
-- With no hit at all it returns general entries about the country.
create or replace function public.search_kb(p_dest text, p_home text, p_lang text, p_question text, p_limit int default 6)
returns table (title text, text text, source_url text)
language sql stable set search_path = '' as $$
  with chosen as (
    select case when exists (select 1 from public.kb_chunks k where k.country_iso2 = p_dest and k.lang = p_lang)
      then p_lang else 'en' end as lang,
      -- One home country only: the same fact is stored once for each home country.
      coalesce(
        (select k.home_iso2 from public.kb_chunks k where k.country_iso2 = p_dest and k.home_iso2 = p_home limit 1),
        (select min(k.home_iso2::text) from public.kb_chunks k where k.country_iso2 = p_dest)
      ) as home
  ),
  pool as (
    select k.id, k.topic, k.title, k.text, k.source_url, k.home_iso2, k.fts
    from public.kb_chunks k, chosen
    where k.country_iso2 = p_dest and k.lang = chosen.lang
      and (k.home_iso2 is null or k.home_iso2 = chosen.home)
      -- "What we have in common" only makes sense for the country it was written for.
      and (k.topic <> 'similarity' or k.home_iso2 is null or k.home_iso2 = p_home)
  ),
  words as (
    select distinct m[1] as w
    from regexp_matches(public.kb_fold(p_question), '[a-zа-я0-9]{3,}', 'g') as m
  ),
  stems as (
    select distinct case
        when length(w) <= 3 then w || ':'
        else left(w, least(7, greatest(4, length(w) - 2))) || ':*'
      end as stem
    from words
    where w <> all (array[
      'the','and','for','are','can','how','what','where','when','which','who','why','does','did','you','your','there','here','have','has','with','from','this','that','should','would','will','about','much','many','need','get','any','not','was','were','been','into',
      'nece','hara','harada','haradan','hansi','hansidir','hansilardir','niye','ucun','ile','olar','olur','var','varmi','yox','mene','menim','men','sen','siz','nedir','qeder','qederdir','lazim','lazimdir','bir','deyil','kimi','daha','mumkun','mumkundur','edim','etmek','alim','alinir','bilerem',
      'как','что','где','когда','какой','какие','какая','какое','кто','почему','для','или','это','есть','нет','мне','мой','мои','они','можно','нужно','надо','сколько','куда','так','чем','при','его','еще','быть'
    ])
    order by 1
    limit 20
  ),
  hits as (
    select p.id, s.stem, p.fts @@ to_tsquery('pg_catalog.simple', s.stem || 'A') as in_title
    from pool p join stems s on p.fts @@ to_tsquery('pg_catalog.simple', s.stem || 'AB')
  ),
  freq as (select stem, count(*) as n from hits group by stem),
  scored as (
    select h.id, sum(ln(1 + (select count(*) from pool)::numeric / f.n) * case when h.in_title then 2 else 1 end) as score
    from hits h join freq f using (stem)
    group by h.id
  )
  select p.title, p.text, p.source_url
  from pool p left join scored s on s.id = p.id
  where s.id is not null or not exists (select 1 from scored)
  order by s.score desc nulls last,
    array_position(array['tipping', 'greeting', 'emergency', 'sim', 'transit', 'payments', 'shock'], p.topic) nulls last, p.id
  limit least(greatest(p_limit, 1), 10)
$$;

-- Essentials for Japan in Azerbaijani and Russian (English is in the first migration).
insert into public.kb_chunks (country_iso2, lang, topic, title, text)
select v.* from (values
  ('JP', 'az', 'tipping', 'Yaponiya: bəxşiş', 'Yaponiyada bəxşiş vermək adət deyil. Xidmət haqqı qiymətin içindədir; pul qoyub getsəniz, işçilər arxanızca gəlib qaytara bilər. Təşəkkür etmək üçün "gochisousama deshita" deyin.'),
  ('JP', 'ru', 'tipping', 'Япония: чаевые', 'В Японии чаевые не приняты. Обслуживание входит в цену; оставленные деньги вам могут вернуть. Чтобы поблагодарить персонал, скажите «gochisousama deshita».'),
  ('JP', 'az', 'sim', 'Yaponiya: SIM kart və eSIM', 'Turistlər üçün SIM kart və eSIM Narita və Haneda hava limanlarında, elektronika mağazalarında satılır. Pasport istəyə bilərlər. Ən rahatı eSIM-i yola çıxmazdan əvvəl onlayn almaqdır.'),
  ('JP', 'ru', 'sim', 'Япония: SIM-карта и eSIM', 'Туристические SIM-карты и eSIM продаются в аэропортах Нарита и Ханэда и в магазинах электроники. Могут попросить паспорт. Проще всего купить eSIM онлайн до поездки.'),
  ('JP', 'az', 'transit', 'Tokio: metro bileti və IC kart', 'Suica və PASMO kartları Tokioda qatar, metro və avtobusda keçir. Kartı stansiyadakı avtomatdan nağd pulla alıb balansını artırın, turniketdə oxuducuya yaxınlaşdırın. Metroda bir gediş məsafədən asılı olaraq adətən 180–330 JPY-dir.'),
  ('JP', 'ru', 'transit', 'Токио: билеты в метро и IC-карты', 'Карты Suica и PASMO действуют в поездах, метро и автобусах Токио. Купите и пополните карту за наличные в автомате на станции и прикладывайте её к турникету. Поездка на метро обычно стоит 180–330 JPY в зависимости от расстояния.'),
  ('JP', 'az', 'emergency', 'Yaponiya: təcili nömrələr', 'Polis: 110. Təcili yardım və yanğınsöndürmə: 119. Zənglər istənilən telefondan pulsuzdur. Səfirliyin nömrəsini telefonunuzda saxlayın.'),
  ('JP', 'ru', 'emergency', 'Япония: экстренные номера', 'Полиция: 110. Скорая помощь и пожарные: 119. Звонки бесплатны с любого телефона. Сохраните номер посольства.'),
  ('JP', 'az', 'payments', 'Yaponiya: nağd pul və kartla ödəniş', 'Böyük mağazalarda, otellərdə və şəbəkə restoranlarında kartla ödəmək olur, amma çox kiçik restoran və məbəd yalnız nağd pul götürür. Yanınızda bir az yen olsun; 7-Eleven bankomatları xarici kartları qəbul edir.'),
  ('JP', 'ru', 'payments', 'Япония: оплата наличными и картой', 'В крупных магазинах, отелях и сетевых ресторанах можно платить картой, но многие небольшие рестораны и храмы берут только наличные. Держите при себе иены; банкоматы 7-Eleven принимают иностранные карты.'),
  ('JP', 'az', 'etiquette', 'Yaponiya: gündəlik davranış qaydaları', 'Qatarda telefonla danışmayın, səsinizi qaldırmayın, yeriyə-yeriyə yemək yeməyin, tələb olunan yerdə ayaqqabınızı çıxarın, yemək çubuqlarını heç vaxt düyüyə dik sancmayın.'),
  ('JP', 'ru', 'etiquette', 'Япония: правила поведения', 'Не говорите по телефону в поезде, не повышайте голос, не ешьте на ходу, снимайте обувь там, где это требуется, и никогда не втыкайте палочки в рис вертикально.')
) as v(country_iso2, lang, topic, title, text)
where not exists (select 1 from public.kb_chunks k where k.country_iso2 = 'JP' and k.lang = v.lang and k.topic = v.topic and k.source_key is null);

-- ---------------------------------------------------------- guide rate limits
create table if not exists public.guide_usage (
  bucket text primary key, -- "<who>:<window>", never a raw IP address
  hits int not null default 1,
  created_at timestamptz not null default now()
);
alter table public.guide_usage enable row level security; -- no policies: only the server can use it
grant select, insert, update, delete on public.guide_usage to service_role;

-- Counts one request. Returns null if allowed, otherwise which limit was reached.
create or replace function public.take_guide_slot(p_who text, p_per_minute int, p_per_day int, p_global_per_day int)
returns text language plpgsql set search_path = '' as $$
declare
  n int;
  minute_key text := to_char(now() at time zone 'utc', 'YYYYMMDDHH24MI');
  day_key text := to_char(now() at time zone 'utc', 'YYYYMMDD');
begin
  insert into public.guide_usage as u (bucket) values (p_who || ':m' || minute_key)
    on conflict (bucket) do update set hits = u.hits + 1 returning hits into n;
  if n > p_per_minute then return 'minute'; end if;

  insert into public.guide_usage as u (bucket) values (p_who || ':d' || day_key)
    on conflict (bucket) do update set hits = u.hits + 1 returning hits into n;
  if n > p_per_day then return 'day'; end if;

  insert into public.guide_usage as u (bucket) values ('all:d' || day_key)
    on conflict (bucket) do update set hits = u.hits + 1 returning hits into n;
  if n > p_global_per_day then return 'global'; end if;

  if random() < 0.01 then
    delete from public.guide_usage where created_at < now() - interval '2 days';
  end if;
  return null;
end $$;
revoke all on function public.take_guide_slot(text, int, int, int) from public, anon, authenticated;
grant execute on function public.take_guide_slot(text, int, int, int) to service_role;
grant execute on function public.search_kb(text, text, text, text, int) to service_role;
grant execute on function public.kb_fold(text) to service_role;

-- ------------------------------------------------------------- exchange rates
create table if not exists public.fx_rates (
  base char(3) primary key,
  rates jsonb not null default '{}',
  updated_at timestamptz,   -- last successful refresh
  attempted_at timestamptz  -- last try, so a failing provider is not called again and again
);
alter table public.fx_rates enable row level security; -- no policies: read through the `fx` function
grant select, insert, update on public.fx_rates to service_role;
