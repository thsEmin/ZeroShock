// What a guest sees on the Profile tab: a blurred outline of a profile (no real data) and a card asking them
// to sign in or create an account. It cannot be closed; the tab bar stays usable to go elsewhere.
import { useState } from 'react';
import { Modal, Platform, Pressable, StyleSheet, View } from 'react-native';
import { create } from 'zustand';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from './AppText';
import { Icon } from './Icon';
import { ProfileMenuDrawer } from './ProfileMenuDrawer';
import { useT } from '../i18n';
import { useTheme } from '../theme';

/** Grey blocks shaped like the Profile screen, so the blur hints at what is behind the sign-in. */
function ProfileOutline() {
  const { colors, palette } = useTheme();
  const block = { backgroundColor: colors.surfaceSubtle };
  return (
    <View style={[styles.outline, Platform.OS === 'web' ? ({ filter: 'blur(10px)' } as object) : null]} pointerEvents="none">
      <View style={styles.outlineHeader}>
        <View style={[styles.bar, block, { width: 120, height: 30 }]} />
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={[styles.square, block]} />
          <View style={[styles.square, block]} />
        </View>
      </View>
      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <View style={[styles.banner, { backgroundColor: palette.royalBlue }]} />
        <View style={[styles.avatar, { backgroundColor: colors.surfaceSubtle, borderColor: colors.surface }]} />
        <View style={{ padding: 18, gap: 10 }}>
          <View style={[styles.bar, block, { width: '55%' }]} />
          <View style={[styles.bar, block, { width: '40%', height: 12 }]} />
          <View style={[styles.bar, block, { width: '30%', height: 12 }]} />
        </View>
      </View>
      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border, padding: 18, gap: 18 }]}>
        <View style={[styles.bar, block, { width: '60%' }]} />
        <View style={{ flexDirection: 'row', justifyContent: 'space-around' }}>
          {[0, 1, 2].map((i) => <View key={i} style={[styles.badge, { backgroundColor: palette.royalBlue, opacity: 0.5 }]} />)}
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-around' }}>
          {[0, 1, 2].map((i) => <View key={i} style={[styles.badge, { backgroundColor: palette.lavender }]} />)}
        </View>
      </View>
    </View>
  );
}

/** Asks a guest to sign in or create an account. `onContinue` is the "continue as guest" choice. */
function GuestAuthCard({ body, onLeave, onContinue }: { body: string; onLeave?: () => void; onContinue: () => void }) {
  const { t } = useT();
  const { colors, palette } = useTheme();
  const toLogin = (mode: 'login' | 'signup') => {
    onLeave?.();
    router.push({ pathname: '/login', params: { mode } });
  };
  return (
    <View style={[styles.prompt, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={[styles.icon, { backgroundColor: palette.tealTint, borderColor: palette.tealTintBorder }]}>
        <Icon name="user" size={22} color={palette.tealStrong} strokeWidth={2.2} />
      </View>
      <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>{t('guestPromptTitle')}</Text>
      <Text style={[styles.body, { color: colors.textMuted }]}>{body}</Text>
      <View style={{ gap: 10, marginTop: 4 }}>
        <Pressable
          accessibilityRole="button"
          onPress={() => toLogin('login')}
          style={({ pressed }) => [styles.btn, { backgroundColor: colors.actionFill, opacity: pressed ? 0.85 : 1 }]}
        >
          <Text style={[styles.btnText, { color: colors.onFill }]}>{t('tabLogin')}</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={() => toLogin('signup')}
          style={({ pressed }) => [styles.btn, { backgroundColor: colors.surfaceSubtle, borderWidth: 1, borderColor: colors.border, opacity: pressed ? 0.85 : 1 }]}
        >
          <Text style={[styles.btnText, { color: colors.text }]}>{t('tabSignup')}</Text>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={onContinue} style={styles.link} hitSlop={6}>
          <Text style={[styles.linkText, { color: colors.link }]}>{t('guestPromptContinue')}</Text>
        </Pressable>
      </View>
    </View>
  );
}

/** The whole Profile tab for a guest: a blurred outline with the sign-in card on top. */
export function GuestProfileGate() {
  const { t } = useT();
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const [menuOpen, setMenuOpen] = useState(false);
  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <ProfileOutline />
      <View style={[StyleSheet.absoluteFill, { backgroundColor: isDark ? 'rgba(0,0,0,0.6)' : 'rgba(15,15,25,0.35)' }]} />
      <View style={styles.center} accessibilityViewIsModal>
        <GuestAuthCard body={t('guestPromptBody')} onContinue={() => router.navigate('/')} />
      </View>
      {/* The menu stays open to guests so they can still change the language, preferences and read the legal pages. */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('menuTitle')}
        onPress={() => setMenuOpen(true)}
        style={({ pressed }) => [
          styles.menuBtn,
          { top: insets.top + 16, backgroundColor: colors.surface, borderColor: colors.border },
          pressed && { opacity: 0.78 },
        ]}
      >
        <Icon name="menu" size={20} color={colors.text} strokeWidth={1.8} />
      </Pressable>
      <ProfileMenuDrawer visible={menuOpen} onClose={() => setMenuOpen(false)} guest />
    </View>
  );
}

// ------------------------------------------------------------------ popup for actions that need an account
type GuestPromptState = { body: 'save' | null; open: (body: 'save') => void; close: () => void };
const useGuestPrompt = create<GuestPromptState>((set) => ({
  body: null,
  open: (body) => set({ body }),
  close: () => set({ body: null }),
}));

/** Opens the sign-in card over the current screen (e.g. when a guest taps Save). */
export const openGuestPrompt = (reason: 'save') => useGuestPrompt.getState().open(reason);

/** Mounted once in the root layout. */
export function GuestPromptHost() {
  const { t } = useT();
  const { isDark } = useTheme();
  const body = useGuestPrompt((s) => s.body);
  const close = useGuestPrompt((s) => s.close);
  if (!body) return null;
  const backdrop = [
    StyleSheet.absoluteFill,
    { backgroundColor: isDark ? 'rgba(0,0,0,0.6)' : 'rgba(15,15,25,0.35)' },
    Platform.OS === 'web' ? ({ backdropFilter: 'blur(10px)', WebkitBackdropFilter: 'blur(10px)' } as object) : null,
  ];
  return (
    <Modal visible transparent animationType="fade" statusBarTranslucent onRequestClose={close}>
      <View style={backdrop} />
      <View style={styles.center} accessibilityViewIsModal>
        <GuestAuthCard body={t('guestSaveBody')} onLeave={close} onContinue={close} />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, overflow: 'hidden' },
  outline: { flex: 1, padding: 16, paddingTop: 20, gap: 16, opacity: 0.9 },
  outlineHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  bar: { height: 18, borderRadius: 8 },
  square: { width: 46, height: 46, borderRadius: 14 },
  card: { borderRadius: 22, borderWidth: 1, overflow: 'hidden' },
  banner: { height: 110 },
  avatar: { width: 84, height: 84, borderRadius: 20, borderWidth: 4, marginTop: -42, marginLeft: 18 },
  badge: { width: 72, height: 72, borderRadius: 36 },
  menuBtn: { position: 'absolute', right: 16, width: 46, height: 46, borderRadius: 14, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  center: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, alignItems: 'center', justifyContent: 'center', padding: 20 },
  prompt: { width: '100%', maxWidth: 400, borderRadius: 20, borderWidth: 1, padding: 20, gap: 12 },
  icon: { width: 46, height: 46, borderRadius: 14, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 18, fontWeight: '800' },
  body: { fontSize: 14.5, lineHeight: 21 },
  btn: { height: 46, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  btnText: { fontSize: 15, fontWeight: '700' },
  link: { alignItems: 'center', paddingVertical: 6 },
  linkText: { fontSize: 14, fontWeight: '700' },
});
