// Web version: a stylized city map drawn with SVG (no map API key needed).
// Phones use TripMap.native.tsx (a real map). Metro picks the right file per platform.
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import Svg, { Path, Polyline, Rect } from 'react-native-svg';
import type { Attraction } from '../data/tokyo';
import { pick, useT } from '../i18n';
import { colors, palette } from '../theme';

export type TripMapProps = { places: Attraction[]; picked: string[]; onToggle: (id: string) => void; topInset: number };

export function TripMap({ places, picked, onToggle, topInset }: TripMapProps) {
  const { lang } = useT();
  const [size, setSize] = useState({ w: 0, h: 0 });
  const px = (a: Attraction) => ({
    x: a.mapX * size.w,
    y: topInset + ((a.mapY - 0.15) / 0.35) * Math.max(size.h - topInset - 60, 120),
  });
  const chosen = picked.map((id) => places.find((a) => a.id === id)).filter((a): a is Attraction => !!a);
  const points = chosen.map((a) => { const p = px(a); return `${p.x + 18},${p.y + 18}`; }).join(' ');

  return (
    <View style={StyleSheet.absoluteFill} onLayout={(e: LayoutChangeEvent) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
      {size.w > 0 && (
        <Svg width={size.w} height={size.h} style={StyleSheet.absoluteFill}>
          <Rect width={size.w} height={size.h} fill="#EEF2F5" />
          <Path d={`M${size.w * 0.77} 0 C ${size.w * 0.72} ${size.h * 0.3}, ${size.w * 0.85} ${size.h * 0.5}, ${size.w * 0.74} ${size.h}`} stroke="#CFE3EF" strokeWidth={26} fill="none" />
          <Rect x={size.w * 0.1} y={size.h * 0.32} width={110} height={90} rx={18} fill="#DCEFE6" />
          <Path d={`M0 ${size.h * 0.3} L${size.w} ${size.h * 0.26} M0 ${size.h * 0.55} L${size.w} ${size.h * 0.6} M${size.w * 0.23} 0 L${size.w * 0.33} ${size.h} M${size.w * 0.54} 0 L${size.w * 0.49} ${size.h}`} stroke="#fff" strokeWidth={7} strokeLinecap="round" />
          {chosen.length > 1 && <Polyline points={points} fill="none" stroke={palette.oceanTeal} strokeWidth={4} strokeDasharray="2 8" strokeLinecap="round" />}
        </Svg>
      )}
      {size.w > 0 && places.map((a) => {
        const i = picked.indexOf(a.id);
        const on = i >= 0;
        const next = i === 0;
        const p = px(a);
        return (
          <Pressable key={a.id} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={pick(a.name, lang)}
            onPress={() => onToggle(a.id)}
            style={[styles.pin, { left: Math.min(p.x, size.w - 130), top: p.y, backgroundColor: on ? (next ? palette.warmCoral : palette.tealStrong) : '#fff' }]}>
            <View style={[styles.dot, { backgroundColor: on ? '#fff' : palette.border }]}>
              <Text style={[styles.num, { color: on ? (next ? palette.coralStrong : palette.tealStrong) : colors.text }]}>{on ? i + 1 : '+'}</Text>
            </View>
            <Text style={[styles.label, { color: on ? (next ? palette.midnightNavy : '#fff') : colors.text }]}>{pick(a.short, lang)}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  pin: { position: 'absolute', height: 36, paddingLeft: 4, paddingRight: 12, borderRadius: 18, flexDirection: 'row', alignItems: 'center', gap: 6, shadowColor: '#0F2537', shadowOpacity: 0.18, shadowRadius: 8, elevation: 3 },
  dot: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  num: { fontSize: 12, fontWeight: '800' },
  label: { fontSize: 12.5, fontWeight: '700' },
});
