// Live restaurants, events and transit from the Edge Functions. Each one is off until it is listed in
// EXPO_PUBLIC_LIVE (for example "places,events,transit"), and every failure falls back to the bundled data.
import { useEffect, useMemo, useState } from 'react';
import { supabase } from './supabase';
import { optimize, orderedStops, type RouteStart } from './optimizer';
import { getCatalogCity } from './catalog';
import { type City } from '../data/cities';
import { categoryLabels, dateLabel, type EventCategory } from '../data/events';
import { eventArt } from '../data/art';
import type { Attraction, Diet, EventItem, Leg, Restaurant } from '../data/tokyo';
import type { Price } from '../data/money';
import type { Language } from '../i18n/strings';
import { useAppStore } from '../state/useAppStore';

const on = new Set((process.env.EXPO_PUBLIC_LIVE ?? '').split(',').map((s: string) => s.trim()));
export const liveFeatures = {
  places: !!supabase && on.has('places'),
  events: !!supabase && on.has('events'),
  transit: !!supabase && on.has('transit'),
};

const url = (path: string) => `${process.env.EXPO_PUBLIC_SUPABASE_URL}/functions/v1/${path}`;

/** The function's answer, or null on any problem. */
async function call<T>(path: string, body?: unknown): Promise<T | null> {
  if (!supabase) return null;
  try {
    const { data } = await supabase.auth.getSession();
    const res = await fetch(url(path), {
      method: body ? 'POST' : 'GET',
      headers: {
        apikey: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY!,
        ...(body ? { 'Content-Type': 'application/json' } : {}),
        ...(data.session ? { Authorization: `Bearer ${data.session.access_token}` } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    return res.ok ? await res.json() : null;
  } catch {
    return null;
  }
}

// ------------------------------------------------------------------ restaurants
type LivePlace = { id: string; name: string; kind: string; area?: string; distanceM: number; rating?: number; reviews?: number; openNow?: boolean; website: string; price?: Price };

/** Restaurants from Google for one cuisine, nearest the city centre. null = not available right now. */
export async function searchPlaces(dest: string, query: string, mode: Restaurant['mode'], diets: Diet[], lang: Language): Promise<Restaurant[] | null> {
  const { center } = getCatalogCity(dest);
  const answer = await call<{ places: LivePlace[] }>('places', { ...center, query, lang, diets });
  return answer?.places.map((p): Restaurant => ({
    id: `google:${p.id}`, mode, name: p.name, kind: { az: p.kind, en: p.kind, ru: p.kind }, area: p.area, distanceM: p.distanceM,
    rating: p.rating, reviews: p.reviews, openNow: p.openNow, website: p.website, price: p.price, diets,
  })) ?? null;
}

// ----------------------------------------------------------------------- events
type LiveEvent = { id: string; title: string; kind: 'concert' | 'sport' | 'arts' | 'film' | 'other'; start: string; end: string; venue?: string; url: string; price?: Price };
const CATEGORY: Record<LiveEvent['kind'], EventCategory> = { concert: 'concert', sport: 'sport', arts: 'exhibition', film: 'film', other: 'city' };
const SHOW = { az: 'Teatr və şou', en: 'Theatre & shows', ru: 'Театр и шоу' };

/** Ticketmaster events during the trip; an empty list until they arrive, or when there are none. */
export function useLiveEvents(dest: string): EventItem[] {
  const trip = useAppStore((s) => s.trip);
  const key = `${dest}:${trip.start}:${trip.end}`;
  const [result, setResult] = useState<{ key: string; items: EventItem[] }>({ key: '', items: [] });
  useEffect(() => {
    if (!liveFeatures.events) return;
    let cancelled = false;
    const { center } = getCatalogCity(dest);
    const params = new URLSearchParams({ lat: String(center.lat), lng: String(center.lng), start: trip.start, end: trip.end });
    call<{ events: LiveEvent[] }>(`events?${params}`).then((answer) => {
      if (cancelled || !answer) return;
      const items = answer.events.map((e): EventItem => ({
        id: e.id, start: e.start, end: e.end, date: dateLabel({ start: e.start, end: e.end }),
        title: { az: e.title, en: e.title, ru: e.title }, venue: e.venue,
        category: e.kind === 'arts' ? SHOW : categoryLabels[CATEGORY[e.kind]],
        price: e.price, ticketUrl: e.url, photo: eventArt[CATEGORY[e.kind]],
      }));
      setResult({ key, items });
    });
    return () => { cancelled = true; };
  }, [dest, trip.start, trip.end, key]);
  return result.key === key ? result.items : [];
}

// ---------------------------------------------------------------------- transit
type LiveLeg = { mode: 'walk' | 'transit'; minutes: number; line?: string; lineColor?: string; stops?: number; fare: { amount: number; currency: string } | null };
const asked = new Map<string, Promise<{ legs: (LiveLeg | null)[] } | null>>(); // one question per route while the app is open

const stopsLabel = (n: number) => ({ az: `${n} dayanacaq`, en: `${n} stop${n === 1 ? '' : 's'}`, ru: `остановок: ${n}` });

/** The day plan; real times, lines and fares replace the estimates when they arrive. */
/** `walk`: every leg between places on foot; live transit is not asked for. */
export function usePlan(selected: Attraction[], city: City, start: RouteStart, walk = false) {
  const date = useAppStore((s) => s.trip.start);
  const order = useMemo(() => orderedStops(selected, city, { start, walk }), [selected, city, start, walk]);
  const key = `${date}:${start.lat},${start.lng}:${order.map((a) => a.id).join(',')}`;
  const [live, setLive] = useState<{ key: string; legs: (Leg | null)[] }>({ key: '', legs: [] });
  useEffect(() => {
    if (walk || !liveFeatures.transit || !order.length || order.length > 10) return;
    let cancelled = false;
    const points = [start, ...order].map(({ lat, lng }) => ({ lat, lng }));
    if (!asked.has(key)) asked.set(key, call('transit', { points, date }));
    asked.get(key)!.then((answer) => {
      if (!answer) asked.delete(key); // try again next time
      if (cancelled || !answer) return;
      setLive({ key, legs: answer.legs.map((l): Leg | null => l && { mode: l.mode, minutes: l.minutes, line: l.line, lineColor: l.lineColor ?? '#CBD5E1', detail: l.stops ? stopsLabel(l.stops) : undefined, fare: l.fare }) });
    });
    return () => { cancelled = true; };
  }, [key, order, start, date, walk]);
  return useMemo(
    () => optimize(selected, city, { start, walk, liveLegs: !walk && live.key === key ? live.legs : undefined }),
    [selected, city, live, key, start, walk]
  );
}
