import { useState } from 'react';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../components/AppText';
import { GuideShareModal } from '../components/GuideShareModal';
import { Icon } from '../components/Icon';
import { Badge, Card, EmptyState, H2, Muted, PricePill, RatesCredit, Screen, VerifiedIcon } from '../components/ui';
import { getGuideAvatarUrl } from '../data/seedAvatars';
import { findLocalGuideByUsername } from '../data/discoverExtra';
import { pick, useT } from '../i18n';
import { useLocalGuide } from '../lib/catalog';
import { BANNER_HEX, useTheme } from '../theme';

const GUIDE_AVATAR = require('../../assets/guide-avatar.png');

export default function GuideProfileScreen() {
  const { id, username } = useLocalSearchParams<{ id?: string; username?: string }>();
  const { t, lang } = useT();
  const { colors, palette, isDark } = useTheme();
  const guideId = id ?? (username ? findLocalGuideByUsername(username)?.id : undefined);
  const guide = useLocalGuide(guideId);
  const [shareOpen, setShareOpen] = useState(false);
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

  const bannerPair = BANNER_HEX.ocean;
  const bannerHex = isDark ? bannerPair.dark : bannerPair.light;
  const fallbackUri = getGuideAvatarUrl(guide.id, guide.gender);
  const photo = guide.avatarUrl ? { uri: guide.avatarUrl } : fallbackUri ? { uri: fallbackUri } : GUIDE_AVATAR;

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
          <Muted>{t('guideProfileTitle')}</Muted>
        </View>
      </View>

      <Card style={styles.heroCard}>
        <View style={[styles.banner, { backgroundColor: bannerHex }]}>
          <View style={styles.orb1} pointerEvents="none" />
          <View style={styles.orb2} pointerEvents="none" />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('shareProfile')}
            onPress={() => setShareOpen(true)}
            style={({ pressed }) => [styles.bannerIconBtn, pressed && { opacity: 0.82 }]}
          >
            <Icon name="share" size={16} color="#FFFFFF" strokeWidth={2.1} />
          </Pressable>
        </View>

        <View style={styles.heroBody}>
          <View style={styles.avatarRow}>
            <View style={[styles.avatar, { backgroundColor: colors.surfaceSubtle, borderColor: colors.surface }]}>
              <Image source={photo} style={StyleSheet.absoluteFill} contentFit="cover" />
              {guide.online && <View style={[styles.onlineBadge, { borderColor: colors.surface }]} />}
            </View>
          </View>

          <View style={styles.nameRow}>
            <View style={{ flex: 1, gap: 3 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
                <Text style={[styles.name, { color: colors.text }]}>{guide.name}</Text>
                {guide.verified && <VerifiedIcon label={t('verifiedGuide')} />}
              </View>
              <Text style={[styles.username, { color: palette.royalBlue }]}>@{guide.username}</Text>
              <Text style={[styles.role, { color: colors.textMuted }]}>
                {pick(guide.role, lang)} · {pick(guide.cityName, lang)}
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push(`/guide-chat?id=${encodeURIComponent(guide.id)}`)}
              style={({ pressed }) => [styles.msgBtn, { backgroundColor: palette.accentFill }, pressed && { opacity: 0.86 }]}
            >
              <Icon name="chat" size={16} color={palette.onAccent} strokeWidth={2} />
              <Text style={[styles.msgBtnText, { color: palette.onAccent }]}>{t('messageGuide')}</Text>
            </Pressable>
          </View>


          <View style={[styles.statsRow, { borderTopColor: colors.borderSubtle }]}>
            <View style={styles.statCell}>
              <Text style={[styles.statVal, { color: colors.text }]}>★ {guide.rating.toFixed(1)}</Text>
              <Muted>{t('guideRateShort')}</Muted>
            </View>
            <View style={[styles.statDivider, { backgroundColor: colors.borderSubtle }]} />
            <View style={styles.statCell}>
              <Text style={[styles.statVal, { color: colors.text }]}>{guide.reviewsCount}</Text>
              <Muted>{t('guideReviewsShort')}</Muted>
            </View>
            <View style={[styles.statDivider, { backgroundColor: colors.borderSubtle }]} />
            <View style={styles.statCell}>
              <Text style={[styles.statVal, { color: colors.text }]}>{guide.experienceYears}</Text>
              <Muted>{t('guideYearsShort')}</Muted>
            </View>
          </View>

          <View style={[styles.priceRow, { borderTopColor: colors.borderSubtle }]}>
            <View style={styles.priceInner}>
              <PricePill price={guide.price} />
              <Muted>{t('perHour')} · {pick(guide.responseTime, lang)}</Muted>
            </View>
          </View>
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

      <RatesCredit />
      <GuideShareModal
        visible={shareOpen}
        username={guide.username}
        name={guide.name}
        role={pick(guide.role, lang)}
        city={pick(guide.cityName, lang)}
        onClose={() => setShareOpen(false)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  topBar: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  backBtn: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  heroCard: { padding: 0, overflow: 'hidden', gap: 0 },
  banner: { height: 96, padding: 12, alignItems: 'flex-start', justifyContent: 'flex-start', position: 'relative', overflow: 'hidden' },
  bannerIconBtn: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', alignSelf: 'flex-end', zIndex: 2, backgroundColor: 'rgba(23, 22, 27, 0.28)' },
  orb1: { position: 'absolute', right: -24, bottom: -36, width: 120, height: 120, borderRadius: 60, backgroundColor: 'rgba(255,255,255,0.12)' },
  orb2: { position: 'absolute', left: -20, top: -28, width: 88, height: 88, borderRadius: 44, backgroundColor: 'rgba(255,255,255,0.08)' },
  heroBody: { paddingHorizontal: 16, paddingBottom: 16, gap: 10 },
  avatarRow: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'flex-start', marginTop: -34 },
  avatar: { width: 68, height: 68, borderRadius: 16, borderWidth: 3, overflow: 'hidden' },
  onlineBadge: { position: 'absolute', right: 3, bottom: 3, width: 14, height: 14, borderRadius: 7, backgroundColor: '#16A34A', borderWidth: 2 },
  nameRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginTop: 2 },
  name: { fontSize: 19, fontWeight: '700', letterSpacing: -0.2 },
  username: { fontSize: 13, fontWeight: '600' },
  role: { fontSize: 13.5, fontWeight: '500' },
  statsRow: { flexDirection: 'row', alignItems: 'center', paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth, marginTop: 2 },
  statCell: { flex: 1, alignItems: 'center', gap: 2 },
  statVal: { fontSize: 17, fontWeight: '800' },
  statDivider: { width: 1, height: 26 },
  priceRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth },
  priceInner: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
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
});
