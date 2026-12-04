import { useEffect, useState } from 'react';
import { Animated, Easing, Modal, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router, type Href } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from './AppText';
import { Icon, type IconName } from './Icon';
import { languages, useT } from '../i18n';
import { useAppStore } from '../state/useAppStore';
import { useTheme } from '../theme';

const DRAWER_WIDTH = 318;
const DANGER_RED = '#E70000';
// react-native-web has no native animated module and warns when asked for it.
const NATIVE_DRIVER = Platform.OS !== 'web';

type DrawerItem = {
  id: string;
  icon: IconName;
  title: string;
  subtitle?: string;
  badge?: number;
  danger?: boolean;
  /** Shows AZ / EN / RU chips in place of the chevron; the row itself is not a link. */
  languageSwitch?: boolean;
  onPress?: () => void;
};

type Props = {
  visible: boolean;
  onClose: () => void;
  onSignOut?: () => void;
  /** Guests get only the language, preferences and legal rows, plus a sign-in row. */
  guest?: boolean;
};

/** Right-to-left slide-in menu drawer hosting profile settings, saved items, legal, and account actions. */
export function ProfileMenuDrawer({ visible, onClose, onSignOut, guest = false }: Props) {
  const { t, lang } = useT();
  const setLanguage = useAppStore((s) => s.setLanguage);
  const activeLang = languages.find((l) => l.id === lang) ?? languages[0];
  const { colors, palette } = useTheme();
  const insets = useSafeAreaInsets();
  const saved = useAppStore((s) => s.saved);
  const savedTotal = saved.restaurants.length + saved.events.length + saved.routes.length;

  const [progress] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (!visible) return;
    progress.setValue(0);
    Animated.timing(progress, {
      toValue: 1,
      duration: 240,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: NATIVE_DRIVER,
    }).start();
  }, [visible, progress]);

  if (!visible) return null;

  const closeAnimated = () => {
    Animated.timing(progress, {
      toValue: 0,
      duration: 180,
      easing: Easing.in(Easing.cubic),
      useNativeDriver: NATIVE_DRIVER,
    }).start(() => onClose());
  };

  const translateX = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [DRAWER_WIDTH, 0],
  });

  const navigateTo = (href: Href) => {
    onClose();
    setTimeout(() => {
      router.push(href);
    }, 40);
  };

  const allGroups: { title: string; items: DrawerItem[] }[] = [
    {
      title: t('preferencesSection'),
      items: [
        {
          id: 'language',
          icon: 'globe',
          title: t('appLanguage'),
          subtitle: activeLang.name,
          languageSwitch: true,
        },
        {
          id: 'preferences',
          icon: 'sliders',
          title: t('preferencesTitle'),
          subtitle: t('preferencesSub'),
          onPress: () => navigateTo('/preferences'),
        },
        {
          id: 'flight-alerts',
          icon: 'bell',
          title: t('flightAlerts'),
          subtitle: t('flightAlertsSub'),
          onPress: () => navigateTo('/flight-alerts'),
        },
        {
          id: 'saved',
          icon: 'bookmark',
          title: t('savedItems'),
          subtitle: t('savedItemsSub'),
          badge: savedTotal,
          onPress: () => navigateTo('/saved'),
        },
      ],
    },
    {
      title: t('legalSection'),
      items: [
        {
          id: 'legal',
          icon: 'shield',
          title: t('legalSection'),
          subtitle: t('legalSectionSub'),
          onPress: () => navigateTo('/terms'),
        },
      ],
    },
    {
      title: t('accountSection'),
      items: [
        {
          id: 'danger-zone',
          icon: 'warning',
          title: t('dangerZone'),
          subtitle: t('dangerZoneSub'),
          danger: true,
          onPress: () => navigateTo('/danger-zone'),
        },
        {
          id: 'sign-out',
          icon: 'logout',
          title: t('signOut'),
          danger: true,
          onPress: () => {
            onClose();
            if (onSignOut) setTimeout(onSignOut, 120);
          },
        },
        {
          id: 'sign-in',
          icon: 'user',
          title: t('tabLogin'),
          onPress: () => navigateTo({ pathname: '/login', params: { mode: 'login' } }),
        },
      ],
    },
  ];

  const guestOnly = ['language', 'preferences', 'legal', 'sign-in'];
  const groups = allGroups
    .map((g) => ({
      ...g,
      items: g.items.filter((i) => (guest ? guestOnly.includes(i.id) : i.id !== 'sign-in')),
    }))
    .filter((g) => g.items.length > 0);

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={closeAnimated}>
      <View style={styles.root}>
        <Animated.View style={[styles.backdrop, { opacity: progress }]}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={closeAnimated}
            accessibilityRole="button"
            accessibilityLabel={t('close')}
          />
        </Animated.View>

        <Animated.View
          style={[
            styles.drawer,
            {
              width: DRAWER_WIDTH,
              backgroundColor: colors.surface,
              borderLeftColor: colors.borderSubtle,
              paddingTop: Math.max(insets.top + 14, 22),
              paddingBottom: Math.max(insets.bottom + 16, 22),
              transform: [{ translateX }],
            },
          ]}
        >
          <View style={[styles.header, { borderBottomColor: colors.borderSubtle }]}>
            <Text style={[styles.headerTitle, { color: colors.text }]}>{t('menuTitle')}</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('close')}
              onPress={closeAnimated}
              style={({ pressed }) => [
                styles.closeBtn,
                { backgroundColor: colors.surfaceSubtle },
                pressed && { opacity: 0.75 },
              ]}
            >
              <Icon name="close" size={16} color={colors.textMuted} strokeWidth={2.2} />
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
            {groups.map((group, gIdx) => (
              <View
                key={group.title}
                style={[
                  styles.group,
                  gIdx > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.borderSubtle, paddingTop: 14 },
                ]}
              >
                <Text style={[styles.groupTitle, { color: colors.textMuted }]}>{group.title}</Text>
                <View style={styles.groupList}>
                  {group.items.map((item, idx) => (
                    <Pressable
                      key={item.id}
                      accessibilityRole={item.languageSwitch ? undefined : 'button'}
                      disabled={item.languageSwitch}
                      onPress={item.onPress}
                      style={({ pressed }) => [
                        styles.row,
                        idx > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.borderSubtle },
                        pressed && { opacity: 0.76 },
                      ]}
                    >
                      <View
                        style={[
                          styles.iconBox,
                          {
                            backgroundColor: item.danger
                              ? 'rgba(231, 0, 0, 0.12)'
                              : colors.surfaceSubtle,
                          },
                        ]}
                      >
                        <Icon
                          name={item.icon}
                          size={17}
                          color={item.danger ? DANGER_RED : colors.text}
                          strokeWidth={1.85}
                        />
                      </View>
                      <View style={{ flex: 1, gap: 2 }}>
                        <Text
                          style={[
                            styles.rowTitle,
                            { color: item.danger ? DANGER_RED : colors.text },
                          ]}
                        >
                          {item.title}
                        </Text>
                        {!!item.subtitle && (
                          <Text style={[styles.rowSub, { color: colors.textMuted }]} numberOfLines={2}>
                            {item.subtitle}
                          </Text>
                        )}
                      </View>
                      {!!item.badge && ( // no pill for 0
                        <View style={[styles.badgePill, { backgroundColor: palette.lime }]}>
                          <Text style={styles.badgeText}>{item.badge}</Text>
                        </View>
                      )}
                      {item.languageSwitch ? (
                        <View style={styles.langPills} accessibilityRole="radiogroup" accessibilityLabel={t('langAria')}>
                          {languages.map((l) => {
                            const on = l.id === lang;
                            return (
                              <Pressable
                                key={l.id}
                                accessibilityRole="radio"
                                accessibilityLabel={l.name}
                                accessibilityState={{ checked: on }}
                                onPress={() => setLanguage(l.id)}
                                hitSlop={4}
                                style={({ pressed }) => [
                                  styles.langChip,
                                  { borderColor: colors.border, backgroundColor: colors.surface },
                                  on && { backgroundColor: palette.accentFill, borderColor: palette.accentFill },
                                  pressed && { opacity: 0.75 },
                                ]}
                              >
                                <Text style={[styles.langCode, { color: colors.textMuted }, on && { color: palette.onAccent }]}>
                                  {l.code}
                                </Text>
                              </Pressable>
                            );
                          })}
                        </View>
                      ) : (
                        <View style={{ transform: [{ rotate: '180deg' }] }}>
                          <Icon
                            name="chevronLeft"
                            size={15}
                            color={item.danger ? DANGER_RED : colors.textMuted}
                            strokeWidth={1.8}
                          />
                        </View>
                      )}
                    </Pressable>
                  ))}
                </View>
              </View>
            ))}
          </ScrollView>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(10, 12, 20, 0.52)',
  },
  drawer: {
    height: '100%',
    maxWidth: '86%',
    borderLeftWidth: StyleSheet.hairlineWidth,
    shadowColor: '#000',
    shadowOpacity: 0.22,
    shadowRadius: 18,
    shadowOffset: { width: -6, height: 0 },
    elevation: 14,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingBottom: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerTitle: { fontSize: 19, fontWeight: '800' },
  closeBtn: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  scrollContent: { padding: 16, gap: 16, paddingBottom: 32 },
  group: { gap: 4 },
  groupTitle: { fontSize: 12.5, fontWeight: '700', paddingHorizontal: 4, marginBottom: 4 },
  groupList: {},
  row: { flexDirection: 'row', alignItems: 'center', gap: 11, paddingVertical: 11, paddingHorizontal: 4 },
  iconBox: { width: 34, height: 34, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  rowTitle: { fontSize: 14, fontWeight: '700' },
  rowSub: { fontSize: 11.5, lineHeight: 15 },
  badgePill: { minWidth: 22, height: 22, borderRadius: 11, paddingHorizontal: 6, alignItems: 'center', justifyContent: 'center' },
  langPills: { flexDirection: 'row', gap: 4 },
  langChip: { height: 28, paddingHorizontal: 8, borderRadius: 14, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  langCode: { fontSize: 11.5, fontWeight: '700' },
  badgeText: { fontSize: 11.5, fontWeight: '800', color: '#17161B' },
});
