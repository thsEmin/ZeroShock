import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../../components/AppText';
import { router, type Href } from 'expo-router';
import { CountryPicker } from '../../components/CountryPicker';
import { Icon, type IconName } from '../../components/Icon';
import { BrandLogo, Card, H2, Muted, PrimaryButton, Screen } from '../../components/ui';
import { useT, type StringKey } from '../../i18n';
import { useAppStore } from '../../state/useAppStore';
import { useTheme } from '../../theme';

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
  const { colors, palette, shadow } = useTheme();
  const home = useAppStore((s) => s.homeIso2);
  const dest = useAppStore((s) => s.destIso2);
  const setPair = useAppStore((s) => s.setCountryPair);
  const swap = useAppStore((s) => s.swapCountries);

  return (
    <Screen>
      <View style={styles.header}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <BrandLogo source={mark} width={40} height={42} rounded={12} padding={4} />
          <View>
            <Text style={[styles.brand, { color: colors.text }]}>ZeroShock</Text>
            <Text style={[styles.tagline, { color: palette.tealStrong }]}>{t('tagline')}</Text>
          </View>
        </View>
      </View>

      <Text style={[styles.intro, { color: colors.text }]}>
        {t('homeIntroA')}<Text style={{ fontWeight: '700' }}>{t('homeIntroB')}</Text>{t('homeIntroC')}
      </Text>

      <Card style={{ ...shadow.card, shadowOpacity: 0.1, shadowRadius: 14 }}>
        <H2>{t('planTrip')}</H2>
        <CountryPicker label={t('fromQ')} value={home} exclude={dest} onChange={(c) => setPair(c, dest)} dark />
        <View style={styles.swapRow}>
          <View style={[styles.line, { backgroundColor: colors.border }]} />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('swap')}
            onPress={swap}
            style={[styles.swapBtn, { borderColor: palette.tealTintBorder, backgroundColor: palette.tealTint }]}
          >
            <Icon name="swap" size={18} color={palette.tealStrong} strokeWidth={2.2} />
          </Pressable>
          <View style={[styles.line, { backgroundColor: colors.border }]} />
        </View>
        <CountryPicker label={t('toQ')} value={dest} exclude={home} onChange={(c) => setPair(home, c)} />
        <PrimaryButton label={t('compareStart')} icon="arrowRight" onPress={() => router.navigate('/culture')} />
        <Muted style={{ textAlign: 'center' }}>{t('savedEverywhere')}</Muted>
      </Card>

      <Text style={[styles.sectionTitle, { color: colors.text }]}>{t('whatWeDo')}</Text>
      <View style={styles.grid}>
        {features.map((f) => (
          <Pressable
            key={f.title}
            accessibilityRole="link"
            onPress={() => router.navigate(f.href)}
            style={[styles.feature, shadow.card, { backgroundColor: colors.surface, borderColor: colors.border }]}
          >
            <View style={[styles.featureIcon, { backgroundColor: palette.tealTint }]}>
              <Icon name={f.icon} size={20} color={palette.tealStrong} strokeWidth={2} />
            </View>
            <Text style={[styles.featureTitle, { color: colors.text }]}>{t(f.title)}</Text>
            <Text style={[styles.featureDesc, { color: colors.textMuted }]}>{t(f.desc)}</Text>
          </Pressable>
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  brand: { fontSize: 26, fontWeight: '800', letterSpacing: -0.5 },
  tagline: { fontSize: 13, fontWeight: '600' },
  intro: { fontSize: 14.5, lineHeight: 22 },
  swapRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  line: { flex: 1, height: 1 },
  swapBtn: { width: 40, height: 40, borderRadius: 20, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  sectionTitle: { fontSize: 19, fontWeight: '800', marginTop: 4 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  feature: { flexBasis: '47%', flexGrow: 1, borderWidth: 1, borderRadius: 14, padding: 12, gap: 8 },
  featureIcon: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  featureTitle: { fontSize: 14, fontWeight: '700' },
  featureDesc: { fontSize: 12.5, lineHeight: 17 },
});
