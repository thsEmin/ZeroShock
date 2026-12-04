import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import { Text, TextInput } from './AppText';
import { Icon } from './Icon';
import { Chip } from './ui';
import { TRAVELER_INTERESTS, type PublicTravelerProfile } from '../data/badges';
import { pick, useT } from '../i18n';
import { showMessage } from '../lib/confirm';
import { searchCommunityTravelers } from '../lib/publicProfileSync';
import { useTheme } from '../theme';

const QUICK_TAGS = ['səyahət', 'yaponiya', 'bakı', 'mətbəx', 'marşrut', 'mədəniyyət'];

function pickWebPostImage(onSelect: (dataUrl: string) => void) {
  if (typeof document === 'undefined') return;
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = 'image/*';
  input.onchange = () => {
    const file = input.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    const img = new window.Image();
    img.onload = () => {
      const max = 960;
      const scale = Math.min(1, max / Math.max(img.width || max, img.height || max));
      const w = Math.max(1, Math.round(img.width * scale));
      const h = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(img, 0, 0, w, h);
        onSelect(canvas.toDataURL('image/jpeg', 0.84));
      }
      URL.revokeObjectURL(url);
    };
    img.onerror = () => URL.revokeObjectURL(url);
    img.src = url;
  };
  input.click();
}

type Props = {
  visible: boolean;
  ownerUsername: string;
  ownerFullName: string;
  onClose: () => void;
  onPublish: (payload: { content: string; imageUrl: string | null; interests: string[] }) => Promise<void>;
};

/** Modal composer for publishing LinkedIn-style travel posts with optional photo, #hashtags, and @mentions. */
export function CreatePostModal({ visible, ownerUsername, ownerFullName, onClose, onPublish }: Props) {
  const { t, lang } = useT();
  const { colors, palette } = useTheme();
  const [content, setContent] = useState('');
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [interests, setInterests] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [mentionMatches, setMentionMatches] = useState<PublicTravelerProfile[]>([]);
  const mentionQuery = visible ? (content.match(/@([a-zA-Z0-9_.]*)$/)?.[1].toLowerCase() ?? null) : null;

  useEffect(() => {
    if (mentionQuery === null) return;
    let cancelled = false;
    searchCommunityTravelers(mentionQuery, ownerUsername).then((rows) => {
      if (!cancelled) setMentionMatches(rows.slice(0, 5));
    });
    return () => {
      cancelled = true;
    };
  }, [mentionQuery, ownerUsername]);

  const insertMention = (username: string) => {
    setContent((prev) => prev.replace(/@([a-zA-Z0-9_.]*)$/, `@${username} `));
  };

  const appendHashtag = (tag: string) => {
    const clean = `#${tag}`;
    if (content.toLowerCase().includes(clean)) return;
    setContent((prev) => (prev && !prev.endsWith(' ') ? `${prev} ${clean} ` : `${prev}${clean} `));
  };

  const toggleInterest = (id: string) => {
    setInterests((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handlePickPhoto = () => {
    if (Platform.OS === 'web') {
      pickWebPostImage((uri) => setImageUrl(uri));
    } else {
      showMessage(t('addPhoto'), t('photoWebOnly'), 'info');
    }
  };

  const handlePublish = async () => {
    if (!content.trim() || busy) return;
    setBusy(true);
    try {
      await onPublish({ content: content.trim(), imageUrl, interests });
      setContent('');
      setImageUrl(null);
      setInterests([]);
      onClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={() => { if (!busy) onClose(); }}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.backdrop}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}>
            <View style={styles.header}>
              <View>
                <Text style={[styles.title, { color: colors.text }]}>{t('newPostTitle')}</Text>
                <Text style={[styles.sub, { color: colors.textMuted }]}>
                  {ownerFullName} · @{ownerUsername}
                </Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('close')}
                onPress={() => !busy && onClose()}
                style={[styles.closeBtn, { backgroundColor: colors.surfaceSubtle }]}
              >
                <Icon name="close" size={16} color={colors.textMuted} strokeWidth={2.2} />
              </Pressable>
            </View>

            <TextInput
              value={content}
              onChangeText={setContent}
              placeholder={t('postPlaceholder')}
              placeholderTextColor={colors.textMuted}
              multiline
              maxLength={2000}
              style={[
                styles.textarea,
                { backgroundColor: colors.surfaceSubtle, borderColor: colors.border, color: colors.text },
              ]}
            />

            {mentionQuery !== null && mentionMatches.length > 0 && (
              <View style={[styles.mentionBox, { backgroundColor: colors.surfaceSubtle, borderColor: colors.border }]}>
                {mentionMatches.map((m) => (
                  <Pressable
                    key={m.username}
                    accessibilityRole="button"
                    onPress={() => insertMention(m.username)}
                    style={({ pressed }) => [styles.mentionItem, pressed && { opacity: 0.72 }]}
                  >
                    <Text style={[styles.mentionName, { color: colors.text }]}>{m.fullName}</Text>
                    <Text style={[styles.mentionHandle, { color: palette.tealStrong }]}>@{m.username}</Text>
                  </Pressable>
                ))}
              </View>
            )}

            {!!imageUrl && (
              <View style={styles.previewWrap}>
                <Image source={{ uri: imageUrl }} style={styles.previewImg} contentFit="cover" />
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t('removePhotoPost')}
                  onPress={() => setImageUrl(null)}
                  style={styles.removeImgBtn}
                >
                  <Icon name="close" size={14} color="#FFFFFF" strokeWidth={2.4} />
                </Pressable>
              </View>
            )}

            <View style={{ gap: 6 }}>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
                {QUICK_TAGS.map((tag) => (
                  <Pressable
                    key={tag}
                    accessibilityRole="button"
                    onPress={() => appendHashtag(tag)}
                    style={[styles.tagPill, { backgroundColor: colors.surfaceSubtle, borderColor: colors.borderSubtle }]}
                  >
                    <Text style={{ fontSize: 12, fontWeight: '700', color: palette.royalBlue }}>#{tag}</Text>
                  </Pressable>
                ))}
              </ScrollView>
            </View>

            <View style={{ gap: 6 }}>
              <Text style={[styles.label, { color: colors.textMuted }]}>{t('interestsLabel')}</Text>
              <View style={styles.interestsWrap}>
                {TRAVELER_INTERESTS.map((item) => (
                  <Chip
                    key={item.id}
                    label={pick(item.label, lang)}
                    on={interests.includes(item.id)}
                    onPress={() => toggleInterest(item.id)}
                  />
                ))}
              </View>
            </View>

            <View style={styles.footer}>
              <Pressable
                accessibilityRole="button"
                onPress={handlePickPhoto}
                style={({ pressed }) => [
                  styles.photoBtn,
                  { backgroundColor: colors.surfaceSubtle, borderColor: colors.border },
                  pressed && { opacity: 0.78 },
                ]}
              >
                <Icon name="image" size={17} color={colors.text} strokeWidth={1.85} />
                <Text style={[styles.photoBtnText, { color: colors.text }]}>{t('addPhoto')}</Text>
              </Pressable>

              <Pressable
                accessibilityRole="button"
                disabled={!content.trim() || busy}
                onPress={() => void handlePublish()}
                style={({ pressed }) => [
                  styles.publishBtn,
                  {
                    backgroundColor: palette.royalBlue,
                    opacity: !content.trim() || busy ? 0.5 : pressed ? 0.85 : 1,
                  },
                ]}
              >
                {busy ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.publishText}>{t('publishPost')}</Text>
                )}
              </Pressable>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(10, 12, 20, 0.58)' },
  scroll: { flexGrow: 1, justifyContent: 'center', padding: 18 },
  card: { borderRadius: 24, padding: 18, borderWidth: StyleSheet.hairlineWidth, gap: 12, width: '100%', maxWidth: 460, alignSelf: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  title: { fontSize: 17.5, fontWeight: '800' },
  sub: { fontSize: 12.5, fontWeight: '600' },
  closeBtn: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  textarea: { minHeight: 118, borderRadius: 14, borderWidth: StyleSheet.hairlineWidth, padding: 12, fontSize: 14.5, textAlignVertical: 'top' },
  mentionBox: { borderRadius: 12, borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
  mentionItem: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12, paddingVertical: 9 },
  mentionName: { fontSize: 13.5, fontWeight: '700' },
  mentionHandle: { fontSize: 12.5, fontWeight: '700' },
  previewWrap: { width: '100%', height: 170, borderRadius: 14, overflow: 'hidden', position: 'relative' },
  previewImg: { width: '100%', height: '100%' },
  removeImgBtn: { position: 'absolute', top: 8, right: 8, width: 28, height: 28, borderRadius: 14, backgroundColor: 'rgba(10,12,20,0.72)', alignItems: 'center', justifyContent: 'center' },
  chipsRow: { flexDirection: 'row', gap: 6 },
  tagPill: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999, borderWidth: StyleSheet.hairlineWidth },
  label: { fontSize: 12, fontWeight: '600' },
  interestsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginTop: 4 },
  photoBtn: { height: 42, paddingHorizontal: 13, borderRadius: 12, borderWidth: StyleSheet.hairlineWidth, flexDirection: 'row', alignItems: 'center', gap: 7 },
  photoBtnText: { fontSize: 13.5, fontWeight: '600' },
  publishBtn: { flex: 1, height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  publishText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
});
