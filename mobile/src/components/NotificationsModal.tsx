import { useEffect, useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router, type Href } from 'expo-router';
import { Text } from './AppText';
import { Icon, type IconName } from './Icon';
import { EmptyState } from './ui';
import { pick, useT } from '../i18n';
import { useCountryCatalog } from '../lib/catalog';
import { useSession } from '../lib/session';
import { supabase } from '../lib/supabase';
import { showDate } from '../lib/trip';
import { useAppStore } from '../state/useAppStore';
import { useTheme } from '../theme';

export type AppNotification = {
  id: string;
  icon: IconName;
  title: string;
  body: string;
  href: Href;
};

type FlightRow = {
  id: number;
  flight_number: string;
  from_iata: string;
  to_iata: string;
  departs_on: string;
};

export function useAppNotifications() {
  const { t, tf, lang } = useT();
  const { session } = useSession();
  const home = useAppStore((s) => s.homeIso2);
  const dest = useAppStore((s) => s.destIso2);
  const trip = useAppStore((s) => s.trip);
  const readNotifs = useAppStore((s) => s.readNotifs);
  const { mainCity, events } = useCountryCatalog(dest, home, lang);
  const [flights, setFlights] = useState<FlightRow[]>([]);

  useEffect(() => {
    const uid = session?.user.id;
    if (!supabase || !uid) return;
    let cancelled = false;
    supabase
      .from('flights')
      .select('id, flight_number, from_iata, to_iata, departs_on')
      .order('departs_on', { ascending: true })
      .limit(3)
      .then(({ data, error }) => {
        if (!cancelled && !error && Array.isArray(data)) {
          setFlights(data as FlightRow[]);
        }
      });
    return () => { cancelled = true; };
  }, [session?.user.id]);

  const items = useMemo<AppNotification[]>(() => {
    const list: AppNotification[] = [];
    const cityName = pick(mainCity.name, lang);

    for (const f of flights) {
      list.push({
        id: `flight:${f.id}`,
        icon: 'plane',
        title: tf('notifFlightTitle', { num: f.flight_number, from: f.from_iata, to: f.to_iata }),
        body: tf('notifFlightBody', { date: showDate(f.departs_on) }),
        href: '/profile',
      });
    }

    list.push({
      id: `culture:${home}:${dest}`,
      icon: 'globe',
      title: tf('notifCultureTitle', { pair: `${home} → ${dest}` }),
      body: t('notifCultureBody'),
      href: '/explore?view=culture',
    });

    list.push({
      id: `trip:${dest}:${trip.start}:${trip.end}`,
      icon: 'route',
      title: tf('notifTripTitle', { dates: `${showDate(trip.start)} – ${showDate(trip.end)}` }),
      body: tf('notifTripBody', { city: cityName }),
      href: '/route',
    });

    const firstEvent = events.find((e) => e.start !== '9999-12-31') ?? events[0];
    if (firstEvent) {
      list.push({
        id: `event:${firstEvent.id}`,
        icon: 'calendar',
        title: tf('notifEventTitle', { city: cityName }),
        body: `${pick(firstEvent.title, lang)} · ${pick(firstEvent.date, lang)}`,
        href: '/explore?tab=events',
      });
    }

    return list;
  }, [flights, home, dest, trip.start, trip.end, mainCity.name, events, lang, t, tf]);

  const unreadCount = useMemo(
    () => items.filter((i) => !readNotifs.includes(i.id)).length,
    [items, readNotifs]
  );

  return { items, unreadCount, readNotifs };
}

export function NotificationsModal({
  visible,
  onClose,
}: {
  visible: boolean;
  onClose: () => void;
}) {
  const { t } = useT();
  const { colors, palette, shadow, isDark } = useTheme();
  const markNotifsRead = useAppStore((s) => s.markNotifsRead);
  const { items, unreadCount, readNotifs } = useAppNotifications();

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View
          style={[
            styles.sheet,
            shadow.card,
            { backgroundColor: isDark ? '#0A0A0D' : colors.surface, borderColor: colors.borderSubtle },
          ]}
        >
          <View style={[styles.header, { borderBottomColor: colors.borderSubtle }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Icon name="bell" size={18} color={colors.text} strokeWidth={1.8} />
              <Text style={[styles.title, { color: colors.text }]}>{t('notifications')}</Text>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              {unreadCount > 0 && (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => markNotifsRead(items.map((x) => x.id))}
                  hitSlop={8}
                >
                  <Text style={[styles.markAll, { color: colors.link }]}>{t('markAllRead')}</Text>
                </Pressable>
              )}
              <Pressable accessibilityRole="button" accessibilityLabel={t('close')} onPress={onClose} hitSlop={10}>
                <Icon name="close" size={18} color={colors.textMuted} />
              </Pressable>
            </View>
          </View>

          <ScrollView style={styles.list}>
            {items.length === 0 ? (
              <EmptyState card={false} icon="bell" message={t('noNotifications')} />
            ) : (
              items.map((item, idx) => {
                const unread = !readNotifs.includes(item.id);
                return (
                  <Pressable
                    key={item.id}
                    accessibilityRole="button"
                    onPress={() => {
                      markNotifsRead([item.id]);
                      onClose();
                      router.navigate(item.href);
                    }}
                    style={({ pressed }) => [
                      styles.row,
                      idx < items.length - 1 && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.borderSubtle },
                      unread && { backgroundColor: isDark ? '#12121A' : colors.surfaceSubtle },
                      pressed && { opacity: 0.8 },
                    ]}
                  >
                    <Icon name={item.icon} size={18} color={unread ? palette.royalBlue : colors.textMuted} strokeWidth={1.75} />
                    <View style={{ flex: 1, gap: 3 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <Text style={[styles.rowTitle, { color: colors.text }]} numberOfLines={1}>{item.title}</Text>
                        {unread && <View style={[styles.dot, { backgroundColor: isDark ? palette.lime : palette.royalBlue }]} />}
                      </View>
                      <Text style={[styles.rowBody, { color: colors.textMuted }]}>{item.body}</Text>
                    </View>
                    <View style={{ transform: [{ rotate: '180deg' }] }}>
                      <Icon name="chevronLeft" size={14} color={colors.textMuted} />
                    </View>
                  </Pressable>
                );
              })
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.58)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  sheet: {
    width: '100%',
    maxWidth: 420,
    maxHeight: '76%',
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
  },
  markAll: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  list: {
    maxHeight: 380,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  rowTitle: {
    fontSize: 14,
    fontWeight: '700',
    flex: 1,
  },
  rowBody: {
    fontSize: 12.5,
    lineHeight: 18,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
});
