import { useState } from 'react';
import { Animated, Platform, Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../../components/AppText';
import * as Clipboard from 'expo-clipboard';
import { Image } from 'expo-image';
import { router, type Href } from 'expo-router';
import { Icon } from '../../components/Icon';
import { Card, Chip, CountryCode, H1, Muted, PrimaryButton, Screen, Segmented, Toggle } from '../../components/ui';
import { findCity } from '../../data/cities';
import { findCountry } from '../../data/countries';
import type { Diet } from '../../data/tokyo';
import { languages, pick, useT, type StringKey } from '../../i18n';
import { TripDates } from '../../components/TripDates';
import { deleteAccount, signOut } from '../../lib/auth';
import { confirmAction, showMessage } from '../../lib/confirm';
import { useSession } from '../../lib/session';
import { daysUntil, showDate, useForwardAddress, useNextFlight } from '../../lib/trip';
import { useAppStore, type TravelerType } from '../../state/useAppStore';
import { colors, palette } from '../../theme';

const mark = require('../../../assets/zeroshock-mark.png');

const dietKeys: { id: Diet; key: StringKey }[] = [
  { id: 'halal', key: 'halal' }, { id: 'vegetarian', key: 'vegetarian' }, { id: 'vegan', key: 'vegan' }, { id: 'gluten_free', key: 'glutenFree' },
];
const typeHints: Record<TravelerType, StringKey> = { tourist: 'touristHint', student: 'studentHint', expat: 'expatHint' };

export default function Profile() {
  const { t, tf, lang } = useT();
  const s = useAppStore();
  const { session } = useSession();
  const [copied, setCopied] = useState(false);
  const [banner, setBanner] = useState(false);
  const [slide] = useState(() => new Animated.Value(-180));
  const showBanner = () => {
    slide.setValue(-180);
    setBanner(true);
    Animated.spring(slide, { toValue: 0, useNativeDriver: Platform.OS !== 'web', friction: 8 }).start();
  };

  const fullName: string = (session?.user.user_metadata?.full_name as string | undefined)?.trim() || 'User';
  const home = findCountry(s.homeIso2);
  const dest = findCountry(s.destIso2);

  const forwardAddress = useForwardAddress(session);
  const flight = useNextFlight(session);
  const [busy, setBusy] = useState(false);
  const daysLeft = daysUntil(s.trip.start);

  const copy = async () => { if (forwardAddress) { await Clipboard.setStringAsync(forwardAddress); setCopied(true); } };
  const removeAccount = () => confirmAction(t('deleteTitle'), t('deleteBody'), t('cancel'), t('deleteConfirm'), async () => {
    setBusy(true);
    const ok = await deleteAccount();
    setBusy(false);
    if (ok) router.replace('/login');
    showMessage(t(ok ? 'deleteDone' : 'deleteFailed'));
  });
  const logOut = async () => { await signOut(); router.replace('/login'); };

  const savedTiles: { n: number; label: StringKey; href: Href }[] = [
    { n: s.saved.restaurants.length, label: 'restaurants', href: '/saved?kind=restaurants' },
    { n: s.saved.events.length, label: 'events', href: '/saved?kind=events' },
    { n: s.saved.routes.length, label: 'routes', href: '/saved?kind=routes' },
  ];

  return (
    <View style={{ flex: 1 }}>
      <Screen>
        <H1>{t('profileTitle')}</H1>

        <View style={styles.header}>
          <Text style={styles.name} numberOfLines={1}>{fullName}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, flexWrap: 'wrap' }}>
            <CountryCode code={home.code} /><Text style={styles.route}>{pick(home.name, lang)}</Text>
            <Icon name="arrowRight" size={14} color={palette.onAccent} strokeWidth={2.4} />
            <CountryCode code={dest.code} /><Text style={styles.route}>{pick(dest.name, lang)}</Text>
          </View>
          <View style={styles.status}><Text style={styles.statusText}>{t(s.travelerType)} · {t('active')}</Text></View>
        </View>

        <Card>
          <Text style={styles.cardTitle}>{t('identity')}</Text>
          <Pressable accessibilityRole="link" onPress={() => router.navigate('/')} style={[styles.linkRow, { borderBottomWidth: 1, borderBottomColor: colors.border }]}>
            <Text style={styles.rowLabel}>{t('homeCountry')}</Text>
            <CountryCode code={home.code} dark />
            <Text style={styles.rowValue}>{pick(home.name, lang)}</Text>
            <Text style={styles.link}>{t('change')}</Text>
          </Pressable>
          <Pressable accessibilityRole="link" onPress={() => router.navigate('/')} style={styles.linkRow}>
            <Text style={styles.rowLabel}>{t('destination')}</Text>
            <CountryCode code={dest.code} />
            <Text style={styles.rowValue}>{pick(dest.name, lang)}</Text>
            <Text style={styles.link}>{t('change')}</Text>
          </Pressable>
          <TripDates />

          <View style={{ gap: 8 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Icon name="globe" size={15} color={palette.tealStrong} strokeWidth={2} />
              <Text style={styles.label}>{t('appLanguage')}</Text>
            </View>
            <View style={{ flexDirection: 'row', gap: 8 }} accessibilityRole="radiogroup">
              {languages.map((l) => {
                const on = l.id === s.language;
                return (
                  <Pressable key={l.id} accessibilityRole="radio" accessibilityState={{ checked: on }} onPress={() => s.setLanguage(l.id)}
                    style={[styles.langCard, on && { borderColor: palette.oceanTeal, borderWidth: 2, backgroundColor: palette.tealTint }]}>
                    <Text style={[styles.langCode, on && { color: palette.tealStrong }]}>{l.code}</Text>
                    <Text style={styles.langName}>{l.name}</Text>
                  </Pressable>
                );
              })}
            </View>
            <Muted>{t('appLanguageHint')}</Muted>
          </View>

          <View style={{ gap: 8 }}>
            <Text style={styles.label}>{t('travelerType')}</Text>
            <Segmented value={s.travelerType} onChange={s.setTravelerType} options={[
              { value: 'tourist', label: t('tourist') }, { value: 'student', label: t('student') }, { value: 'expat', label: t('expat') },
            ]} />
            <Muted>{t(typeHints[s.travelerType])}</Muted>
          </View>

          <View style={{ gap: 8 }}>
            <Text style={styles.label}>{t('diet')}</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {dietKeys.map((d) => <Chip key={d.id} label={t(d.key)} on={s.diets.includes(d.id)} onPress={() => s.toggleDiet(d.id)} />)}
            </View>
            <Muted>{t('dietHint')}</Muted>
          </View>
        </Card>

        <Card>
          <Text style={styles.cardTitle}>{t('flightAlerts')}</Text>
          {([['email', 'emailSync', 'emailSyncSub'], ['calendar', 'calendarSync', 'calendarSyncSub']] as const).map(([key, label, sub]) => (
            <View key={key} style={styles.toggleRow}>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={styles.toggleLabel}>{t(label)}</Text>
                <Muted>{t(sub)}</Muted>
              </View>
              <Toggle value={s.sync[key]} onChange={(v) => s.setSync(key, v)} label={t(label)} />
            </View>
          ))}

          {forwardAddress && <View style={{ gap: 6 }}>
            <Text style={styles.label}>{t('forwardAddress')}</Text>
            <View style={styles.forward}>
              <Text style={styles.forwardText} selectable numberOfLines={2}>{forwardAddress}</Text>
              <Pressable accessibilityRole="button" onPress={copy} style={styles.copyBtn}>
                <Icon name="copy" size={14} color={palette.onAccent} strokeWidth={2.2} />
                <Text style={styles.copyText}>{copied ? t('copied') : t('copy')}</Text>
              </Pressable>
            </View>
          </View>}

          <View style={styles.trip}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={styles.tripLabel}>{t(flight ? 'detectedTrip' : 'yourTrip')}</Text>
              {daysLeft >= 0 && <View style={styles.daysBadge}><Text style={styles.daysText}>{daysLeft} {t('daysLeft')}</Text></View>}
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View><Text style={styles.iata}>{flight?.from_iata ?? findCity(s.homeIso2).airport}</Text><Muted>{pick(findCity(s.homeIso2).name, lang)}</Muted></View>
              <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <View style={styles.tripLine} /><Icon name="plane" size={18} color={palette.tealStrong} strokeWidth={2} /><View style={styles.tripLine} />
              </View>
              <View style={{ alignItems: 'flex-end' }}><Text style={styles.iata}>{flight?.to_iata ?? findCity(s.destIso2).airport}</Text><Muted>{pick(findCity(s.destIso2).name, lang)}</Muted></View>
            </View>
            <Muted>{flight ? `${showDate(flight.departs_on)} · ${flight.flight_number} · ${t('foundInEmail')}` : `${showDate(s.trip.start)} – ${showDate(s.trip.end)}`}</Muted>
            <PrimaryButton label={t('checklist')} onPress={() => router.navigate('/culture')} />
          </View>

          <View style={{ gap: 4 }}>
            <Text style={styles.label}>{t('alertTimes')}</Text>
            {([['onBooking', 'onBooking'], ['fiveDaysBefore', 'fiveDays'], ['onLanding', 'onLanding']] as const).map(([key, label]) => {
              const on = s.alerts[key];
              return (
                <Pressable key={key} accessibilityRole="checkbox" accessibilityState={{ checked: on }} onPress={() => s.setAlert(key, !on)} style={styles.checkRow}>
                  <View style={[styles.box, on ? { backgroundColor: palette.accentFill, borderWidth: 0 } : null]}>
                    {on && <Icon name="check" size={14} color={palette.onAccent} strokeWidth={3.2} />}
                  </View>
                  <Text style={styles.toggleLabel}>{t(label)}</Text>
                </Pressable>
              );
            })}
          </View>

          <Pressable accessibilityRole="button" onPress={showBanner} style={styles.simulate}>
            <Icon name="play" size={14} color={colors.textMuted} />
            <Text style={styles.simulateText}>{t('simulate')}</Text>
          </Pressable>
        </Card>

        <Text style={[styles.cardTitle, { marginTop: 4 }]}>{t('savedItems')}</Text>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          {savedTiles.map((tile) => (
            <Pressable key={tile.label} accessibilityRole="link" onPress={() => router.navigate(tile.href)} style={styles.tile}>
              <Text style={styles.tileNum}>{tile.n}</Text>
              <Text style={styles.tileLabel}>{t(tile.label)}</Text>
            </Pressable>
          ))}
        </View>

        <Pressable accessibilityRole="button" onPress={logOut} style={styles.signOut}>
          <Icon name="logout" size={18} color={colors.textMuted} />
          <Text style={styles.signOutText}>{t('signOut')}</Text>
        </Pressable>
        {session && (
          <Pressable accessibilityRole="button" disabled={busy} onPress={removeAccount} style={[styles.signOut, busy && { opacity: 0.5 }]}>
            <Text style={[styles.signOutText, { color: palette.coralStrong }]}>{t('deleteAccount')}</Text>
          </Pressable>
        )}
      </Screen>

      {banner && (
        <Animated.View style={[styles.banner, { transform: [{ translateY: slide }] }]} accessibilityRole="alert">
          <View style={styles.bannerIcon}><Image source={mark} style={{ width: 28, height: 29 }} contentFit="contain" /></View>
          <Pressable style={{ flex: 1, gap: 3 }} onPress={() => { setBanner(false); router.navigate('/culture'); }}>
            <Text style={styles.bannerNow}>{t('notifNow')}</Text>
            <Text style={styles.bannerTitle}>{tf('notifTitle', { city: pick(findCity(s.destIso2).name, lang) })}</Text>
            <Text style={styles.bannerBody}>{tf('notifBody', { country: pick(dest.name, lang) })}</Text>
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel={t('close')} onPress={() => setBanner(false)} style={styles.bannerClose}>
            <Icon name="close" size={14} color="#fff" strokeWidth={2.6} />
          </Pressable>
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { backgroundColor: palette.accentFill, borderRadius: 18, padding: 16, gap: 6, alignItems: 'center' },
  name: { color: palette.onAccent, fontSize: 18, fontWeight: '700' },
  route: { color: palette.onAccent, fontSize: 13 },
  status: { backgroundColor: palette.midnightNavy, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  statusText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  cardTitle: { fontSize: 17, fontWeight: '700', color: colors.text },
  linkRow: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 52 },
  rowLabel: { width: 96, fontSize: 13, color: colors.textMuted },
  rowValue: { flex: 1, fontSize: 15, fontWeight: '600', color: colors.text },
  link: { fontSize: 13, fontWeight: '600', color: colors.link },
  label: { fontSize: 13, fontWeight: '600', color: colors.textMuted },
  langCard: { flex: 1, height: 54, borderRadius: 12, borderWidth: 1, borderColor: colors.border, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', gap: 2 },
  langCode: { fontSize: 12, fontWeight: '800', color: colors.textMuted },
  langName: { fontSize: 13, fontWeight: '600', color: colors.text },
  toggleRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colors.border },
  toggleLabel: { fontSize: 15, fontWeight: '600', color: colors.text },
  forward: { height: 48, borderWidth: 1, borderStyle: 'dashed', borderColor: palette.oceanTeal, backgroundColor: palette.tealTint, borderRadius: 12, flexDirection: 'row', alignItems: 'center', paddingLeft: 12, paddingRight: 6, gap: 8 },
  forwardText: { flex: 1, fontSize: 14.5, fontWeight: '600', color: palette.pricePillText },
  copyBtn: { height: 36, paddingHorizontal: 12, borderRadius: 9, backgroundColor: palette.accentFill, flexDirection: 'row', alignItems: 'center', gap: 6 },
  copyText: { color: palette.onAccent, fontWeight: '700', fontSize: 13 },
  trip: { borderWidth: 1, borderColor: colors.border, borderRadius: 14, padding: 14, gap: 10, backgroundColor: colors.background },
  tripLabel: { fontSize: 12.5, fontWeight: '700', color: palette.tealStrong, letterSpacing: 0.4 },
  daysBadge: { backgroundColor: palette.coralStrong, borderRadius: 6, paddingHorizontal: 7, paddingVertical: 3 },
  daysText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  iata: { fontSize: 22, fontWeight: '800', color: colors.text },
  tripLine: { flex: 1, height: 2, backgroundColor: palette.oceanTeal },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: 12, height: 44 },
  box: { width: 22, height: 22, borderRadius: 6, borderWidth: 2, borderColor: palette.navMuted, alignItems: 'center', justifyContent: 'center' },
  simulate: { height: 40, borderRadius: 10, borderWidth: 1, borderStyle: 'dashed', borderColor: palette.navMuted, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  simulateText: { fontSize: 13, fontWeight: '600', color: colors.textMuted },
  tile: { flex: 1, backgroundColor: '#fff', borderWidth: 1, borderColor: colors.border, borderRadius: 14, padding: 12, gap: 4 },
  tileNum: { fontSize: 24, fontWeight: '800', color: palette.tealStrong },
  tileLabel: { fontSize: 13, fontWeight: '600', color: colors.text },
  signOut: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, height: 44 },
  signOutText: { fontSize: 14, fontWeight: '600', color: colors.textMuted },
  banner: { position: 'absolute', left: 10, right: 10, top: 50, backgroundColor: palette.midnightNavy, borderRadius: 18, padding: 12, flexDirection: 'row', gap: 12, alignItems: 'flex-start', shadowColor: '#000000', shadowOpacity: 0.35, shadowRadius: 20, elevation: 10, maxWidth: 560, alignSelf: 'center' },
  bannerIcon: { width: 40, height: 40, borderRadius: 10, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  bannerNow: { fontSize: 12, color: palette.navySoft },
  bannerTitle: { fontSize: 15, fontWeight: '700', color: '#fff' },
  bannerBody: { fontSize: 13.5, color: '#E2E8F0', lineHeight: 19 },
  bannerClose: { width: 32, height: 32, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.12)', alignItems: 'center', justifyContent: 'center' },
});
