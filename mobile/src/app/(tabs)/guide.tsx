import { useRef, useState, type ComponentRef } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Linking, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Text, TextInput } from '../../components/AppText';
import { Image } from 'expo-image';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Icon } from '../../components/Icon';
import { askGuide, GuideBusyError, type ChatTurn } from '../../lib/guide';
import { useCountryCatalog } from '../../lib/catalog';
import { pick, useT, type StringKey } from '../../i18n';
import { useAppStore } from '../../state/useAppStore';
import { useTheme } from '../../theme';

type Msg = ChatTurn & { sources?: string[]; demo?: boolean; error?: boolean };
const quick: StringKey[] = ['q1', 'q2', 'q3', 'q4'];
const face = require('../../../assets/guide-avatar.png');

/** The guide's face on a baby blue circle. */
function GuideAvatar({ size }: { size: number }) {
  const { palette } = useTheme();
  return (
    <View style={[styles.avatar, { width: size, height: size, borderRadius: size / 2, backgroundColor: palette.oceanTeal }]}>
      <Image source={face} style={{ width: size * 0.84, height: size * 0.84 }} contentFit="contain" accessible={false} />
    </View>
  );
}

export default function Guide() {
  const { t, tf, lang } = useT();
  const { colors, palette, isDark } = useTheme();
  const store = useAppStore();
  const { mainCity: city } = useCountryCatalog(store.destIso2, store.homeIso2, lang);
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
            <GuideAvatar size={48} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.title, { color: colors.text }]} accessibilityRole="header">{t('guideTitle')}</Text>
              <Text style={[styles.sub, { color: colors.textMuted }]}>{tf('guideSub', { city: cityName })}</Text>
            </View>
          </View>
          <Pressable
            accessibilityRole="button"
            onPress={() => Linking.openURL(`tel:${city.emergency}`)}
            style={({ pressed }) => [
              styles.sos,
              { backgroundColor: palette.coralTint },
              pressed && { opacity: 0.8 },
            ]}
          >
            <Icon name="phone" size={16} color={palette.coralStrong} strokeWidth={1.8} />
            <Text style={[styles.sosText, { color: palette.coralStrong }]}>{t('emergency')}</Text>
          </Pressable>
        </View>

        <ScrollView ref={scroll} contentContainerStyle={styles.thread} keyboardShouldPersistTaps="handled">
          <View style={styles.inner}>
            {messages.length === 0 && (
              <View style={styles.aiRow}>
                <GuideAvatar size={34} />
                <View style={[styles.aiBubble, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}>
                  <Text style={[styles.body, { color: colors.text }]}>{tf('guideWelcome', { city: cityName })}</Text>
                </View>
              </View>
            )}
            {messages.map((m, i) =>
              m.role === 'user' ? (
                <View key={i} style={[styles.userBubble, { backgroundColor: colors.userBubbleBg }]}>
                  <Text style={[styles.userText, { color: colors.userBubbleText }]}>{m.content}</Text>
                </View>
              ) : (
                <View key={i} style={styles.aiRow}>
                  <GuideAvatar size={34} />
                  <View style={[styles.aiBubble, { backgroundColor: colors.surface, borderColor: m.error ? palette.coralTintBorder : colors.border }]}>
                    {m.content ? <Text style={[styles.body, { color: colors.text }]}>{m.content}</Text> : (
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                        <ActivityIndicator color={palette.tealStrong} />
                        <Text style={[styles.sub, { color: colors.textMuted }]}>{t('thinking')}</Text>
                      </View>
                    )}
                    {m.error && (
                      <Pressable accessibilityRole="button" onPress={retry} style={[styles.retry, { backgroundColor: colors.solidDangerBg }]}>
                        <Text style={styles.retryText}>{t('retry')}</Text>
                      </Pressable>
                    )}
                    {!!m.sources?.length && (
                      <View style={[styles.sources, { borderTopColor: colors.border }]}>
                        <Text style={[styles.sourcesTitle, { color: colors.textMuted }]}>{t('sources')}</Text>
                        {m.sources.map((s, k) => <Text key={k} style={[styles.source, { color: palette.tealStrong }]}>{k + 1} · {s}</Text>)}
                      </View>
                    )}
                    {m.demo && <Text style={[styles.demo, { color: colors.textMuted }]}>{t('demoAnswerNote')}</Text>}
                  </View>
                </View>
              )
            )}
            <View style={{ gap: 8 }}>
              <Text style={[styles.sub, { fontWeight: '600', color: colors.textMuted }]}>{t('faq')}</Text>
              <View style={styles.quick}>
                {quick.map((k) => (
                  <Pressable
                    key={k}
                    accessibilityRole="button"
                    onPress={() => send(t(k))}
                    style={({ pressed }) => [
                      styles.quickChip,
                      { backgroundColor: colors.surface, borderColor: colors.borderSubtle },
                      pressed && { opacity: 0.78 },
                    ]}
                  >
                    <Text style={[styles.quickText, { color: colors.text }]}>{t(k)}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
          </View>
        </ScrollView>

        <View style={[styles.composerWrap, { borderTopColor: colors.borderSubtle, backgroundColor: colors.background }]}>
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
              style={[styles.input, { backgroundColor: colors.surface, borderColor: colors.border, color: colors.text }]}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('send')}
              onPress={() => send(input)}
              disabled={busy || !input.trim()}
              style={({ pressed }) => [
                styles.send,
                { backgroundColor: isDark ? '#0D0D12' : '#17161B' },
                isDark && { borderWidth: 1, borderColor: colors.border },
                (busy || !input.trim()) && { opacity: 0.38 },
                pressed && { opacity: 0.82 },
              ]}
            >
              <Icon name="send" size={20} color={palette.lime} strokeWidth={2} />
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, paddingTop: 12, paddingBottom: 8, width: '100%', maxWidth: 600, alignSelf: 'center' },
  avatar: { alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 24, fontWeight: '800', letterSpacing: -0.4 },
  sub: { fontSize: 12.5 },
  sos: { height: 40, paddingHorizontal: 12, borderRadius: 20, flexDirection: 'row', alignItems: 'center', gap: 6 },
  sosText: { fontWeight: '700', fontSize: 13 },
  thread: { padding: 20, paddingTop: 8, flexGrow: 1 },
  inner: { width: '100%', maxWidth: 560, alignSelf: 'center', gap: 14 },
  userBubble: { alignSelf: 'flex-end', maxWidth: '80%', borderRadius: 18, borderBottomRightRadius: 4, paddingHorizontal: 14, paddingVertical: 12 },
  userText: { fontSize: 15, lineHeight: 21 },
  aiRow: { flexDirection: 'row', gap: 8, alignItems: 'flex-start', maxWidth: '94%' },
  aiBubble: { flexShrink: 1, borderWidth: StyleSheet.hairlineWidth, borderRadius: 18, borderTopLeftRadius: 4, padding: 14, gap: 10 },
  body: { fontSize: 15, lineHeight: 22 },
  sources: { borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 10, gap: 4 },
  sourcesTitle: { fontSize: 12, fontWeight: '700', letterSpacing: 0.5 },
  source: { fontSize: 13, fontWeight: '600' },
  demo: { fontSize: 11.5, fontStyle: 'italic' },
  retry: { alignSelf: 'flex-start', height: 36, paddingHorizontal: 14, borderRadius: 18, justifyContent: 'center' },
  retryText: { color: '#fff', fontWeight: '700', fontSize: 13 },
  quick: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  quickChip: { minHeight: 38, paddingHorizontal: 14, paddingVertical: 8, justifyContent: 'center', borderRadius: 19, borderWidth: StyleSheet.hairlineWidth },
  quickText: { fontSize: 13.5, fontWeight: '500' },
  composerWrap: { borderTopWidth: StyleSheet.hairlineWidth },
  inputRow: { flexDirection: 'row', gap: 8, alignItems: 'center', paddingHorizontal: 16, paddingVertical: 10, width: '100%', maxWidth: 600, alignSelf: 'center' },
  input: { flex: 1, height: 48, borderWidth: StyleSheet.hairlineWidth, borderRadius: 24, paddingHorizontal: 18, fontSize: 15 },
  send: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
});
