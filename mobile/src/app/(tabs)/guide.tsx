import { useRef, useState, type ComponentRef } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Linking, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Text, TextInput } from '../../components/AppText';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Icon } from '../../components/Icon';
import { askGuide, GuideBusyError, type ChatTurn } from '../../lib/guide';
import { findCity } from '../../data/cities';
import { pick, useT, type StringKey } from '../../i18n';
import { useAppStore } from '../../state/useAppStore';
import { colors, palette } from '../../theme';

type Msg = ChatTurn & { sources?: string[]; demo?: boolean; error?: boolean };
const quick: StringKey[] = ['q1', 'q2', 'q3', 'q4'];

export default function Guide() {
  const { t, tf, lang } = useT();
  const store = useAppStore();
  const city = findCity(store.destIso2);
  const cityName = pick(city.name, lang);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);

  async function send(text: string, base?: Msg[]) {
    const q = text.trim();
    if (!q || busy) return;
    const history: Msg[] = [...(base ?? messages).filter((m) => !m.error), { role: 'user', content: q }];
    setMessages([...history, { role: 'assistant', content: '' }]);
    setInput('');
    setBusy(true);
    try {
      const answer = await askGuide(
        history.map(({ role, content }) => ({ role, content })),
        { lang, home_iso2: store.homeIso2, dest_iso2: store.destIso2, city: city.name.en, traveler_type: store.travelerType, diets: store.diets },
        (soFar) => {
          setMessages([...history, { role: 'assistant', content: soFar }]);
          scroll.current?.scrollToEnd({ animated: false });
        }
      );
      setMessages([...history, { role: 'assistant', content: answer.text, sources: answer.sources, demo: answer.demo }]);
    } catch (err) {
      setMessages([...history, { role: 'assistant', content: t(err instanceof GuideBusyError ? 'guideBusy' : 'guideError'), error: true }]);
    } finally {
      setBusy(false);
      setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 50);
    }
  }

  /** Re-ask the last question after an error. */
  function retry() {
    const lastUser = [...messages].reverse().find((m) => m.role === 'user');
    if (!lastUser) return;
    const idx = messages.lastIndexOf(lastUser);
    send(lastUser.content, messages.slice(0, idx));
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['top']}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }} keyboardVerticalOffset={0}>
        <View style={styles.header}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
            <View style={styles.avatar}><Icon name="sparkle" size={20} color={palette.onAccent} strokeWidth={2} /></View>
            <View style={{ flex: 1 }}>
              <Text style={styles.title} accessibilityRole="header">{t('guideTitle')}</Text>
              <Text style={styles.sub}>{tf('guideSub', { city: cityName })}</Text>
            </View>
          </View>
          <Pressable accessibilityRole="button" onPress={() => Linking.openURL(`tel:${city.emergency}`)} style={styles.sos}>
            <Icon name="phone" size={16} color={palette.coralStrong} strokeWidth={2} />
            <Text style={styles.sosText}>{t('emergency')}</Text>
          </Pressable>
        </View>

        <ScrollView ref={scroll} contentContainerStyle={styles.thread} keyboardShouldPersistTaps="handled">
          <View style={styles.inner}>
            {messages.length === 0 && (
              <View style={styles.aiRow}>
                <View style={styles.aiIcon}><Icon name="sparkle" size={14} color={palette.onAccent} strokeWidth={2.4} /></View>
                <View style={styles.aiBubble}><Text style={styles.body}>{tf('guideWelcome', { city: cityName })}</Text></View>
              </View>
            )}
            {messages.map((m, i) =>
              m.role === 'user' ? (
                <View key={i} style={styles.userBubble}><Text style={styles.userText}>{m.content}</Text></View>
              ) : (
                <View key={i} style={styles.aiRow}>
                  <View style={styles.aiIcon}><Icon name="sparkle" size={14} color={palette.onAccent} strokeWidth={2.4} /></View>
                  <View style={[styles.aiBubble, m.error && { borderColor: palette.coralTintBorder }]}>
                    {m.content ? <Text style={styles.body}>{m.content}</Text> : (
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                        <ActivityIndicator color={palette.tealStrong} />
                        <Text style={styles.sub}>{t('thinking')}</Text>
                      </View>
                    )}
                    {m.error && (
                      <Pressable accessibilityRole="button" onPress={retry} style={styles.retry}>
                        <Text style={styles.retryText}>{t('retry')}</Text>
                      </Pressable>
                    )}
                    {!!m.sources?.length && (
                      <View style={styles.sources}>
                        <Text style={styles.sourcesTitle}>{t('sources')}</Text>
                        {m.sources.map((s, k) => <Text key={k} style={styles.source}>{k + 1} · {s}</Text>)}
                      </View>
                    )}
                    {m.demo && <Text style={styles.demo}>{t('demoAnswerNote')}</Text>}
                  </View>
                </View>
              )
            )}
            <View style={{ gap: 8 }}>
              <Text style={[styles.sub, { fontWeight: '600' }]}>{t('faq')}</Text>
              <View style={styles.quick}>
                {quick.map((k) => (
                  <Pressable key={k} accessibilityRole="button" onPress={() => send(t(k))} style={styles.quickChip}>
                    <Text style={styles.quickText}>{t(k)}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
          </View>
        </ScrollView>

        <View style={styles.inputRow}>
          <TextInput
            value={input}
            onChangeText={setInput}
            placeholder={t('askPh')}
            placeholderTextColor={colors.textMuted}
            accessibilityLabel={t('askPh')}
            onSubmitEditing={() => send(input)}
            returnKeyType="send"
            maxLength={1000}
            style={styles.input}
          />
          <Pressable accessibilityRole="button" accessibilityLabel={t('send')} onPress={() => send(input)} disabled={busy} style={[styles.send, busy && { opacity: 0.5 }]}>
            <Icon name="send" size={22} color={palette.onAccent} strokeWidth={2.2} />
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, paddingTop: 12, paddingBottom: 8, width: '100%', maxWidth: 600, alignSelf: 'center' },
  avatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: palette.oceanTeal, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 24, fontWeight: '800', color: colors.text, letterSpacing: -0.4 },
  sub: { fontSize: 12.5, color: colors.textMuted },
  sos: { height: 40, paddingHorizontal: 12, borderRadius: 20, backgroundColor: palette.coralTint, borderWidth: 1, borderColor: palette.coralTintBorder, flexDirection: 'row', alignItems: 'center', gap: 6 },
  sosText: { color: palette.coralStrong, fontWeight: '700', fontSize: 13 },
  thread: { padding: 20, paddingTop: 8, flexGrow: 1 },
  inner: { width: '100%', maxWidth: 560, alignSelf: 'center', gap: 14 },
  userBubble: { alignSelf: 'flex-end', maxWidth: '80%', backgroundColor: palette.midnightNavy, borderRadius: 18, borderBottomRightRadius: 4, paddingHorizontal: 14, paddingVertical: 12 },
  userText: { color: '#fff', fontSize: 15, lineHeight: 21 },
  aiRow: { flexDirection: 'row', gap: 8, alignItems: 'flex-start', maxWidth: '94%' },
  aiIcon: { width: 28, height: 28, borderRadius: 14, backgroundColor: palette.oceanTeal, alignItems: 'center', justifyContent: 'center', marginTop: 2 },
  aiBubble: { flexShrink: 1, backgroundColor: '#fff', borderWidth: 1.5, borderColor: palette.oceanTeal, borderRadius: 18, borderTopLeftRadius: 4, padding: 14, gap: 10 },
  body: { fontSize: 15, lineHeight: 22, color: colors.text },
  sources: { borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 10, gap: 4 },
  sourcesTitle: { fontSize: 12, fontWeight: '700', color: colors.textMuted, letterSpacing: 0.5 },
  source: { fontSize: 13, fontWeight: '600', color: palette.tealStrong },
  demo: { fontSize: 11.5, color: colors.textMuted, fontStyle: 'italic' },
  retry: { alignSelf: 'flex-start', height: 36, paddingHorizontal: 14, borderRadius: 10, backgroundColor: palette.coralStrong, justifyContent: 'center' },
  retryText: { color: '#fff', fontWeight: '700', fontSize: 13 },
  quick: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  quickChip: { minHeight: 40, paddingHorizontal: 14, justifyContent: 'center', borderRadius: 20, borderWidth: 1, borderColor: palette.tealTintBorder, backgroundColor: palette.tealTint },
  quickText: { fontSize: 14, color: palette.pricePillText, fontWeight: '500' },
  inputRow: { flexDirection: 'row', gap: 8, alignItems: 'center', paddingHorizontal: 16, paddingVertical: 10, width: '100%', maxWidth: 600, alignSelf: 'center' },
  input: { flex: 1, height: 52, backgroundColor: '#fff', borderWidth: 1, borderColor: colors.border, borderRadius: 26, paddingHorizontal: 18, fontSize: 15, color: colors.text },
  send: { width: 52, height: 52, borderRadius: 26, backgroundColor: palette.accentFill, alignItems: 'center', justifyContent: 'center' },
});
