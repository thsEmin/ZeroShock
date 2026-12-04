import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Text } from '../components/AppText';
import { Icon } from '../components/Icon';
import { EmptyState } from '../components/ui';
import { pick, useT } from '../i18n';
import { useCountryCatalog, useLocalGuide } from '../lib/catalog';
import { sendMessageToGuide, useSyncGuideMessages } from '../lib/guideChat';
import { useSession } from '../lib/session';
import { useAppStore, type StoredGuideMsg } from '../state/useAppStore';
import { useTheme } from '../theme';

const GUIDE_AVATAR = require('../../assets/guide-avatar.png');
const EMPTY_MSGS: StoredGuideMsg[] = [];

export default function GuideChatScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { t, tf, lang } = useT();
  const { colors, palette, isDark } = useTheme();
  const { session } = useSession();
  const guide = useLocalGuide(id);
  // Opened by direct link or after a web refresh there is no history to go back to.
  const goBack = () => (router.canGoBack() ? router.back() : router.navigate('/guide'));
  const home = useAppStore((s) => s.homeIso2);
  const dest = useAppStore((s) => s.destIso2);
  const { places } = useCountryCatalog(guide?.countryIso2 ?? dest, home, lang);
  useSyncGuideMessages(guide?.id, session?.user?.id);

  const rawMsgs = useAppStore((s) => (guide?.id ? s.guideChats[guide.id] : undefined));
  const msgs = rawMsgs ?? EMPTY_MSGS;
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);

  useEffect(() => {
    scrollRef.current?.scrollToEnd({ animated: true });
  }, [msgs.length]);

  const send = async (text: string) => {
    const q = text.trim();
    if (!q || !guide || busy) return;
    setInput('');
    setBusy(true);
    try {
      await sendMessageToGuide(guide, q, lang, places, session?.user?.id);
    } finally {
      setBusy(false);
    }
  };

  if (!guide) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['top', 'bottom']}>
        <View style={styles.header}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('back')}
            onPress={goBack}
            style={({ pressed }) => [styles.backBtn, { backgroundColor: colors.surfaceSubtle }, pressed && { opacity: 0.7 }]}
          >
            <Icon name="chevronLeft" size={20} color={colors.text} />
          </Pressable>
          <Text style={[styles.title, { color: colors.text }]}>{t('liveGuidesTab')}</Text>
        </View>
        <View style={{ padding: 20 }}>
          <EmptyState icon="chat" message={t('noResults')} actionLabel={t('back')} onAction={goBack} />
        </View>
      </SafeAreaView>
    );
  }

  const starters = [t('guideQuick1'), t('guideQuick2'), t('guideQuick3')];

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['top', 'bottom']}>
      <View style={[styles.header, { borderBottomColor: colors.borderSubtle }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('back')}
          onPress={goBack}
          style={({ pressed }) => [styles.backBtn, { backgroundColor: colors.surfaceSubtle }, pressed && { opacity: 0.7 }]}
        >
          <Icon name="chevronLeft" size={20} color={colors.text} />
        </Pressable>

        <Pressable
          accessibilityRole="button"
          onPress={() => router.push(`/guide-profile?id=${encodeURIComponent(guide.id)}`)}
          style={({ pressed }) => [styles.headerIdentity, pressed && { opacity: 0.8 }]}
        >
          <View style={styles.avatarWrap}>
            <Image
              source={guide.avatarUrl ? { uri: guide.avatarUrl } : GUIDE_AVATAR}
              style={[styles.avatar, { backgroundColor: colors.surfaceSubtle }]}
              contentFit="cover"
            />
            {guide.online && <View style={[styles.dot, { backgroundColor: '#16A34A', borderColor: colors.background }]} />}
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.title, { color: colors.text }]} numberOfLines={1}>{guide.name}</Text>
            <Text style={[styles.sub, { color: colors.textMuted }]} numberOfLines={1}>
              {pick(guide.cityName, lang)} · {pick(guide.responseTime, lang)}
            </Text>
          </View>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          onPress={() => router.push(`/guide-profile?id=${encodeURIComponent(guide.id)}`)}
          style={({ pressed }) => [
            styles.profileChip,
            { backgroundColor: colors.surfaceSubtle, borderColor: colors.border },
            pressed && { opacity: 0.78 },
          ]}
        >
          <Text style={[styles.profileChipText, { color: colors.link }]}>{t('viewProfile')}</Text>
        </Pressable>
      </View>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView ref={scrollRef} contentContainerStyle={styles.thread} keyboardShouldPersistTaps="handled">
          <View style={styles.inner}>
            <View style={styles.guideRow}>
              <Image
                source={guide.avatarUrl ? { uri: guide.avatarUrl } : GUIDE_AVATAR}
                style={[styles.smallAvatar, { backgroundColor: colors.surfaceSubtle }]}
                contentFit="cover"
              />
              <View style={[styles.guideBubble, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <Text style={[styles.body, { color: colors.text }]}>
                  {tf('guideChatWelcome', { name: guide.name, city: pick(guide.cityName, lang) })}
                </Text>
              </View>
            </View>

            {msgs.length === 0 && (
              <View style={styles.quick}>
                {starters.map((q) => (
                  <Pressable
                    key={q}
                    accessibilityRole="button"
                    onPress={() => send(q)}
                    style={({ pressed }) => [
                      styles.quickChip,
                      { backgroundColor: colors.surface, borderColor: colors.border },
                      pressed && { opacity: 0.72 },
                    ]}
                  >
                    <Text style={[styles.quickText, { color: colors.text }]}>{q}</Text>
                  </Pressable>
                ))}
              </View>
            )}

            {msgs.map((m) =>
              m.sender === 'user' ? (
                <View key={m.id} style={[styles.userBubble, { backgroundColor: isDark ? '#171630' : colors.text }]}>
                  <Text style={[styles.userText, { color: '#FFFFFF' }]}>{m.body}</Text>
                </View>
              ) : (
                <View key={m.id} style={styles.guideRow}>
                  <Image
                    source={guide.avatarUrl ? { uri: guide.avatarUrl } : GUIDE_AVATAR}
                    style={[styles.smallAvatar, { backgroundColor: colors.surfaceSubtle }]}
                    contentFit="cover"
                  />
                  <View style={[styles.guideBubble, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                    <Text style={[styles.body, { color: colors.text }]}>{m.body}</Text>
                  </View>
                </View>
              )
            )}
          </View>
        </ScrollView>

        <View style={[styles.composerWrap, { backgroundColor: colors.surface, borderTopColor: colors.borderSubtle }]}>
          <View style={styles.inputRow}>
            <TextInput
              value={input}
              onChangeText={setInput}
              placeholder={t('guideChatPh')}
              placeholderTextColor={colors.textMuted}
              style={[styles.input, { color: colors.text, backgroundColor: colors.surfaceSubtle, borderColor: colors.border }]}
              onSubmitEditing={() => send(input)}
              returnKeyType="send"
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('send')}
              onPress={() => send(input)}
              disabled={busy || !input.trim()}
              style={({ pressed }) => [
                styles.send,
                { backgroundColor: isDark ? '#0D0D12' : colors.text },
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
  },
  backBtn: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  headerIdentity: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  avatarWrap: { position: 'relative' },
  avatar: { width: 40, height: 40, borderRadius: 20 },
  dot: { position: 'absolute', right: -1, bottom: -1, width: 11, height: 11, borderRadius: 6, borderWidth: 2 },
  title: { fontSize: 16, fontWeight: '700' },
  sub: { fontSize: 12 },
  profileChip: { paddingHorizontal: 11, height: 32, borderRadius: 16, borderWidth: StyleSheet.hairlineWidth, justifyContent: 'center' },
  profileChipText: { fontSize: 12, fontWeight: '700' },
  thread: { padding: 20, paddingTop: 14, flexGrow: 1 },
  inner: { width: '100%', maxWidth: 580, alignSelf: 'center', gap: 14 },
  userBubble: { alignSelf: 'flex-end', maxWidth: '80%', borderRadius: 18, borderBottomRightRadius: 4, paddingHorizontal: 14, paddingVertical: 12 },
  userText: { fontSize: 15, lineHeight: 21 },
  guideRow: { flexDirection: 'row', gap: 8, alignItems: 'flex-start', maxWidth: '92%' },
  smallAvatar: { width: 30, height: 30, borderRadius: 15, marginTop: 2 },
  guideBubble: { flexShrink: 1, borderWidth: StyleSheet.hairlineWidth, borderRadius: 18, borderTopLeftRadius: 4, padding: 14 },
  body: { fontSize: 15, lineHeight: 22 },
  quick: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  quickChip: { minHeight: 36, paddingHorizontal: 14, paddingVertical: 8, justifyContent: 'center', borderRadius: 18, borderWidth: StyleSheet.hairlineWidth },
  quickText: { fontSize: 13.5, fontWeight: '500' },
  composerWrap: { borderTopWidth: StyleSheet.hairlineWidth },
  inputRow: { flexDirection: 'row', gap: 8, alignItems: 'center', paddingHorizontal: 16, paddingVertical: 10, width: '100%', maxWidth: 640, alignSelf: 'center' },
  input: { flex: 1, height: 48, borderWidth: StyleSheet.hairlineWidth, borderRadius: 24, paddingHorizontal: 18, fontSize: 15 },
  send: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
});
