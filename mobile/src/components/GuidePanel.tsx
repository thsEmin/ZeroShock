import { useEffect, useState, type ReactNode } from 'react';
import { Animated, BackHandler, Platform, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Text } from './AppText';
import { GuideBotLogo } from './GuideBotLogo';
import { Icon } from './Icon';
import { LocalGuideCard } from './LocalGuideCard';
import { EmptyState, Segmented } from './ui';
import type { CatalogLocalGuide } from '../lib/catalog';
import { useT } from '../i18n';
import { useTheme } from '../theme';

export type GuidePanelTab = 'ai' | 'guides';

type ShellProps = {
  visible: boolean;
  title: string;
  subtitle: string;
  onClose: () => void;
  tab: GuidePanelTab;
  onTab: (tab: GuidePanelTab) => void;
  /** Label of the AI pane's switch. */
  aiLabel: string;
  guidesCount: number;
  /** Extra space kept clear above and below the panel (safe-area insets). */
  insetTop?: number;
  insetBottom?: number;
  /** Pin to the viewport on the web (panel opened over any screen). */
  fixed?: boolean;
  children: ReactNode;
};

/**
 * Right-side chat panel shared by the route assistant and the floating guide: a header with the
 * guide's face, a switch between the AI chat and local guides, and the pane below.
 */
export function GuidePanelShell({
  visible,
  title,
  subtitle,
  onClose,
  tab,
  onTab,
  aiLabel,
  guidesCount,
  insetTop = 0,
  insetBottom = 0,
  fixed,
  children,
}: ShellProps) {
  const { t } = useT();
  const { colors, isDark } = useTheme();
  const { width: winW } = useWindowDimensions();
  const [slideAnim] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (!visible) return;
    slideAnim.setValue(0);
    Animated.spring(slideAnim, {
      toValue: 1,
      friction: 8,
      tension: 82,
      useNativeDriver: Platform.OS !== 'web',
    }).start();
  }, [visible, slideAnim]);

  // Android back closes the panel first.
  useEffect(() => {
    if (!visible || Platform.OS !== 'android') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onClose();
      return true;
    });
    return () => sub.remove();
  }, [visible, onClose]);

  if (!visible) return null;

  const drawerWidth = Math.min(360, Math.max(278, Math.round(winW * 0.8)));
  const translateX = slideAnim.interpolate({ inputRange: [0, 1], outputRange: [drawerWidth + 24, 0] });

  return (
    <View
      style={[styles.overlay, fixed && Platform.OS === 'web' && ({ position: 'fixed' } as unknown as object)]}
      pointerEvents="box-none"
    >
      <Pressable style={styles.scrim} onPress={onClose} accessibilityRole="button" accessibilityLabel={t('close')} />
      <Animated.View
        style={[
          styles.drawer,
          {
            top: 8 + insetTop,
            bottom: 8 + insetBottom,
            width: drawerWidth,
            backgroundColor: colors.surface,
            borderColor: colors.borderSubtle,
            transform: [{ translateX }],
          },
        ]}
      >
        <View style={[styles.header, { borderBottomColor: colors.borderSubtle }]}>
          <GuideBotLogo size={36} />
          <View style={{ flex: 1 }}>
            <Text style={[styles.headerTitle, { color: colors.text }]} numberOfLines={1}>{title}</Text>
            <Text style={[styles.headerSub, { color: colors.textMuted }]} numberOfLines={1}>{subtitle}</Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('close')}
            onPress={onClose}
            style={({ pressed }) => [styles.closeBtn, { backgroundColor: colors.surfaceSubtle }, pressed && { opacity: 0.72 }]}
          >
            <Icon name="close" size={16} color={colors.textMuted} strokeWidth={2.2} />
          </Pressable>
        </View>

        <View style={styles.switchRow}>
          <Segmented
            value={tab}
            onChange={onTab}
            options={[
              { value: 'ai', label: aiLabel },
              { value: 'guides', label: `${t('liveGuidesTab')} (${guidesCount})` },
            ]}
          />
        </View>

        <View style={{ flex: 1, backgroundColor: isDark ? undefined : colors.surface }}>{children}</View>
      </Animated.View>
    </View>
  );
}

/** The panel's "Local guides" pane: real people for this destination, with profile and chat buttons. */
export function LocalGuidesPane({ guides, onNavigate }: { guides: CatalogLocalGuide[]; onNavigate: () => void }) {
  const { t } = useT();
  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={panelStyles.thread}>
      {guides.length === 0 ? (
        <EmptyState icon="user" message={t('noResults')} />
      ) : (
        guides.map((g) => <LocalGuideCard key={g.id} guide={g} onNavigate={onNavigate} />)
      )}
    </ScrollView>
  );
}

/** Bubble, chip and composer styles shared by both chat panes. */
export const panelStyles = StyleSheet.create({
  thread: {
    padding: 12,
    gap: 10,
    flexGrow: 1,
  },
  userBubble: {
    alignSelf: 'flex-end',
    maxWidth: '85%',
    borderRadius: 16,
    borderBottomRightRadius: 4,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  userText: {
    color: '#FFFFFF',
    fontSize: 13.5,
    lineHeight: 18,
  },
  aiBubble: {
    borderRadius: 16,
    borderTopLeftRadius: 4,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 12,
    gap: 10,
  },
  aiText: {
    fontSize: 13.5,
    lineHeight: 19,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 2,
  },
  quickChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  quickChipText: {
    fontSize: 12,
    fontWeight: '600',
  },
  composer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    padding: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  input: {
    flex: 1,
    height: 40,
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 12,
    fontSize: 13.5,
  },
  sendBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 95,
  },
  scrim: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(10, 12, 20, 0.14)',
  },
  drawer: {
    position: 'absolute',
    right: 8,
    borderRadius: 22,
    borderWidth: 1,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.22,
    shadowRadius: 18,
    shadowOffset: { width: -4, height: 6 },
    elevation: 12,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerTitle: {
    fontSize: 14.5,
    fontWeight: '800',
  },
  headerSub: {
    fontSize: 11.5,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  switchRow: {
    paddingHorizontal: 12,
    paddingTop: 10,
    paddingBottom: 2,
  },
});
