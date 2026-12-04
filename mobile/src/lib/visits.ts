// Notices visits while the app is open, once the traveller has turned this on.
// There is no background tracking: positions are read only while the app is in front.
import { useEffect, useState } from 'react';
import { AppState, Platform } from 'react-native';
import * as Location from 'expo-location';
import { earnedCountryBadges } from '../data/countryBadges';
import { dictionaries } from '../i18n/strings';
import { pick } from '../i18n';
import { useAppStore } from '../state/useAppStore';
import { showMessage } from './confirm';
import { detectVisit, type Detection } from './visitDetect';
import { km } from './optimizer';

/** The country is asked from the geocoder again only after moving this far. */
const REGEOCODE_KM = 5;
let geocodedAt: { lat: number; lng: number; code: string } | null = null;

/** The phone's own geocoder (Android and iOS). Browsers have none. */
async function geocodeCountry(lat: number, lng: number): Promise<string | null> {
  if (Platform.OS === 'web') return null;
  if (geocodedAt && km(geocodedAt, { lat, lng }) < REGEOCODE_KM) return geocodedAt.code;
  try {
    const [address] = await Location.reverseGeocodeAsync({ latitude: lat, longitude: lng });
    const code = address?.isoCountryCode ?? null;
    if (code) geocodedAt = { lat, lng, code };
    return code;
  } catch {
    return null; // offline: fall back to the nearest listed place
  }
}

/** Stores what was found and announces any new badge. */
function record(found: Detection) {
  const s = useAppStore.getState();
  const before = new Set(earnedCountryBadges(s.visits).map((b) => b.id));
  if (!s.addVisits(found.country, found.places)) return;
  const fresh = earnedCountryBadges(useAppStore.getState().visits).filter((b) => !before.has(b.id));
  if (!fresh.length) return;
  const { language } = useAppStore.getState();
  showMessage(
    fresh.map((b) => `${b.icon} ${pick(b.title, language)}`).join('\n'),
    dictionaries[language].newBadgeTitle,
    'success',
  );
}

async function handle(p: Location.LocationObject): Promise<Detection | null> {
  if (p.mocked) return null; // a faked position earns nothing
  const { latitude: lat, longitude: lng, accuracy } = p.coords;
  const found = detectVisit({ lat, lng, accuracy }, await geocodeCountry(lat, lng));
  if (useAppStore.getState().visitTracking) record(found);
  return found;
}

export type CheckResult = { ok: true; found: Detection } | { ok: false; reason: 'denied' | 'unavailable' };

/** One position now; asks for permission if needed. */
export async function checkHereNow(): Promise<CheckResult> {
  try {
    const { granted } = await Location.requestForegroundPermissionsAsync();
    if (!granted) return { ok: false, reason: 'denied' };
    const p = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
    const found = await handle(p);
    return found ? { ok: true, found } : { ok: false, reason: 'unavailable' };
  } catch {
    return { ok: false, reason: 'unavailable' };
  }
}

/** Mounted once at the root: follows the position while tracking is on and the app is in front. */
export function useVisitTracker() {
  const on = useAppStore((s) => s.hydrated && s.visitTracking);
  const [active, setActive] = useState(() => AppState.currentState !== 'background');

  useEffect(() => {
    const sub = AppState.addEventListener('change', (status) => setActive(status === 'active'));
    return () => sub.remove();
  }, []);

  useEffect(() => {
    if (!on || !active) return;
    let cancelled = false;
    let sub: Location.LocationSubscription | null = null;
    (async () => {
      try {
        // Never prompts by itself: permission is asked when the traveller turns tracking on.
        if (!(await Location.getForegroundPermissionsAsync()).granted || cancelled) return;
        const watching = await Location.watchPositionAsync(
          { accuracy: Location.Accuracy.High, distanceInterval: 25, timeInterval: 15_000 },
          (p) => void handle(p),
        );
        if (cancelled) watching.remove();
        else sub = watching;
      } catch {
        // no location service: nothing to notice
      }
    })();
    return () => {
      cancelled = true;
      sub?.remove();
    };
  }, [on, active]);
}
