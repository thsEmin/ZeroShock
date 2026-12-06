import { useCallback, useEffect, useRef, useState, type ComponentRef } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text, TextInput } from './AppText';
import { GuideBotLogo } from './GuideBotLogo';
import { GuidePanelShell, LocalGuidesPane, panelStyles, type GuidePanelTab } from './GuidePanel';
import { Icon } from './Icon';
import { LocalGuideCard } from './LocalGuideCard';
import { askGuide, GuideBusyError, type ChatTurn } from '../lib/guide';
import { useCountryCatalog } from '../lib/catalog';
import { matchLocalGuideForQuestion } from '../lib/guideChat';
import { typewriter } from '../lib/typewriter';
import { pick, useT, type StringKey } from '../i18n';
import { useAppStore } from '../state/useAppStore';
import { useNudgeStore } from '../state/useNudgeStore';
import { useTheme } from '../theme';

type Msg = ChatTurn & {
  sources?: string[];
  demo?: boolean;
  error?: boolean;
  streaming?: boolean;
  searching?: boolean;
};
const quick: StringKey[] = ['q1', 'q2', 'q3', 'q4'];

/**
 * The floating guide's chat panel, opened over any screen: the AI guide chat and the local guides
 * for the destination. Stays mounted, so the conversation survives closing and reopening.
 */
export function GuideDrawer() {
  const { t, tf, lang } = useT();
  const { colors, palette, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const store = useAppStore();
  const visible = useAppStore((s) => s.guideDrawerOpen);
  const ask = useAppStore((s) => s.guideAsk);
  const closeGuideDrawer = useAppStore((s) => s.closeGuideDrawer);
  const { mainCity: city, guides } = useCountryCatalog(store.destIso2, store.homeIso2, lang);
  const cityName = pick(city.name, lang);
  const [tab, setTab] = useState<GuidePanelTab>('ai');
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const askedAt = useRef<number | null>(null);

  const close = useCallback(() => closeGuideDrawer(), [closeGuideDrawer]);

  useEffect(() => {
    if (visible) useNudgeStore.getState().markGuideOpened();
  }, [visible]);

  async function send(text: string, base?: Msg[]) {
    const q = text.trim();
    if (!q || busy) return;
    const history: Msg[] = [...(base ?? messages).filter((m) => !m.error), { role: 'user', content: q }];
    setMessages([...history, { role: 'assistant', content: '', streaming: true }]);
    setInput('');
    setBusy(true);
    let shownSoFar = '';
    let searching = false;
    const showDraft = () => setMessages([...history, { role: 'assistant', content: shownSoFar, streaming: true, searching }]);
    const typing = typewriter((shown) => {
      shownSoFar = shown;
      showDraft();
      scroll.current?.scrollToEnd({ animated: false });
    });
    setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 50);
    try {
      const answer = await askGuide(
        history.map(({ role, content }) => ({ role, content })),
        {
          lang,
          home_iso2: store.homeIso2,
          dest_iso2: store.destIso2,
          city: city.name.en,
          traveler_type: store.travelerType,
          diets: store.diets,
        },
        typing.set,
        () => {
          searching = true;
          showDraft();
        },
      );
      typing.set(answer.text);
      await typing.done();
      setMessages([
        ...history,
        {
          role: 'assistant',
          content: answer.text,
          sources: answer.sources,
          demo: answer.demo,
        },
      ]);
    } catch (err) {
      setMessages([
        ...history,
        {
          role: 'assistant',
          content: t(err instanceof GuideBusyError ? 'guideBusy' : 'guideError'),
          error: true,
        },
      ]);
    } finally {
      typing.stop();
      setBusy(false);
      setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 50);
    }
  }

  // A floating-guide tip opens the panel with a ready question: ask it straight away.
  useEffect(() => {
    if (!visible || !ask || askedAt.current === ask.at) return;
    askedAt.current = ask.at;
    setTab('ai');
    send(ask.text);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run once per new question
  }, [visible, ask]);

  /** Re-ask the last question after an error. */
  function retry() {
    const lastUser = [...messages].reverse().find((m) => m.role === 'user');
    if (!lastUser) return;
    const idx = messages.lastIndexOf(lastUser);
    send(lastUser.content, messages.slice(0, idx));
  }

  return (
    <GuidePanelShell
      visible={visible}
      title={t('guideTitle')}
      subtitle={tf('guideSub', { city: cityName })}
      onClose={close}
      tab={tab}
      onTab={setTab}
      aiLabel={t('aiGuideTab')}
      guidesCount={guides.length}
      insetTop={insets.top}
      insetBottom={insets.bottom}
      fixed
    >
      {tab === 'guides' ? (
        <LocalGuidesPane guides={guides} onNavigate={close} />
      ) : (
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView ref={scroll} style={{ flex: 1 }} contentContainerStyle={panelStyles.thread} keyboardShouldPersistTaps="handled">
            {messages.length === 0 && (
              <View style={styles.aiRow}>
                <GuideBotLogo size={30} />
                <View
                  style={[
                    styles.aiBubble,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.borderSubtle,
                    },
                  ]}
                >
                  <Text style={[panelStyles.aiText, { color: colors.text }]}>{tf('guideWelcome', { city: cityName })}</Text>
                </View>
              </View>
            )}

            {messages.map((m, i) => {
              if (m.role === 'user') {
                return (
                  <View key={i} style={[panelStyles.userBubble, { backgroundColor: colors.userBubbleBg }]}>
                    <Text style={[panelStyles.userText, { color: colors.userBubbleText }]}>{m.content}</Text>
                  </View>
                );
              }
              const prevUser = messages[i - 1]?.role === 'user' ? messages[i - 1].content : '';
              const matchedGuide = !m.error && !m.streaming && m.content.trim().length > 0 ? matchLocalGuideForQuestion(guides, prevUser) : undefined;
              return (
                <View key={i} style={{ gap: 8 }}>
                  <View style={styles.aiRow}>
                    <GuideBotLogo size={30} />
                    <View
                      style={[
                        styles.aiBubble,
                        {
                          backgroundColor: colors.surface,
                          borderColor: m.error ? palette.coralTintBorder : colors.borderSubtle,
                        },
                      ]}
                    >
                      {m.content ? (
                        <Text style={[panelStyles.aiText, { color: colors.text }]}>{m.content}</Text>
                      ) : (
                        <View
                          style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            gap: 8,
                          }}
                        >
                          <ActivityIndicator color={palette.royalBlue} />
                          <Text style={{ fontSize: 12.5, color: colors.textMuted }}>{t(m.searching ? 'guideSearching' : 'thinking')}</Text>
                        </View>
                      )}
                      {m.error && (
                        <Pressable
                          accessibilityRole="button"
                          onPress={retry}
                          style={{
                            alignSelf: 'flex-start',
                            height: 32,
                            paddingHorizontal: 12,
                            borderRadius: 16,
                            justifyContent: 'center',
                            backgroundColor: colors.solidDangerBg,
                          }}
                        >
                          <Text
                            style={{
                              color: '#fff',
                              fontWeight: '700',
                              fontSize: 12.5,
                            }}
                          >
                            {t('retry')}
                          </Text>
                        </Pressable>
                      )}
                      {!!m.sources?.length && (
                        <View
                          style={{
                            borderTopWidth: 1,
                            borderTopColor: colors.borderSubtle,
                            paddingTop: 8,
                            gap: 3,
                          }}
                        >
                          <Text
                            style={{
                              fontSize: 11,
                              fontWeight: '700',
                              letterSpacing: 0.5,
                              color: colors.textMuted,
                            }}
                          >
                            {t('sources')}
                          </Text>
                          {m.sources.map((s, k) => (
                            <Text
                              key={k}
                              style={{
                                fontSize: 12,
                                fontWeight: '600',
                                color: palette.royalBlue,
                              }}
                            >
                              {k + 1} · {s}
                            </Text>
                          ))}
                        </View>
                      )}
                      {m.demo && (
                        <Text
                          style={{
                            fontSize: 11,
                            fontStyle: 'italic',
                            color: colors.textMuted,
                          }}
                        >
                          {t('demoAnswerNote')}
                        </Text>
                      )}
                    </View>
                  </View>
                  {matchedGuide && (
                    <View style={{ paddingLeft: 38 }}>
                      <LocalGuideCard guide={matchedGuide} compact onNavigate={close} />
                    </View>
                  )}
                </View>
              );
            })}

            <Text
              style={{
                fontSize: 12,
                fontWeight: '600',
                color: colors.textMuted,
                marginTop: 2,
              }}
            >
              {t('faq')}
            </Text>
            <View style={[panelStyles.chipsWrap, { marginTop: 0 }]}>
              {quick.map((k) => (
                <Pressable
                  key={k}
                  accessibilityRole="button"
                  disabled={busy}
                  onPress={() => send(t(k))}
                  style={({ pressed }) => [
                    panelStyles.quickChip,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                    },
                    (pressed || busy) && { opacity: 0.6 },
                  ]}
                >
                  <Text style={[panelStyles.quickChipText, { color: colors.text }]}>{t(k)}</Text>
                </Pressable>
              ))}
            </View>
          </ScrollView>

          <View
            style={[
              panelStyles.composer,
              {
                borderTopColor: colors.borderSubtle,
                backgroundColor: colors.surface,
              },
            ]}
          >
            <TextInput
              value={input}
              onChangeText={setInput}
              placeholder={t('askPh')}
              placeholderTextColor={colors.textMuted}
              accessibilityLabel={t('askPh')}
              onSubmitEditing={() => send(input)}
              returnKeyType="send"
              maxLength={1000}
              style={[
                panelStyles.input,
                {
                  backgroundColor: colors.surfaceSubtle,
                  borderColor: colors.border,
                  color: colors.text,
                },
              ]}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('send')}
              disabled={busy || !input.trim()}
              onPress={() => send(input)}
              style={({ pressed }) => [
                panelStyles.sendBtn,
                { backgroundColor: isDark ? '#0D0D12' : '#17161B' },
                (busy || !input.trim()) && { opacity: 0.36 },
                pressed && { opacity: 0.82 },
              ]}
            >
              <Icon name="send" size={18} color={palette.lime} strokeWidth={2.1} />
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      )}
    </GuidePanelShell>
  );
}

const styles = StyleSheet.create({
  aiRow: { flexDirection: 'row', gap: 8, alignItems: 'flex-start' },
  aiBubble: {
    flexShrink: 1,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 16,
    borderTopLeftRadius: 4,
    padding: 12,
    gap: 10,
  },
});
