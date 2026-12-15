import { useRef, useState, type ComponentRef } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Text } from '../../components/AppText';
import { router, type Href } from 'expo-router';
import { CountryPicker } from '../../components/CountryPicker';
import { HeroIntro } from '../../components/HeroIntro';
import { Icon, type IconName } from '../../components/Icon';
import { NotificationsModal, useAppNotifications } from '../../components/NotificationsModal';
import { BrandLogo, Card, H2, Muted, PrimaryButton, Screen } from '../../components/ui';
import { useT, type StringKey } from '../../i18n';
import { useWide } from '../../lib/layout';
import { useAppStore } from '../../state/useAppStore';
import { useTheme } from '../../theme';

const mark = require('../../../assets/zeroshock-mark.png');

const features: { icon: IconName; title: StringKey; desc: StringKey; href: Href }[] = [
  { icon: 'globe', title: 'f1t', desc: 'f1d', href: '/explore?view=culture' },
  { icon: 'food', title: 'f2t', desc: 'f2d', href: '/explore?view=explore' },
  { icon: 'calendar', title: 'f3t', desc: 'f3d', href: '/explore?tab=events' },
  { icon: 'chat', title: 'f4t', desc: 'f4d', href: '/guide' },
  { icon: 'route', title: 'f5t', desc: 'f5d', href: '/route' },
  { icon: 'plane', title: 'f6t', desc: 'f6d', href: '/profile' },
];

export default function Home() {
  const { t } = useT();
  const { colors, palette, shadow, isDark } = useTheme();
  const home = useAppStore((s) => s.homeIso2);
  const dest = useAppStore((s) => s.destIso2);
  const setPair = useAppStore((s) => s.setCountryPair);
  const swap = useAppStore((s) => s.swapCountries);
  const savedCount = useAppStore((s) => s.saved.restaurants.length + s.saved.events.length + s.saved.routes.length);
  const { unreadCount } = useAppNotifications();
  const [notifOpen, setNotifOpen] = useState(false);
  const scrollRef = useRef<ComponentRef<typeof ScrollView> | null>(null);
  const planY = useRef(0);
  const [heroFeature, leftTile, rightTile, ...listFeatures] = features;
  // Desktop: intro beside the planner, the feature tiles in one row and the list as columns.
  const wide = useWide();

  const scrollToPlan = () => {
    scrollRef.current?.scrollTo({ y: Math.max(0, planY.current - 12), animated: true });
  };

  return (
    <Screen scrollRef={scrollRef} width="wide">
      <View style={styles.header}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <BrandLogo source={mark} width={50} height={52} />
          <View>
            <Text style={[styles.brand, { color: colors.text }]}>ZeroShock</Text>
            <Text style={[styles.tagline, { color: colors.textMuted }]}>{t('tagline')}</Text>
          </View>
        </View>
        <View style={styles.headerRight}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('notifications')}
            onPress={() => setNotifOpen(true)}
            style={({ pressed }) => [
              styles.notifBtn,
              shadow.card,
              { backgroundColor: colors.surface, borderWidth: isDark ? 1 : 0, borderColor: colors.borderSubtle },
              pressed && { opacity: 0.78 },
            ]}
          >
            <Icon name="bell" size={18} color={colors.text} strokeWidth={1.7} />
            {unreadCount > 0 && (
              <View style={[styles.notifDot, { backgroundColor: isDark ? palette.lime : palette.royalBlue }]} />
            )}
          </Pressable>
          <Pressable
            accessibilityRole="link"
            accessibilityLabel={t('savedItems')}
            onPress={() => router.navigate('/saved')}
            style={({ pressed }) => [
              styles.savedPill,
              shadow.card,
              { backgroundColor: colors.surface, borderWidth: isDark ? 1 : 0, borderColor: colors.borderSubtle },
              pressed && { opacity: 0.78 },
            ]}
          >
            <Icon name="bookmark" size={16} color={colors.text} strokeWidth={1.7} />
            <View style={[styles.savedCountBadge, { backgroundColor: palette.lime }]}>
              <Text style={styles.savedPillNum}>{savedCount}</Text>
            </View>
          </Pressable>
        </View>
      </View>

      <View style={wide ? styles.wideRow : styles.stack}>
      <View style={wide && styles.heroCol}>
        <HeroIntro onStart={scrollToPlan} />
      </View>

      <View style={wide && styles.col} onLayout={(e) => { planY.current = e.nativeEvent.layout.y; }}>
        <Card style={wide && styles.col}>
          <H2>{t('planTrip')}</H2>
          <CountryPicker label={t('fromQ')} value={home} exclude={dest} onChange={(c) => setPair(c, dest)} dark />
          <View style={styles.swapRow}>
            <View style={[styles.line, { backgroundColor: colors.borderSubtle }]} />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('swap')}
              onPress={swap}
              style={({ pressed }) => [
                styles.swapBtn,
                { backgroundColor: colors.surfaceSubtle },
                pressed && { opacity: 0.78 },
              ]}
            >
              <Icon name="swap" size={17} color={colors.text} strokeWidth={1.7} />
            </Pressable>
            <View style={[styles.line, { backgroundColor: colors.borderSubtle }]} />
          </View>
          <CountryPicker label={t('toQ')} value={dest} exclude={home} onChange={(c) => setPair(home, c)} />
          <PrimaryButton label={t('compareStart')} icon="arrowRight" onPress={() => router.navigate('/explore?view=culture')} />
          <Muted style={{ textAlign: 'center', fontSize: 12.5 }}>{t('savedEverywhere')}</Muted>
        </Card>
      </View>
      </View>

      <Text style={[styles.sectionTitle, { color: colors.text }]}>{t('whatWeDo')}</Text>

      <View style={wide ? styles.wideRow : styles.stack}>
      <Pressable
        accessibilityRole="link"
        onPress={() => router.navigate(heroFeature.href)}
        style={({ pressed }) => [
          styles.bentoHero,
          wide && styles.col,
          shadow.card,
          { backgroundColor: palette.royalBlue },
          pressed && { opacity: 0.9 },
        ]}
      >
        <View style={styles.bentoOrbLarge} pointerEvents="none" />
        <View style={styles.bentoOrbSmall} pointerEvents="none" />
        <View style={styles.bentoTop}>
          <Text style={styles.bentoHeroKicker}>{home} → {dest}</Text>
          <View style={[styles.bentoCorner, { backgroundColor: palette.lime }]}>
            <Icon name="external" size={14} color="#17161B" strokeWidth={2} />
          </View>
        </View>
        <Text style={styles.bentoHeroTitle}>{t(heroFeature.title)}</Text>
        <Text style={styles.bentoHeroDesc}>{t(heroFeature.desc)}</Text>
      </Pressable>

      <View style={[styles.bentoRow, wide && styles.col]}>
        <Pressable
          accessibilityRole="link"
          onPress={() => router.navigate(leftTile.href)}
          style={({ pressed }) => [
            styles.bentoTile,
            shadow.card,
            { backgroundColor: palette.lavender, borderWidth: isDark ? 1 : 0, borderColor: palette.tealTintBorder },
            pressed && { opacity: 0.88 },
          ]}
        >
          <View style={[styles.tileOrb, { backgroundColor: isDark ? 'rgba(218,217,251,0.08)' : 'rgba(255,255,255,0.45)' }]} pointerEvents="none" />
          <View style={styles.bentoTop}>
            <Icon name={leftTile.icon} size={20} color={palette.lavenderInk} strokeWidth={1.7} />
            <View style={[styles.bentoCornerSm, { backgroundColor: palette.lime }]}>
              <Icon name="external" size={12} color="#17161B" strokeWidth={2} />
            </View>
          </View>
          <Text style={[styles.bentoTileTitle, { color: palette.lavenderInk }]}>{t(leftTile.title)}</Text>
          <Text style={[styles.bentoTileDesc, { color: palette.lavenderInk, opacity: 0.74 }]}>{t(leftTile.desc)}</Text>
        </Pressable>

        <Pressable
          accessibilityRole="link"
          onPress={() => router.navigate(rightTile.href)}
          style={({ pressed }) => [
            styles.bentoTile,
            shadow.card,
            { backgroundColor: colors.surface, borderWidth: isDark ? 1 : 0, borderColor: colors.borderSubtle },
            pressed && { opacity: 0.88 },
          ]}
        >
          <View style={[styles.tileOrb, { backgroundColor: isDark ? 'rgba(55,96,249,0.12)' : 'rgba(218,217,251,0.35)' }]} pointerEvents="none" />
          <View style={styles.bentoTop}>
            <Icon name={rightTile.icon} size={20} color={colors.text} strokeWidth={1.7} />
            <View style={[styles.bentoCornerSm, { backgroundColor: palette.lime }]}>
              <Icon name="external" size={12} color="#17161B" strokeWidth={2} />
            </View>
          </View>
          <Text style={[styles.bentoTileTitle, { color: colors.text }]}>{t(rightTile.title)}</Text>
          <Text style={[styles.bentoTileDesc, { color: colors.textMuted }]}>{t(rightTile.desc)}</Text>
        </Pressable>
      </View>

      </View>

      <Card style={[styles.featureCard, wide && styles.featureCardWide]}>
        {listFeatures.map((f, i) => (
          <Pressable
            key={f.title}
            accessibilityRole="link"
            onPress={() => router.navigate(f.href)}
            style={({ pressed }) => [
              styles.featureRow,
              wide && styles.col,
              i > 0 && (wide
                ? { borderLeftWidth: StyleSheet.hairlineWidth, borderLeftColor: colors.borderSubtle }
                : { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.borderSubtle }),
              pressed && { opacity: 0.74 },
            ]}
          >
            <Icon name={f.icon} size={20} color={colors.text} strokeWidth={1.65} />
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={[styles.featureTitle, { color: colors.text }]}>{t(f.title)}</Text>
              <Text style={[styles.featureDesc, { color: colors.textMuted }]}>{t(f.desc)}</Text>
            </View>
            <View style={[styles.listPill, { backgroundColor: colors.surfaceSubtle }]}>
              <View style={{ transform: [{ rotate: '180deg' }] }}>
                <Icon name="chevronLeft" size={14} color={colors.textMuted} strokeWidth={1.8} />
              </View>
            </View>
          </Pressable>
        ))}
      </Card>
      <NotificationsModal visible={notifOpen} onClose={() => setNotifOpen(false)} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  notifBtn: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', position: 'relative' },
  notifDot: { position: 'absolute', top: 9, right: 10, width: 8, height: 8, borderRadius: 4 },
  savedPill: { height: 42, paddingLeft: 13, paddingRight: 8, borderRadius: 21, flexDirection: 'row', alignItems: 'center', gap: 8 },
  savedCountBadge: { minWidth: 26, height: 26, borderRadius: 13, paddingHorizontal: 6, alignItems: 'center', justifyContent: 'center' },
  savedPillNum: { fontSize: 12.5, fontWeight: '700', color: '#17161B' },
  brand: { fontSize: 19, fontWeight: '700', letterSpacing: -0.4 },
  tagline: { fontSize: 11.5, fontWeight: '500' },
  swapRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  line: { flex: 1, height: StyleSheet.hairlineWidth },
  swapBtn: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  sectionTitle: { fontSize: 18, fontWeight: '700', marginTop: 4, letterSpacing: -0.3 },
  bentoHero: { borderRadius: 22, padding: 18, gap: 6, overflow: 'hidden', position: 'relative' },
  bentoOrbLarge: { position: 'absolute', right: -28, bottom: -44, width: 156, height: 156, borderRadius: 78, backgroundColor: 'rgba(255,255,255,0.12)' },
  bentoOrbSmall: { position: 'absolute', right: 64, top: -36, width: 92, height: 92, borderRadius: 46, backgroundColor: 'rgba(255,255,255,0.08)' },
  bentoTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  bentoHeroKicker: { color: '#DAD9FB', fontSize: 12.5, fontWeight: '600', letterSpacing: 0.4 },
  bentoCorner: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  bentoCornerSm: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  bentoHeroTitle: { color: '#FFFFFF', fontSize: 20, fontWeight: '700', letterSpacing: -0.3, marginTop: 4 },
  bentoHeroDesc: { color: 'rgba(255,255,255,0.84)', fontSize: 13, lineHeight: 19 },
  bentoRow: { flexDirection: 'row', gap: 10 },
  bentoTile: { flex: 1, borderRadius: 22, padding: 16, gap: 8, minHeight: 130, overflow: 'hidden', position: 'relative' },
  tileOrb: { position: 'absolute', right: -22, bottom: -26, width: 96, height: 96, borderRadius: 48 },
  bentoTileTitle: { fontSize: 15, fontWeight: '700', letterSpacing: -0.2, marginTop: 2 },
  bentoTileDesc: { fontSize: 12, lineHeight: 17 },
  featureCard: { padding: 0, gap: 0, overflow: 'hidden' },
  featureRow: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 16, paddingVertical: 14 },
  featureTitle: { fontSize: 14.5, fontWeight: '600' },
  featureDesc: { fontSize: 12.5, lineHeight: 18 },
  stack: { gap: 16 },
  wideRow: { flexDirection: 'row', gap: 16, alignItems: 'stretch' },
  heroCol: { flex: 1.15 },
  col: { flex: 1 },
  featureCardWide: { flexDirection: 'row' },
  listPill: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
});
