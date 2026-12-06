// Pin look and label placement shared by the web and phone maps.
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from './AppText';
import type { Attraction, Tier } from '../data/tokyo';
import { tierOfPlace } from '../data/cities';
import { pick, useT } from '../i18n';
import type { Language, StringKey } from '../i18n/strings';
import { useTheme } from '../theme';

const DOT: Record<Tier, number> = { 1: 20, 2: 15, 3: 12 };
const PICKED_DOT = 20;
const MAX_LABEL = 90;
export const PIN_HEIGHT = 24;

export type Pin = { place: Attraction; tier: Tier; order: number; dot: number; width: number; label: string; labelled: boolean; x: number; y: number };

const overlaps = (a: number[], b: number[]) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];

/**
 * Decides which pins show their name at the current zoom: chosen places first, then must-see,
 * recommended and the rest, as long as the name does not cover another name or any other pin's dot. (x, y) is the place itself.
 * With showLabels off (the opening view, before the user zooms in) every pin is a bare dot.
 */
export function layoutPins(places: Attraction[], picked: string[], lang: Language, toScreen: (lat: number, lng: number) => { x: number; y: number }, showLabels = true): Pin[] {
  const pins: Pin[] = places.map((place) => {
    const tier = tierOfPlace(place);
    const order = picked.indexOf(place.id);
    const dot = order >= 0 ? PICKED_DOT : DOT[tier];
    const label = pick(place.short, lang);
    return { place, tier, order, dot, label, labelled: false, width: dot + 18 + Math.min(MAX_LABEL, label.length * 6.4), ...toScreen(place.lat, place.lng) };
  });
  const rank = (p: Pin) => (p.order >= 0 ? 0 : p.tier);
  pins.sort((a, b) => rank(a) - rank(b));
  const dotBox = (p: Pin) => [p.x - p.dot / 2, p.y - p.dot / 2, p.x + p.dot / 2, p.y + p.dot / 2];
  const taken: number[][] = [];
  for (const p of pins) {
    const box = [p.x - p.dot / 2 - 4, p.y - PIN_HEIGHT / 2, p.x - p.dot / 2 - 4 + p.width, p.y + PIN_HEIGHT / 2];
    const hidesDot = () => pins.some((o) => o !== p && overlaps(box, dotBox(o)));
    p.labelled = showLabels && !taken.some((b) => overlaps(box, b)) && !hidesDot();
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
  // Chosen and must-see names stay bold; the rest are lighter so they hide the map less.
  const light = !on && pin.tier !== 1;
  return (
    <View style={[styles.pill, { width: pin.width, backgroundColor: on ? color : colors.surface, borderColor: color, borderWidth: light ? 1 : 1.5 }]}>
      {dot}
      <Text style={[styles.label, { color: on ? '#fff' : colors.text }]} numberOfLines={1}>{pin.label}</Text>
    </View>
  );
}

const CATEGORY_KEY: Record<Attraction['category'], StringKey> = { temple: 'temples', museum: 'museums', park: 'parks', landmark: 'landmarks' };
const TIER_KEY: Record<Tier, StringKey> = { 1: 'tierMust', 2: 'tierRec', 3: 'tierMore' };

export const CARD_W = 140;
const CARD_H = 96; // rough height, only used to decide where the card fits
const ARROW = 8;
const TIP_W = 240;

type Limits = { top: number; bottom: number };

/**
 * Where the card goes for a pin: above it if there is room, else below, else beside it (clear of the search bar
 * at the top and the sheet at the bottom). Always kept inside the map horizontally.
 */
export function cardPlacement(pin: Pin, box: { w: number; h: number }, limits: Limits) {
  const half = pin.labelled ? PIN_HEIGHT / 2 : pin.dot / 2;
  const left = Math.max(8, Math.min(box.w - CARD_W - 8, pin.x - CARD_W / 2));
  const arrowLeft = Math.max(14, Math.min(CARD_W - 14, pin.x - left));
  if (pin.y - half - ARROW - CARD_H >= limits.top) return { mode: 'above' as const, left, arrowLeft, vertical: { bottom: box.h - (pin.y - half - ARROW) } };
  if (pin.y + half + ARROW + CARD_H <= limits.bottom) return { mode: 'below' as const, left, arrowLeft, vertical: { top: pin.y + half + ARROW } };
  // Beside the pin (a labelled pin's name extends to its right).
  const rightEdge = pin.x - pin.dot / 2 - 4 + (pin.labelled ? pin.width : pin.dot) + 8;
  const sideLeft = rightEdge + CARD_W + 8 <= box.w ? rightEdge : Math.max(8, pin.x - pin.dot / 2 - 8 - CARD_W);
  const top = Math.max(limits.top, Math.min(limits.bottom - CARD_H, pin.y - CARD_H / 2));
  return { mode: 'side' as const, left: sideLeft, arrowLeft, vertical: { top } };
}

/**
 * The little message over a place: its name, category and visit time, then "add to the route?" Yes / No.
 * Pins never change the route on their own — only Yes does.
 */
export function PlaceCard({ pin, box, limits, onConfirm, onClose }: { pin: Pin; box: { w: number; h: number }; limits: Limits; onConfirm: () => void; onClose: () => void }) {
  const { t, lang } = useT();
  const { colors, tierColors } = useTheme();
  const color = tierColors[pin.tier];
  const on = pin.order >= 0;
  const { mode, left, vertical, arrowLeft } = cardPlacement(pin, box, limits);
  const meta = `${t(CATEGORY_KEY[pin.place.category])} · ${t(TIER_KEY[pin.tier])} · ${pin.place.mins} ${t('min')}`;
  return (
    <View onStartShouldSetResponder={() => true} accessibilityRole="alert"
      style={[styles.card, vertical, { left, width: CARD_W, backgroundColor: `${colors.surface}E0`, borderColor: color }]}>
      {mode === 'below' && <View style={[styles.arrow, { left: arrowLeft - ARROW / 2, top: -ARROW / 2 - 1, backgroundColor: `${colors.surface}E0`, borderColor: color, borderLeftWidth: 1, borderTopWidth: 1 }]} />}
      <Text style={[styles.cardName, { color: colors.text }]} numberOfLines={2}>{pick(pin.place.name, lang)}</Text>
      <Text style={[styles.cardMeta, { color: colors.textMuted }]} numberOfLines={2}>{meta}</Text>
      <Text style={[styles.cardQ, { color: colors.text }]}>{on ? t('mapRemoveQ') : t('mapAddQ')}</Text>
      <View style={styles.cardBtns}>
        <Pressable accessibilityRole="button" onPress={onConfirm} style={[styles.btn, { backgroundColor: color, borderColor: color }]}>
          <Text style={[styles.btnText, { color: '#fff' }]}>{t('yes')}</Text>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={onClose} style={[styles.btn, { backgroundColor: 'transparent', borderColor: colors.border }]}>
          <Text style={[styles.btnText, { color: colors.text }]}>{t('no')}</Text>
        </Pressable>
      </View>
      {mode === 'above' && <View style={[styles.arrow, { left: arrowLeft - ARROW / 2, bottom: -ARROW / 2 - 1, backgroundColor: `${colors.surface}E0`, borderColor: color, borderRightWidth: 1, borderBottomWidth: 1 }]} />}
    </View>
  );
}

/** Full name bubble shown while the mouse is over a pin (web). */
export function NameTip({ pin, boxH }: { pin: Pin; boxH: number }) {
  const { lang } = useT();
  const half = pin.labelled ? PIN_HEIGHT / 2 : pin.dot / 2;
  return (
    <View pointerEvents="none" style={[styles.tip, { left: pin.x - TIP_W / 2, bottom: boxH - (pin.y - half - 6) }]}>
      <View style={styles.tipBubble}>
        <Text style={styles.tipText} numberOfLines={1}>{pick(pin.place.name, lang)}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: { height: PIN_HEIGHT, paddingLeft: 2, paddingRight: 8, borderRadius: PIN_HEIGHT / 2, flexDirection: 'row', alignItems: 'center', gap: 5 },
  dot: { alignItems: 'center', justifyContent: 'center' },
  num: { fontSize: 11, fontWeight: '800' },
  star: { fontSize: 11, lineHeight: 14, color: '#fff' },
  label: { fontSize: 11, fontWeight: '700', flexShrink: 1 },
  card: { position: 'absolute', borderRadius: 9, borderWidth: 1, padding: 6, gap: 1, shadowColor: '#000000', shadowOpacity: 0.2, shadowRadius: 10, shadowOffset: { width: 0, height: 3 }, elevation: 8, zIndex: 20 },
  cardName: { fontSize: 10.5, fontWeight: '800' },
  cardMeta: { fontSize: 8.5, fontWeight: '600' },
  cardQ: { fontSize: 9, fontWeight: '600', marginTop: 3 },
  cardBtns: { flexDirection: 'row', gap: 4, marginTop: 3 },
  btn: { flex: 1, height: 20, borderRadius: 6, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  btnText: { fontSize: 9.5, fontWeight: '800' },
  arrow: { position: 'absolute', width: ARROW, height: ARROW, transform: [{ rotate: '45deg' }] },
  tip: { position: 'absolute', width: TIP_W, alignItems: 'center', zIndex: 15 },
  tipBubble: { backgroundColor: '#17161B', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 5, maxWidth: TIP_W },
  tipText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
});
