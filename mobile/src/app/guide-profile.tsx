import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../components/AppText';
import { Icon } from '../components/Icon';
import { Badge, Card, EmptyState, H2, Muted, PricePill, RatesCredit, Screen, VerifiedIcon } from '../components/ui';
import { pick, useT } from '../i18n';
import { useLocalGuide } from '../lib/catalog';
import { useTheme } from '../theme';

const GUIDE_AVATAR = require('../../assets/guide-avatar.png');

export default function GuideProfileScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { t, tf, lang } = useT();
  const { colors, palette, isDark } = useTheme();
  const guide = useLocalGuide(id);
  // Opened by direct link or after a web refresh there is no history to go back to.
  const goBack = () => (router.canGoBack() ? router.back() : router.navigate('/guide'));

  if (!guide) {
    return (
      <Screen>
        <View style={styles.topBar}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('back')}
            onPress={goBack}
            style={({ pressed }) => [styles.backBtn, { backgroundColor: colors.surfaceSubtle }, pressed && { opacity: 0.7 }]}
          >
            <Icon name="chevronLeft" size={20} color={colors.text} />
          </Pressable>
          <H2>{t('liveGuidesTab')}</H2>
        </View>
        <EmptyState
          icon="user"
          message={t('noResults')}
          actionLabel={t('back')}
          onAction={goBack}
        />
      </Screen>
    );
  }

  return (
    <Screen>
      <View style={styles.topBar}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('back')}
          onPress={goBack}
          style={({ pressed }) => [styles.backBtn, { backgroundColor: colors.surfaceSubtle }, pressed && { opacity: 0.7 }]}
        >
          <Icon name="chevronLeft" size={20} color={colors.text} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <H2>{guide.name}</H2>
          <Muted>{pick(guide.cityName, lang)}</Muted>
        </View>
        {guide.online && (
          <View style={[styles.onlinePill, { backgroundColor: isDark ? palette.tealTint : '#E9FCEB' }]}>
            <View style={[styles.onlineDot, { backgroundColor: '#16A34A' }]} />
            <Text style={[styles.onlineText, { color: isDark ? palette.lime : '#15803D' }]}>{t('onlineNow')}</Text>
          </View>
        )}
      </View>

      <Card style={{ gap: 14 }}>
        <View style={styles.heroRow}>
          <Image
            source={guide.avatarUrl ? { uri: guide.avatarUrl } : GUIDE_AVATAR}
            style={[styles.avatar, { backgroundColor: colors.surfaceSubtle }]}
            contentFit="cover"
          />
          <View style={{ flex: 1, gap: 6 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
              <Text style={[styles.name, { color: colors.text }]}>{guide.name}</Text>
              {guide.verified && <VerifiedIcon label={t('verifiedGuide')} />}
            </View>
            <View style={styles.badgeRow}>
              <Badge
                label={tf('experienceYears', { n: guide.experienceYears })}
                bg={colors.surfaceSubtle}
                fg={colors.text}
              />
            </View>
            <Text style={[styles.role, { color: colors.textMuted }]}>{pick(guide.role, lang)}</Text>
            <View style={styles.metaRow}>
              <Text style={[styles.rating, { color: colors.text }]}>★ {guide.rating.toFixed(1)}</Text>
              <Muted>({guide.reviewsCount})</Muted>
              <Muted>· {pick(guide.responseTime, lang)}</Muted>
            </View>
          </View>
        </View>

        <View style={[styles.priceRow, { borderTopColor: colors.borderSubtle }]}>
          <View style={styles.priceInner}>
            <PricePill price={guide.price} />
            <Muted>{t('perHour')}</Muted>
          </View>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push(`/guide-chat?id=${encodeURIComponent(guide.id)}`)}
            style={({ pressed }) => [
              styles.msgBtn,
              { backgroundColor: palette.accentFill },
              pressed && { opacity: 0.86 },
            ]}
          >
            <Icon name="chat" size={16} color={palette.onAccent} strokeWidth={2} />
            <Text style={[styles.msgBtnText, { color: palette.onAccent }]}>{t('messageGuide')}</Text>
          </Pressable>
        </View>
      </Card>

      <Card style={{ gap: 10 }}>
        <Text style={[styles.secTitle, { color: colors.text }]}>{t('aboutGuide')}</Text>
        <Text style={[styles.bio, { color: colors.text }]}>{pick(guide.bio, lang)}</Text>
      </Card>

      <Card style={{ gap: 12 }}>
        <View style={{ gap: 8 }}>
          <Text style={[styles.secTitle, { color: colors.text }]}>{t('languagesLabel')}</Text>
          <View style={styles.pillGroup}>
            {guide.languages.map((l) => (
              <View key={l} style={[styles.tagPill, { backgroundColor: colors.surfaceSubtle, borderColor: colors.border }]}>
                <Text style={[styles.tagText, { color: colors.text }]}>{l}</Text>
              </View>
            ))}
          </View>
        </View>

        <View style={{ gap: 8 }}>
          <Text style={[styles.secTitle, { color: colors.text }]}>{t('specialtiesLabel')}</Text>
          <View style={styles.pillGroup}>
            {guide.specialties.map((sp) => (
              <Badge key={sp} label={sp.toUpperCase()} bg={palette.tealTint} fg={palette.tealStrong} />
            ))}
          </View>
        </View>
      </Card>

      <Card style={{ gap: 10 }}>
        <Text style={[styles.secTitle, { color: colors.text }]}>{t('highlightsLabel')}</Text>
        {guide.highlights[lang].map((line, i) => (
          <View key={i} style={styles.highlightRow}>
            <View style={[styles.checkWrap, { backgroundColor: palette.accentFill }]}>
              <Icon name="check" size={12} color={palette.onAccent} strokeWidth={2.6} />
            </View>
            <Text style={[styles.highlightText, { color: colors.text }]}>{line}</Text>
          </View>
        ))}
      </Card>

      <Pressable
        accessibilityRole="button"
        onPress={() => router.push(`/guide-chat?id=${encodeURIComponent(guide.id)}`)}
        style={({ pressed }) => [
          styles.primaryCta,
          { backgroundColor: colors.text },
          pressed && { opacity: 0.88 },
        ]}
      >
        <Icon name="chat" size={18} color={palette.lime} strokeWidth={2} />
        <Text style={[styles.primaryCtaText, { color: isDark ? '#17161B' : '#FFFFFF' }]}>{t('messageGuide')}</Text>
      </Pressable>

      <RatesCredit />
    </Screen>
  );
}

const styles = StyleSheet.create({
  topBar: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  backBtn: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  onlinePill: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999 },
  onlineDot: { width: 7, height: 7, borderRadius: 4 },
  onlineText: { fontSize: 12, fontWeight: '700' },
  heroRow: { flexDirection: 'row', gap: 14, alignItems: 'flex-start' },
  avatar: { width: 78, height: 78, borderRadius: 24 },
  badgeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  name: { fontSize: 19, fontWeight: '800', letterSpacing: -0.3 },
  role: { fontSize: 13.5, fontWeight: '500' },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 5, flexWrap: 'wrap' },
  rating: { fontSize: 13.5, fontWeight: '700' },
  priceRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth },
  priceInner: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  msgBtn: { flexDirection: 'row', alignItems: 'center', gap: 7, paddingHorizontal: 16, height: 40, borderRadius: 20 },
  msgBtnText: { fontSize: 13.5, fontWeight: '700' },
  secTitle: { fontSize: 15, fontWeight: '700' },
  bio: { fontSize: 14, lineHeight: 21 },
  pillGroup: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tagPill: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, borderWidth: StyleSheet.hairlineWidth },
  tagText: { fontSize: 12.5, fontWeight: '600' },
  highlightRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  checkWrap: { width: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginTop: 2 },
  highlightText: { flex: 1, fontSize: 14, lineHeight: 20 },
  primaryCta: { height: 50, borderRadius: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  primaryCtaText: { fontSize: 15, fontWeight: '700' },
});
