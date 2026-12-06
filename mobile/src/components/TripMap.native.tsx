// Phone version: a real map (Google Maps on Android, Apple Maps on iOS) with a pin per place,
// coloured by how recommended it is. Works in Expo Go; release Android
// builds need a Google Maps API key in app.json (android.config.googleMaps.apiKey).
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import MapView, { Marker, Polyline, type Region } from 'react-native-maps';
import { layoutPins, PinBody, PlaceCard } from './mapPins';
import { pick, useT } from '../i18n';
import type { TripMapProps } from './TripMap';

/** Region that fits the city centre and the given places, with some margin. */
function regionFor(points: { lat: number; lng: number }[]): Region {
  const lats = points.map((p) => p.lat), lngs = points.map((p) => p.lng);
  const [minLat, maxLat, minLng, maxLng] = [Math.min(...lats), Math.max(...lats), Math.min(...lngs), Math.max(...lngs)];
  return {
    latitude: (minLat + maxLat) / 2, longitude: (minLng + maxLng) / 2,
    latitudeDelta: Math.max(0.02, (maxLat - minLat) * 1.6), longitudeDelta: Math.max(0.02, (maxLng - minLng) * 1.6),
  };
}

export function TripMap({ places, picked, onToggle, topInset, covered, center, fitPlaces, routeOrder, routeStart, animateRouteKey = 0 }: TripMapProps) {
  const { lang } = useT();
  const [initial] = useState(() => regionFor([center, ...fitPlaces]));
  const [region, setRegion] = useState(initial);
  const [size, setSize] = useState({ w: 360, h: 420 });
  const [animState, setAnimState] = useState<{ key: number; progress: number }>({ key: 0, progress: 1 });
  const [selected, setSelected] = useState<string | null>(null); // pin whose "add to the route?" card is open

  useEffect(() => {
    if (!animateRouteKey || !routeOrder || routeOrder.length < 2) return;
    let raf = 0;
    const t0 = Date.now();
    const duration = Math.min(2800, 680 * (routeOrder.length - 1));
    const step = () => {
      const raw = Math.min(1, (Date.now() - t0) / duration);
      const eased = raw < 0.5 ? 4 * raw * raw * raw : 1 - Math.pow(-2 * raw + 2, 3) / 2;
      setAnimState({ key: animateRouteKey, progress: eased });
      if (raw < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [animateRouteKey, routeOrder]);

  // Names only appear once the user zooms in past the opening view (about half a zoom level).
  const showLabels = region.latitudeDelta < initial.latitudeDelta / 1.4;
  const pins = layoutPins(places, picked, lang, (lat, lng) => ({
    x: ((lng - region.longitude) / region.longitudeDelta + 0.5) * size.w,
    y: (0.5 - (lat - region.latitude) / region.latitudeDelta) * size.h,
  }), showLabels);

  const chosenPin = selected ? pins.find((p) => p.place.id === selected) : undefined;

  let polylineCoords: { latitude: number; longitude: number }[] = [];
  let cursorCoord: { latitude: number; longitude: number } | null = null;
  const path = [...(routeStart ? [routeStart] : []), ...(routeOrder ?? [])];
  if (path.length >= 2) {
    const progress = animateRouteKey > 0 && animState.key === animateRouteKey ? animState.progress : 1;
    const segments = path.length - 1;
    const exact = progress * segments;
    const idx = Math.min(segments - 1, Math.floor(exact));
    const frac = exact - idx;
    const curLat = path[idx].lat + (path[idx + 1].lat - path[idx].lat) * frac;
    const curLng = path[idx].lng + (path[idx + 1].lng - path[idx].lng) * frac;
    polylineCoords = [
      ...path.slice(0, idx + 1).map((a) => ({ latitude: a.lat, longitude: a.lng })),
      { latitude: curLat, longitude: curLng },
    ];
    if (animateRouteKey > 0 && progress < 1) cursorCoord = { latitude: curLat, longitude: curLng };
  }

  return (
    <View style={StyleSheet.absoluteFill} onLayout={(e) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
      <MapView style={StyleSheet.absoluteFill} initialRegion={initial} onRegionChangeComplete={setRegion}
        onPress={() => setSelected(null)} onPanDrag={() => setSelected(null)}
        mapPadding={{ top: topInset, right: 0, bottom: covered, left: 0 }} toolbarEnabled={false}>
        {polylineCoords.length >= 2 && (
          <Polyline coordinates={polylineCoords} strokeColor="#3760F9" strokeWidth={4} />
        )}
        {routeStart && (
          <Marker coordinate={{ latitude: routeStart.lat, longitude: routeStart.lng }} anchor={{ x: 0.5, y: 0.5 }} zIndex={40} tracksViewChanges={false}>
            <View style={{ width: 18, height: 18, borderRadius: 9, backgroundColor: '#17161B', borderWidth: 3, borderColor: '#FFFFFF' }} />
          </Marker>
        )}
        {cursorCoord && (
          <Marker coordinate={cursorCoord} anchor={{ x: 0.5, y: 0.5 }} zIndex={50}>
            <View style={{ width: 20, height: 20, borderRadius: 10, backgroundColor: '#D2FC59', borderWidth: 3, borderColor: '#3760F9' }} />
          </Marker>
        )}
        {pins.map((pin) => (
          // Markers are drawn once (tracksViewChanges off), so the key changes with the look.
          <Marker key={`${pin.place.id}/${pin.order}/${pin.labelled}/${lang}`} coordinate={{ latitude: pin.place.lat, longitude: pin.place.lng }}
            onPress={() => setSelected((s) => (s === pin.place.id ? null : pin.place.id))} accessibilityLabel={pick(pin.place.name, lang)} tracksViewChanges={false}
            zIndex={pin.order >= 0 ? 10 : 4 - pin.tier}
            opacity={selected && selected !== pin.place.id ? 0.3 : 1}
            anchor={pin.labelled ? { x: (pin.dot / 2 + 4) / pin.width, y: 0.5 } : { x: 0.5, y: 0.5 }}
            centerOffset={pin.labelled ? { x: pin.width / 2 - pin.dot / 2 - 4, y: 0 } : { x: 0, y: 0 }}>
            <PinBody pin={pin} />
          </Marker>
        ))}
      </MapView>
      {chosenPin && (
        <PlaceCard pin={chosenPin} box={size} limits={{ top: topInset + 6, bottom: size.h - covered - 52 }}
          onConfirm={() => { onToggle(chosenPin.place.id); setSelected(null); }} onClose={() => setSelected(null)} />
      )}
    </View>
  );
}
