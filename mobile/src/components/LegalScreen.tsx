import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Text } from './AppText';
import { Icon } from './Icon';
import { Card, H1, Muted, Screen, Segmented } from './ui';
import { legalDocs, type LegalKind } from '../data/legal';
import { languages, pick, useT } from '../i18n';
import { useAppStore } from '../state/useAppStore';
import { useTheme } from '../theme';

/** Shared themed screen for Terms of Use and Privacy Policy in az / en / ru. */
export function LegalScreen({ kind }: { kind: LegalKind }) {
  const { t, lang } = useT();
  const { colors, palette } = useTheme();
  const setLanguage = useAppStore((s) => s.setLanguage);
  const doc = legalDocs[kind];

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  };

  return (
    <Screen>
      <View style={styles.topRow}>
        <Pressable accessibilityRole="button" accessibilityLabel={t('back')} onPress={goBack} style={styles.back}>
          <Icon name="chevronLeft" size={22} />
        </Pressable>
        <View style={styles.langPills} accessibilityRole="radiogroup" accessibilityLabel={t('langAria')}>
          {languages.map((l) => {
            const on = l.id === lang;
            return (
              <Pressable
                key={l.id}
                accessibilityRole="radio"
                accessibilityState={{ checked: on }}
                onPress={() => setLanguage(l.id)}
                style={[
                  styles.langChip,
                  { borderColor: colors.border, backgroundColor: colors.surface },
                  on && { backgroundColor: palette.accentFill, borderColor: palette.accentFill },
                ]}
              >
                <Text style={[styles.langCode, { color: colors.textMuted }, on && { color: palette.onAccent }]}>
                  {l.code}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={{ gap: 6 }}>
        <H1>{t(kind)}</H1>
        <View style={[styles.metaPill, { backgroundColor: palette.tealTint, borderColor: palette.tealTintBorder }]}>
          <Icon name="shield" size={14} color={palette.tealStrong} strokeWidth={2.2} />
          <Text style={[styles.metaText, { color: palette.tealStrong }]}>{t('legalUpdated')}</Text>
        </View>
      </View>

      <Segmented
        value={kind}
        onChange={(next) => {
          if (next !== kind) router.replace(next === 'terms' ? '/terms' : '/privacy');
        }}
        options={[
          { value: 'terms', label: t('terms') },
          { value: 'privacy', label: t('privacy') },
        ]}
      />

      <Card>
        <Text style={[styles.intro, { color: colors.text }]}>{pick(doc.intro, lang)}</Text>
      </Card>

      {doc.sections.map((section) => (
        <Card key={section.heading.en} style={{ gap: 8 }}>
          <Text style={[styles.heading, { color: colors.text }]} accessibilityRole="header">
            {pick(section.heading, lang)}
          </Text>
          {section.paragraphs[lang].map((p, idx) => (
            <Muted key={idx} style={styles.paragraph}>
              {p}
            </Muted>
          ))}
        </Card>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  back: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', marginLeft: -10 },
  langPills: { flexDirection: 'row', gap: 6 },
  langChip: { height: 32, paddingHorizontal: 10, borderRadius: 16, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  langCode: { fontSize: 12, fontWeight: '700' },
  metaPill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
  },
  metaText: { fontSize: 12, fontWeight: '700' },
  intro: { fontSize: 14.5, lineHeight: 22, fontWeight: '500' },
  heading: { fontSize: 16, fontWeight: '800', letterSpacing: -0.2 },
  paragraph: { fontSize: 13.5, lineHeight: 20.5 },
});
