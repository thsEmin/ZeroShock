import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { router } from 'expo-router';
import { Text } from '../components/AppText';
import { Icon } from '../components/Icon';
import { Card, H2, Muted, Screen, Toggle } from '../components/ui';
import { ticketSites, type TicketSearch } from '../data/ticketSites';
import { pick, useT } from '../i18n';
import { useCountry, useCountryCatalog } from '../lib/catalog';
import { useSession } from '../lib/session';
import { today, useForwardAddress } from '../lib/trip';
import { useOpenSite } from '../lib/useOpenSite';
import { useAppStore } from '../state/useAppStore';
import { useTheme } from '../theme';

/** Dedicated flight tracking, email/calendar sync, forwarding address, and ticket lookup screen. */
export default function FlightAlertsScreen() {
  const { t, lang } = useT();
  const { colors } = useTheme();
  const s = useAppStore();
  const { session } = useSession();
  const [copied, setCopied] = useState(false);

  const home = useCountry(s.homeIso2);
  const dest = useCountry(s.destIso2);
  const { mainCity: homeCity } = useCountryCatalog(s.homeIso2, s.homeIso2, lang);
  const { mainCity: destCity } = useCountryCatalog(s.destIso2, s.homeIso2, lang);
  const forwardAddress = useForwardAddress(session);
  const openSite = useOpenSite();

  const search: TicketSearch = {
    from: homeCity.airport,
    to: destCity.airport,
    dates: s.trip.start >= today() ? s.trip : null,
  };

  const copy = async () => {
    if (forwardAddress) {
      await Clipboard.setStringAsync(forwardAddress);
      setCopied(true);
    }
  };

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/profile');
  };

  return (
    <Screen>
      <View style={styles.topBar}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('back')}
          onPress={goBack}
          style={({ pressed }) => [
            styles.backBtn,
            { backgroundColor: colors.surfaceSubtle },
            pressed && { opacity: 0.72 },
          ]}
        >
          <Icon name="chevronLeft" size={20} color={colors.text} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <H2>{t('flightAlerts')}</H2>
        </View>
      </View>

      <Card>
        {([
          ['email', 'emailSync', 'emailSyncSub'],
          ['calendar', 'calendarSync', 'calendarSyncSub'],
        ] as const).map(([key, label, sub], i) => (
          <View
            key={key}
            style={[
              styles.toggleRow,
              i === 0
                ? { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.borderSubtle }
                : { borderBottomWidth: 0 },
            ]}
          >
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={[styles.toggleLabel, { color: colors.text }]}>{t(label)}</Text>
              <Muted>{t(sub)}</Muted>
            </View>
            <Toggle value={s.sync[key]} onChange={(v) => s.setSync(key, v)} label={t(label)} />
          </View>
        ))}

        {forwardAddress && (
          <View style={{ gap: 6, marginTop: 4 }}>
            <Text style={[styles.label, { color: colors.textMuted }]}>{t('forwardAddress')}</Text>
            <View style={[styles.forward, { backgroundColor: colors.surfaceSubtle }]}>
              <Text style={[styles.forwardText, { color: colors.text }]} selectable numberOfLines={2}>
                {forwardAddress}
              </Text>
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
          </View>
        )}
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
    </Screen>
  );
}

const styles = StyleSheet.create({
  topBar: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  backBtn: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  cardTitle: { fontSize: 16, fontWeight: '700' },
  label: { fontSize: 12, fontWeight: '600' },
  toggleRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
  toggleLabel: { fontSize: 15, fontWeight: '600' },
  forward: { height: 48, borderRadius: 12, flexDirection: 'row', alignItems: 'center', paddingLeft: 12, paddingRight: 6, gap: 8 },
  forwardText: { flex: 1, fontSize: 14, fontWeight: '600' },
  copyBtn: { height: 36, paddingHorizontal: 12, borderRadius: 9, flexDirection: 'row', alignItems: 'center', gap: 6 },
  copyText: { fontWeight: '700', fontSize: 13 },
  iata: { fontSize: 22, fontWeight: '800' },
  tripLine: { flex: 1, height: StyleSheet.hairlineWidth },
  siteRow: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 48 },
  link: { fontWeight: '600', fontSize: 14 },
});
