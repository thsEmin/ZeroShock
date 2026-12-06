import { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { Text, TextInput } from '../../components/AppText';
import { router } from 'expo-router';
import { AvatarCropModal, AvatarEditModal, AvatarLightboxModal } from '../../components/AvatarModals';
import { BadgesGrid } from '../../components/BadgesGrid';
import { withCountryCounts } from '../../components/CountryBadges';
import { CountryPicker } from '../../components/CountryPicker';
import { FollowListModal } from '../../components/FollowListModal';
import { GuestProfileGate } from '../../components/GuestAuth';
import { UsernameField } from '../../components/UsernameField';
import { Icon } from '../../components/Icon';
import { ProfileMenuDrawer } from '../../components/ProfileMenuDrawer';
import { ProfilePostsSection } from '../../components/ProfilePostsSection';
import { ProfileShareModal } from '../../components/ProfileShareModal';
import { Card, Chip, CountryFlag, H1, ModalCloseButton, Muted, Screen, Toggle } from '../../components/ui';
import { TRAVELER_INTERESTS } from '../../data/badges';
import { findCountry } from '../../data/countries';
import { useCountry } from '../../lib/catalog';
import { pick, useT } from '../../i18n';
import { signOut } from '../../lib/auth';
import { confirmAction, showMessage } from '../../lib/confirm';
import {
  saveOwnerAvatar,
  saveOwnerPublicProfile,
  syncOwnerPublicExtras,
  useOwnerBadges,
  useOwnerPublicProfile,
} from '../../lib/publicProfileSync';
import { useSession } from '../../lib/session';
import { answerFollowRequest } from '../../lib/social';
import { useAppStore } from '../../state/useAppStore';
import { BANNER_THEMES, useTheme } from '../../theme';

function pickWebAvatar(
  onSelect: (picked: { uri: string; width: number; height: number }) => void,
  onError: () => void
) {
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
      onSelect({
        uri: url,
        width: img.naturalWidth || img.width || 256,
        height: img.naturalHeight || img.height || 256,
      });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      onError(); // a format the browser cannot read, such as HEIC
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
  const isGuest = s.guest && !session;

  const ownerProfile = useOwnerPublicProfile(session);
  const ownerBadges = useOwnerBadges();
  const [colorPickerOpen, setColorPickerOpen] = useState(false);

  const [editOpen, setEditOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [avatarPreviewOpen, setAvatarPreviewOpen] = useState(false);
  const [avatarEditOpen, setAvatarEditOpen] = useState(false);
  const [pendingCrop, setPendingCrop] = useState<{ uri: string; width: number; height: number } | null>(null);
  const [followModal, setFollowModal] = useState<'followers' | 'following' | 'friends' | null>(null);
  const [draftFullName, setDraftFullName] = useState('');
  const [draftUsername, setDraftUsername] = useState('');
  const [draftBio, setDraftBio] = useState('');
  const [draftInterests, setDraftInterests] = useState<string[]>([]);
  const [editError, setEditError] = useState('');
  const [savingPublic, setSavingPublic] = useState(false);
  const [addCountryOpen, setAddCountryOpen] = useState(false);

  const fullName: string = ownerProfile.fullName;
  const initials = fullName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('') || 'U';
  const earnedBadges = ownerBadges.filter((b) => b.progress.unlocked);
  const badgeCount = withCountryCounts(ownerProfile.unlockedBadges, earnedBadges.length, ownerBadges.length);
  // Friends: people who follow each other.
  const friendsCount = s.followingUsernames.filter((u) => s.followerUsernames.includes(u)).length;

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
        else if (res.reason === 'username_limit') {
          const next = res.nextAt ? new Date(res.nextAt) : null;
          const date = next && !Number.isNaN(next.getTime())
            ? next.toLocaleDateString(lang === 'az' ? 'az-Latn-AZ' : lang, { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })
            : '14';
          setEditError(tf('usernameChangeLimit', { date }));
        }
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

  const logOut = () => confirmAction(t('signOutTitle'), t('signOutBody'), t('cancel'), t('signOut'), async () => {
    await signOut();
    router.replace('/login');
  }, 'info');

  const activeBanner = BANNER_THEMES.find((b) => b.id === s.bannerColor) ?? BANNER_THEMES[0];
  const bannerHex = isDark ? activeBanner.dark : activeBanner.light;

  const photoFailed = () => showMessage(t('uploadPhoto'), t('photoFailed'), 'info');
  const changeAvatar = async (uri: string | null) => {
    if (!(await saveOwnerAvatar(uri, session))) photoFailed();
  };

  const closeCrop = () => {
    if (pendingCrop?.uri?.startsWith('blob:') && typeof URL !== 'undefined') {
      URL.revokeObjectURL(pendingCrop.uri);
    }
    setPendingCrop(null);
  };

  const handleUploadAvatar = () => {
    if (Platform.OS === 'web') {
      pickWebAvatar((picked) => setPendingCrop(picked), photoFailed);
    } else {
      showMessage(t('uploadPhoto'), t('photoWebOnly'), 'info');
    }
  };

  // Guests never see the profile itself, only the sign-in prompt over a blurred outline.
  if (isGuest) return <GuestProfileGate />;

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <Screen>
        <View style={styles.pageHeaderRow}>
          <H1>{t('profileTitle')}</H1>
          <View style={styles.headerActionsRow}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('communityTitle')}
              onPress={() => router.push('/discover')}
              style={({ pressed }) => [
                styles.headerIconBtn,
                { backgroundColor: colors.surfaceSubtle, borderColor: colors.borderSubtle },
                pressed && { opacity: 0.78 },
              ]}
            >
              <Icon name="userPlus" size={20} color={colors.text} strokeWidth={1.8} />
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('menuTitle')}
              onPress={() => setMenuOpen(true)}
              style={({ pressed }) => [
                styles.headerIconBtn,
                { backgroundColor: colors.surfaceSubtle, borderColor: colors.borderSubtle },
                pressed && { opacity: 0.78 },
              ]}
            >
              <Icon name="menu" size={20} color={colors.text} strokeWidth={1.8} />
            </Pressable>
          </View>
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
              <View style={styles.avatarWrap}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={s.avatarUri ? fullName : t('uploadPhoto')}
                  onPress={() => {
                    if (s.avatarUri) setAvatarPreviewOpen(true);
                    else handleUploadAvatar();
                  }}
                  style={({ pressed }) => [pressed && { opacity: 0.88 }]}
                >
                  <View style={[styles.avatar, { backgroundColor: colors.surfaceSubtle, borderColor: colors.surface }]}>
                    {s.avatarUri ? (
                      <Image source={{ uri: s.avatarUri }} style={StyleSheet.absoluteFill} contentFit="cover" accessibilityLabel={fullName} />
                    ) : (
                      <Text style={[styles.avatarText, { color: colors.text }]}>{initials}</Text>
                    )}
                  </View>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={s.avatarUri ? t('editPhotoTitle') : t('uploadPhoto')}
                  onPress={() => {
                    if (s.avatarUri) setAvatarEditOpen(true);
                    else handleUploadAvatar();
                  }}
                  hitSlop={6}
                  style={({ pressed }) => [
                    styles.cameraBadge,
                    shadow.card,
                    { backgroundColor: colors.surface, borderColor: colors.borderSubtle },
                    pressed && { opacity: 0.8 },
                  ]}
                >
                  <Icon name={s.avatarUri ? 'edit' : 'cameraPlus'} size={13} color={colors.text} strokeWidth={1.9} />
                </Pressable>
              </View>

              <View style={styles.headerBadges}>
                <View style={[styles.status, { backgroundColor: palette.lavender }]}>
                  <Text style={[styles.statusText, { color: palette.lavenderInk }]}>{t(s.travelerType)}</Text>
                </View>
              </View>
            </View>

            <View style={{ gap: 4, marginTop: 10 }}>
              <View style={{ gap: 2 }}>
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
                <Pressable
                  accessibilityRole="button"
                  onPress={() => setFollowModal('friends')}
                  style={({ pressed }) => [pressed && { opacity: 0.7 }]}
                >
                  <Text style={[styles.socialStat, { color: colors.text }]}>
                    {friendsCount} <Muted>{t('friendsLabel')}</Muted>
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
                  {BANNER_THEMES.map((b) => {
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

        {!!session && s.incomingRequests.length > 0 && (
          <Card style={{ gap: 12 }}>
            <View style={{ gap: 10 }}>
              <View>
                <Text style={[styles.cardTitle, { color: colors.text }]}>{t('followRequestsTitle')}</Text>
                <Muted>{tf('followRequestsCount', { n: s.incomingRequests.length })}</Muted>
              </View>
              {s.incomingRequests.map((r) => (
                <View key={r.username} style={styles.requestRow}>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => router.push(`/u?username=${encodeURIComponent(r.username)}`)}
                    style={({ pressed }) => [{ flex: 1, gap: 1 }, pressed && { opacity: 0.72 }]}
                  >
                    <Text style={[styles.toggleLabel, { color: colors.text }]} numberOfLines={1}>{r.fullName}</Text>
                    <Muted>@{r.username}</Muted>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => void answerFollowRequest(r, true, session)}
                    style={({ pressed }) => [styles.requestBtn, { backgroundColor: palette.royalBlue }, pressed && { opacity: 0.82 }]}
                  >
                    <Text style={[styles.requestBtnText, { color: '#FFFFFF' }]}>{t('acceptBtn')}</Text>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => void answerFollowRequest(r, false, session)}
                    style={({ pressed }) => [styles.requestBtn, { backgroundColor: colors.surfaceSubtle, borderWidth: 1, borderColor: colors.border }, pressed && { opacity: 0.82 }]}
                  >
                    <Text style={[styles.requestBtnText, { color: colors.text }]}>{t('declineBtn')}</Text>
                  </Pressable>
                </View>
              ))}
            </View>
          </Card>
        )}

        <ProfilePostsSection username={ownerProfile.username} displayName={fullName} />

        <Card style={{ gap: 12 }}>
          <View style={styles.sectionHeaderRow}>
            <Text style={[styles.cardTitle, { color: colors.text }]}>{t('badgesTitle')}</Text>
            <Muted>{badgeCount.n} / {badgeCount.total}</Muted>
          </View>
          <BadgesGrid items={ownerBadges} limit={8} columns={4} />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('viewMoreBadges')}
            onPress={() => router.push(`/badges?username=${encodeURIComponent(ownerProfile.username)}`)}
            style={({ pressed }) => [
              styles.badgesMoreBtn,
              { backgroundColor: colors.surface, borderColor: colors.borderSubtle },
              pressed && { opacity: 0.78 },
            ]}
          >
            <Text style={[styles.badgesMoreBtnText, { color: colors.link }]}>{t('seeMorePosts')}</Text>
            <Icon name="arrowRight" size={16} color={colors.link} strokeWidth={2.2} />
          </Pressable>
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

      <AvatarLightboxModal
        visible={avatarPreviewOpen}
        uri={s.avatarUri}
        name={fullName}
        onClose={() => setAvatarPreviewOpen(false)}
      />

      <AvatarEditModal
        visible={avatarEditOpen}
        uri={s.avatarUri}
        name={fullName}
        onClose={() => setAvatarEditOpen(false)}
        onChangePhoto={handleUploadAvatar}
        onDeletePhoto={() => void changeAvatar(null)}
      />

      <AvatarCropModal
        key={pendingCrop?.uri ?? 'closed'}
        visible={Boolean(pendingCrop)}
        imageUri={pendingCrop?.uri ?? null}
        naturalSize={pendingCrop ? { width: pendingCrop.width, height: pendingCrop.height } : null}
        onCancel={closeCrop}
        onError={() => {
          closeCrop();
          photoFailed();
        }}
        onConfirm={(dataUrl) => {
          closeCrop();
          void changeAvatar(dataUrl);
        }}
      />

      <Modal visible={editOpen} transparent animationType="fade" onRequestClose={() => { if (!savingPublic) setEditOpen(false); }}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.modalBackdrop}>
          <ScrollView contentContainerStyle={styles.modalScroll} keyboardShouldPersistTaps="handled">
            <View style={[styles.modalCard, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}>
              <View style={styles.sectionHeaderRow}>
                <Text style={[styles.cardTitle, { color: colors.text }]}>{t('editPublicProfile')}</Text>
                <ModalCloseButton onPress={() => !savingPublic && setEditOpen(false)} />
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
                <UsernameField
                  value={draftUsername}
                  onChangeText={(txt) => {
                    setDraftUsername(txt);
                    if (editError) setEditError('');
                  }}
                  ownUsername={ownerProfile.username}
                />
                <Muted style={{ fontSize: 11.5 }}>{t('usernameChangeRule')}</Muted>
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

      <ProfileMenuDrawer
        visible={menuOpen}
        onClose={() => setMenuOpen(false)}
        onSignOut={logOut}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  requestRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  requestBtn: { height: 32, paddingHorizontal: 12, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  requestBtnText: { fontSize: 12.5, fontWeight: '700' },
  pageHeaderRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  headerActionsRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  headerIconBtn: { width: 40, height: 40, borderRadius: 13, borderWidth: StyleSheet.hairlineWidth, alignItems: 'center', justifyContent: 'center' },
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
  cameraBadge: { position: 'absolute', right: -4, bottom: -4, width: 25, height: 25, borderRadius: 8, borderWidth: StyleSheet.hairlineWidth, alignItems: 'center', justifyContent: 'center' },
  headerBadges: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  name: { fontSize: 19, fontWeight: '700', letterSpacing: -0.2 },
  routeRow: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  route: { fontSize: 13, fontWeight: '500' },
  status: { borderRadius: 8, paddingHorizontal: 10, paddingVertical: 5 },
  statusText: { fontSize: 12, fontWeight: '600' },
  colorBar: { marginTop: 12, paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth, gap: 8 },
  swatchRow: { flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap' },
  swatch: { width: 32, height: 32, borderRadius: 9, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  cardTitle: { fontSize: 17, fontWeight: '700', letterSpacing: -0.2 },
  link: { fontSize: 13, fontWeight: '600' },
  label: { fontSize: 12.5, fontWeight: '600' },
  toggleRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
  toggleLabel: { fontSize: 15, fontWeight: '600' },
  usernameHandle: { fontSize: 13.5, fontWeight: '700' },
  bioPreview: { fontSize: 13.5, lineHeight: 19 },
  socialBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, paddingTop: 10, marginTop: 10, borderTopWidth: StyleSheet.hairlineWidth },
  socialCounts: { flexDirection: 'row', alignItems: 'center', gap: 16, flexWrap: 'wrap', flex: 1 },
  socialStat: { fontSize: 13.5, fontWeight: '700' },
  socialIconActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  socialIconBtn: { width: 36, height: 36, borderRadius: 12, borderWidth: StyleSheet.hairlineWidth, alignItems: 'center', justifyContent: 'center' },
  sectionHeaderRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  badgesMoreBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
  },
  badgesMoreBtnText: { fontSize: 14, fontWeight: '700' },
  smallPillBtn: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999 },
  stampsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  stampChip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 12, borderWidth: StyleSheet.hairlineWidth },
  stampLabel: { fontSize: 12.5, fontWeight: '600' },
  stampYear: { fontSize: 11, fontWeight: '600' },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(10, 12, 20, 0.58)' },
  modalScroll: { flexGrow: 1, justifyContent: 'center', padding: 20 },
  modalCard: { borderRadius: 24, padding: 20, borderWidth: StyleSheet.hairlineWidth, gap: 14, width: '100%', maxWidth: 440, alignSelf: 'center' },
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
