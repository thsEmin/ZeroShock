// Optional live catalog sync from Supabase DB (`public.places`, `public.events`).
// Merges any extra rows added in Supabase on top of the offline bundle; fails silently when offline.
import { useEffect, useState } from 'react';
import { supabase } from './supabase';
import { eventArt, foodArt } from '../data/art';
import { findCountry } from '../data/countries';
import { categoryLabels, dateLabel, type EventCategory } from '../data/events';
import { SAMPLE_RATES_PER_USD, type Price } from '../data/money';
import type { Diet, EventItem, Restaurant } from '../data/tokyo';
import type { Language } from '../i18n/strings';

type DbPlace = {
  id: string;
  country_iso2: string;
  mode: 'local' | 'familiar';
  cuisine: string | null;
  homes: string[];
  name: string;
  area: string | null;
  diets: string[];
  website: string | null;
  photo_url: string | null;
};

type DbEvent = {
  id: string;
  country_iso2: string;
  start_date: string;
  end_date: string;
  approx: boolean;
  category: EventCategory;
  title: Record<Language, string>;
  usd: number;
  website: string | null;
  photo_url: string | null;
};

const cuisineLabels: Record<string, Record<Language, string>> = {
  azerbaijani: { az: 'Azərbaycan mətbəxi', en: 'Azerbaijani', ru: 'Азербайджанская кухня' },
  azIranian: { az: 'Azərbaycan və İran mətbəxi', en: 'Azerbaijani & Iranian', ru: 'Азербайджанская и иранская кухня' },
  georgian: { az: 'Gürcü mətbəxi', en: 'Georgian', ru: 'Грузинская кухня' },
  persian: { az: 'İran mətbəxi', en: 'Persian', ru: 'Персидская кухня' },
  turkish: { az: 'Türk mətbəxi', en: 'Turkish', ru: 'Турецкая кухня' },
};

const validDiets = new Set<Diet>(['halal', 'vegetarian', 'vegan', 'gluten_free']);
const parseDiets = (arr: string[] | null): Diet[] => (arr ?? []).filter((d): d is Diet => validDiets.has(d as Diet));

const remotePhoto = (url: string | null) => (url && /^https?:\/\//i.test(url) ? { uri: url } : undefined);

/** Fetches DB-backed places & events for the active destination, returning empty arrays on offline/error. */
export function useRemoteCatalog(dest: string, home: string): { dbPlaces: Restaurant[]; dbEvents: EventItem[] } {
  const key = `${dest}:${home}`;
  const [state, setState] = useState<{ key: string; dbPlaces: Restaurant[]; dbEvents: EventItem[] }>({
    key: '',
    dbPlaces: [],
    dbEvents: [],
  });

  useEffect(() => {
    if (!supabase) return;
    let cancelled = false;
    const currency = findCountry(dest).currency;
    Promise.all([
      supabase.from('places').select('*').eq('country_iso2', dest),
      supabase.from('events').select('*').eq('country_iso2', dest),
    ])
      .then(([placesRes, eventsRes]) => {
        if (cancelled) return;
        const dbPlaces: Restaurant[] = ((placesRes.data as DbPlace[] | null) ?? [])
          .filter((p) => p.mode === 'local' || !p.homes?.length || p.homes.includes(home))
          .map((p): Restaurant => {
            const kind = (p.cuisine ? cuisineLabels[p.cuisine] : undefined) ?? { az: 'Restoran', en: 'Restaurant', ru: 'Ресторан' };
            const fallback = foodArt(kind.en);
            return {
              id: `db:${p.id}`,
              mode: p.mode,
              name: p.name,
              area: p.area ?? undefined,
              kind,
              diets: parseDiets(p.diets),
              website: p.website ?? undefined,
              photo: remotePhoto(p.photo_url) ?? fallback,
              fallbackPhoto: fallback,
            };
          });
        const dbEvents: EventItem[] = ((eventsRes.data as DbEvent[] | null) ?? []).map((ev): EventItem => {
          const cat: EventCategory = ev.category in categoryLabels ? ev.category : 'festival';
          const fallback = eventArt[cat];
          const price: Price | undefined = ev.usd < 0 ? undefined
            : ev.usd > 0 ? { amount: Math.round(ev.usd * (SAMPLE_RATES_PER_USD[currency] ?? 1)), currency, approx: true }
            : { amount: 0, currency };
          return {
            id: ev.id,
            start: ev.start_date,
            end: ev.end_date,
            date: dateLabel({ start: ev.start_date, end: ev.end_date, approx: ev.approx }),
            title: ev.title,
            category: categoryLabels[cat],
            price,
            website: ev.website ?? undefined,
            photo: remotePhoto(ev.photo_url) ?? fallback,
            fallbackPhoto: fallback,
          };
        });
        setState({ key, dbPlaces, dbEvents });
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [dest, home, key]);

  return state.key === key ? { dbPlaces: state.dbPlaces, dbEvents: state.dbEvents } : { dbPlaces: [], dbEvents: [] };
}
