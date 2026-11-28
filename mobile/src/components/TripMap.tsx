// Web version: OpenStreetMap tiles fitted around the destination city's places, with
// numbered pins and the route line. No API key needed. Phones use TripMap.native.tsx.
import { useState } from 'react';
import { Image, Pressable, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { Text } from './AppText';
import Svg, { Polyline } from 'react-native-svg';
import type { Attraction } from '../data/tokyo';
import { pick, useT } from '../i18n';
import { colors, palette } from '../theme';

export type TripMapProps = {
  places: Attraction[];
  picked: string[];
  onToggle: (id: string) => void;
  topInset: number;
  center: { lat: number; lng: number };
  /** Places the view is fitted to (all of the city), so filtering does not move the map. */
  fitPlaces: { lat: number; lng: number }[];
};

const TILE = 256;
const PAD = { top: 24, right: 140, bottom: 48, left: 16 }; // room for pin labels and the attribution

/** Web Mercator: world pixel position at zoom 0. */
function project(lat: number, lng: number) {
  const s = Math.sin((Math.max(-85, Math.min(85, lat)) * Math.PI) / 180);
  return { x: ((lng + 180) / 360) * TILE, y: (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * TILE };
}

export function TripMap({ places, picked, onToggle, topInset, center, fitPlaces }: TripMapProps) {
  const { lang } = useT();
  const [size, setSize] = useState({ w: 0, h: 0 });

  // Fit every place plus the city centre into the visible area below the search bar.
  const pts = [center, ...fitPlaces].map((p) => project(p.lat, p.lng));
  const minX = Math.min(...pts.map((p) => p.x)), maxX = Math.max(...pts.map((p) => p.x));
  const minY = Math.min(...pts.map((p) => p.y)), maxY = Math.max(...pts.map((p) => p.y));
  const availW = Math.max(size.w - PAD.left - PAD.right, 80);
  const availH = Math.max(size.h - topInset - PAD.top - PAD.bottom, 80);
  const fit = Math.log2(Math.min(availW / Math.max(maxX - minX, 1e-6), availH / Math.max(maxY - minY, 1e-6)));
  // Fractional zoom fits the places tightly; tiles come from the zoom level below and are scaled up.
  const exact = Math.max(3, Math.min(16, fit));
  const zoom = Math.floor(exact);
  const scale = 2 ** exact;
  const tilePx = TILE * 2 ** (exact - zoom);
  // World pixel shown at the screen's top-left corner.
  const ox = ((minX + maxX) / 2) * scale - (PAD.left + availW / 2);
  const oy = ((minY + maxY) / 2) * scale - (topInset + PAD.top + availH / 2);
  const toScreen = (lat: number, lng: number) => {
    const p = project(lat, lng);
    return { x: p.x * scale - ox, y: p.y * scale - oy };
  };

  const tiles: { key: string; uri: string; x: number; y: number }[] = [];
  if (size.w > 0) {
    const n = 2 ** zoom;
    for (let tx = Math.floor(ox / tilePx); tx <= Math.floor((ox + size.w) / tilePx); tx++) {
      for (let ty = Math.max(0, Math.floor(oy / tilePx)); ty <= Math.min(n - 1, Math.floor((oy + size.h) / tilePx)); ty++) {
        const wx = ((tx % n) + n) % n;
        tiles.push({ key: `${zoom}/${tx}/${ty}`, uri: `https://tile.openstreetmap.org/${zoom}/${wx}/${ty}.png`, x: tx * tilePx - ox, y: ty * tilePx - oy });
      }
    }
  }

  const chosen = picked.map((id) => places.find((a) => a.id === id)).filter((a): a is Attraction => !!a);
  const points = chosen.map((a) => { const p = toScreen(a.lat, a.lng); return `${p.x},${p.y}`; }).join(' ');

  return (
    <View style={[StyleSheet.absoluteFill, styles.base]} onLayout={(e: LayoutChangeEvent) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
      {tiles.map((t) => (
        <Image key={t.key} source={{ uri: t.uri }} style={[styles.tile, { left: t.x, top: t.y, width: tilePx + 0.5, height: tilePx + 0.5 }]} accessible={false} />
      ))}
      {size.w > 0 && chosen.length > 1 && (
        <Svg width={size.w} height={size.h} style={StyleSheet.absoluteFill} pointerEvents="none">
          <Polyline points={points} fill="none" stroke={palette.tealStrong} strokeWidth={4} strokeDasharray="2 8" strokeLinecap="round" />
        </Svg>
      )}
      {size.w > 0 && places.map((a) => {
        const i = picked.indexOf(a.id);
        const on = i >= 0;
        const next = i === 0;
        const p = toScreen(a.lat, a.lng);
        return (
          <Pressable key={a.id} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={pick(a.name, lang)}
            onPress={() => onToggle(a.id)}
            style={[styles.pin, { left: p.x - 18, top: p.y - 18, backgroundColor: on ? (next ? palette.warmCoral : palette.accentFill) : '#fff' }]}>
            <View style={[styles.dot, { backgroundColor: on ? '#fff' : palette.border }]}>
              <Text style={[styles.num, { color: on ? (next ? palette.coralStrong : palette.tealStrong) : colors.text }]}>{on ? i + 1 : '+'}</Text>
            </View>
            <Text style={[styles.label, { color: on ? palette.onAccent : colors.text }]} numberOfLines={1}>{pick(a.short, lang)}</Text>
          </Pressable>
        );
      })}
      <Text style={styles.attribution}>© OpenStreetMap</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  base: { backgroundColor: '#EEF2F5', overflow: 'hidden' },
  tile: { position: 'absolute' },
  pin: { position: 'absolute', height: 36, maxWidth: 170, paddingLeft: 4, paddingRight: 12, borderRadius: 18, flexDirection: 'row', alignItems: 'center', gap: 6, shadowColor: '#000000', shadowOpacity: 0.18, shadowRadius: 8, elevation: 3 },
  dot: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  num: { fontSize: 12, fontWeight: '800' },
  label: { fontSize: 12.5, fontWeight: '700', flexShrink: 1 },
  attribution: { position: 'absolute', right: 6, bottom: 4, fontSize: 10, color: colors.textMuted, backgroundColor: 'rgba(255,255,255,0.8)', paddingHorizontal: 4, borderRadius: 3 },
});
