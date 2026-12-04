// Country badges: the location switch, all supported countries, and one country's badges and places (?country=FR).
import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../components/AppText';
import { CountryBadgeGrid } from '../components/CountryBadges';
import { Icon } from '../components/Icon';
import { Card, CountryFlag, H2, Muted, PrimaryButton, Screen, Toggle } from '../components/ui';
import { countryBadges, restaurantsIn, sightsIn, type VisitPlace } from '../data/countryBadges';
import { countries, findCountry, type Country } from '../data/countries';
import { pick, useT } from '../i18n';
import { showMessage } from '../lib/confirm';
import { checkHereNow, type CheckResult } from '../lib/visits';
import { useAppStore } from '../state/useAppStore';
import { useTheme } from '../theme';

export default function Passport() {
  const { country } = useLocalSearchParams<{ country?: string }>();
  const selected = countries.find((c) => c.code === country?.toUpperCase());
  const { t } = useT();
  const { colors } = useTheme();
  const { lang } = useT();

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace(selected ? '/passport' : '/profile');
  };

  return (
    <Screen>
      <View style={styles.topBar}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('back')}
          onPress={goBack}
          style={({ pressed }) => [styles.backBtn, { backgroundColor: colors.surfaceSubtle }, pressed && { opacity: 0.72 }]}
        >
          <Icon name="chevronLeft" size={20} color={colors.text} />
        </Pressable>
        {selected && <CountryFlag code={selected.code} size="lg" />}
        <View style={{ flex: 1 }}>
          <H2>{selected ? pick(selected.name, lang) : t('countryBadgesTitle')}</H2>
        </View>
      </View>
      {selected ? <CountryDetail country={selected} /> : <Overview />}
    </Screen>
  );
}

function useCheck() {
  const { t, tf, lang } = useT();
  const [checking, setChecking] = useState(false);

  const describe = (r: CheckResult) => {
    if (!r.ok) return t(r.reason === 'denied' ? 'locationDenied' : 'locationUnavailable');
    if (!r.found.country) return t('hereNothing');
    const name = pick(findCountry(r.found.country).name, lang);
    return r.found.places.length ? tf('herePlaces', { country: name, n: r.found.places.length }) : tf('hereCountry', { country: name });
  };

  const run = async () => {
    setChecking(true);
    const before = useAppStore.getState().visits;
    const result = await checkHereNow();
    setChecking(false);
    // A new badge announces itself; don't cover that message with this one.
    if (result.ok && useAppStore.getState().visits !== before) return result;
    showMessage(describe(result), t('countryBadgesTitle'), result.ok ? 'info' : 'warning');
    return result;
  };
  return { checking, run };
}

function LocationCard() {
  const { t } = useT();
  const { colors } = useTheme();
  const on = useAppStore((s) => s.visitTracking);
  const setOn = useAppStore((s) => s.setVisitTracking);
  const { checking, run } = useCheck();

  const change = async (next: boolean) => {
    setOn(next);
    if (!next) return;
    const result = await run(); // asks for permission
    if (!result.ok && result.reason === 'denied') setOn(false);
  };

  return (
    <Card style={{ gap: 12 }}>
      <View style={styles.row}>
        <View style={{ flex: 1, gap: 3 }}>
          <Text style={[styles.label, { color: colors.text }]}>{t('visitTrackingLabel')}</Text>
          <Muted>{t('visitTrackingHint')}</Muted>
        </View>
        <Toggle value={on} label={t('visitTrackingLabel')} onChange={(v) => void change(v)} />
      </View>
      {on && <PrimaryButton label={checking ? t('checkingHere') : t('checkHere')} icon="mapPin" disabled={checking} onPress={() => void run()} />}
    </Card>
  );
}

function CountryRow({ country, last }: { country: Country; last: boolean }) {
  const { tf, lang } = useT();
  const { colors } = useTheme();
  const visits = useAppStore((s) => s.visits);
  const sights = sightsIn(country.code);
  const seen = sights.filter((p) => visits.places[p.id]).length;
  const badges = countryBadges(country.code, visits);
  const earned = badges.filter((b) => b.unlocked).length;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push(`/passport?country=${country.code}`)}
      style={({ pressed }) => [styles.countryRow, !last && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.borderSubtle }, pressed && { opacity: 0.72 }]}
    >
      <CountryFlag code={country.code} size="lg" />
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={[styles.label, { color: colors.text }]}>{pick(country.name, lang)}</Text>
        <Muted>{tf('countryProgress', { n: seen, total: sights.length })}</Muted>
      </View>
      <Muted>🏅 {earned} / {badges.length}</Muted>
    </Pressable>
  );
}

function CountryList({ title, list }: { title: string; list: Country[] }) {
  const { colors } = useTheme();
  if (!list.length) return null;
  return (
    <Card style={{ gap: 4 }}>
      <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
      {list.map((c, i) => <CountryRow key={c.code} country={c} last={i === list.length - 1} />)}
    </Card>
  );
}

function Overview() {
  const { t, lang } = useT();
  const visits = useAppStore((s) => s.visits);
  const byName = [...countries].sort((a, b) => pick(a.name, lang).localeCompare(pick(b.name, lang), lang));
  const visited = byName.filter((c) => visits.countries[c.code]);
  return (
    <>
      <LocationCard />
      <CountryList title={t('visitedCountries')} list={visited} />
      <CountryList title={visited.length ? t('otherCountries') : t('countryBadgesTitle')} list={byName.filter((c) => !visits.countries[c.code])} />
    </>
  );
}

function PlaceList({ title, places }: { title: string; places: VisitPlace[] }) {
  const { t, lang } = useT();
  const { colors, palette } = useTheme();
  const visits = useAppStore((s) => s.visits);
  if (!places.length) return null;
  const seen = places.filter((p) => visits.places[p.id]).length;
  return (
    <Card style={{ gap: 2 }}>
      <View style={styles.row}>
        <Text style={[styles.title, { color: colors.text, flex: 1 }]}>{title}</Text>
        <Muted>{seen} / {places.length}</Muted>
      </View>
      {places.map((p) => {
        const done = Boolean(visits.places[p.id]);
        return (
          <View key={p.id} style={styles.placeRow} accessible accessibilityLabel={done ? `${pick(p.name, lang)}, ${t('visitedMark')}` : pick(p.name, lang)}>
            <View style={[styles.tick, { borderColor: done ? palette.oceanTeal : colors.borderSubtle, backgroundColor: done ? palette.oceanTeal : 'transparent' }]}>
              {done && <Icon name="check" size={13} color="#FFFFFF" strokeWidth={2.6} />}
            </View>
            <Text style={[styles.placeName, { color: done ? colors.text : colors.textMuted }]}>
              {pick(p.name, lang)}{p.mustSee ? ' ⭐' : ''}
            </Text>
          </View>
        );
      })}
    </Card>
  );
}

function CountryDetail({ country }: { country: Country }) {
  const { t, tf, lang } = useT();
  const { colors } = useTheme();
  const visits = useAppStore((s) => s.visits);
  const badges = countryBadges(country.code, visits);
  const sights = sightsIn(country.code);
  const cities = [...new Set(sights.map((p) => pick(p.city!, lang)))];
  const food = restaurantsIn(country.code);
  return (
    <>
      <LocationCard />
      <Card style={{ gap: 14 }}>
        <View>
          <Text style={[styles.title, { color: colors.text }]}>{t('badgesTitle')}</Text>
          <Muted>{tf('badgesEarnedCount', { n: badges.filter((b) => b.unlocked).length, total: badges.length })}</Muted>
        </View>
        <CountryBadgeGrid items={badges} />
      </Card>
      {cities.map((city) => (
        <PlaceList key={city} title={`${t('sightsTitle')} · ${city}`} places={sights.filter((p) => pick(p.city!, lang) === city)} />
      ))}
      <PlaceList title={t('restaurantsTitle')} places={food} />
      {food.length > 0 && <Muted style={styles.credit}>{t('osmCredit')}</Muted>}
    </>
  );
}

const styles = StyleSheet.create({
  topBar: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  backBtn: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  label: { fontSize: 15, fontWeight: '700' },
  title: { fontSize: 16, fontWeight: '700' },
  countryRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
  placeRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8 },
  tick: { width: 20, height: 20, borderRadius: 10, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  placeName: { flex: 1, fontSize: 14 },
  credit: { fontSize: 12, textAlign: 'center' },
});
