import { useEffect, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { Text, TextInput } from '../../components/AppText';
import * as Clipboard from 'expo-clipboard';
import { router, type Href } from 'expo-router';
import { BadgesGrid } from '../../components/BadgesGrid';
import { CountryPicker } from '../../components/CountryPicker';
import { FollowListModal } from '../../components/FollowListModal';
import { Icon, type IconName } from '../../components/Icon';
import { ProfileShareModal } from '../../components/ProfileShareModal';
import { Card, Chip, CountryFlag, H1, Muted, Screen, Segmented, Toggle } from '../../components/ui';
import { TRAVELER_INTERESTS, type PublicTravelerProfile } from '../../data/badges';
import { findCountry } from '../../data/countries';
import { useCountry, useCountryCatalog } from '../../lib/catalog';
import { ticketSites, type TicketSearch } from '../../data/ticketSites';
import type { Diet } from '../../data/tokyo';
import { languages, pick, useT, type StringKey } from '../../i18n';
import { TripDates } from '../../components/TripDates';
import { signOut } from '../../lib/auth';
import { confirmAction, showMessage } from '../../lib/confirm';
import {
  saveOwnerPublicProfile,
  searchCommunityTravelers,
  syncOwnerPublicExtras,
  toggleFollowTraveler,
  useOwnerBadges,
  useOwnerPublicProfile,
} from '../../lib/publicProfileSync';
import { useSession } from '../../lib/session';
import { today, useForwardAddress } from '../../lib/trip';
import { useOpenSite } from '../../lib/useOpenSite';
import { useAppStore, type BannerColor, type ThemeMode, type TravelerType } from '../../state/useAppStore';
import { useTheme } from '../../theme';

const dietKeys: { id: Diet; key: StringKey }[] = [
  { id: 'halal', key: 'halal' }, { id: 'vegetarian', key: 'vegetarian' }, { id: 'vegan', key: 'vegan' }, { id: 'gluten_free', key: 'glutenFree' },
];
const typeHints: Record<TravelerType, StringKey> = { tourist: 'touristHint', student: 'studentHint', expat: 'expatHint' };
const themeOptions: { id: ThemeMode; icon: IconName; key: StringKey }[] = [
  { id: 'system', icon: 'monitor', key: 'themeSystem' },
  { id: 'light', icon: 'sun', key: 'themeLight' },
  { id: 'dark', icon: 'moon', key: 'themeDark' },
];
const bannerThemes: { id: BannerColor; light: string; dark: string }[] = [
  { id: 'ocean', light: '#3760F9', dark: '#3760F9' },
  { id: 'slate', light: '#17161B', dark: '#0D0D14' },
  { id: 'indigo', light: '#5A56D6', dark: '#2E2B7A' },
  { id: 'sage', light: '#2D6A5E', dark: '#173E37' },
  { id: 'terracotta', light: '#9E4B3B', dark: '#54241C' },
  { id: 'charcoal', light: '#262834', dark: '#13131B' },
];

function pickWebAvatar(onSelect: (dataUrl: string) => void) {
  if (typeof document === 'undefined') return;
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = 'image/*';
  input.onchange = () => {
    const file = input.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    const img = new window.Image();
    img.onload = () => {
      const max = 256;
      const scale = Math.min(1, max / Math.max(img.width || max, img.height || max));
      const w = Math.max(1, Math.round(img.width * scale));
      const h = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(img, 0, 0, w, h);
        onSelect(canvas.toDataURL('image/jpeg', 0.85));
      }
      URL.revokeObjectURL(url);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
    };
    img.src = url;
  };
  input.click();
}

export default function Profile() {
  const { t, tf, lang } = useT();
  const { colors, palette, shadow, isDark } = useTheme();
  const s = useAppStore();
  const { session } = useSession();
  const ownerProfile = useOwnerPublicProfile(session);
  const ownerBadges = useOwnerBadges();
  const [copied, setCopied] = useState(false);
  const [colorPickerOpen, setColorPickerOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const [themeOpen, setThemeOpen] = useState(false);

  const [editOpen, setEditOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [followModal, setFollowModal] = useState<'followers' | 'following' | null>(null);
  const [draftFullName, setDraftFullName] = useState('');
  const [draftUsername, setDraftUsername] = useState('');
  const [draftBio, setDraftBio] = useState('');
  const [draftInterests, setDraftInterests] = useState<string[]>([]);
  const [editError, setEditError] = useState('');
  const [savingPublic, setSavingPublic] = useState(false);
  const [addCountryOpen, setAddCountryOpen] = useState(false);
  const [communityOpen, setCommunityOpen] = useState(false);
  const [travelerQuery, setTravelerQuery] = useState('');
  const [travelers, setTravelers] = useState<PublicTravelerProfile[]>([]);
  const [travelersLimit, setTravelersLimit] = useState(8);

  const fullName: string = ownerProfile.fullName;
  const initials = fullName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('') || 'U';
  const earnedBadges = ownerBadges.filter((b) => b.progress.unlocked);

  useEffect(() => {
    if (!communityOpen) return;
    let cancelled = false;
    searchCommunityTravelers(travelerQuery, ownerProfile.username).then((list) => {
      if (!cancelled) setTravelers(list);
    });
    return () => {
      cancelled = true;
    };
  }, [communityOpen, travelerQuery, ownerProfile.username]);

  const openEditModal = () => {
    setDraftFullName(ownerProfile.fullName);
    setDraftUsername(ownerProfile.username);
    setDraftBio(s.bio);
    setDraftInterests(s.interests);
    setEditError('');
    setEditOpen(true);
  };

  const toggleDraftInterest = (id: string) => {
    setDraftInterests((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleSavePublicProfile = async () => {
    setSavingPublic(true);
    setEditError('');
    try {
      const res = await saveOwnerPublicProfile(
        {
          username: draftUsername,
          fullName: draftFullName,
          bio: draftBio,
          interests: draftInterests,
          showTravelHistory: s.showTravelHistory,
        },
        session,
        earnedBadges.map((b) => b.badge.id)
      );
      if (!res.ok) {
        if (res.reason === 'invalid_username') setEditError(t('usernameInvalid'));
        else if (res.reason === 'username_taken') setEditError(t('usernameTaken'));
        else setEditError(t('authGenericError'));
        return;
      }
      setEditOpen(false);
    } finally {
      setSavingPublic(false);
    }
  };
  const home = useCountry(s.homeIso2);
  const dest = useCountry(s.destIso2);
  const { mainCity: homeCity } = useCountryCatalog(s.homeIso2, s.homeIso2, lang);
  const { mainCity: destCity } = useCountryCatalog(s.destIso2, s.homeIso2, lang);

  const forwardAddress = useForwardAddress(session);
  const openSite = useOpenSite();
  const search: TicketSearch = {
    from: homeCity.airport, to: destCity.airport,
    dates: s.trip.start >= today() ? s.trip : null, // no search for days that have passed
  };

  const copy = async () => { if (forwardAddress) { await Clipboard.setStringAsync(forwardAddress); setCopied(true); } };
  const logOut = () => confirmAction(t('signOutTitle'), t('signOutBody'), t('cancel'), t('signOut'), async () => {
    await signOut();
    router.replace('/login');
  }, 'info');

  const savedTiles: { n: number; label: StringKey; href: Href }[] = [
    { n: s.saved.restaurants.length, label: 'restaurants', href: '/saved?kind=restaurants' },
    { n: s.saved.events.length, label: 'events', href: '/saved?kind=events' },
    { n: s.saved.routes.length, label: 'routes', href: '/saved?kind=routes' },
  ];

  const activeBanner = bannerThemes.find((b) => b.id === s.bannerColor) ?? bannerThemes[0];
  const bannerHex = isDark ? activeBanner.dark : activeBanner.light;
  const activeLang = languages.find((l) => l.id === s.language) ?? languages[0];
  const activeTheme = themeOptions.find((o) => o.id === s.themeMode) ?? themeOptions[0];

  const handleUploadAvatar = () => {
    if (Platform.OS === 'web') {
      pickWebAvatar((dataUrl) => s.setAvatarUri(dataUrl));
    } else {
      showMessage(t('uploadPhoto'), t('photoWebOnly'), 'info');
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <Screen>
        <View style={styles.pageHeaderRow}>
          <H1>{t('profileTitle')}</H1>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('communityTitle')}
            onPress={() => {
              setTravelersLimit(12);
              setCommunityOpen(true);
            }}
            style={({ pressed }) => [
              styles.headerIconBtn,
              { backgroundColor: colors.surfaceSubtle, borderColor: colors.borderSubtle },
              pressed && { opacity: 0.78 },
            ]}
          >
            <Icon name="userPlus" size={20} color={colors.text} strokeWidth={1.8} />
          </Pressable>
        </View>

        <Card style={styles.headerCard}>
          <View style={[styles.bannerStrip, { backgroundColor: bannerHex }]}>
            <View style={styles.bannerOrb1} pointerEvents="none" />
            <View style={styles.bannerOrb2} pointerEvents="none" />
            <View style={styles.bannerTopActions}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('shareProfile')}
                onPress={() => setShareOpen(true)}
                style={({ pressed }) => [styles.bannerIconBtn, pressed && { opacity: 0.82 }]}
              >
                <Icon name="share" size={16} color="#FFFFFF" strokeWidth={2.1} />
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('bannerColor')}
                onPress={() => setColorPickerOpen((v) => !v)}
                style={({ pressed }) => [styles.bannerIconBtn, pressed && { opacity: 0.82 }]}
              >
                <Icon name="palette" size={16} color="#FFFFFF" strokeWidth={2} />
              </Pressable>
            </View>
          </View>

          <View style={styles.headerBody}>
            <View style={styles.avatarRow}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('uploadPhoto')}
                onPress={handleUploadAvatar}
                style={({ pressed }) => [styles.avatarWrap, pressed && { opacity: 0.88 }]}
              >
                <View style={[styles.avatar, { backgroundColor: colors.surfaceSubtle, borderColor: colors.surface }]}>
                  {s.avatarUri ? (
                    <Image source={{ uri: s.avatarUri }} style={StyleSheet.absoluteFill} contentFit="cover" accessibilityLabel={fullName} />
                  ) : (
                    <Text style={[styles.avatarText, { color: colors.text }]}>{initials}</Text>
                  )}
                </View>
                <View style={[styles.cameraBadge, shadow.card, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}>
                  <Icon name="camera" size={12} color={colors.text} strokeWidth={1.8} />
                </View>
              </Pressable>

              <View style={styles.headerBadges}>
                {s.avatarUri && (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={t('removePhoto')}
                    onPress={() => s.setAvatarUri(null)}
                    style={({ pressed }) => [
                      styles.removePhotoBtn,
                      { backgroundColor: colors.surfaceSubtle },
                      pressed && { opacity: 0.78 },
                    ]}
                  >
                    <Text style={[styles.removePhotoText, { color: colors.textMuted }]}>{t('removePhoto')}</Text>
                  </Pressable>
                )}
                <View style={[styles.status, { backgroundColor: palette.lavender }]}>
                  <Text style={[styles.statusText, { color: palette.lavenderInk }]}>{t(s.travelerType)}</Text>
                </View>
              </View>
            </View>

            <View style={{ gap: 4, marginTop: 10 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <Text style={[styles.name, { color: colors.text }]} numberOfLines={1}>{fullName}</Text>
                <Text style={[styles.usernameHandle, { color: palette.tealStrong }]}>@{ownerProfile.username}</Text>
              </View>
              {!!s.bio.trim() && (
                <Text style={[styles.bioPreview, { color: colors.textMuted }]}>{s.bio.trim()}</Text>
              )}
              <View style={styles.routeRow}>
                <CountryFlag code={home.code} size="sm" />
                <Text style={[styles.route, { color: colors.textMuted }]}>{pick(home.name, lang)}</Text>
                <Icon name="arrowRight" size={13} color={colors.textMuted} strokeWidth={2.2} />
                <CountryFlag code={dest.code} size="sm" />
                <Text style={[styles.route, { color: colors.textMuted }]}>{pick(dest.name, lang)}</Text>
              </View>
            </View>

            <View style={[styles.socialBar, { borderTopColor: colors.borderSubtle }]}>
              <View style={styles.socialCounts}>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => setFollowModal('followers')}
                  style={({ pressed }) => [pressed && { opacity: 0.7 }]}
                >
                  <Text style={[styles.socialStat, { color: colors.text }]}>
                    {ownerProfile.followersCount} <Muted>{t('followersLabel')}</Muted>
                  </Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => setFollowModal('following')}
                  style={({ pressed }) => [pressed && { opacity: 0.7 }]}
                >
                  <Text style={[styles.socialStat, { color: colors.text }]}>
                    {s.followingUsernames.length} <Muted>{t('followingLabel')}</Muted>
                  </Text>
                </Pressable>
              </View>
              <View style={styles.socialIconActions}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t('viewPublicProfile')}
                  onPress={() => router.push(`/u?username=${encodeURIComponent(ownerProfile.username)}`)}
                  style={({ pressed }) => [
                    styles.socialIconBtn,
                    { backgroundColor: colors.surfaceSubtle, borderColor: colors.border },
                    pressed && { opacity: 0.8 },
                  ]}
                >
                  <Icon name="eye" size={16} color={colors.text} strokeWidth={2} />
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t('editPublicProfile')}
                  onPress={openEditModal}
                  style={({ pressed }) => [
                    styles.socialIconBtn,
                    { backgroundColor: colors.surfaceSubtle, borderColor: colors.border },
                    pressed && { opacity: 0.8 },
                  ]}
                >
                  <Icon name="edit" size={16} color={colors.text} strokeWidth={2} />
                </Pressable>
              </View>
            </View>

            {colorPickerOpen && (
              <View style={[styles.colorBar, { borderTopColor: colors.borderSubtle }]}>
                <Text style={[styles.label, { color: colors.textMuted }]}>{t('bannerColor')}</Text>
                <View style={styles.swatchRow}>
                  {bannerThemes.map((b) => {
                    const hex = isDark ? b.dark : b.light;
                    const active = b.id === s.bannerColor;
                    return (
                      <Pressable
                        key={b.id}
                        accessibilityRole="radio"
                        accessibilityState={{ checked: active }}
                        accessibilityLabel={b.id}
                        onPress={() => s.setBannerColor(b.id)}
                        style={({ pressed }) => [
                          styles.swatch,
                          { backgroundColor: hex, borderColor: active ? colors.text : 'transparent' },
                          pressed && { opacity: 0.8 },
                        ]}
                      >
                        {active && <Icon name="check" size={14} color="#FFFFFF" strokeWidth={2.8} />}
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            )}
          </View>
        </Card>

        <Card style={{ gap: 12 }}>
          <View style={styles.sectionHeaderRow}>
            <View>
              <Text style={[styles.cardTitle, { color: colors.text }]}>{t('badgesTitle')}</Text>
              <Muted>{tf('badgesEarnedCount', { n: earnedBadges.length, total: ownerBadges.length })}</Muted>
            </View>
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push(`/badges?username=${encodeURIComponent(ownerProfile.username)}`)}
              style={({ pressed }) => [styles.smallPillBtn, pressed && { opacity: 0.72 }]}
            >
              <Text style={[styles.link, { color: colors.link }]}>{t('viewMoreBadges')}</Text>
            </Pressable>
          </View>
          <BadgesGrid items={ownerBadges} limit={6} />
        </Card>

        <Card style={{ gap: 12 }}>
          <View style={styles.sectionHeaderRow}>
            <Text style={[styles.cardTitle, { color: colors.text }]}>{t('travelHistoryTitle')}</Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => setAddCountryOpen((v) => !v)}
              style={({ pressed }) => [styles.smallPillBtn, { backgroundColor: colors.surfaceSubtle }, pressed && { opacity: 0.78 }]}
            >
              <Text style={[styles.link, { color: colors.link }]}>+ {t('addCountryStamp')}</Text>
            </Pressable>
          </View>
          <View style={[styles.toggleRow, { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.borderSubtle, paddingTop: 2 }]}>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={[styles.toggleLabel, { color: colors.text }]}>{t('showTravelHistoryLabel')}</Text>
              <Muted>{t('showTravelHistoryHint')}</Muted>
            </View>
            <Toggle
              value={s.showTravelHistory}
              label={t('showTravelHistoryLabel')}
              onChange={(v) => {
                s.setPublicIdentity({ showTravelHistory: v });
                void syncOwnerPublicExtras(session, earnedBadges.map((b) => b.badge.id));
              }}
            />
          </View>
          {addCountryOpen && (
            <CountryPicker
              label={t('addCountryStamp')}
              value={dest.code}
              exclude=""
              onChange={(code) => {
                s.addTravelStamp(code);
                setAddCountryOpen(false);
                void syncOwnerPublicExtras(session, earnedBadges.map((b) => b.badge.id));
              }}
            />
          )}
          {s.travelHistory.length === 0 ? (
            <Muted>{t('travelHistoryEmpty')}</Muted>
          ) : (
            <View style={styles.stampsRow}>
              {s.travelHistory.map((stamp) => {
                const c = findCountry(stamp.iso2);
                return (
                  <View key={stamp.iso2} style={[styles.stampChip, { backgroundColor: colors.surfaceSubtle, borderColor: colors.borderSubtle }]}>
                    <CountryFlag code={c.code} size="sm" />
                    <Text style={[styles.stampLabel, { color: colors.text }]}>{pick(c.name, lang)}</Text>
                    <Text style={[styles.stampYear, { color: colors.textMuted }]}>{stamp.year}</Text>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={t('remove')}
                      onPress={() => {
                        s.removeTravelStamp(stamp.iso2);
                        void syncOwnerPublicExtras(session, earnedBadges.map((b) => b.badge.id));
                      }}
                      hitSlop={6}
                    >
                      <Icon name="close" size={13} color={colors.textMuted} strokeWidth={2.2} />
                    </Pressable>
                  </View>
                );
              })}
            </View>
          )}
        </Card>

        <Card style={(langOpen || themeOpen) ? { zIndex: 40 } : undefined}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>{t('identity')}</Text>
          <Pressable
            accessibilityRole="link"
            onPress={() => router.navigate('/')}
            style={({ pressed }) => [
              styles.linkRow,
              { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.borderSubtle },
              pressed && { opacity: 0.72 },
            ]}
          >
            <Text style={[styles.rowLabel, { color: colors.textMuted }]}>{t('homeCountry')}</Text>
            <CountryFlag code={home.code} size="md" />
            <Text style={[styles.rowValue, { color: colors.text }]}>{pick(home.name, lang)}</Text>
            <Text style={[styles.link, { color: colors.link }]}>{t('change')}</Text>
          </Pressable>
          <Pressable
            accessibilityRole="link"
            onPress={() => router.navigate('/')}
            style={({ pressed }) => [styles.linkRow, pressed && { opacity: 0.72 }]}
          >
            <Text style={[styles.rowLabel, { color: colors.textMuted }]}>{t('destination')}</Text>
            <CountryFlag code={dest.code} size="md" />
            <Text style={[styles.rowValue, { color: colors.text }]}>{pick(dest.name, lang)}</Text>
            <Text style={[styles.link, { color: colors.link }]}>{t('change')}</Text>
          </Pressable>
          <TripDates />

          <View style={styles.prefRow}>
            <View style={[styles.dropdownCol, langOpen && { zIndex: 30 }]}>
              <Text style={[styles.label, { color: colors.textMuted }]}>{t('appLanguage')}</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('appLanguage')}
                accessibilityState={{ expanded: langOpen }}
                onPress={() => { setLangOpen((v) => !v); setThemeOpen(false); }}
                style={({ pressed }) => [
                  styles.selectBtn,
                  { borderColor: langOpen ? colors.textMuted : colors.borderSubtle, backgroundColor: colors.surfaceSubtle },
                  pressed && { opacity: 0.8 },
                ]}
              >
                <Icon name="globe" size={15} color={colors.textMuted} strokeWidth={1.7} />
                <Text style={[styles.selectText, { color: colors.text }]} numberOfLines={1}>{activeLang.name}</Text>
                <Icon name="chevronDown" size={14} color={colors.textMuted} strokeWidth={1.8} />
              </Pressable>
              {langOpen && (
                <View style={[styles.dropdownMenu, shadow.card, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}>
                  {languages.map((l) => {
                    const on = l.id === s.language;
                    return (
                      <Pressable
                        key={l.id}
                        accessibilityRole="button"
                        accessibilityState={{ selected: on }}
                        onPress={() => { s.setLanguage(l.id); setLangOpen(false); }}
                        style={({ pressed }) => [
                          styles.dropdownItem,
                          on && { backgroundColor: colors.surfaceSubtle },
                          pressed && { opacity: 0.78 },
                        ]}
                      >
                        <Text style={[styles.dropdownCode, { color: colors.textMuted }]}>{l.code}</Text>
                        <Text style={[styles.dropdownName, { color: colors.text }, on && { fontWeight: '700' }]} numberOfLines={1}>
                          {l.name}
                        </Text>
                        {on && <Icon name="check" size={15} color={colors.text} strokeWidth={2.2} />}
                      </Pressable>
                    );
                  })}
                </View>
              )}
            </View>

            <View style={[styles.dropdownCol, themeOpen && { zIndex: 30 }]}>
              <Text style={[styles.label, { color: colors.textMuted }]}>{t('appearance')}</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('appearance')}
                accessibilityState={{ expanded: themeOpen }}
                onPress={() => { setThemeOpen((v) => !v); setLangOpen(false); }}
                style={({ pressed }) => [
                  styles.selectBtn,
                  { borderColor: themeOpen ? colors.textMuted : colors.borderSubtle, backgroundColor: colors.surfaceSubtle },
                  pressed && { opacity: 0.8 },
                ]}
              >
                <Icon name={activeTheme.icon} size={15} color={colors.textMuted} strokeWidth={1.7} />
                <Text style={[styles.selectText, { color: colors.text }]} numberOfLines={1}>{t(activeTheme.key)}</Text>
                <Icon name="chevronDown" size={14} color={colors.textMuted} strokeWidth={1.8} />
              </Pressable>
              {themeOpen && (
                <View style={[styles.dropdownMenu, shadow.card, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}>
                  {themeOptions.map((opt) => {
                    const on = opt.id === s.themeMode;
                    return (
                      <Pressable
                        key={opt.id}
                        accessibilityRole="button"
                        accessibilityState={{ selected: on }}
                        onPress={() => { s.setThemeMode(opt.id); setThemeOpen(false); }}
                        style={({ pressed }) => [
                          styles.dropdownItem,
                          on && { backgroundColor: colors.surfaceSubtle },
                          pressed && { opacity: 0.78 },
                        ]}
                      >
                        <Icon name={opt.icon} size={15} color={on ? colors.text : colors.textMuted} strokeWidth={1.7} />
                        <Text style={[styles.dropdownName, { color: colors.text }, on && { fontWeight: '700' }]} numberOfLines={1}>
                          {t(opt.key)}
                        </Text>
                        {on && <Icon name="check" size={15} color={colors.text} strokeWidth={2.2} />}
                      </Pressable>
                    );
                  })}
                </View>
              )}
            </View>
          </View>

          <View style={{ gap: 8 }}>
            <Text style={[styles.label, { color: colors.textMuted }]}>{t('travelerType')}</Text>
            <Segmented value={s.travelerType} onChange={s.setTravelerType} options={[
              { value: 'tourist', label: t('tourist') }, { value: 'student', label: t('student') }, { value: 'expat', label: t('expat') },
            ]} />
            <Muted>{t(typeHints[s.travelerType])}</Muted>
          </View>

          <View style={{ gap: 8 }}>
            <Text style={[styles.label, { color: colors.textMuted }]}>{t('diet')}</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {dietKeys.map((d) => <Chip key={d.id} label={t(d.key)} on={s.diets.includes(d.id)} onPress={() => s.toggleDiet(d.id)} />)}
            </View>
            <Muted>{t('dietHint')}</Muted>
          </View>
        </Card>

        <Card>
          <Text style={[styles.cardTitle, { color: colors.text }]}>{t('flightAlerts')}</Text>
          {([['email', 'emailSync', 'emailSyncSub'], ['calendar', 'calendarSync', 'calendarSyncSub']] as const).map(([key, label, sub], i) => (
            <View
              key={key}
              style={[
                styles.toggleRow,
                i === 0 ? { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.borderSubtle } : { borderBottomWidth: 0 },
              ]}
            >
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={[styles.toggleLabel, { color: colors.text }]}>{t(label)}</Text>
                <Muted>{t(sub)}</Muted>
              </View>
              <Toggle value={s.sync[key]} onChange={(v) => s.setSync(key, v)} label={t(label)} />
            </View>
          ))}

          {forwardAddress && <View style={{ gap: 6 }}>
            <Text style={[styles.label, { color: colors.textMuted }]}>{t('forwardAddress')}</Text>
            <View style={[styles.forward, { backgroundColor: colors.surfaceSubtle }]}>
              <Text style={[styles.forwardText, { color: colors.text }]} selectable numberOfLines={2}>{forwardAddress}</Text>
              <Pressable
                accessibilityRole="button"
                onPress={copy}
                style={({ pressed }) => [
                  styles.copyBtn,
                  { backgroundColor: colors.actionFill },
                  pressed && { opacity: 0.84 },
                ]}
              >
                <Icon name="copy" size={14} color={colors.onFill} strokeWidth={1.8} />
                <Text style={[styles.copyText, { color: colors.onFill }]}>{copied ? t('copied') : t('copy')}</Text>
              </Pressable>
            </View>
          </View>}
        </Card>

        {home.code !== dest.code && (
          <Card>
            <Text style={[styles.cardTitle, { color: colors.text }]}>{t('ticketsTitle')}</Text>
            <View style={{ gap: 2 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <Text style={[styles.iata, { color: colors.text }]}>{search.from}</Text>
                <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <View style={[styles.tripLine, { backgroundColor: colors.borderSubtle }]} />
                  <Icon name="plane" size={18} color={colors.textMuted} strokeWidth={1.7} />
                  <View style={[styles.tripLine, { backgroundColor: colors.borderSubtle }]} />
                </View>
                <Text style={[styles.iata, { color: colors.text }]}>{search.to}</Text>
              </View>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 10 }}>
                <Muted style={{ flex: 1 }}>{pick(homeCity.name, lang)}, {pick(home.name, lang)}</Muted>
                <Muted style={{ flex: 1, textAlign: 'right' }}>{pick(destCity.name, lang)}, {pick(dest.name, lang)}</Muted>
              </View>
            </View>
            {!search.dates && <Muted>{t('ticketsNoDates')}</Muted>}
            <View>
              {ticketSites.map((site, i) => (
                <Pressable
                  key={site.name}
                  accessibilityRole="link"
                  onPress={() => openSite(site.name, site.url(search))}
                  style={({ pressed }) => [
                    styles.siteRow,
                    i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.borderSubtle },
                    pressed && { opacity: 0.72 },
                  ]}
                >
                  <Text style={[styles.toggleLabel, { flex: 1, color: colors.text }]}>{site.name}</Text>
                  <Text style={[styles.link, { color: colors.link }]}>{t('ticketsFind')}</Text>
                  <Icon name="external" size={16} color={colors.link} strokeWidth={2.2} />
                </Pressable>
              ))}
            </View>
            <Muted>{t('ticketsHint')}</Muted>
          </Card>
        )}

        <Text style={[styles.cardTitle, { marginTop: 4, color: colors.text }]}>{t('savedItems')}</Text>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          {savedTiles.map((tile, idx) => (
            <Pressable
              key={tile.label}
              accessibilityRole="link"
              onPress={() => router.navigate(tile.href)}
              style={({ pressed }) => [
                styles.tile,
                shadow.card,
                { backgroundColor: idx === 0 ? palette.lavender : colors.surface, borderWidth: isDark ? 1 : 0, borderColor: idx === 0 ? palette.tealTintBorder : colors.borderSubtle },
                pressed && { opacity: 0.84 },
              ]}
            >
              <View style={styles.tileTop}>
                <Text style={[styles.tileNum, { color: idx === 0 ? palette.lavenderInk : colors.text }]}>{tile.n}</Text>
                <View style={[styles.tileCorner, { backgroundColor: palette.lime }]}>
                  <Icon name="external" size={11} color="#17161B" strokeWidth={2} />
                </View>
              </View>
              <Text style={[styles.tileLabel, { color: idx === 0 ? palette.lavenderInk : colors.textMuted }]}>{t(tile.label)}</Text>
            </Pressable>
          ))}
        </View>

        <Card>
          <Text style={[styles.cardTitle, { color: colors.text }]}>{t('legalSection')}</Text>
          {([
            { label: t('terms'), href: '/terms' as Href },
            { label: t('privacy'), href: '/privacy' as Href },
          ]).map((item, i) => (
            <Pressable
              key={item.href as string}
              accessibilityRole="link"
              onPress={() => router.navigate(item.href)}
              style={({ pressed }) => [
                styles.siteRow,
                i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.borderSubtle },
                pressed && { opacity: 0.72 },
              ]}
            >
              <Icon name="shield" size={16} color={colors.textMuted} strokeWidth={1.7} />
              <Text style={[styles.toggleLabel, { flex: 1, color: colors.text }]}>{item.label}</Text>
              <View style={{ transform: [{ rotate: '180deg' }] }}>
                <Icon name="chevronLeft" size={16} color={colors.textMuted} strokeWidth={1.7} />
              </View>
            </Pressable>
          ))}
        </Card>

        <Pressable
          accessibilityRole="link"
          accessibilityLabel={t('dangerZone')}
          onPress={() => router.push('/danger-zone')}
          style={({ pressed }) => [pressed && { opacity: 0.84 }]}
        >
          <Card style={styles.dangerCard}>
            <Icon name="warning" size={18} color={palette.coralStrong} strokeWidth={1.8} />
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={[styles.toggleLabel, { color: palette.coralStrong }]}>{t('dangerZone')}</Text>
              <Muted>{t('dangerZoneSub')}</Muted>
            </View>
            <View style={{ transform: [{ rotate: '180deg' }] }}>
              <Icon name="chevronLeft" size={16} color={palette.coralStrong} strokeWidth={1.8} />
            </View>
          </Card>
        </Pressable>

        <View style={{ marginTop: 4 }}>
          <Pressable
            accessibilityRole="button"
            onPress={logOut}
            style={({ pressed }) => [
              styles.signOut,
              shadow.card,
              { backgroundColor: colors.surface, borderWidth: isDark ? 1 : 0, borderColor: colors.borderSubtle },
              pressed && { opacity: 0.78 },
            ]}
          >
            <Icon name="logout" size={18} color={colors.textMuted} />
            <Text style={[styles.signOutText, { color: colors.text }]}>{t('signOut')}</Text>
          </Pressable>
        </View>
      </Screen>

      <ProfileShareModal
        visible={shareOpen}
        username={ownerProfile.username}
        fullName={fullName}
        onClose={() => setShareOpen(false)}
      />

      <FollowListModal
        visible={Boolean(followModal)}
        kind={followModal ?? 'followers'}
        target={ownerProfile}
        onClose={() => setFollowModal(null)}
      />

      <Modal visible={editOpen} transparent animationType="fade" onRequestClose={() => { if (!savingPublic) setEditOpen(false); }}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.modalBackdrop}>
          <ScrollView contentContainerStyle={styles.modalScroll} keyboardShouldPersistTaps="handled">
            <View style={[styles.modalCard, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}>
              <View style={styles.sectionHeaderRow}>
                <Text style={[styles.cardTitle, { color: colors.text }]}>{t('editPublicProfile')}</Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t('close')}
                  onPress={() => !savingPublic && setEditOpen(false)}
                  style={[styles.closeCircle, { backgroundColor: colors.surfaceSubtle }]}
                >
                  <Icon name="close" size={16} color={colors.textMuted} strokeWidth={2.2} />
                </Pressable>
              </View>

              <View style={{ gap: 6 }}>
                <Text style={[styles.label, { color: colors.textMuted }]}>{t('fullNameLabel')}</Text>
                <TextInput
                  value={draftFullName}
                  onChangeText={setDraftFullName}
                  placeholder={t('fullNamePh')}
                  placeholderTextColor={colors.textMuted}
                  maxLength={60}
                  style={[styles.modalInput, { backgroundColor: colors.surfaceSubtle, borderColor: colors.border, color: colors.text }]}
                />
              </View>

              <View style={{ gap: 6 }}>
                <Text style={[styles.label, { color: colors.textMuted }]}>{t('usernameLabel')}</Text>
                <TextInput
                  value={draftUsername}
                  onChangeText={(txt) => {
                    setDraftUsername(txt.toLowerCase());
                    if (editError) setEditError('');
                  }}
                  placeholder="username"
                  placeholderTextColor={colors.textMuted}
                  autoCapitalize="none"
                  autoCorrect={false}
                  maxLength={24}
                  style={[styles.modalInput, { backgroundColor: colors.surfaceSubtle, borderColor: colors.border, color: colors.text }]}
                />
                <Muted style={{ fontSize: 11.5 }}>{t('usernameHint')}</Muted>
              </View>

              <View style={{ gap: 6 }}>
                <View style={styles.sectionHeaderRow}>
                  <Text style={[styles.label, { color: colors.textMuted }]}>{t('bioLabel')}</Text>
                  <Muted style={{ fontSize: 11 }}>{draftBio.length}/220</Muted>
                </View>
                <TextInput
                  value={draftBio}
                  onChangeText={setDraftBio}
                  placeholder={t('bioPh')}
                  placeholderTextColor={colors.textMuted}
                  multiline
                  maxLength={220}
                  style={[styles.modalTextarea, { backgroundColor: colors.surfaceSubtle, borderColor: colors.border, color: colors.text }]}
                />
              </View>

              <View style={{ gap: 8 }}>
                <Text style={[styles.label, { color: colors.textMuted }]}>{t('interestsLabel')}</Text>
                <View style={styles.chipsWrap}>
                  {TRAVELER_INTERESTS.map((item) => (
                    <Chip
                      key={item.id}
                      label={pick(item.label, lang)}
                      on={draftInterests.includes(item.id)}
                      onPress={() => toggleDraftInterest(item.id)}
                    />
                  ))}
                </View>
              </View>

              <View style={[styles.privacyBanner, { backgroundColor: colors.surfaceSubtle, borderColor: colors.borderSubtle }]}>
                <Icon name="shield" size={16} color={colors.textMuted} strokeWidth={1.8} />
                <Text style={[styles.privacyNoteText, { color: colors.textMuted }]}>{t('publicPrivacyNote')}</Text>
              </View>

              {!!editError && (
                <Text style={[styles.errorText, { color: palette.coralStrong }]}>{editError}</Text>
              )}

              <View style={styles.modalActions}>
                <Pressable
                  accessibilityRole="button"
                  disabled={savingPublic}
                  onPress={() => setEditOpen(false)}
                  style={({ pressed }) => [
                    styles.modalCancelBtn,
                    { backgroundColor: colors.surfaceSubtle },
                    pressed && { opacity: 0.78 },
                  ]}
                >
                  <Text style={[styles.modalCancelText, { color: colors.text }]}>{t('cancel')}</Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  disabled={savingPublic}
                  onPress={() => void handleSavePublicProfile()}
                  style={({ pressed }) => [
                    styles.modalSaveBtn,
                    { backgroundColor: palette.royalBlue, opacity: savingPublic ? 0.6 : pressed ? 0.86 : 1 },
                  ]}
                >
                  {savingPublic ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Text style={styles.modalSaveText}>{t('savePublicProfile')}</Text>
                  )}
                </Pressable>
              </View>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </Modal>

      <Modal visible={communityOpen} transparent animationType="fade" onRequestClose={() => setCommunityOpen(false)}>
        <View style={styles.communityBackdrop}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setCommunityOpen(false)}
            accessibilityRole="button"
            accessibilityLabel={t('close')}
          />
          <View style={[styles.communityModalCard, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}>
            <View style={styles.sectionHeaderRow}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Text style={[styles.cardTitle, { color: colors.text }]}>{t('communityTitle')}</Text>
                <View style={[styles.smallPillBtn, { backgroundColor: colors.surfaceSubtle }]}>
                  <Text style={{ fontSize: 12, fontWeight: '700', color: colors.textMuted }}>{travelers.length}</Text>
                </View>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('close')}
                onPress={() => setCommunityOpen(false)}
                style={({ pressed }) => [styles.closeCircle, { backgroundColor: colors.surfaceSubtle }, pressed && { opacity: 0.75 }]}
              >
                <Icon name="close" size={16} color={colors.textMuted} strokeWidth={2.2} />
              </Pressable>
            </View>

            <View style={[styles.searchBox, { backgroundColor: colors.surfaceSubtle, borderColor: colors.borderSubtle }]}>
              <Icon name="search" size={16} color={colors.textMuted} />
              <TextInput
                value={travelerQuery}
                onChangeText={(val) => {
                  setTravelerQuery(val);
                  setTravelersLimit(12);
                }}
                placeholder={t('searchTravelersPh')}
                placeholderTextColor={colors.textMuted}
                style={[styles.searchInput, { color: colors.text }]}
                autoCapitalize="none"
              />
              {!!travelerQuery && (
                <Pressable onPress={() => { setTravelerQuery(''); setTravelersLimit(12); }} hitSlop={6}>
                  <Icon name="close" size={14} color={colors.textMuted} />
                </Pressable>
              )}
            </View>

            {travelers.length === 0 ? (
              <View style={{ paddingVertical: 28, alignItems: 'center' }}>
                <Muted>{t('noTravelersFound')}</Muted>
              </View>
            ) : (
              <ScrollView
                style={styles.communityScroll}
                contentContainerStyle={{ gap: 10, paddingBottom: 4 }}
                keyboardShouldPersistTaps="handled"
              >
                {travelers.slice(0, travelersLimit).map((tr) => {
                  const isFollowing = s.followingUsernames.includes(tr.username);
                  const trInitials = tr.fullName.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase() ?? '').join('') || 'U';
                  return (
                    <View
                      key={tr.username}
                      style={[
                        styles.travelerRow,
                        { borderTopColor: colors.borderSubtle },
                      ]}
                    >
                      <Pressable
                        accessibilityRole="button"
                        onPress={() => {
                          setCommunityOpen(false);
                          router.push(`/u?username=${encodeURIComponent(tr.username)}`);
                        }}
                        style={({ pressed }) => [
                          styles.travelerMain,
                          pressed && { opacity: 0.78 },
                        ]}
                      >
                        <View style={[styles.travelerAvatar, { backgroundColor: colors.surfaceSubtle }]}>
                          <Text style={[styles.travelerInitials, { color: colors.text }]}>{trInitials}</Text>
                        </View>
                        <View style={{ flex: 1, gap: 2 }}>
                          <Text style={[styles.travelerName, { color: colors.text }]} numberOfLines={1}>{tr.fullName}</Text>
                          <Text style={[styles.travelerHandle, { color: palette.tealStrong }]} numberOfLines={1}>@{tr.username}</Text>
                          {!!tr.bio && <Text style={{ fontSize: 12, color: colors.textMuted }} numberOfLines={1}>{tr.bio}</Text>}
                        </View>
                      </Pressable>
                      <Pressable
                        accessibilityRole="button"
                        onPress={() => void toggleFollowTraveler(tr, session)}
                        style={({ pressed }) => [
                          styles.followMiniBtn,
                          {
                            backgroundColor: isFollowing ? colors.surfaceSubtle : palette.royalBlue,
                            borderWidth: isFollowing ? 1 : 0,
                            borderColor: colors.border,
                          },
                          pressed && { opacity: 0.82 },
                        ]}
                      >
                        <Text style={[styles.followMiniText, { color: isFollowing ? colors.text : '#FFFFFF' }]}>
                          {isFollowing ? t('followingBtn') : t('followBtn')}
                        </Text>
                      </Pressable>
                    </View>
                  );
                })}
                {travelers.length > travelersLimit && (
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => setTravelersLimit((n) => n + 20)}
                    style={({ pressed }) => [
                      styles.moreTravelersBtn,
                      { backgroundColor: colors.surfaceSubtle, borderColor: colors.borderSubtle },
                      pressed && { opacity: 0.8 },
                    ]}
                  >
                    <Text style={[styles.moreTravelersText, { color: colors.text }]}>
                      {t('viewMoreBadges')} ({travelers.length - travelersLimit})
                    </Text>
                  </Pressable>
                )}
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  pageHeaderRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  headerIconBtn: { width: 40, height: 40, borderRadius: 13, borderWidth: StyleSheet.hairlineWidth, alignItems: 'center', justifyContent: 'center' },
  communityBackdrop: { flex: 1, backgroundColor: 'rgba(10, 12, 20, 0.58)', justifyContent: 'center', padding: 20 },
  communityModalCard: { borderRadius: 24, padding: 18, borderWidth: StyleSheet.hairlineWidth, gap: 12, width: '100%', maxWidth: 440, maxHeight: '82%', alignSelf: 'center' },
  communityScroll: { maxHeight: 460 },
  headerCard: { padding: 0, gap: 0, overflow: 'hidden' },
  bannerStrip: { height: 96, padding: 12, alignItems: 'flex-end', justifyContent: 'flex-start', overflow: 'hidden', position: 'relative' },
  bannerTopActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  bannerOrb1: { position: 'absolute', right: -24, bottom: -36, width: 120, height: 120, borderRadius: 60, backgroundColor: 'rgba(255,255,255,0.12)' },
  bannerOrb2: { position: 'absolute', left: -20, top: -28, width: 88, height: 88, borderRadius: 44, backgroundColor: 'rgba(255,255,255,0.08)' },
  bannerIconBtn: { width: 34, height: 34, borderRadius: 17, backgroundColor: 'rgba(23, 22, 27, 0.42)', alignItems: 'center', justifyContent: 'center' },
  headerBody: { paddingHorizontal: 16, paddingBottom: 16 },
  avatarRow: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginTop: -34 },
  avatarWrap: { position: 'relative' },
  avatar: { width: 68, height: 68, borderRadius: 16, borderWidth: 3, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontSize: 22, fontWeight: '800', letterSpacing: 0.3 },
  cameraBadge: { position: 'absolute', right: -4, bottom: -4, width: 24, height: 24, borderRadius: 8, borderWidth: StyleSheet.hairlineWidth, alignItems: 'center', justifyContent: 'center' },
  headerBadges: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  removePhotoBtn: { height: 28, paddingHorizontal: 10, borderRadius: 8, justifyContent: 'center' },
  removePhotoText: { fontSize: 12, fontWeight: '600' },
  name: { fontSize: 19, fontWeight: '700', letterSpacing: -0.2 },
  routeRow: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  route: { fontSize: 13, fontWeight: '500' },
  status: { borderRadius: 8, paddingHorizontal: 10, paddingVertical: 5 },
  statusText: { fontSize: 12, fontWeight: '600' },
  colorBar: { marginTop: 12, paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth, gap: 8 },
  swatchRow: { flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap' },
  swatch: { width: 32, height: 32, borderRadius: 9, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  cardTitle: { fontSize: 17, fontWeight: '700', letterSpacing: -0.2 },
  linkRow: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 52 },
  rowLabel: { width: 96, fontSize: 13 },
  rowValue: { flex: 1, fontSize: 15, fontWeight: '600' },
  link: { fontSize: 13, fontWeight: '600' },
  label: { fontSize: 12.5, fontWeight: '600' },
  prefRow: { flexDirection: 'row', gap: 10, zIndex: 30 },
  dropdownCol: { flex: 1, position: 'relative', gap: 6 },
  selectBtn: { height: 42, borderRadius: 10, borderWidth: StyleSheet.hairlineWidth, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center', gap: 7 },
  selectText: { flex: 1, fontSize: 13.5, fontWeight: '600' },
  dropdownMenu: { position: 'absolute', top: 68, left: 0, right: 0, zIndex: 50, borderRadius: 12, borderWidth: StyleSheet.hairlineWidth, padding: 4 },
  dropdownItem: { height: 38, borderRadius: 8, paddingHorizontal: 8, flexDirection: 'row', alignItems: 'center', gap: 8 },
  dropdownCode: { fontSize: 11, fontWeight: '700', width: 22 },
  dropdownName: { flex: 1, fontSize: 13.5, fontWeight: '500' },
  toggleRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
  toggleLabel: { fontSize: 15, fontWeight: '600' },
  forward: { height: 48, borderRadius: 12, flexDirection: 'row', alignItems: 'center', paddingLeft: 12, paddingRight: 6, gap: 8 },
  forwardText: { flex: 1, fontSize: 14, fontWeight: '600' },
  copyBtn: { height: 36, paddingHorizontal: 12, borderRadius: 9, flexDirection: 'row', alignItems: 'center', gap: 6 },
  copyText: { fontWeight: '700', fontSize: 13 },
  iata: { fontSize: 22, fontWeight: '800' },
  tripLine: { flex: 1, height: StyleSheet.hairlineWidth },
  siteRow: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 48 },
  tile: { flex: 1, borderRadius: 18, padding: 14, gap: 6 },
  tileTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  tileCorner: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  tileNum: { fontSize: 22, fontWeight: '800' },
  tileLabel: { fontSize: 12.5, fontWeight: '600' },
  dangerCard: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14, paddingHorizontal: 16 },
  signOut: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, height: 48, borderRadius: 12 },
  signOutText: { fontSize: 14, fontWeight: '600' },
  usernameHandle: { fontSize: 13.5, fontWeight: '700' },
  bioPreview: { fontSize: 13.5, lineHeight: 19 },
  socialBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, paddingTop: 10, marginTop: 10, borderTopWidth: StyleSheet.hairlineWidth },
  socialCounts: { flexDirection: 'row', alignItems: 'center', gap: 16, flexWrap: 'wrap', flex: 1 },
  socialStat: { fontSize: 13.5, fontWeight: '700' },
  socialIconActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  socialIconBtn: { width: 36, height: 36, borderRadius: 12, borderWidth: StyleSheet.hairlineWidth, alignItems: 'center', justifyContent: 'center' },
  sectionHeaderRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  smallPillBtn: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999 },
  stampsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  stampChip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 12, borderWidth: StyleSheet.hairlineWidth },
  stampLabel: { fontSize: 12.5, fontWeight: '600' },
  stampYear: { fontSize: 11, fontWeight: '600' },
  searchBox: { height: 42, borderRadius: 12, borderWidth: StyleSheet.hairlineWidth, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 8 },
  searchInput: { flex: 1, fontSize: 14, height: '100%' },
  travelerRow: { flexDirection: 'row', alignItems: 'center', gap: 11, paddingTop: 10, borderTopWidth: StyleSheet.hairlineWidth },
  travelerMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 11 },
  travelerAvatar: { width: 42, height: 42, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  travelerInitials: { fontSize: 14, fontWeight: '800' },
  travelerName: { fontSize: 14, fontWeight: '700' },
  travelerHandle: { fontSize: 12, fontWeight: '700' },
  followMiniBtn: { height: 34, paddingHorizontal: 12, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  followMiniText: { fontSize: 12, fontWeight: '700' },
  moreTravelersBtn: { height: 40, borderRadius: 12, borderWidth: StyleSheet.hairlineWidth, alignItems: 'center', justifyContent: 'center', marginTop: 4 },
  moreTravelersText: { fontSize: 13, fontWeight: '700' },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(10, 12, 20, 0.58)' },
  modalScroll: { flexGrow: 1, justifyContent: 'center', padding: 20 },
  modalCard: { borderRadius: 24, padding: 20, borderWidth: StyleSheet.hairlineWidth, gap: 14, width: '100%', maxWidth: 440, alignSelf: 'center' },
  closeCircle: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  modalInput: { height: 46, borderRadius: 12, borderWidth: StyleSheet.hairlineWidth, paddingHorizontal: 14, fontSize: 14.5 },
  modalTextarea: { minHeight: 84, borderRadius: 12, borderWidth: StyleSheet.hairlineWidth, padding: 12, fontSize: 14, textAlignVertical: 'top' },
  chipsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  privacyBanner: { flexDirection: 'row', alignItems: 'center', gap: 9, padding: 11, borderRadius: 12, borderWidth: StyleSheet.hairlineWidth },
  privacyNoteText: { flex: 1, fontSize: 12, lineHeight: 17 },
  errorText: { fontSize: 13, fontWeight: '600' },
  modalActions: { flexDirection: 'row', gap: 10, marginTop: 4 },
  modalCancelBtn: { flex: 1, height: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  modalCancelText: { fontSize: 14, fontWeight: '600' },
  modalSaveBtn: { flex: 1, height: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  modalSaveText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
});
