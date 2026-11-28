import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { router, type Href } from 'expo-router';
import { CountryPicker } from '../../components/CountryPicker';
import { Icon, type IconName } from '../../components/Icon';
import { Card, H2, Muted, PrimaryButton, Screen } from '../../components/ui';
import { useT, type StringKey } from '../../i18n';
import { useAppStore } from '../../state/useAppStore';
import { colors, palette, shadow } from '../../theme';

const mark = require('../../../assets/zeroshock-mark.png');

const features: { icon: IconName; title: StringKey; desc: StringKey; href: Href }[] = [
  { icon: 'globe', title: 'f1t', desc: 'f1d', href: '/culture' },
  { icon: 'food', title: 'f2t', desc: 'f2d', href: '/explore' },
  { icon: 'calendar', title: 'f3t', desc: 'f3d', href: '/explore?tab=events' },
  { icon: 'chat', title: 'f4t', desc: 'f4d', href: '/guide' },
  { icon: 'route', title: 'f5t', desc: 'f5d', href: '/route' },
  { icon: 'plane', title: 'f6t', desc: 'f6d', href: '/profile' },
];

export default function Home() {
  const { t } = useT();
  const home = useAppStore((s) => s.homeIso2);
  const dest = useAppStore((s) => s.destIso2);
  const setPair = useAppStore((s) => s.setCountryPair);
  const swap = useAppStore((s) => s.swapCountries);

  return (
    <Screen>
      <View style={styles.header}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Image source={mark} style={{ width: 72, height: 37 }} contentFit="contain" accessibilityLabel="ZeroShock" />
          <View>
            <Text style={styles.brand}>ZeroShock</Text>
            <Text style={styles.tagline}>{t('tagline')}</Text>
          </View>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel={t('tabProfile')} onPress={() => router.navigate('/profile')} style={styles.avatar}>
          <Icon name="user" size={20} />
        </Pressable>
      </View>

      <Text style={styles.intro}>
        {t('homeIntroA')}<Text style={{ fontWeight: '700' }}>{t('homeIntroB')}</Text>{t('homeIntroC')}
      </Text>

      <Card style={{ ...shadow.card, shadowOpacity: 0.1, shadowRadius: 14 }}>
        <H2>{t('planTrip')}</H2>
        <CountryPicker label={t('fromQ')} value={home} exclude={dest} onChange={(c) => setPair(c, dest)} dark />
        <View style={styles.swapRow}>
          <View style={styles.line} />
          <Pressable accessibilityRole="button" accessibilityLabel={t('swap')} onPress={swap} style={styles.swapBtn}>
            <Icon name="swap" size={18} color={palette.tealStrong} strokeWidth={2.2} />
          </Pressable>
          <View style={styles.line} />
        </View>
        <CountryPicker label={t('toQ')} value={dest} exclude={home} onChange={(c) => setPair(home, c)} />
        <PrimaryButton label={t('compareStart')} icon="arrowRight" onPress={() => router.navigate('/culture')} />
        <Muted style={{ textAlign: 'center' }}>{t('savedEverywhere')}</Muted>
      </Card>

      <Text style={styles.sectionTitle}>{t('whatWeDo')}</Text>
      <View style={styles.grid}>
        {features.map((f) => (
          <Pressable key={f.title} accessibilityRole="link" onPress={() => router.navigate(f.href)} style={styles.feature}>
            <View style={styles.featureIcon}><Icon name={f.icon} size={20} color={palette.oceanTeal} strokeWidth={2} /></View>
            <Text style={styles.featureTitle}>{t(f.title)}</Text>
            <Text style={styles.featureDesc}>{t(f.desc)}</Text>
          </Pressable>
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  brand: { fontSize: 26, fontWeight: '800', color: colors.text, letterSpacing: -0.5 },
  tagline: { fontSize: 13, fontWeight: '600', color: palette.tealStrong },
  avatar: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: colors.border, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  intro: { fontSize: 14.5, lineHeight: 22, color: colors.text },
  swapRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  line: { flex: 1, height: 1, backgroundColor: colors.border },
  swapBtn: { width: 40, height: 40, borderRadius: 20, borderWidth: 1, borderColor: palette.tealTintBorder, backgroundColor: palette.tealTint, alignItems: 'center', justifyContent: 'center' },
  sectionTitle: { fontSize: 19, fontWeight: '800', color: colors.text, marginTop: 4 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  feature: { flexBasis: '47%', flexGrow: 1, backgroundColor: '#fff', borderWidth: 1, borderColor: colors.border, borderRadius: 14, padding: 12, gap: 8, ...shadow.card },
  featureIcon: { width: 36, height: 36, borderRadius: 10, backgroundColor: palette.tealTint, alignItems: 'center', justifyContent: 'center' },
  featureTitle: { fontSize: 14, fontWeight: '700', color: colors.text },
  featureDesc: { fontSize: 12.5, lineHeight: 17, color: colors.textMuted },
});
