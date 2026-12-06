import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../components/AppText';
import { router, useLocalSearchParams } from 'expo-router';
import { Image } from 'expo-image';
import { Icon } from '../components/Icon';
import { Card, EmptyState, H1, Muted, PricePill, RatesCredit, Screen } from '../components/ui';
import { useOpenSite } from '../lib/useOpenSite';
import { useSavedCatalog } from '../lib/catalog';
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
  const { resolveRestaurant, resolveEvent, resolveAttraction } = useSavedCatalog(saved, lang);
  const ids = saved[kind];

  const RemoveBtn = ({ id }: { id: string }) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('remove')}
      onPress={(e) => {
        e?.stopPropagation?.();
        toggleSaved(kind, id);
      }}
      style={({ pressed }) => [
        styles.remove,
        { backgroundColor: colors.surfaceSubtle },
        pressed && { opacity: 0.72 },
      ]}
    >
      <Icon name="close" size={16} color={colors.textMuted} strokeWidth={2.4} />
    </Pressable>
  );

  return (
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('back')}
          onPress={() => (router.canGoBack() ? router.back() : router.navigate('/profile'))}
          style={({ pressed }) => [styles.back, pressed && { opacity: 0.7 }]}
        >
          <Icon name="chevronLeft" size={22} color={colors.text} />
        </Pressable>
        <Muted>{t('savedItems')}</Muted>
      </View>
      <H1>{t(titles[kind])}</H1>

      <View style={styles.tabs}>
        {(Object.keys(titles) as Kind[]).map((k) => {
          const on = k === kind;
          return (
            <Pressable
              key={k}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
              onPress={() => router.setParams({ kind: k })}
              style={({ pressed }) => [
                styles.tab,
                { backgroundColor: colors.surfaceSubtle },
                on && { backgroundColor: k === 'events' ? palette.lime : palette.royalBlue },
                pressed && { opacity: 0.8 },
              ]}
            >
              <Text style={[styles.tabText, { color: colors.textMuted }, on && { color: k === 'events' ? '#17161B' : '#FFFFFF', fontWeight: '700' }]}>
                {t(titles[k])} · {saved[k].length}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {ids.length === 0 && (
        <EmptyState
          icon={kind === 'restaurants' ? 'food' : kind === 'events' ? 'calendar' : 'route'}
          message={t('savedEmpty')}
          actionLabel={t(kind === 'routes' ? 'tabRoute' : 'exploreTitle')}
          onAction={() => router.navigate(kind === 'routes' ? '/route' : kind === 'events' ? '/explore?tab=events' : '/explore?view=explore')}
        />
      )}

      {kind === 'restaurants' && ids.map((id) => {
        const r = resolveRestaurant(id);
        if (!r) return null;
        return (
          <Pressable
            key={id}
            accessibilityRole="link"
            accessibilityLabel={r.name}
            onPress={() => openSite(r.name, r.website)}
            style={({ pressed }) => [pressed && { opacity: 0.85 }]}
          >
            <Card style={styles.row}>
              {r.photo !== undefined
                ? <Image source={r.photo} placeholder={r.fallbackPhoto} placeholderContentFit="cover" transition={180} style={[styles.thumb, { backgroundColor: colors.surfaceSubtle }]} contentFit="cover" accessibilityLabel={r.name} />
                : <View style={[styles.thumb, { backgroundColor: colors.surfaceSubtle }]}><Icon name="food" size={24} color={colors.textMuted} strokeWidth={1.6} /></View>}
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
        const e = resolveEvent(id);
        if (!e) return null;
        return (
          <Pressable
            key={id}
            accessibilityRole="link"
            accessibilityLabel={pick(e.title, lang)}
            onPress={() => openSite(pick(e.title, lang), e.website ?? e.ticketUrl)}
            style={({ pressed }) => [pressed && { opacity: 0.85 }]}
          >
            <Card style={styles.row}>
              {e.photo !== undefined && <Image source={e.photo} placeholder={e.fallbackPhoto} placeholderContentFit="cover" transition={180} style={[styles.thumb, { backgroundColor: colors.surfaceSubtle }]} contentFit="cover" accessibilityLabel={pick(e.title, lang)} />}
              <View style={{ flex: 1, gap: 6 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                  <Icon name="calendar" size={13} color={colors.textMuted} strokeWidth={1.65} />
                  <Text style={{ fontSize: 12, fontWeight: '600', color: colors.textMuted }}>{pick(e.date, lang)}</Text>
                </View>
                <Text style={[styles.name, { color: colors.text }]}>{pick(e.title, lang)}</Text>
                {e.price && <PricePill price={e.price} />}
              </View>
              <RemoveBtn id={id} />
            </Card>
          </Pressable>
        );
      })}

      {kind === 'routes' && ids.map((id) => {
        const stops = id.split('+').map((sid) => resolveAttraction(sid)).filter((a): a is NonNullable<typeof a> => !!a);
        return (
          <Pressable
            key={id}
            accessibilityRole="link"
            onPress={() => router.navigate({ pathname: '/route-result', params: { ids: stops.map((a) => a.id).join(',') } })}
            style={({ pressed }) => [pressed && { opacity: 0.85 }]}
          >
            <Card style={styles.row}>
              <View style={[styles.thumb, { backgroundColor: colors.surfaceSubtle }]}><Icon name="route" size={24} color={colors.textMuted} strokeWidth={1.7} /></View>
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
  tab: { height: 38, paddingHorizontal: 14, borderRadius: 19, justifyContent: 'center' },
  tabText: { fontSize: 13.5, fontWeight: '600' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  thumb: { width: 56, height: 56, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  name: { fontSize: 15, fontWeight: '700' },
  remove: { width: 38, height: 38, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
});
