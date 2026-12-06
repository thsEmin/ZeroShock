import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Text } from '../components/AppText';
import { Icon, type IconName } from '../components/Icon';
import { TripDates } from '../components/TripDates';
import { Card, Chip, CountryFlag, H2, Muted, Screen, Segmented, Toggle } from '../components/ui';
import type { Diet } from '../data/tokyo';
import { languages, pick, useT, type StringKey } from '../i18n';
import { useCountry } from '../lib/catalog';
import { showMessage } from '../lib/confirm';
import { useSession } from '../lib/session';
import { setAccountPrivate } from '../lib/social';
import { useAppStore, type ThemeMode, type TravelerType } from '../state/useAppStore';
import { useNudgeStore } from '../state/useNudgeStore';
import { useTheme } from '../theme';

const dietKeys: { id: Diet; key: StringKey }[] = [
  { id: 'halal', key: 'halal' },
  { id: 'vegetarian', key: 'vegetarian' },
  { id: 'vegan', key: 'vegan' },
  { id: 'gluten_free', key: 'glutenFree' },
];
const typeHints: Record<TravelerType, StringKey> = {
  tourist: 'touristHint',
  student: 'studentHint',
  expat: 'expatHint',
};
const themeOptions: { id: ThemeMode; icon: IconName; key: StringKey }[] = [
  { id: 'system', icon: 'monitor', key: 'themeSystem' },
  { id: 'light', icon: 'sun', key: 'themeLight' },
  { id: 'dark', icon: 'moon', key: 'themeDark' },
];

/** Dedicated page for app language, theme, traveler type, dietary preferences, and route countries. */
export default function PreferencesScreen() {
  const { t, lang } = useT();
  const { colors, shadow } = useTheme();
  const { session } = useSession();
  const s = useAppStore();
  const [langOpen, setLangOpen] = useState(false);
  const [themeOpen, setThemeOpen] = useState(false);
  const tipsEnabled = useNudgeStore((n) => n.tipsEnabled);
  const setTipsEnabled = useNudgeStore((n) => n.setTipsEnabled);

  const home = useCountry(s.homeIso2);
  const dest = useCountry(s.destIso2);
  const activeLang = languages.find((l) => l.id === s.language) ?? languages[0];
  const activeTheme = themeOptions.find((o) => o.id === s.themeMode) ?? themeOptions[0];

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
          <H2>{t('preferencesTitle')}</H2>
        </View>
      </View>

      <Card style={(langOpen || themeOpen) ? { zIndex: 40 } : undefined}>
        <Text style={[styles.cardTitle, { color: colors.text }]}>{t('identity')}</Text>
        <Pressable
          accessibilityRole="link"
          onPress={() => router.navigate('/')}
          style={({ pressed }) => [
            styles.linkRow,
            { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.borderSubtle },
            pressed && { opacity: 0.72 },
          ]}
        >
          <Text style={[styles.rowLabel, { color: colors.textMuted }]}>{t('homeCountry')}</Text>
          <CountryFlag code={home.code} size="md" />
          <Text style={[styles.rowValue, { color: colors.text }]}>{pick(home.name, lang)}</Text>
          <Text style={[styles.link, { color: colors.link }]}>{t('change')}</Text>
        </Pressable>
        <Pressable
          accessibilityRole="link"
          onPress={() => router.navigate('/')}
          style={({ pressed }) => [styles.linkRow, pressed && { opacity: 0.72 }]}
        >
          <Text style={[styles.rowLabel, { color: colors.textMuted }]}>{t('destination')}</Text>
          <CountryFlag code={dest.code} size="md" />
          <Text style={[styles.rowValue, { color: colors.text }]}>{pick(dest.name, lang)}</Text>
          <Text style={[styles.link, { color: colors.link }]}>{t('change')}</Text>
        </Pressable>
        <TripDates />

        <View style={styles.prefRow}>
          <View style={[styles.dropdownCol, langOpen && { zIndex: 30 }]}>
            <Text style={[styles.label, { color: colors.textMuted }]}>{t('appLanguage')}</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('appLanguage')}
              accessibilityState={{ expanded: langOpen }}
              onPress={() => { setLangOpen((v) => !v); setThemeOpen(false); }}
              style={({ pressed }) => [
                styles.selectBtn,
                { borderColor: langOpen ? colors.textMuted : colors.borderSubtle, backgroundColor: colors.surfaceSubtle },
                pressed && { opacity: 0.8 },
              ]}
            >
              <Icon name="globe" size={15} color={colors.textMuted} strokeWidth={1.7} />
              <Text style={[styles.selectText, { color: colors.text }]} numberOfLines={1}>{activeLang.name}</Text>
              <Icon name="chevronDown" size={14} color={colors.textMuted} strokeWidth={1.8} />
            </Pressable>
            {langOpen && (
              <View style={[styles.dropdownMenu, shadow.card, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}>
                {languages.map((l) => {
                  const on = l.id === s.language;
                  return (
                    <Pressable
                      key={l.id}
                      accessibilityRole="button"
                      accessibilityState={{ selected: on }}
                      onPress={() => { s.setLanguage(l.id); setLangOpen(false); }}
                      style={({ pressed }) => [
                        styles.dropdownItem,
                        on && { backgroundColor: colors.surfaceSubtle },
                        pressed && { opacity: 0.78 },
                      ]}
                    >
                      <Text style={[styles.dropdownCode, { color: colors.textMuted }]}>{l.code}</Text>
                      <Text style={[styles.dropdownName, { color: colors.text }, on && { fontWeight: '700' }]} numberOfLines={1}>
                        {l.name}
                      </Text>
                      {on && <Icon name="check" size={15} color={colors.text} strokeWidth={2.2} />}
                    </Pressable>
                  );
                })}
              </View>
            )}
          </View>

          <View style={[styles.dropdownCol, themeOpen && { zIndex: 30 }]}>
            <Text style={[styles.label, { color: colors.textMuted }]}>{t('appearance')}</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('appearance')}
              accessibilityState={{ expanded: themeOpen }}
              onPress={() => { setThemeOpen((v) => !v); setLangOpen(false); }}
              style={({ pressed }) => [
                styles.selectBtn,
                { borderColor: themeOpen ? colors.textMuted : colors.borderSubtle, backgroundColor: colors.surfaceSubtle },
                pressed && { opacity: 0.8 },
              ]}
            >
              <Icon name={activeTheme.icon} size={15} color={colors.textMuted} strokeWidth={1.7} />
              <Text style={[styles.selectText, { color: colors.text }]} numberOfLines={1}>{t(activeTheme.key)}</Text>
              <Icon name="chevronDown" size={14} color={colors.textMuted} strokeWidth={1.8} />
            </Pressable>
            {themeOpen && (
              <View style={[styles.dropdownMenu, shadow.card, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}>
                {themeOptions.map((opt) => {
                  const on = opt.id === s.themeMode;
                  return (
                    <Pressable
                      key={opt.id}
                      accessibilityRole="button"
                      accessibilityState={{ selected: on }}
                      onPress={() => { s.setThemeMode(opt.id); setThemeOpen(false); }}
                      style={({ pressed }) => [
                        styles.dropdownItem,
                        on && { backgroundColor: colors.surfaceSubtle },
                        pressed && { opacity: 0.78 },
                      ]}
                    >
                      <Icon name={opt.icon} size={15} color={on ? colors.text : colors.textMuted} strokeWidth={1.7} />
                      <Text style={[styles.dropdownName, { color: colors.text }, on && { fontWeight: '700' }]} numberOfLines={1}>
                        {t(opt.key)}
                      </Text>
                      {on && <Icon name="check" size={15} color={colors.text} strokeWidth={2.2} />}
                    </Pressable>
                  );
                })}
              </View>
            )}
          </View>
        </View>

        <View style={{ gap: 8 }}>
          <Text style={[styles.label, { color: colors.textMuted }]}>{t('travelerType')}</Text>
          <Segmented
            value={s.travelerType}
            onChange={s.setTravelerType}
            options={[
              { value: 'tourist', label: t('tourist') },
              { value: 'student', label: t('student') },
              { value: 'expat', label: t('expat') },
            ]}
          />
          <Muted>{t(typeHints[s.travelerType])}</Muted>
        </View>

        <View style={{ gap: 8 }}>
          <Text style={[styles.label, { color: colors.textMuted }]}>{t('diet')}</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {dietKeys.map((d) => (
              <Chip key={d.id} label={t(d.key)} on={s.diets.includes(d.id)} onPress={() => s.toggleDiet(d.id)} />
            ))}
          </View>
          <Muted>{t('dietHint')}</Muted>
        </View>
      </Card>

      <Card>
        <View style={styles.toggleRow}>
          <Icon name="sparkle" size={18} color={colors.text} strokeWidth={1.9} />
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={[styles.toggleLabel, { color: colors.text }]}>{t('guideTipsLabel')}</Text>
            <Muted>{t('guideTipsHint')}</Muted>
          </View>
          <Toggle value={tipsEnabled} label={t('guideTipsLabel')} onChange={setTipsEnabled} />
        </View>
      </Card>

      {!!session && (
        <Card>
          <View style={styles.toggleRow}>
            <Icon name="lock" size={18} color={colors.text} strokeWidth={1.9} />
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={[styles.toggleLabel, { color: colors.text }]}>{t('privateAccountLabel')}</Text>
              <Muted>{t('privateAccountHint')}</Muted>
            </View>
            <Toggle
              value={s.isPrivate}
              label={t('privateAccountLabel')}
              onChange={async (v) => {
                if (!(await setAccountPrivate(v, session))) showMessage(t('authGenericError'), t('privateAccountLabel'));
              }}
            />
          </View>
        </Card>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  topBar: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  backBtn: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  cardTitle: { fontSize: 16, fontWeight: '700' },
  toggleRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 4 },
  toggleLabel: { fontSize: 15, fontWeight: '600' },
  linkRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10 },
  rowLabel: { fontSize: 14 },
  rowValue: { flex: 1, fontSize: 15, fontWeight: '600' },
  link: { fontWeight: '600', fontSize: 14 },
  label: { fontSize: 12, fontWeight: '600' },
  prefRow: { flexDirection: 'row', gap: 10, zIndex: 20 },
  dropdownCol: { flex: 1, gap: 6, position: 'relative' },
  selectBtn: { height: 42, borderRadius: 12, borderWidth: 1, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center', gap: 7 },
  selectText: { flex: 1, fontSize: 13.5, fontWeight: '600' },
  dropdownMenu: { position: 'absolute', top: 68, left: 0, right: 0, borderRadius: 14, borderWidth: StyleSheet.hairlineWidth, padding: 5, gap: 2, zIndex: 50 },
  dropdownItem: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 9, paddingHorizontal: 10, borderRadius: 10 },
  dropdownCode: { fontSize: 11, fontWeight: '700', width: 22 },
  dropdownName: { flex: 1, fontSize: 13.5, fontWeight: '500' },
});
