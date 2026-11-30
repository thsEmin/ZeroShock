import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../components/AppText';
import { router, useLocalSearchParams } from 'expo-router';
import { Image } from 'expo-image';
import { Icon } from '../components/Icon';
import { Badge, Card, H1, Muted, PricePill, RatesCredit, Screen } from '../components/ui';
import { useOpenSite } from '../lib/useOpenSite';
import { allAttractions, findEvent, findRestaurant } from '../data/cities';
import { pick, useT, type StringKey } from '../i18n';
import { useAppStore } from '../state/useAppStore';
import { useTheme } from '../theme';

type Kind = 'restaurants' | 'events' | 'routes';
const titles: Record<Kind, StringKey> = { restaurants: 'restaurants', events: 'events', routes: 'routes' };

export default function Saved() {
  const { t, lang } = useT();
  const { colors, palette } = useTheme();
  const openSite = useOpenSite();
  const { kind: raw } = useLocalSearchParams<{ kind?: string }>();
  const kind: Kind = raw === 'events' || raw === 'routes' ? raw : 'restaurants';
  const saved = useAppStore((s) => s.saved);
  const toggleSaved = useAppStore((s) => s.toggleSaved);
  const ids = saved[kind];

  const RemoveBtn = ({ id }: { id: string }) => (
    <Pressable accessibilityRole="button" accessibilityLabel={t('remove')} onPress={() => toggleSaved(kind, id)}
      style={[styles.remove, { backgroundColor: colors.surfaceSubtle }]}>
      <Icon name="close" size={16} color={colors.textMuted} strokeWidth={2.4} />
    </Pressable>
  );

  return (
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
        <Pressable accessibilityRole="button" accessibilityLabel={t('back')} onPress={() => (router.canGoBack() ? router.back() : router.navigate('/profile'))} style={styles.back}>
          <Icon name="chevronLeft" size={22} />
        </Pressable>
        <Muted>{t('savedItems')}</Muted>
      </View>
      <H1>{t(titles[kind])}</H1>

      <View style={styles.tabs}>
        {(Object.keys(titles) as Kind[]).map((k) => (
          <Pressable key={k} accessibilityRole="tab" accessibilityState={{ selected: k === kind }} onPress={() => router.setParams({ kind: k })}
            style={[styles.tab, { borderColor: colors.border, backgroundColor: colors.surface }, k === kind && { backgroundColor: palette.accentFill, borderColor: palette.accentFill }]}>
            <Text style={[styles.tabText, { color: colors.text }, k === kind && { color: palette.onAccent }]}>{t(titles[k])} · {saved[k].length}</Text>
          </Pressable>
        ))}
      </View>

      {ids.length === 0 && <Card><Muted>{t('savedEmpty')}</Muted></Card>}

      {kind === 'restaurants' && ids.map((id) => {
        const r = findRestaurant(id, lang);
        if (!r) return null;
        return (
          <Pressable key={id} accessibilityRole="link" accessibilityLabel={r.name} onPress={() => openSite(r.name, r.website)}>
            <Card style={styles.row}>
              {r.photo !== undefined
                ? <Image source={r.photo} placeholder={r.fallbackPhoto} placeholderContentFit="cover" transition={180} style={[styles.thumb, { backgroundColor: palette.tealTint }]} contentFit="cover" accessibilityLabel={r.name} />
                : <View style={[styles.thumb, { backgroundColor: palette.tealTint }]}><Icon name="food" size={24} color={palette.tealStrong} strokeWidth={1.6} /></View>}
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={[styles.name, { color: colors.text }]}>{r.name}</Text>
                <Muted>{pick(r.kind, lang)}{r.rating !== undefined && ` · ★ ${r.rating.toFixed(1).replace('.', ',')}`}</Muted>
                {r.price && <PricePill price={r.price} />}
              </View>
              <RemoveBtn id={id} />
            </Card>
          </Pressable>
        );
      })}

      {kind === 'events' && ids.map((id) => {
        const e = findEvent(id);
        if (!e) return null;
        return (
          <Pressable key={id} accessibilityRole="link" accessibilityLabel={pick(e.title, lang)} onPress={() => openSite(pick(e.title, lang), e.website ?? e.ticketUrl)}>
            <Card style={styles.row}>
              {e.photo !== undefined && <Image source={e.photo} placeholder={e.fallbackPhoto} placeholderContentFit="cover" transition={180} style={[styles.thumb, { backgroundColor: palette.tealTint }]} contentFit="cover" accessibilityLabel={pick(e.title, lang)} />}
              <View style={{ flex: 1, gap: 6 }}>
                <Badge label={pick(e.date, lang)} bg={colors.solidDangerBg} fg="#fff" />
                <Text style={[styles.name, { color: colors.text }]}>{pick(e.title, lang)}</Text>
                {e.price && <PricePill price={e.price} />}
              </View>
              <RemoveBtn id={id} />
            </Card>
          </Pressable>
        );
      })}

      {kind === 'routes' && ids.map((id) => {
        const stops = id.split('+').map((sid) => allAttractions.find((a) => a.id === sid)).filter((a): a is NonNullable<typeof a> => !!a);
        return (
          <Pressable key={id} accessibilityRole="link" onPress={() => router.navigate({ pathname: '/route-result', params: { ids: stops.map((a) => a.id).join(',') } })}>
            <Card style={styles.row}>
              <View style={[styles.thumb, { backgroundColor: palette.tealTint }]}><Icon name="route" size={24} color={palette.tealStrong} strokeWidth={1.8} /></View>
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={[styles.name, { color: colors.text }]}>{t('savedRoute')} · {stops.length}</Text>
                <Muted>{stops.map((a) => pick(a.short, lang)).join(' · ')}</Muted>
              </View>
              <RemoveBtn id={id} />
            </Card>
          </Pressable>
        );
      })}
      <RatesCredit />
    </Screen>
  );
}

const styles = StyleSheet.create({
  back: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', marginLeft: -10 },
  tabs: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tab: { height: 38, paddingHorizontal: 14, borderRadius: 19, borderWidth: 1, justifyContent: 'center' },
  tabText: { fontSize: 13.5, fontWeight: '600' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12 },
  thumb: { width: 56, height: 56, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  name: { fontSize: 15, fontWeight: '700' },
  remove: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
});
