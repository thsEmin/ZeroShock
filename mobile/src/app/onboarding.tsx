import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../components/AppText';
import { router } from 'expo-router';
import { CountryPicker } from '../components/CountryPicker';
import { Icon } from '../components/Icon';
import { BrandLogo, Muted, PrimaryButton, Screen } from '../components/ui';
import { useT, type StringKey } from '../i18n';
import { useAppStore, type TravelerType } from '../state/useAppStore';
import { useTheme } from '../theme';

const mark = require('../../assets/zeroshock-mark.png');

const types: { id: TravelerType; label: StringKey; hint: StringKey; icon: 'plane' | 'calendar' | 'home' }[] = [
  { id: 'tourist', label: 'tourist', hint: 'touristHint', icon: 'plane' },
  { id: 'student', label: 'student', hint: 'studentHint', icon: 'calendar' },
  { id: 'expat', label: 'expat', hint: 'expatHint', icon: 'home' },
];

/** First-run setup: home country → destination → traveler type. */
export default function Onboarding() {
  const { t, tf } = useT();
  const { colors, palette } = useTheme();
  const s = useAppStore();
  const [step, setStep] = useState(1);

  const finish = () => { s.setOnboarded(true); router.replace('/'); };
  const titles: [StringKey, StringKey][] = [['obHomeTitle', 'obHomeBody'], ['obDestTitle', 'obDestBody'], ['obTypeTitle', 'obTypeBody']];
  const [title, body] = titles[step - 1];

  return (
    <Screen>
      <View style={styles.top}>
        <BrandLogo source={mark} width={31} height={32} rounded={10} padding={3} />
        <View style={[styles.progress, { backgroundColor: colors.border }]} accessibilityLabel={tf('obStep', { n: step })}>
          <View style={[styles.progressFill, { width: `${(step / 3) * 100}%`, backgroundColor: palette.oceanTeal }]} />
        </View>
        <Pressable accessibilityRole="button" onPress={finish} style={{ padding: 8 }}>
          <Text style={[styles.skip, { color: colors.textMuted }]}>{t('skip')}</Text>
        </Pressable>
      </View>

      <Text style={[styles.step, { color: palette.tealStrong }]}>{tf('obStep', { n: step })}</Text>
      <Text style={[styles.title, { color: colors.text }]} accessibilityRole="header">{t(title)}</Text>
      <Muted style={{ fontSize: 15, lineHeight: 22 }}>{t(body)}</Muted>

      {step === 1 && (
        <CountryPicker label={t('homeCountry')} value={s.homeIso2} exclude={s.destIso2} onChange={(c) => s.setCountryPair(c, s.destIso2)} dark />
      )}
      {step === 2 && (
        <CountryPicker label={t('destination')} value={s.destIso2} exclude={s.homeIso2} onChange={(c) => s.setCountryPair(s.homeIso2, c)} />
      )}
      {step === 3 && (
        <View style={{ gap: 10 }} accessibilityRole="radiogroup">
          {types.map((ty) => {
            const on = s.travelerType === ty.id;
            return (
              <Pressable
                key={ty.id}
                accessibilityRole="radio"
                accessibilityState={{ checked: on }}
                onPress={() => s.setTravelerType(ty.id)}
                style={[
                  styles.type,
                  { borderColor: colors.border, backgroundColor: colors.surface },
                  on && { borderColor: palette.oceanTeal, borderWidth: 2, backgroundColor: palette.tealTint },
                ]}
              >
                <View style={[styles.typeIcon, { backgroundColor: palette.tealTint }, on && { backgroundColor: palette.accentFill }]}>
                  <Icon name={ty.icon} size={20} color={on ? palette.onAccent : palette.tealStrong} strokeWidth={2} />
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={[styles.typeLabel, { color: colors.text }]}>{t(ty.label)}</Text>
                  <Muted>{t(ty.hint)}</Muted>
                </View>
              </Pressable>
            );
          })}
        </View>
      )}

      <View style={{ flex: 1, minHeight: 24 }} />
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {step > 1 && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('back')}
            onPress={() => setStep(step - 1)}
            style={[styles.back, { borderColor: colors.border, backgroundColor: colors.surface }]}
          >
            <Icon name="chevronLeft" size={22} />
          </Pressable>
        )}
        <View style={{ flex: 1 }}>
          <PrimaryButton label={step < 3 ? t('nextBtn') : t('finish')} icon={step < 3 ? undefined : 'arrowRight'} onPress={() => (step < 3 ? setStep(step + 1) : finish())} />
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  progress: { flex: 1, height: 4, borderRadius: 2, overflow: 'hidden' },
  progressFill: { height: 4 },
  skip: { fontSize: 14, fontWeight: '600' },
  step: { fontSize: 13, fontWeight: '700', marginTop: 8 },
  title: { fontSize: 28, fontWeight: '800', letterSpacing: -0.5 },
  type: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 14, borderWidth: 1 },
  typeIcon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  typeLabel: { fontSize: 16, fontWeight: '700' },
  back: { width: 52, height: 52, borderRadius: 14, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
});
