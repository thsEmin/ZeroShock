import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from './AppText';
import { Icon } from './Icon';
import { useT } from '../i18n';
import { showDate, today } from '../lib/trip';
import { useAppStore } from '../state/useAppStore';
import { useTheme } from '../theme';

const LOCALE = { az: 'az-Latn-AZ', en: 'en-GB', ru: 'ru-RU' } as const;
const AZ_MONTHS = ['Yanvar', 'Fevral', 'Mart', 'Aprel', 'May', 'İyun', 'İyul', 'Avqust', 'Sentyabr', 'Oktyabr', 'Noyabr', 'Dekabr'];
const WEEKDAYS = { az: ['B.e.', 'Ç.a.', 'Ç.', 'C.a.', 'C.', 'Ş.', 'B.'], en: ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'], ru: ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'] };
const iso = (y: number, m: number, d: number) => new Date(Date.UTC(y, m, d)).toISOString().slice(0, 10);

/** Trip dates with a small calendar: tap the first day, then the last. Works the same on the web and on phones. */
export function TripDates() {
  const { t, lang } = useT();
  const { colors, palette } = useTheme();
  const trip = useAppStore((s) => s.trip);
  const setTrip = useAppStore((s) => s.setTrip);
  const [open, setOpen] = useState(false);
  const [first, setFirst] = useState<string | null>(null); // chosen first day, waiting for the last
  const [month, setMonth] = useState({ y: 0, m: 0 });
  const now = today();

  const toggle = () => {
    const from = trip.start < now ? now : trip.start;
    setMonth({ y: Number(from.slice(0, 4)), m: Number(from.slice(5, 7)) - 1 });
    setFirst(null);
    setOpen(!open);
  };
  const move = (by: number) => {
    const d = new Date(Date.UTC(month.y, month.m + by, 1));
    setMonth({ y: d.getUTCFullYear(), m: d.getUTCMonth() });
  };
  const choose = (day: string) => {
    if (!first || day < first) return setFirst(day);
    setTrip(first, day);
    setFirst(null);
    setOpen(false);
  };

  const start = first ?? trip.start;
  const end = first ?? trip.end;
  const blanks = (new Date(Date.UTC(month.y, month.m, 1)).getUTCDay() + 6) % 7; // weeks start on Monday
  const days = new Date(Date.UTC(month.y, month.m + 1, 0)).getUTCDate();
  const monthName = lang === 'az' ? AZ_MONTHS[month.m] : new Date(Date.UTC(month.y, month.m, 1)).toLocaleDateString(LOCALE[lang], { month: 'long', timeZone: 'UTC' });
  const canGoBack = iso(month.y, month.m, 1) > now;

  return (
    <View style={{ gap: 8 }}>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={toggle} style={styles.row}>
        <Text style={[styles.rowLabel, { color: colors.textMuted }]}>{t('tripDates')}</Text>
        <Icon name="calendar" size={16} color={colors.textMuted} strokeWidth={1.7} />
        <Text style={[styles.rowValue, { color: colors.text }]}>{showDate(trip.start)} – {showDate(trip.end)}</Text>
        <Text style={[styles.link, { color: colors.link }]}>{open ? t('close') : t('change')}</Text>
      </Pressable>
      {open && (
        <View style={[styles.box, { borderColor: colors.borderSubtle, backgroundColor: colors.surfaceSubtle }]}>
          <Text style={[styles.hint, { color: colors.textMuted }]}>{first ? t('pickEnd') : t('pickStart')}</Text>
          <View style={styles.head}>
            <Pressable accessibilityRole="button" accessibilityLabel={t('prevMonth')} disabled={!canGoBack} onPress={() => move(-1)} style={[styles.nav, !canGoBack && { opacity: 0.3 }]}>
              <Icon name="chevronLeft" size={20} />
            </Pressable>
            <Text style={[styles.month, { color: colors.text }]}>{monthName} {month.y}</Text>
            <Pressable accessibilityRole="button" accessibilityLabel={t('nextMonth')} onPress={() => move(1)} style={styles.nav}>
              <View style={{ transform: [{ rotate: '180deg' }] }}><Icon name="chevronLeft" size={20} /></View>
            </Pressable>
          </View>
          <View style={styles.grid}>
            {WEEKDAYS[lang].map((w) => <View key={w} style={styles.cell}><Text style={[styles.weekday, { color: colors.textMuted }]}>{w}</Text></View>)}
            {Array.from({ length: blanks }, (_, i) => <View key={`b${i}`} style={styles.cell} />)}
            {Array.from({ length: days }, (_, i) => {
              const day = iso(month.y, month.m, i + 1);
              const past = day < now;
              const edge = day === start || day === end;
              const inside = day > start && day < end;
              return (
                <Pressable
                  key={day}
                  accessibilityRole="button"
                  accessibilityLabel={showDate(day)}
                  accessibilityState={{ selected: edge || inside, disabled: past }}
                  disabled={past}
                  onPress={() => choose(day)}
                  style={[styles.cell, inside && { backgroundColor: palette.lavender }, edge && { backgroundColor: palette.royalBlue, borderRadius: 10 }]}
                >
                  <Text style={[styles.day, { color: colors.text }, past && { color: palette.navMuted }, inside && { color: palette.lavenderInk, fontWeight: '600' }, edge && { color: '#FFFFFF', fontWeight: '700' }]}>
                    {i + 1}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 52 },
  rowLabel: { width: 96, fontSize: 13 },
  rowValue: { flex: 1, fontSize: 15, fontWeight: '600' },
  link: { fontSize: 13, fontWeight: '600' },
  box: { borderRadius: 16, padding: 12, gap: 8 },
  hint: { fontSize: 13, textAlign: 'center' },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  nav: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  month: { fontSize: 15, fontWeight: '700', textTransform: 'capitalize' },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: { width: `${100 / 7}%`, height: 40, alignItems: 'center', justifyContent: 'center' },
  weekday: { fontSize: 11.5, fontWeight: '600' },
  day: { fontSize: 14 },
});
