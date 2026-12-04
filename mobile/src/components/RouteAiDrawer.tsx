import { useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import {
  Animated,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Text, TextInput } from './AppText';
import { Icon } from './Icon';
import { tierOfPlace, type City } from '../data/cities';
import type { Attraction } from '../data/tokyo';
import { pick, useT } from '../i18n';
import { useStartPoint } from '../lib/location';
import { km, optimize } from '../lib/optimizer';
import { useTheme } from '../theme';

const GUIDE_AVATAR = require('../../assets/guide-avatar.png');

/** Words of 4+ letters, lower-case and without accents, so "senso" finds "Sensō-ji" and "Skytree-ni" finds "Skytree". */
const words = (text: string) =>
  text.toLocaleLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').split(/[^\p{L}\p{N}]+/u).filter((w) => w.length >= 4);

type DrawerMsg = {
  id: string;
  role: 'assistant' | 'user';
  text: string;
  summary?: {
    durationText: string;
    count: number;
    transitMin: number;
    stopNames: string[];
  };
};

type Props = {
  visible: boolean;
  city: City;
  picked: string[];
  onChangePicked: (ids: string[]) => void;
  onReplayDraw: () => void;
  onClose: () => void;
};

/** Computes the standard best balanced route (4 nearby top-tier sights across categories). */
export function pickStandardBestIds(city: City): string[] {
  const candidates = [...city.attractions]
    .filter((a) => km(city.center, a) < 16)
    .sort((a, b) => tierOfPlace(a) - tierOfPlace(b) || km(city.center, a) - km(city.center, b));
  const pool = candidates.length >= 2 ? candidates : [...city.attractions];
  const chosen: Attraction[] = [];
  const usedCats = new Set<string>();
  for (const a of pool) {
    if (chosen.length >= 4) break;
    if (!usedCats.has(a.category)) {
      chosen.push(a);
      usedCats.add(a.category);
    }
  }
  for (const a of pool) {
    if (chosen.length >= 4) break;
    if (!chosen.some((x) => x.id === a.id)) chosen.push(a);
  }
  return chosen.map((a) => a.id);
}

function formatDuration(totalMins: number, lang: 'az' | 'en' | 'ru'): string {
  const h = Math.floor(totalMins / 60);
  const m = totalMins % 60;
  if (lang === 'az') {
    if (h === 0) return `${m} dəq`;
    return m > 0 ? `${h} saat ${m} dəq` : `${h} saat`;
  }
  if (lang === 'ru') {
    if (h === 0) return `${m} мин`;
    return m > 0 ? `${h} ч ${m} мин` : `${h} ч`;
  }
  if (h === 0) return `${m} min`;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

/** Right-side mobile-responsive AI route assistant anchored over the live map. */
export function RouteAiDrawer({ visible, city, picked, onChangePicked, onReplayDraw, onClose }: Props) {
  const { t, tf, lang } = useT();
  const { colors, palette, isDark } = useTheme();
  const { width: winW } = useWindowDimensions();
  const [slideAnim] = useState(() => new Animated.Value(0));
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<DrawerMsg[]>([]);
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const nextIdRef = useRef(1);

  const start = useStartPoint(city);
  const selected = useMemo(
    () => picked.map((id) => city.attractions.find((a) => a.id === id)!).filter(Boolean),
    [picked, city.attractions]
  );
  const plan = useMemo(() => (selected.length ? optimize(selected, city, { start }) : null), [selected, city, start]);

  const initialSummary = useMemo(() => {
    const baseIds = picked.length >= 2 ? picked : pickStandardBestIds(city);
    const items = baseIds.map((id) => city.attractions.find((a) => a.id === id)!).filter(Boolean);
    if (!items.length) return null;
    const p = optimize(items, city, { start });
    const visitMins = items.reduce((s, a) => s + a.mins, 0);
    const transitMin = p.stops.reduce((s, st) => s + st.leg.minutes, 0);
    return {
      durationText: formatDuration(visitMins + transitMin, lang),
      count: p.stops.length,
      transitMin,
      stopNames: p.stops.map((st) => pick(st.attraction.name, lang)),
    };
  }, [picked, city, lang, start]);

  const initialMsg = useMemo<DrawerMsg | null>(() => {
    if (!initialSummary) return null;
    const greet = tf('routeAiGreeting', { city: pick(city.name, lang) });
    const forecast = tf('routeAiForecast', { time: initialSummary.durationText, count: initialSummary.count });
    return {
      id: 'init-route-welcome',
      role: 'assistant',
      text: `${greet}\n\n${forecast}`,
      summary: initialSummary,
    };
  }, [initialSummary, city.name, lang, tf]);

  const buildSummary = (items: Attraction[]) => {
    const p = optimize(items, city, { start });
    const visitMins = items.reduce((s, a) => s + a.mins, 0);
    const transitMin = p.stops.reduce((s, st) => s + st.leg.minutes, 0);
    return {
      plan: p,
      summary: {
        durationText: formatDuration(visitMins + transitMin, lang),
        count: p.stops.length,
        transitMin,
        stopNames: p.stops.map((st) => pick(st.attraction.name, lang)),
      },
    };
  };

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

  useEffect(() => {
    if (!visible) return;
    const raf = requestAnimationFrame(() => {
      if (picked.length < 2) onChangePicked(pickStandardBestIds(city));
      onReplayDraw();
    });
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, city.name.en]);

  const allMessages = useMemo(
    () => (initialMsg ? [initialMsg, ...messages] : messages),
    [initialMsg, messages]
  );

  useEffect(() => {
    if (allMessages.length > 0) {
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 60);
    }
  }, [allMessages.length]);

  if (!visible) return null;

  const drawerWidth = Math.min(348, Math.max(278, Math.round(winW * 0.78)));
  const translateX = slideAnim.interpolate({ inputRange: [0, 1], outputRange: [drawerWidth + 24, 0] });

  const applyPrompt = (rawText: string) => {
    const q = rawText.trim();
    if (!q) return;
    setInput('');
    const lower = q.toLocaleLowerCase();

    const userMsg: DrawerMsg = { id: `u-${nextIdRef.current++}`, role: 'user', text: q };
    let nextIds = [...picked];
    let replyNote = '';

    const pickUnselected = (cat?: Attraction['category']) =>
      city.attractions
        .filter((a) => !nextIds.includes(a.id) && (!cat || a.category === cat))
        .sort((a, b) => tierOfPlace(a) - tierOfPlace(b) || km(city.center, a) - km(city.center, b))[0];

    const byName = city.attractions.find(
      (a) => !nextIds.includes(a.id) && Object.values(a.name).some((n) => n.toLocaleLowerCase().includes(lower) || lower.includes(n.toLocaleLowerCase()))
    );

    if (/standart|yenidən|sıfırla|reset|default|сброс|стандарт/.test(lower)) {
      nextIds = pickStandardBestIds(city);
      replyNote =
        lang === 'az'
          ? 'Standart optimal marşrutu yenidən qurdum.'
          : lang === 'ru'
            ? 'Я обновил стандартный оптимальный маршрут.'
            : 'I rebuilt the standard optimal route.';
    } else if (/qısa|azalt|çıxar|short|less|remove|fewer|короч|убер|убра|сократ|удал/.test(lower)) {
      if (nextIds.length > 2) {
        // Remove the stop the person named ("remove Skytree"); with no name, shorten from the end.
        // The stop whose name shares the most words with the request, so "Tokyo Skytree" beats "Tokyo Tower".
        // City words don't name a stop: "make the Tokyo route shorter" must not remove "Tokyo Tower".
        const cityWords = new Set(Object.values(city.name).flatMap(words));
        const said = words(q).filter((w) => !cityWords.has(w));
        const score = (id: string) => {
          const a = city.attractions.find((x) => x.id === id);
          if (!a) return 0;
          return Math.max(...Object.values(a.name).map((n) => words(n).filter((w) => said.some((s) => s.startsWith(w))).length));
        };
        const best = nextIds.reduce((top, id) => (score(id) > score(top) ? id : top), nextIds[0]);
        const removedId = score(best) > 0 ? best : nextIds[nextIds.length - 1];
        const removed = city.attractions.find((a) => a.id === removedId);
        nextIds = nextIds.filter((id) => id !== removedId);
        const rName = removed ? pick(removed.name, lang) : '';
        replyNote =
          lang === 'az'
            ? `Marşrutu qısaltdım (${rName} çıxarıldı).`
            : lang === 'ru'
              ? `Сократил маршрут (убрал ${rName}).`
              : `Shortened your route (removed ${rName}).`;
      } else {
        replyNote =
          lang === 'az'
            ? 'Marşrut artıq minimum 2 dayanacaqdadır.'
            : lang === 'ru'
              ? 'В маршруте уже минимум 2 точки.'
              : 'The route is already at the 2-stop minimum.';
      }
    } else if (byName) {
      nextIds.push(byName.id);
      const name = pick(byName.name, lang);
      replyNote =
        lang === 'az'
          ? `Əla seçim — "${name}" marşruta əlavə edildi!`
          : lang === 'ru'
            ? `Отличный выбор — «${name}» добавлен в маршрут!`
            : `Great pick — added "${name}" to your route!`;
    } else {
      let targetCat: Attraction['category'] | undefined;
      if (/muzey|museum|музе/.test(lower)) targetCat = 'museum';
      else if (/park|bağ|garden|парк/.test(lower)) targetCat = 'park';
      else if (/məbəd|məscid|kilsə|temple|shrine|храм/.test(lower)) targetCat = 'temple';
      else if (/abidə|landmark|памят/.test(lower)) targetCat = 'landmark';

      const candidate = pickUnselected(targetCat) ?? pickUnselected();
      if (candidate) {
        nextIds.push(candidate.id);
        const name = pick(candidate.name, lang);
        replyNote =
          lang === 'az'
            ? `Əla! "${name}" nöqtəsini ən optimal sıraya yerləşdirdim.`
            : lang === 'ru'
              ? `Готово! Добавил «${name}» в оптимальный порядок.`
              : `Done! Placed "${name}" at the smartest spot in your order.`;
      } else {
        replyNote =
          lang === 'az'
            ? 'Bu şəhər üzrə bütün əsas nöqtələr artıq seçilib.'
            : lang === 'ru'
              ? 'Все основные точки города уже в маршруте.'
              : 'All core spots for this city are already selected.';
      }
    }

    onChangePicked(nextIds);
    onReplayDraw();

    const nextItems = nextIds.map((id) => city.attractions.find((a) => a.id === id)!).filter(Boolean);
    const { summary } = buildSummary(nextItems);
    const forecast = tf('routeAiForecast', { time: summary.durationText, count: summary.count });

    const botMsg: DrawerMsg = {
      id: `a-${nextIdRef.current++}`,
      role: 'assistant',
      text: `${replyNote}\n\n${forecast}`,
      summary,
    };
    setMessages((prev) => [...prev, userMsg, botMsg]);
  };

  const chips = [
    t('routeAiChipMuseum'),
    t('routeAiChipPark'),
    t('routeAiChipShort'),
    t('routeAiChipMore'),
  ];

  const orderedIds = plan ? plan.stops.map((st) => st.attraction.id) : picked;

  return (
    <View style={styles.overlay} pointerEvents="box-none">
      <Pressable
        style={styles.scrim}
        onPress={onClose}
        accessibilityRole="button"
        accessibilityLabel={t('close')}
      />
      <Animated.View
        style={[
          styles.drawer,
          {
            width: drawerWidth,
            backgroundColor: colors.surface,
            borderColor: colors.borderSubtle,
            transform: [{ translateX }],
          },
        ]}
      >
        <View style={[styles.header, { borderBottomColor: colors.borderSubtle }]}>
          <View style={[styles.avatarCircle, { backgroundColor: palette.royalBlue }]}>
            <Image source={GUIDE_AVATAR} style={styles.avatarImg} contentFit="contain" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.headerTitle, { color: colors.text }]} numberOfLines={1}>{t('routeAiTitle')}</Text>
            <Text style={[styles.headerSub, { color: colors.textMuted }]} numberOfLines={1}>
              {pick(city.name, lang)} · {t('routeAiSub')}
            </Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('close')}
            onPress={onClose}
            style={({ pressed }) => [
              styles.closeBtn,
              { backgroundColor: colors.surfaceSubtle },
              pressed && { opacity: 0.72 },
            ]}
          >
            <Icon name="close" size={16} color={colors.textMuted} strokeWidth={2.2} />
          </Pressable>
        </View>

        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView ref={scrollRef} style={{ flex: 1 }} contentContainerStyle={styles.thread} keyboardShouldPersistTaps="handled">
            {allMessages.map((m) =>
              m.role === 'user' ? (
                <View key={m.id} style={[styles.userBubble, { backgroundColor: palette.royalBlue }]}>
                  <Text style={styles.userText}>{m.text}</Text>
                </View>
              ) : (
                <View key={m.id} style={[styles.aiBubble, { backgroundColor: colors.surfaceSubtle, borderColor: colors.borderSubtle }]}>
                  <Text style={[styles.aiText, { color: colors.text }]}>{m.text}</Text>
                  {m.summary && (
                    <View style={[styles.summaryCard, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}>
                      <View style={styles.summaryBadges}>
                        <View style={[styles.statPill, { backgroundColor: isDark ? palette.tealTint : '#EEF2FF' }]}>
                          <Text style={[styles.statPillText, { color: palette.royalBlue }]}>
                            {m.summary.count} {t('placesChosen').split(' ')[0]}
                          </Text>
                        </View>
                        <View style={[styles.statPill, { backgroundColor: isDark ? '#14291A' : '#E7F9EC' }]}>
                          <Text style={[styles.statPillText, { color: isDark ? palette.lime : '#15803D' }]}>
                            ~{m.summary.durationText}
                          </Text>
                        </View>
                      </View>
                      <View style={styles.stopList}>
                        {m.summary.stopNames.map((name, idx) => (
                          <View key={`${m.id}-${idx}`} style={styles.stopRow}>
                            <View style={[styles.stopNum, { backgroundColor: palette.royalBlue }]}>
                              <Text style={styles.stopNumText}>{idx + 1}</Text>
                            </View>
                            <Text style={[styles.stopName, { color: colors.text }]} numberOfLines={1}>{name}</Text>
                          </View>
                        ))}
                      </View>
                      <View style={styles.summaryActions}>
                        <Pressable
                          accessibilityRole="button"
                          onPress={onReplayDraw}
                          style={({ pressed }) => [
                            styles.replayBtn,
                            { backgroundColor: colors.surfaceSubtle, borderColor: colors.border },
                            pressed && { opacity: 0.78 },
                          ]}
                        >
                          <Icon name="play" size={11} color={colors.text} />
                          <Text style={[styles.replayText, { color: colors.text }]} numberOfLines={1}>{t('routeAiReplay')}</Text>
                        </Pressable>
                        <Pressable
                          accessibilityRole="button"
                          onPress={() => {
                            onClose();
                            router.navigate({ pathname: '/route-result', params: { ids: orderedIds.join(',') } });
                          }}
                          style={({ pressed }) => [
                            styles.openBtn,
                            { backgroundColor: palette.lime },
                            pressed && { opacity: 0.86 },
                          ]}
                        >
                          <Text style={styles.openBtnText} numberOfLines={1}>{t('routeAiOpen')}</Text>
                        </Pressable>
                      </View>
                    </View>
                  )}
                </View>
              )
            )}

            <View style={styles.chipsWrap}>
              {chips.map((c) => (
                <Pressable
                  key={c}
                  accessibilityRole="button"
                  onPress={() => applyPrompt(c)}
                  style={({ pressed }) => [
                    styles.quickChip,
                    { backgroundColor: colors.surface, borderColor: colors.border },
                    pressed && { opacity: 0.75 },
                  ]}
                >
                  <Text style={[styles.quickChipText, { color: colors.text }]}>{c}</Text>
                </Pressable>
              ))}
            </View>
          </ScrollView>

          <View style={[styles.composer, { borderTopColor: colors.borderSubtle, backgroundColor: colors.surface }]}>
            <TextInput
              value={input}
              onChangeText={setInput}
              placeholder={t('routeAiInputPh')}
              placeholderTextColor={colors.textMuted}
              onSubmitEditing={() => applyPrompt(input)}
              returnKeyType="send"
              style={[styles.input, { backgroundColor: colors.surfaceSubtle, borderColor: colors.border, color: colors.text }]}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('send')}
              disabled={!input.trim()}
              onPress={() => applyPrompt(input)}
              style={({ pressed }) => [
                styles.sendBtn,
                { backgroundColor: isDark ? '#0D0D12' : '#17161B' },
                !input.trim() && { opacity: 0.36 },
                pressed && { opacity: 0.82 },
              ]}
            >
              <Icon name="send" size={18} color={palette.lime} strokeWidth={2.1} />
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 85,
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
    top: 8,
    bottom: 8,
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
  avatarCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarImg: {
    width: 26,
    height: 26,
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
  summaryCard: {
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 10,
    gap: 9,
  },
  summaryBadges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  statPill: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  statPillText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  stopList: {
    gap: 5,
  },
  stopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  stopNum: {
    width: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stopNumText: {
    color: '#FFFFFF',
    fontSize: 10.5,
    fontWeight: '800',
  },
  stopName: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: '600',
  },
  summaryActions: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 2,
  },
  replayBtn: {
    flex: 1,
    height: 34,
    borderRadius: 10,
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingHorizontal: 6,
  },
  replayText: {
    fontSize: 11,
    fontWeight: '700',
  },
  openBtn: {
    flex: 1,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  openBtnText: {
    color: '#17161B',
    fontSize: 11,
    fontWeight: '800',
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
