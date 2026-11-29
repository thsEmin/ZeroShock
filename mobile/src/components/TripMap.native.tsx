// Phone version: a real map (Google Maps on Android, Apple Maps on iOS) with a pin per place,
// coloured by how recommended it is. Works in Expo Go; release Android
// builds need a Google Maps API key in app.json (android.config.googleMaps.apiKey).
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import MapView, { Marker, type Region } from 'react-native-maps';
import { layoutPins, PinBody } from './mapPins';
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

export function TripMap({ places, picked, onToggle, topInset, covered, center, fitPlaces }: TripMapProps) {
  const { lang } = useT();
  const [initial] = useState(() => regionFor([center, ...fitPlaces]));
  const [region, setRegion] = useState(initial);
  const [size, setSize] = useState({ w: 360, h: 420 });
  const pins = layoutPins(places, picked, lang, (lat, lng) => ({
    x: ((lng - region.longitude) / region.longitudeDelta + 0.5) * size.w,
    y: (0.5 - (lat - region.latitude) / region.latitudeDelta) * size.h,
  }));

  return (
    <View style={StyleSheet.absoluteFill} onLayout={(e) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
      <MapView style={StyleSheet.absoluteFill} initialRegion={initial} onRegionChangeComplete={setRegion}
        mapPadding={{ top: topInset, right: 0, bottom: covered, left: 0 }} toolbarEnabled={false}>
        {pins.map((pin) => (
          // Markers are drawn once (tracksViewChanges off), so the key changes with the look.
          <Marker key={`${pin.place.id}/${pin.order}/${pin.labelled}/${lang}`} coordinate={{ latitude: pin.place.lat, longitude: pin.place.lng }}
            onPress={() => onToggle(pin.place.id)} accessibilityLabel={pick(pin.place.name, lang)} tracksViewChanges={false}
            zIndex={pin.order >= 0 ? 10 : 4 - pin.tier}
            anchor={pin.labelled ? { x: (pin.dot / 2 + 4) / pin.width, y: 0.5 } : { x: 0.5, y: 0.5 }}
            centerOffset={pin.labelled ? { x: pin.width / 2 - pin.dot / 2 - 4, y: 0 } : { x: 0, y: 0 }}>
            <PinBody pin={pin} />
          </Marker>
        ))}
      </MapView>
    </View>
  );
}
