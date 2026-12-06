import { Pressable, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Text } from './AppText';
import { Icon } from './Icon';
import { Card, PricePill, VerifiedIcon } from './ui';
import type { CatalogLocalGuide } from '../lib/catalog';
import { pick, useT } from '../i18n';
import { useTheme } from '../theme';

const face = require('../../assets/guide-avatar.png');

/** Card linking an AI answer (or directory row) to a real local human guide. */
export function LocalGuideCard({
  guide,
  compact = false,
  onNavigate,
}: {
  guide: CatalogLocalGuide;
  compact?: boolean;
  /** Called before opening the profile or chat, e.g. to close a panel. */
  onNavigate?: () => void;
}) {
  const { t, tf, lang } = useT();
  const { colors, palette, isDark } = useTheme();
  return (
    <Card
      style={[
        styles.guideCard,
        compact && { marginTop: 10, padding: 12, borderWidth: 1, borderColor: isDark ? palette.tealTintBorder : palette.lavender },
      ]}
    >
      {compact && (
        <View style={{ gap: 2 }}>
          <Text style={[styles.guideBannerTitle, { color: palette.tealStrong }]}>{t('askLiveGuide')}</Text>
          <Text style={[styles.guideBannerHint, { color: colors.textMuted }]}>{t('askLiveGuideHint')}</Text>
        </View>
      )}
      <View style={styles.guideTop}>
        <View style={{ position: 'relative' }}>
          <Image
            source={guide.avatarUrl ? { uri: guide.avatarUrl } : face}
            style={[styles.guideAvatar, { backgroundColor: colors.surfaceSubtle }]}
            contentFit="cover"
          />
          {guide.online && <View style={[styles.onlineDot, { backgroundColor: '#16A34A', borderColor: colors.surface }]} />}
        </View>
        <View style={{ flex: 1, gap: 3 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            <Text style={[styles.guideName, { color: colors.text }]}>{guide.name}</Text>
            {guide.verified && <VerifiedIcon label={t('verifiedGuide')} />}
          </View>
          <Text style={[styles.guideMeta, { color: colors.textMuted }]}>
            {pick(guide.role, lang)} · {pick(guide.cityName, lang)}
          </Text>
          <Text style={[styles.guideMeta, { color: colors.text }]}>
            ★ {guide.rating.toFixed(1)} ({guide.reviewsCount}) · {tf('experienceYears', { n: guide.experienceYears })}
          </Text>
        </View>
      </View>

      {!compact && (
        <>
          <Text style={[styles.guideBio, { color: colors.text }]} numberOfLines={3}>{pick(guide.bio, lang)}</Text>
          <View style={styles.langRow}>
            {guide.languages.map((l) => (
              <View key={l} style={[styles.langTag, { backgroundColor: colors.surfaceSubtle, borderColor: colors.border }]}>
                <Text style={[styles.langTagText, { color: colors.text }]}>{l}</Text>
              </View>
            ))}
          </View>
          <View style={styles.priceMeta}>
            <PricePill price={guide.price} />
            <Text style={[styles.guideMeta, { color: colors.textMuted }]}>{t('perHour')} · {pick(guide.responseTime, lang)}</Text>
          </View>
        </>
      )}

      <View style={styles.guideActions}>
        <Pressable
          accessibilityRole="button"
          onPress={() => { onNavigate?.(); router.push(`/guide-profile?id=${encodeURIComponent(guide.id)}`); }}
          style={({ pressed }) => [
            styles.guideSecondaryBtn,
            { backgroundColor: colors.surfaceSubtle, borderColor: colors.border },
            pressed && { opacity: 0.78 },
          ]}
        >
          <Text style={[styles.guideSecondaryText, { color: colors.text }]}>{t('viewProfile')}</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={() => { onNavigate?.(); router.push(`/guide-chat?id=${encodeURIComponent(guide.id)}`); }}
          style={({ pressed }) => [
            styles.guidePrimaryBtn,
            { backgroundColor: palette.accentFill },
            pressed && { opacity: 0.85 },
          ]}
        >
          <Icon name="chat" size={14} color={palette.onAccent} strokeWidth={2} />
          <Text style={[styles.guidePrimaryText, { color: palette.onAccent }]}>{t('messageGuide')}</Text>
        </Pressable>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  guideCard: { gap: 10 },
  guideBannerTitle: { fontSize: 12.5, fontWeight: '700' },
  guideBannerHint: { fontSize: 12 },
  guideTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  guideAvatar: { width: 52, height: 52, borderRadius: 18 },
  onlineDot: { position: 'absolute', right: -1, bottom: -1, width: 12, height: 12, borderRadius: 6, borderWidth: 2 },
  guideName: { fontSize: 15.5, fontWeight: '700' },
  guideMeta: { fontSize: 12.5 },
  guideBio: { fontSize: 13.5, lineHeight: 19 },
  langRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  langTag: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, borderWidth: StyleSheet.hairlineWidth },
  langTagText: { fontSize: 11.5, fontWeight: '600' },
  priceMeta: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  guideActions: { flexDirection: 'row', gap: 8, marginTop: 2 },
  guideSecondaryBtn: { flex: 1, height: 38, borderRadius: 12, borderWidth: StyleSheet.hairlineWidth, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 10 },
  guideSecondaryText: { fontSize: 13, fontWeight: '600' },
  guidePrimaryBtn: { flex: 1, height: 38, borderRadius: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingHorizontal: 10 },
  guidePrimaryText: { fontSize: 13, fontWeight: '700' },
});
