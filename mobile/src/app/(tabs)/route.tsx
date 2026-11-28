import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Text, TextInput } from '../../components/AppText';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Icon } from '../../components/Icon';
import { TripMap } from '../../components/TripMap';
import { Muted, PricePill, RatesCredit, PrimaryButton } from '../../components/ui';
import { findCity, type City } from '../../data/cities';
import { useAppStore } from '../../state/useAppStore';
import { pick, useT } from '../../i18n';
import { colors, palette } from '../../theme';

type Filter = 'all' | 'temple' | 'museum' | 'park';

export default function RoutePicker() {
  const dest = useAppStore((s) => s.destIso2);
  // Keyed by country so the picks reset when the destination changes.
  return <CityRoute key={dest} city={findCity(dest)} />;
}

function CityRoute({ city }: { city: City }) {
  const { t, lang } = useT();
  const attractions = city.attractions;
  const [picked, setPicked] = useState<string[]>(() => attractions.slice(0, 4).map((a) => a.id));
  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');

  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  const chosen = picked.map((id) => attractions.find((a) => a.id === id)!).filter(Boolean);
  const mins = chosen.reduce((s, a) => s + a.mins, 0);
  const q = query.trim().toLocaleLowerCase();
  const visible = attractions.filter(
    (a) =>
      (filter === 'all' || a.category === filter || picked.includes(a.id)) &&
      (!q || Object.values(a.name).some((n) => n.toLocaleLowerCase().includes(q)) || picked.includes(a.id))
  );

  const filters: { id: Filter; label: string }[] = [
    { id: 'all', label: t('all') }, { id: 'temple', label: t('temples') }, { id: 'museum', label: t('museums') }, { id: 'park', label: t('parks') },
  ];

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#EEF2F5' }} edges={['top']}>
      <View style={{ flex: 1 }}>
        <TripMap places={visible} picked={picked} onToggle={toggle} topInset={120} center={city.center} fitPlaces={attractions} />
        <View style={styles.top} pointerEvents="box-none">
          <View style={styles.search}>
            <Icon name="search" size={18} color={colors.textMuted} />
            <TextInput value={query} onChangeText={setQuery} placeholder={t('searchCity')} placeholderTextColor={colors.textMuted}
              accessibilityLabel={t('searchCity')} style={{ flex: 1, fontSize: 15, color: colors.text }} />
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
            {filters.map((f) => (
              <Pressable key={f.id} accessibilityRole="button" accessibilityState={{ selected: filter === f.id }} onPress={() => setFilter(f.id)}
                style={[styles.chip, filter === f.id && { backgroundColor: palette.accentFill, borderColor: palette.accentFill }]}>
                <Text style={[styles.chipText, filter === f.id && { color: palette.onAccent }]}>{f.label}</Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      </View>

      <View style={styles.sheet}>
        <View style={styles.handle} />
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
          <Text style={styles.sheetTitle}>{chosen.length} {t('placesChosen')}</Text>
          <Text style={styles.muted}>≈{Math.round(mins / 6) / 10} {t('hoursVisit')}</Text>
        </View>
        {chosen.length === 0 && <Muted>{t('pickTwo')}</Muted>}
        {chosen.map((a) => (
          <View key={a.id} style={styles.item}>
            <Text style={styles.itemName}>{pick(a.name, lang)}</Text>
            <Text style={styles.muted}>{a.mins} {t('min')}</Text>
            <PricePill price={a.price} />
          </View>
        ))}
        <PrimaryButton
          label={chosen.length < 2 ? t('pickTwo') : t('optimize')}
          icon="route"
          disabled={chosen.length < 2}
          onPress={() => router.navigate({ pathname: '/route-result', params: { ids: picked.join(',') } })}
        />
        <RatesCredit />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  top: { position: 'absolute', left: 16, right: 16, top: 8, gap: 10 },
  search: { height: 48, backgroundColor: '#fff', borderRadius: 14, borderWidth: 1, borderColor: colors.border, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14 },
  chip: { height: 40, paddingHorizontal: 14, borderRadius: 20, borderWidth: 1, borderColor: colors.border, backgroundColor: '#fff', justifyContent: 'center' },
  chipText: { fontSize: 14, fontWeight: '600', color: colors.text },
  sheet: { backgroundColor: '#fff', borderTopLeftRadius: 22, borderTopRightRadius: 22, borderTopWidth: 1, borderColor: colors.border, padding: 20, paddingTop: 10, gap: 10 },
  handle: { width: 40, height: 4, borderRadius: 2, backgroundColor: '#CBD5E1', alignSelf: 'center' },
  sheetTitle: { fontSize: 17, fontWeight: '700', color: colors.text },
  muted: { fontSize: 13, color: colors.textMuted },
  item: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 4, borderBottomWidth: 1, borderBottomColor: colors.border },
  itemName: { flex: 1, fontSize: 14, fontWeight: '600', color: colors.text },
});
