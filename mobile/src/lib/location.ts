// Where the traveller is now, used as the first point of a city route.
import { useCallback, useMemo } from 'react';
import { useFocusEffect } from 'expo-router';
import * as Location from 'expo-location';
import { create } from 'zustand';
import type { City } from '../data/cities';
import { km } from './optimizer';

export type Pt = { lat: number; lng: number };
/** The route's first point: the traveller's position, or the city centre when they are not in that city. */
export type StartPoint = Pt & { id: 'here' | 'hotel' };

const useHere = create<{ here: Pt | null }>(() => ({ here: null }));

/** Beyond this distance from the centre the traveller is not in the city yet, so routes start at the centre. */
const IN_CITY_KM = 30;
/** The start point moves only after the traveller has moved this far, so the route does not reshuffle at every step. */
const MOVE_KM = 0.2;

/** Takes a new position, ignoring moves shorter than MOVE_KM. */
function setHere(lat: number, lng: number) {
  const prev = useHere.getState().here;
  if (prev && km(prev, { lat, lng }) < MOVE_KM) return;
  useHere.setState({ here: { lat, lng } });
}

let permission: Promise<boolean> | null = null;
/** Asks for location permission once per app session; a refusal is not asked again until the app restarts. */
function askOnce(): Promise<boolean> {
  permission ??= Location.requestForegroundPermissionsAsync()
    .then((r) => r.granted)
    .catch(() => false);
  return permission;
}

/**
 * While the calling screen is in focus: asks for permission (once), takes the current position and then
 * follows the traveller. Stops when the screen loses focus, so it costs no battery elsewhere.
 * Quietly keeps the city centre if location is refused or unavailable.
 */
export function useFollowHere() {
  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      let sub: Location.LocationSubscription | null = null;
      (async () => {
        try {
          if (!(await askOnce()) || cancelled) return;
          const last = await Location.getLastKnownPositionAsync({ maxAge: 5 * 60 * 1000 });
          if (last && !cancelled) setHere(last.coords.latitude, last.coords.longitude);
          const watching = await Location.watchPositionAsync(
            { accuracy: Location.Accuracy.Balanced, distanceInterval: MOVE_KM * 1000, timeInterval: 15_000 },
            (p) => setHere(p.coords.latitude, p.coords.longitude),
          );
          if (cancelled) watching.remove();
          else sub = watching;
        } catch {
          // no location service: routes start at the city centre
        }
      })();
      return () => {
        cancelled = true;
        sub?.remove();
      };
    }, []),
  );
}

export function startFor(city: City, here: Pt | null): StartPoint {
  if (here && km(city.center, here) < IN_CITY_KM) return { id: 'here', ...here };
  return { id: 'hotel', ...city.center };
}

/** The route start for this city; it changes when the position arrives or the traveller moves. */
export function useStartPoint(city: City): StartPoint {
  const here = useHere((s) => s.here);
  // Rounded to ~100 m so small GPS jitter does not reorder routes or ask for transit again.
  const lat = here ? Math.round(here.lat * 1000) / 1000 : null;
  const lng = here ? Math.round(here.lng * 1000) / 1000 : null;
  return useMemo(() => startFor(city, lat === null || lng === null ? null : { lat, lng }), [city, lat, lng]);
}

/** A start point as a URL parameter, so the result and step-by-step screens keep the start the route was built from. */
export const startParam = (s: StartPoint) => `${s.id}:${s.lat.toFixed(5)},${s.lng.toFixed(5)}`;

/** Reads startParam back; falls back to the current start (or the centre) when it is missing or malformed. */
export function useFixedStart(city: City, param: string | undefined): StartPoint {
  const live = useStartPoint(city);
  return useMemo(() => {
    const m = /^(here|hotel):(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)$/.exec(param ?? '');
    if (!m) return live;
    return { id: m[1] as StartPoint['id'], lat: Number(m[2]), lng: Number(m[3]) };
  }, [param, live]);
}
