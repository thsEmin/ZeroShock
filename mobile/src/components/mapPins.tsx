// Pin look and label placement shared by the web and phone maps.
import { StyleSheet, View } from 'react-native';
import { Text } from './AppText';
import type { Attraction, Tier } from '../data/tokyo';
import { tierOfPlace } from '../data/cities';
import { pick } from '../i18n';
import type { Language } from '../i18n/strings';
import { useTheme } from '../theme';

const DOT: Record<Tier, number> = { 1: 26, 2: 18, 3: 14 };
const PICKED_DOT = 26;
const MAX_LABEL = 130;
export const PIN_HEIGHT = 34;

export type Pin = { place: Attraction; tier: Tier; order: number; dot: number; width: number; label: string; labelled: boolean; x: number; y: number };

const overlaps = (a: number[], b: number[]) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];

/**
 * Decides which pins show their name at the current zoom: chosen places first, then must-see,
 * recommended and the rest, as long as the name does not cover another one or an important pin. (x, y) is the place itself.
 */
export function layoutPins(places: Attraction[], picked: string[], lang: Language, toScreen: (lat: number, lng: number) => { x: number; y: number }): Pin[] {
  const pins: Pin[] = places.map((place) => {
    const tier = tierOfPlace(place);
    const order = picked.indexOf(place.id);
    const dot = order >= 0 ? PICKED_DOT : DOT[tier];
    const label = pick(place.short, lang);
    return { place, tier, order, dot, label, labelled: false, width: dot + 22 + Math.min(MAX_LABEL, label.length * 7.6), ...toScreen(place.lat, place.lng) };
  });
  const rank = (p: Pin) => (p.order >= 0 ? 0 : p.tier);
  pins.sort((a, b) => rank(a) - rank(b));
  const dotBox = (p: Pin) => [p.x - p.dot / 2, p.y - p.dot / 2, p.x + p.dot / 2, p.y + p.dot / 2];
  const taken: number[][] = [];
  for (const p of pins) {
    const box = [p.x - p.dot / 2 - 4, p.y - PIN_HEIGHT / 2, p.x - p.dot / 2 - 4 + p.width, p.y + PIN_HEIGHT / 2];
    const hidesDot = () => pins.some((o) => o !== p && (o.order >= 0 || (p.order < 0 && o.tier === 1)) && overlaps(box, dotBox(o)));
    p.labelled = !taken.some((b) => overlaps(box, b)) && !hidesDot();
    if (p.labelled) taken.push(box);
  }
  // Least important first, so that chosen and must-see pins are drawn on top.
  return pins.reverse();
}

/** Filled = chosen (with its number); outlined = can be added. The colour shows how recommended the place is. */
export function PinBody({ pin }: { pin: Pin }) {
  const { colors, tierColors } = useTheme();
  const color = tierColors[pin.tier];
  const on = pin.order >= 0;
  const dot = (
    <View style={[styles.dot, { width: pin.dot, height: pin.dot, borderRadius: pin.dot / 2, backgroundColor: on && pin.labelled ? colors.surface : color, borderColor: colors.surface, borderWidth: pin.labelled ? 0 : 2 }]}>
      {on ? <Text style={[styles.num, { color: pin.labelled ? color : '#fff' }]}>{pin.order + 1}</Text> : pin.tier === 1 ? <Text style={styles.star}>★</Text> : null}
    </View>
  );
  if (!pin.labelled) return dot;
  return (
    <View style={[styles.pill, { width: pin.width, backgroundColor: on ? color : colors.surface, borderColor: color }]}>
      {dot}
      <Text style={[styles.label, { color: on ? '#fff' : colors.text }]} numberOfLines={1}>{pin.label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: { height: PIN_HEIGHT, paddingLeft: 3, paddingRight: 10, borderRadius: PIN_HEIGHT / 2, borderWidth: 1.5, flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { alignItems: 'center', justifyContent: 'center' },
  num: { fontSize: 12, fontWeight: '800' },
  star: { fontSize: 13, lineHeight: 16, color: '#fff' },
  label: { fontSize: 12, fontWeight: '700', flexShrink: 1 },
});
