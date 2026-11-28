// Phone version: a real map (Google Maps on Android, Apple Maps on iOS) with
// numbered stop markers and the route line. Works in Expo Go; release Android
// builds need a Google Maps API key in app.json (android.config.googleMaps.apiKey).
import { StyleSheet, Text, View } from 'react-native';
import MapView, { Marker, Polyline } from 'react-native-maps';
import type { Attraction } from '../data/tokyo';
import { pick, useT } from '../i18n';
import { colors, palette } from '../theme';
import type { TripMapProps } from './TripMap';

const TOKYO = { latitude: 35.695, longitude: 139.755, latitudeDelta: 0.13, longitudeDelta: 0.13 };

export function TripMap({ places, picked, onToggle, topInset }: TripMapProps) {
  const { lang } = useT();
  const chosen = picked.map((id) => places.find((a) => a.id === id)).filter((a): a is Attraction => !!a);

  return (
    <MapView style={StyleSheet.absoluteFill} initialRegion={TOKYO} mapPadding={{ top: topInset, right: 0, bottom: 0, left: 0 }}
      toolbarEnabled={false}>
      {chosen.length > 1 && (
        <Polyline coordinates={chosen.map((a) => ({ latitude: a.lat, longitude: a.lng }))} strokeColor={palette.oceanTeal} strokeWidth={4} lineDashPattern={[2, 8]} />
      )}
      {places.map((a) => {
        const i = picked.indexOf(a.id);
        const on = i >= 0;
        const next = i === 0;
        return (
          <Marker key={a.id} coordinate={{ latitude: a.lat, longitude: a.lng }} onPress={() => onToggle(a.id)}
            accessibilityLabel={pick(a.name, lang)} tracksViewChanges={false}>
            <View style={[styles.pin, { backgroundColor: on ? (next ? palette.warmCoral : palette.tealStrong) : '#fff' }]}>
              <View style={[styles.dot, { backgroundColor: on ? '#fff' : palette.border }]}>
                <Text style={[styles.num, { color: on ? (next ? palette.coralStrong : palette.tealStrong) : colors.text }]}>{on ? i + 1 : '+'}</Text>
              </View>
              <Text style={[styles.label, { color: on ? (next ? palette.midnightNavy : '#fff') : colors.text }]}>{pick(a.short, lang)}</Text>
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
