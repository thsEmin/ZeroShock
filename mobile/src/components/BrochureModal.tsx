// Full-screen viewer for the tri-fold brochure (image-viewer style): Download PNG, Print / PDF and
// Share on top, the spread (desktop) or a swipeable 1 / 3 pager (phones) below.
import { useEffect, useMemo, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { Image } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { Text } from './AppText';
import { Icon } from './Icon';
import { BrochurePanel, BrochureSpread, brochureColors } from './BrochureView';
import { buildBrochureData, formatBrochureShareText } from '../lib/brochure';
import {
  downloadBrochurePng,
  installPrintStyles,
  printBrochure,
  PRINT_SHEET_ID,
  renderBrochurePng,
  shareBrochure,
  type ExportOutcome,
} from '../lib/brochureExport';
import { bt, type BrochureKey } from '../i18n/brochure';
import type { Language } from '../i18n/strings';

const isWeb = Platform.OS === 'web';
const DESIGN_PANEL = 360;
const GAP = 12;
const WIDE = 980;
const INK = '#F7F2E8';

type Mode = 'pages' | 'spread' | 'poster';

export function BrochureModal({ visible, onClose, home, dest, lang }: { visible: boolean; onClose: () => void; home: string; dest: string; lang: Language }) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const data = useMemo(() => buildBrochureData(home, dest, lang), [home, dest, lang]);
  const t = (k: BrochureKey) => bt(lang, k);
  const wide = width >= WIDE;
  const [mode, setMode] = useState<Mode>(wide ? 'spread' : 'pages');
  const [page, setPage] = useState(0);
  const [busy, setBusy] = useState<null | 'download' | 'share'>(null);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pager = useRef<ComponentRef<typeof ScrollView>>(null);
  const sharePng = useRef<Blob | null>(null);

  // Wide screens start on the spread, phones on pages; a poster choice survives resizes.
  const effectiveMode: Mode = mode === 'poster' && data.staticImage ? 'poster' : wide ? 'spread' : mode === 'poster' ? 'pages' : mode;

  useEffect(() => {
    if (!visible || !isWeb) return;
    return installPrintStyles();
  }, [visible]);

  // Phones that can share files get the PNG ready before the tap, so the share keeps the user gesture.
  useEffect(() => {
    sharePng.current = null;
    if (!visible || !isWeb || typeof navigator === 'undefined' || typeof navigator.canShare !== 'function') return;
    let cancelled = false;
    renderBrochurePng(data).then((b) => {
      if (!cancelled) sharePng.current = b;
    });
    return () => {
      cancelled = true;
    };
  }, [visible, data]);

  useEffect(() => () => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2600);
  };
  const report = (o: ExportOutcome) => {
    if (o === 'cancelled') return;
    showToast(t(o === 'downloaded' ? 'downloaded' : o === 'shared' ? 'shared' : o === 'copied' ? 'copied' : 'failed'));
  };

  const onDownload = async () => {
    if (busy) return;
    setBusy('download');
    try {
      report(await downloadBrochurePng(data));
    } finally {
      setBusy(null);
    }
  };
  const onPrint = () => {
    if (!printBrochure()) showToast(t('failed'));
  };
  const onShare = async () => {
    if (busy) return;
    setBusy('share');
    try {
      const url = isWeb && typeof window !== 'undefined' ? `${window.location.origin}/culture` : undefined;
      report(await shareBrochure(data, formatBrochureShareText(data, url), url, sharePng.current));
    } finally {
      setBusy(null);
    }
  };

  // Sizes
  const sidePad = wide ? 32 : 16;
  const spreadPanel = wide ? Math.min(380, Math.floor((width - sidePad * 2) / 3)) : DESIGN_PANEL;
  const pagePanel = Math.min(width - 40, 400);
  const showLabels = width >= 720;

  const onPagerScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const i = Math.round(e.nativeEvent.contentOffset.x / (pagePanel + GAP));
    if (i !== page && i >= 0 && i < 3) setPage(i);
  };
  const goTo = (i: number) => {
    setPage(i);
    pager.current?.scrollTo({ x: i * (pagePanel + GAP), animated: true });
  };

  const modes: { value: Mode; label: string }[] = [
    ...(wide ? [{ value: 'spread' as Mode, label: t('fullSpread') }] : [
      { value: 'pages' as Mode, label: t('pages') },
      { value: 'spread' as Mode, label: t('fullSpread') },
    ]),
    ...(data.staticImage ? [{ value: 'poster' as Mode, label: 'Poster' }] : []),
  ];

  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={[styles.topBar, { paddingTop: insets.top + 10, paddingHorizontal: sidePad }]}>
          <View style={styles.titleBlock}>
            <Text style={styles.title} numberOfLines={1}>{t('docTitle')}</Text>
            <Text style={styles.subtitle} numberOfLines={1}>{data.route} · {data.city}</Text>
          </View>
          <View style={styles.actions}>
            {isWeb && (
              <ActionButton
                label={busy === 'download' ? t('preparing') : t('download')}
                showLabel={showLabels}
                primary
                disabled={busy !== null}
                onPress={onDownload}
                icon={<DownloadGlyph color={brochureColors.ink} />}
                testID="brochure-download"
              />
            )}
            {isWeb && (
              <ActionButton label={t('print')} showLabel={showLabels} onPress={onPrint} icon={<PrintGlyph color={INK} />} testID="brochure-print" />
            )}
            <ActionButton
              label={t('share')}
              showLabel={showLabels}
              disabled={busy !== null}
              onPress={onShare}
              icon={<Icon name="share" size={17} color={INK} strokeWidth={1.9} />}
              testID="brochure-share"
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('close')}
              onPress={onClose}
              testID="brochure-close"
              style={({ pressed }) => [styles.closeBtn, pressed && { opacity: 0.7 }]}
            >
              <Icon name="close" size={18} color={INK} strokeWidth={2} />
            </Pressable>
          </View>
        </View>

        {modes.length > 1 && (
          <View style={styles.modeRow}>
            {modes.map((m) => (
              <Pressable
                key={m.value}
                accessibilityRole="button"
                accessibilityState={{ selected: effectiveMode === m.value }}
                onPress={() => setMode(m.value)}
                style={[styles.modeBtn, effectiveMode === m.value && styles.modeBtnOn]}
              >
                <Text style={[styles.modeText, effectiveMode === m.value && styles.modeTextOn]}>{m.label}</Text>
              </Pressable>
            ))}
          </View>
        )}

        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={[styles.body, { paddingBottom: insets.bottom + 28, minHeight: height * 0.5 }]}
          showsVerticalScrollIndicator={false}
        >
          {effectiveMode === 'poster' && data.staticImage ? (
            <Image source={data.staticImage} style={{ width: width - sidePad * 2, aspectRatio: 297 / 210 }} contentFit="contain" />
          ) : effectiveMode === 'spread' ? (
            wide ? (
              <BrochureSpread data={data} panelWidth={spreadPanel} style={styles.sheetShadow} />
            ) : (
              <ScaledSpread data={data} available={width - 24} />
            )
          ) : (
            <View style={{ width }}>
              <ScrollView
                ref={pager}
                horizontal
                snapToInterval={pagePanel + GAP}
                snapToAlignment="start"
                decelerationRate="fast"
                disableIntervalMomentum
                showsHorizontalScrollIndicator={false}
                onScroll={onPagerScroll}
                scrollEventThrottle={32}
                contentContainerStyle={{ paddingHorizontal: (width - pagePanel) / 2, gap: GAP, alignItems: 'flex-start' }}
              >
                {[0, 1, 2].map((i) => (
                  <View key={i} style={[styles.page, styles.sheetShadow]}>
                    <BrochurePanel index={i} data={data} width={pagePanel} last />
                  </View>
                ))}
              </ScrollView>
            </View>
          )}
        </ScrollView>

        {effectiveMode === 'pages' && (
          <View style={[styles.pagerFoot, { paddingBottom: insets.bottom + 14 }]}>
            <Pressable accessibilityRole="button" accessibilityLabel="‹" disabled={page === 0} onPress={() => goTo(page - 1)} style={[styles.navBtn, page === 0 && { opacity: 0.3 }]}>
              <Icon name="chevronLeft" size={18} color={INK} strokeWidth={2} />
            </Pressable>
            <View style={styles.dots}>
              {[0, 1, 2].map((i) => (
                <Pressable key={i} accessibilityRole="button" accessibilityLabel={`${i + 1} / 3`} onPress={() => goTo(i)} hitSlop={8}>
                  <View style={[styles.dot, i === page && styles.dotOn]} />
                </Pressable>
              ))}
            </View>
            <Text style={styles.pageCount} testID="brochure-page-count">{page + 1} / 3</Text>
            <Pressable accessibilityRole="button" accessibilityLabel="›" disabled={page === 2} onPress={() => goTo(page + 1)} style={[styles.navBtn, page === 2 && { opacity: 0.3 }]}>
              <View style={{ transform: [{ rotate: '180deg' }] }}>
                <Icon name="chevronLeft" size={18} color={INK} strokeWidth={2} />
              </View>
            </Pressable>
          </View>
        )}

        {toast && (
          <View pointerEvents="none" style={[styles.toast, { bottom: insets.bottom + (effectiveMode === 'pages' ? 72 : 24) }]} accessibilityLiveRegion="polite">
            <Text style={styles.toastText}>{toast}</Text>
          </View>
        )}

        {/* Print-only A4 sheet: hidden on screen by the injected stylesheet. */}
        {isWeb && (
          <View nativeID={PRINT_SHEET_ID} style={styles.printSheet} pointerEvents="none" aria-hidden>
            <BrochureSpread data={data} panelWidth={374} panelHeight={793} />
          </View>
        )}
      </View>
    </Modal>
  );
}

/** The whole spread shrunk to the screen width (phones). */
function ScaledSpread({ data, available }: { data: ReturnType<typeof buildBrochureData>; available: number }) {
  const natural = DESIGN_PANEL * 3;
  const s = Math.min(1, available / natural);
  const [h, setH] = useState(0);
  return (
    <View style={[{ width: natural * s, height: h * s, overflow: 'hidden' }, styles.sheetShadow]}>
      <View
        onLayout={(e) => setH(e.nativeEvent.layout.height)}
        style={{ width: natural, transform: [{ translateX: (-natural * (1 - s)) / 2 }, { translateY: (-h * (1 - s)) / 2 }, { scale: s }] }}
      >
        <BrochureSpread data={data} panelWidth={DESIGN_PANEL} />
      </View>
    </View>
  );
}

function ActionButton({ label, showLabel, icon, onPress, primary, disabled, testID }: {
  label: string; showLabel: boolean; icon: ReactNode; onPress: () => void; primary?: boolean; disabled?: boolean; testID?: string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      testID={testID}
      style={({ pressed }) => [
        styles.action,
        primary ? styles.actionPrimary : styles.actionGhost,
        !showLabel && styles.actionIconOnly,
        (pressed || disabled) && { opacity: 0.72 },
      ]}
    >
      {icon}
      {showLabel && <Text style={[styles.actionText, primary && { color: brochureColors.ink }]} numberOfLines={1}>{label}</Text>}
    </Pressable>
  );
}

function DownloadGlyph({ color }: { color: string }) {
  return (
    <Svg width={17} height={17} viewBox="0 0 24 24" fill="none">
      <Path d="M12 4v11m0 0l-4.5-4.5M12 15l4.5-4.5M5 19.5h14" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

function PrintGlyph({ color }: { color: string }) {
  return (
    <Svg width={17} height={17} viewBox="0 0 24 24" fill="none">
      <Path d="M7 8V4h10v4M7 17H5a1 1 0 01-1-1v-6a2 2 0 012-2h12a2 2 0 012 2v6a1 1 0 01-1 1h-2M7 14h10v6H7z" stroke={color} strokeWidth={1.8} strokeLinejoin="round" />
    </Svg>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: '#12100D' },
  topBar: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingBottom: 12 },
  titleBlock: { flex: 1, minWidth: 0 },
  title: { color: INK, fontSize: 15, fontWeight: '700' },
  subtitle: { color: 'rgba(247,242,232,0.62)', fontSize: 12, marginTop: 2 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  action: { flexDirection: 'row', alignItems: 'center', gap: 7, height: 38, paddingHorizontal: 14, borderRadius: 999 },
  actionIconOnly: { width: 38, paddingHorizontal: 0, justifyContent: 'center' },
  actionPrimary: { backgroundColor: INK },
  actionGhost: { borderWidth: 1, borderColor: 'rgba(247,242,232,0.22)' },
  actionText: { color: INK, fontSize: 13, fontWeight: '700' },
  closeBtn: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(247,242,232,0.1)' },
  modeRow: { flexDirection: 'row', alignSelf: 'center', gap: 4, padding: 4, borderRadius: 999, backgroundColor: 'rgba(247,242,232,0.08)', marginBottom: 14 },
  modeBtn: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 999 },
  modeBtnOn: { backgroundColor: INK },
  modeText: { color: 'rgba(247,242,232,0.75)', fontSize: 12.5, fontWeight: '700' },
  modeTextOn: { color: brochureColors.ink },
  body: { alignItems: 'center', paddingTop: 4 },
  sheetShadow: { shadowColor: '#000', shadowOpacity: 0.45, shadowRadius: 24, shadowOffset: { width: 0, height: 12 }, elevation: 12, borderRadius: 4 },
  page: { borderRadius: 4, overflow: 'hidden', backgroundColor: brochureColors.paper },
  pagerFoot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 14, paddingTop: 12 },
  navBtn: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(247,242,232,0.1)' },
  dots: { flexDirection: 'row', gap: 8 },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: 'rgba(247,242,232,0.3)' },
  dotOn: { backgroundColor: INK, width: 18 },
  pageCount: { color: INK, fontSize: 12.5, fontWeight: '700', minWidth: 34, textAlign: 'center' },
  toast: { position: 'absolute', alignSelf: 'center', backgroundColor: INK, paddingHorizontal: 16, paddingVertical: 10, borderRadius: 999 },
  toastText: { color: brochureColors.ink, fontSize: 13, fontWeight: '700' },
  // Laid out (so its cover photo loads) but invisible on screen; the print stylesheet reveals it.
  printSheet: { position: 'absolute', left: 0, top: 0, width: 1122, height: 793, zIndex: -1, opacity: 0, backgroundColor: brochureColors.paper },
});
