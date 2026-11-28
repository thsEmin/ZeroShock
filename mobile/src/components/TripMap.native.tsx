// Phone version: a real map (Google Maps on Android, Apple Maps on iOS) with
// numbered stop markers and the route line. Works in Expo Go; release Android
// builds need a Google Maps API key in app.json (android.config.googleMaps.apiKey).
import { StyleSheet, View } from 'react-native';
import { Text } from './AppText';
import MapView, { Marker, Polyline } from 'react-native-maps';
import type { Attraction } from '../data/tokyo';
import { pick, useT } from '../i18n';
import { colors, palette } from '../theme';
import type { TripMapProps } from './TripMap';

/** Region that fits the city centre and every place, with some margin. */
function regionFor(points: { lat: number; lng: number }[]) {
  const lats = points.map((p) => p.lat), lngs = points.map((p) => p.lng);
  const [minLat, maxLat, minLng, maxLng] = [Math.min(...lats), Math.max(...lats), Math.min(...lngs), Math.max(...lngs)];
  return {
    latitude: (minLat + maxLat) / 2, longitude: (minLng + maxLng) / 2,
    latitudeDelta: Math.max(0.02, (maxLat - minLat) * 1.6), longitudeDelta: Math.max(0.02, (maxLng - minLng) * 1.6),
  };
}

export function TripMap({ places, picked, onToggle, topInset, center, fitPlaces }: TripMapProps) {
  const { lang } = useT();
  const chosen = picked.map((id) => places.find((a) => a.id === id)).filter((a): a is Attraction => !!a);

  return (
    <MapView key={`${center.lat},${center.lng}`} style={StyleSheet.absoluteFill} initialRegion={regionFor([center, ...fitPlaces])} mapPadding={{ top: topInset, right: 0, bottom: 0, left: 0 }}
      toolbarEnabled={false}>
      {chosen.length > 1 && (
        <Polyline coordinates={chosen.map((a) => ({ latitude: a.lat, longitude: a.lng }))} strokeColor={palette.tealStrong} strokeWidth={4} lineDashPattern={[2, 8]} />
      )}
      {places.map((a) => {
        const i = picked.indexOf(a.id);
        const on = i >= 0;
        const next = i === 0;
        return (
          <Marker key={a.id} coordinate={{ latitude: a.lat, longitude: a.lng }} onPress={() => onToggle(a.id)}
            accessibilityLabel={pick(a.name, lang)} tracksViewChanges={false}>
            <View style={[styles.pin, { backgroundColor: on ? (next ? palette.warmCoral : palette.accentFill) : '#fff' }]}>
              <View style={[styles.dot, { backgroundColor: on ? '#fff' : palette.border }]}>
                <Text style={[styles.num, { color: on ? (next ? palette.coralStrong : palette.tealStrong) : colors.text }]}>{on ? i + 1 : '+'}</Text>
              </View>
              <Text style={[styles.label, { color: on ? palette.onAccent : colors.text }]}>{pick(a.short, lang)}</Text>
            </View>
          </Marker>
        );
      })}
    </MapView>
  );
}

const styles = StyleSheet.create({
  pin: { height: 34, paddingLeft: 3, paddingRight: 10, borderRadius: 17, flexDirection: 'row', alignItems: 'center', gap: 5, borderWidth: 1, borderColor: colors.border },
  dot: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  num: { fontSize: 12, fontWeight: '800' },
  label: { fontSize: 12, fontWeight: '700' },
});
