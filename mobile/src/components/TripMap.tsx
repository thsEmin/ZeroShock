// Web version: OpenStreetMap tiles with a pin per place, coloured by how recommended it is.
// Drag to move, wheel / pinch / buttons to zoom. No API key needed. Phones use TripMap.native.tsx.
import { useEffect, useRef, useState } from 'react';
import { Image, Pressable, StyleSheet, View, type GestureResponderEvent, type LayoutChangeEvent, type ViewProps, type ViewStyle } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { Text } from './AppText';
import { layoutPins, NameTip, PIN_HEIGHT, PinBody, PlaceCard } from './mapPins';
import type { Attraction } from '../data/tokyo';
import { pick, useT } from '../i18n';
import { useTheme } from '../theme';

export type TripMapProps = {
  places: Attraction[];
  picked: string[];
  onToggle: (id: string) => void;
  topInset: number;
  /** Height at the bottom the first view keeps clear, for a panel laid over the map. */
  bottomInset: number;
  /** Height that panel covers right now; the zoom centre and the map credit stay above it. */
  covered: number;
  center: { lat: number; lng: number };
  /** Places the first view is fitted to, so filtering does not move the map. */
  fitPlaces: { lat: number; lng: number }[];
  /** Ordered stops for visual route lines and animated cursor drawing. */
  routeOrder?: Attraction[];
  /** Where the route begins (the traveller or the city centre); the line starts here and it gets a marker. */
  routeStart?: { lat: number; lng: number };
  /** Bump to replay the progressive cursor & route drawing animation. */
  animateRouteKey?: number;
};

const TILE = 256;
const PAD = { top: 24, right: 90, bottom: 56, left: 24 }; // room for pin labels and the legend
const [MIN_ZOOM, MAX_ZOOM] = [5, 18];
const SLOP = 5; // px of movement before a tap becomes a drag
const LABEL_ZOOM = 0.5; // zoom levels past the opening view before pin names show

/** Web Mercator: world pixel position at zoom 0. */
function project(lat: number, lng: number) {
  const s = Math.sin((Math.max(-85, Math.min(85, lat)) * Math.PI) / 180);
  return { x: ((lng + 180) / 360) * TILE, y: (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * TILE };
}

type Camera = { zoom: number; x: number; y: number }; // (x, y) = world pixel (zoom 0) at the screen's top-left corner
const clampZoom = (z: number) => Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, z));

/** Zooms so that the point (px, py) on the screen stays where it is. */
function zoomAt(c: Camera, dz: number, px: number, py: number): Camera {
  const zoom = clampZoom(c.zoom + dz);
  const [a, b] = [2 ** c.zoom, 2 ** zoom];
  return { zoom, x: c.x + px / a - px / b, y: c.y + py / a - py / b };
}

type WheelLike = { deltaY: number; clientX: number; clientY: number; currentTarget: { getBoundingClientRect: () => { left: number; top: number } } };

export function TripMap({ places, picked, onToggle, topInset, bottomInset, covered, center, fitPlaces, routeOrder, routeStart, animateRouteKey = 0 }: TripMapProps) {
  const { t, lang } = useT();
  const { colors, isDark } = useTheme();
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [moved, setMoved] = useState<Camera | null>(null); // null = still the fitted view
  const start = useRef({ x: 0, y: 0 });
  const last = useRef<{ x: number; y: number; dist: number; fingers: number } | null>(null);
  const [animState, setAnimState] = useState<{ key: number; progress: number }>({ key: 0, progress: 1 });
  const [selected, setSelected] = useState<string | null>(null); // pin whose "add to the route?" card is open
  const [hover, setHover] = useState<string | null>(null); // pin under the mouse

  useEffect(() => {
    if (!animateRouteKey || !routeOrder || routeOrder.length < 2) return;
    let raf = 0;
    const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const duration = Math.min(2800, 680 * (routeOrder.length - 1));
    const step = () => {
      const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
      const raw = Math.min(1, (now - t0) / duration);
      // Smooth ease-in-out cubic
      const eased = raw < 0.5 ? 4 * raw * raw * raw : 1 - Math.pow(-2 * raw + 2, 3) / 2;
      setAnimState({ key: animateRouteKey, progress: eased });
      if (raw < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [animateRouteKey, routeOrder]);

  const fitted = (): Camera => {
    const pts = [center, ...fitPlaces].map((p) => project(p.lat, p.lng));
    const minX = Math.min(...pts.map((p) => p.x)), maxX = Math.max(...pts.map((p) => p.x));
    const minY = Math.min(...pts.map((p) => p.y)), maxY = Math.max(...pts.map((p) => p.y));
    const availW = Math.max(size.w - PAD.left - PAD.right, 80);
    const availH = Math.max(size.h - topInset - bottomInset - PAD.top - PAD.bottom, 80);
    const zoom = Math.max(MIN_ZOOM, Math.min(16, Math.log2(Math.min(availW / Math.max(maxX - minX, 1e-6), availH / Math.max(maxY - minY, 1e-6)))));
    const scale = 2 ** zoom;
    return { zoom, x: (minX + maxX) / 2 - (PAD.left + availW / 2) / scale, y: (minY + maxY) / 2 - (topInset + PAD.top + availH / 2) / scale };
  };
  const opening = fitted();
  const cam = moved ?? opening;
  // Names only appear once the user zooms in past the opening view.
  const showLabels = cam.zoom >= opening.zoom + LABEL_ZOOM;
  const update = (f: (c: Camera) => Camera) => setMoved((m) => f(m ?? cam));

  // Tiles come from the whole zoom level below and are scaled up.
  const zoom = Math.min(18, Math.floor(cam.zoom));
  const scale = 2 ** cam.zoom;
  const tilePx = TILE * 2 ** (cam.zoom - zoom);
  const ox = cam.x * scale, oy = cam.y * scale;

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

  const pins = layoutPins(places, picked, lang, (lat, lng) => {
    const p = project(lat, lng);
    return { x: p.x * scale - ox, y: p.y * scale - oy };
  }, showLabels);

  const chosenPin = selected ? pins.find((p) => p.place.id === selected) : undefined;
  const focus = hover ?? selected; // the pin the mouse is on, or the one with its card open; the others fade
  const hovered = hover ? pins.find((p) => p.place.id === hover) : undefined;

  const fingersOf = (e: GestureResponderEvent) => {
    const ts = e.nativeEvent.touches ?? [];
    const [a, b] = ts;
    if (a && b) return { x: (a.pageX + b.pageX) / 2, y: (a.pageY + b.pageY) / 2, dist: Math.hypot(a.pageX - b.pageX, a.pageY - b.pageY), fingers: 2 };
    return { x: e.nativeEvent.pageX, y: e.nativeEvent.pageY, dist: 0, fingers: 1 };
  };
  const onMove = (e: GestureResponderEvent) => {
    const now = fingersOf(e);
    const prev = last.current;
    last.current = now;
    if (!prev || prev.fingers !== now.fingers) return;
    update((c) => {
      const s = 2 ** c.zoom;
      const panned = { ...c, x: c.x - (now.x - prev.x) / s, y: c.y - (now.y - prev.y) / s };
      return now.dist && prev.dist ? zoomAt(panned, Math.log2(now.dist / prev.dist), size.w / 2, size.h / 2) : panned;
    });
  };
  const onWheel = (e: WheelLike) => {
    const r = e.currentTarget.getBoundingClientRect();
    const [dy, px, py] = [e.deltaY, e.clientX - r.left, e.clientY - r.top];
    update((c) => zoomAt(c, Math.max(-0.6, Math.min(0.6, -dy / 250)), px, py));
  };
  const zoomBy = (dz: number) => update((c) => zoomAt(c, dz, size.w / 2, topInset + (size.h - topInset - covered) / 2));

  return (
    <View style={[StyleSheet.absoluteFill, styles.base, { backgroundColor: colors.mapBg }, webOnly]} {...({ onWheel } as ViewProps)}
      onLayout={(e: LayoutChangeEvent) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
      onStartShouldSetResponderCapture={(e) => { start.current = { x: e.nativeEvent.pageX, y: e.nativeEvent.pageY }; return false; }}
      onStartShouldSetResponder={() => true}
      onMoveShouldSetResponder={(e) => Math.hypot(e.nativeEvent.pageX - start.current.x, e.nativeEvent.pageY - start.current.y) > SLOP}
      onResponderGrant={(e) => { last.current = fingersOf(e); }}
      onResponderMove={onMove}
      onResponderRelease={(e) => {
        last.current = null;
        // A tap on the bare map (not a drag) closes the card.
        if (Math.hypot(e.nativeEvent.pageX - start.current.x, e.nativeEvent.pageY - start.current.y) <= SLOP) setSelected(null);
      }}
      onResponderTerminate={() => { last.current = null; }}>
      {tiles.map((tile) => (
        <Image key={tile.key} source={{ uri: tile.uri }} style={[styles.tile, { left: tile.x, top: tile.y, width: tilePx + 0.5, height: tilePx + 0.5 }]} accessible={false} />
      ))}
      {size.w > 0 && routeOrder && [...(routeStart ? [routeStart] : []), ...routeOrder].length >= 2 && (() => {
        const pts = [...(routeStart ? [routeStart] : []), ...routeOrder].map((stop) => {
          const p = project(stop.lat, stop.lng);
          return { x: p.x * scale - ox, y: p.y * scale - oy };
        });
        const progress = animateRouteKey > 0 && animState.key === animateRouteKey ? animState.progress : 1;
        const segments = pts.length - 1;
        const exact = progress * segments;
        const idx = Math.min(segments - 1, Math.floor(exact));
        const frac = exact - idx;
        const curX = pts[idx].x + (pts[idx + 1].x - pts[idx].x) * frac;
        const curY = pts[idx].y + (pts[idx + 1].y - pts[idx].y) * frac;
        const drawn: { x: number; y: number }[] = pts.slice(0, idx + 1);
        drawn.push({ x: curX, y: curY });
        const d = drawn.map((pt, i) => `${i === 0 ? 'M' : 'L'}${pt.x.toFixed(1)},${pt.y.toFixed(1)}`).join(' ');
        const animating = animateRouteKey > 0 && progress < 1;

        return (
          <Svg width={size.w} height={size.h} style={StyleSheet.absoluteFill} pointerEvents="none">
            <Path d={d} stroke="#3760F9" strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" strokeOpacity={0.24} fill="none" />
            <Path d={d} stroke="#3760F9" strokeWidth={3.8} strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <Path d={d} stroke="#D2FC59" strokeWidth={1.6} strokeDasharray="5 6" strokeLinecap="round" fill="none" />
            {routeStart && (
              <>
                <Circle cx={pts[0].x} cy={pts[0].y} r={11} fill="#3760F9" fillOpacity={0.22} />
                <Circle cx={pts[0].x} cy={pts[0].y} r={6.5} fill="#17161B" stroke="#FFFFFF" strokeWidth={2.5} />
              </>
            )}
            {animating && (
              <>
                <Circle cx={curX} cy={curY} r={14} fill="#D2FC59" fillOpacity={0.35} />
                <Circle cx={curX} cy={curY} r={8.5} fill="#3760F9" stroke="#FFFFFF" strokeWidth={2} />
                <Path
                  d={`M${curX - 2},${curY - 12} L${curX + 10},${curY} L${curX + 3},${curY + 2} L${curX + 5},${curY + 9} L${curX + 1},${curY + 11} L${curX - 2},${curY + 4} L${curX - 7},${curY + 7} Z`}
                  fill="#17161B"
                  stroke="#D2FC59"
                  strokeWidth={1.5}
                  strokeLinejoin="round"
                />
              </>
            )}
          </Svg>
        );
      })()}
      {size.w > 0 && pins.map((pin) => (
        <Pressable key={pin.place.id} accessibilityRole="button" accessibilityState={{ selected: pin.order >= 0 }} accessibilityLabel={pick(pin.place.name, lang)}
          hitSlop={6} onPress={() => setSelected((s) => (s === pin.place.id ? null : pin.place.id))}
          onHoverIn={() => setHover(pin.place.id)} onHoverOut={() => setHover((h) => (h === pin.place.id ? null : h))}
          style={[styles.pin, focus && focus !== pin.place.id && styles.faded, pin.labelled
            ? { left: pin.x - pin.dot / 2 - 4, top: pin.y - PIN_HEIGHT / 2, borderRadius: PIN_HEIGHT / 2 }
            : { left: pin.x - pin.dot / 2, top: pin.y - pin.dot / 2, borderRadius: pin.dot / 2 }]}>
          <PinBody pin={pin} />
        </Pressable>
      ))}
      {size.w > 0 && hovered && hovered.place.id !== selected && <NameTip pin={hovered} boxH={size.h} />}
      {size.w > 0 && chosenPin && (
        <PlaceCard pin={chosenPin} box={size} limits={{ top: topInset + 6, bottom: size.h - covered - 52 }}
          onConfirm={() => { onToggle(chosenPin.place.id); setSelected(null); }} onClose={() => setSelected(null)} />
      )}
      <View style={[styles.zoom, { top: topInset + 8 }]}>
        <Pressable accessibilityRole="button" accessibilityLabel={t('zoomIn')} onPress={() => zoomBy(1)} style={[styles.zoomBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}><Text style={[styles.zoomText, { color: colors.text }]}>+</Text></Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel={t('zoomOut')} onPress={() => zoomBy(-1)} style={[styles.zoomBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}><Text style={[styles.zoomText, { color: colors.text }]}>−</Text></Pressable>
      </View>
      <Text style={[styles.attribution, { bottom: covered + 44, color: colors.textMuted, backgroundColor: isDark ? 'rgba(20,24,31,0.85)' : 'rgba(255,255,255,0.8)' }]}>© OpenStreetMap</Text>
    </View>
  );
}

// Browser-only styles: the map handles drags itself instead of scrolling the page or selecting text.
const webOnly = { touchAction: 'none', userSelect: 'none', cursor: 'grab' } as unknown as ViewStyle;

const styles = StyleSheet.create({
  base: { overflow: 'hidden' },
  tile: { position: 'absolute' },
  pin: { position: 'absolute', shadowColor: '#000000', shadowOpacity: 0.18, shadowRadius: 8, elevation: 3 },
  faded: { opacity: 0.3 },
  zoom: { position: 'absolute', right: 12, gap: 8 },
  zoomBtn: { width: 40, height: 40, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  zoomText: { fontSize: 20, fontWeight: '700', lineHeight: 24 },
  attribution: { position: 'absolute', right: 6, fontSize: 10, paddingHorizontal: 4, borderRadius: 3 },
});
