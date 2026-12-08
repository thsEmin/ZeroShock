import { useMemo, useState } from 'react';
import { Modal, Platform, Pressable, StyleSheet, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import Svg, { Path } from 'react-native-svg';
import { Text } from './AppText';
import { Icon } from './Icon';
import { ModalCloseButton } from './ui';
import { useT } from '../i18n';
import { generateQrMatrix } from '../lib/qr';
import { useTheme } from '../theme';

type Props = {
  visible: boolean;
  username: string;
  name: string;
  role: string;
  city: string;
  onClose: () => void;
};

/** Branded QR share sheet for local guides, visually distinct from traveler profiles. */
export function GuideShareModal({ visible, username, name, role, city, onClose }: Props) {
  const { t } = useT();
  const { colors, palette } = useTheme();
  const [copied, setCopied] = useState(false);

  const profileUrl = useMemo(() => {
    const clean = encodeURIComponent(username);
    if (Platform.OS === 'web' && typeof window !== 'undefined' && window.location?.origin) {
      return `${window.location.origin}/g/${clean}`;
    }
    const siteUrl = process.env.EXPO_PUBLIC_SITE_URL ?? 'https://zeroshock.vercel.app';
    return `${siteUrl.replace(/\/$/, '')}/g/${clean}`;
  }, [username]);

  const qrPathData = useMemo(() => {
    const matrix = generateQrMatrix(profileUrl);
    const n = matrix.length;
    const margin = 2;
    const cell = 180 / (n + margin * 2);
    const parts: string[] = [];
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (!matrix[r][c]) continue;
        const x = ((c + margin) * cell).toFixed(2);
        const y = ((r + margin) * cell).toFixed(2);
        const w = (cell + 0.08).toFixed(2);
        parts.push(`M${x},${y}h${w}v${w}h-${w}z`);
      }
    }
    return parts.join('');
  }, [profileUrl]);

  const handleCopy = async () => {
    await Clipboard.setStringAsync(profileUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleClose = () => {
    setCopied(false);
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={handleClose}>
      <View style={styles.backdrop}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={handleClose}
          accessibilityRole="button"
          accessibilityLabel={t('close')}
        />
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}>
          <ModalCloseButton onPress={handleClose} style={styles.closeBtn} />

          <Text style={[styles.title, { color: colors.text }]}>{t('shareGuideProfile')}</Text>
          <Text style={[styles.sub, { color: colors.textMuted }]}>{t('shareGuideProfileSub')}</Text>

          <View style={styles.qrWrap}>
            <View style={[styles.qrBox, { borderColor: palette.royalBlue }]}>
              <Svg width={184} height={184} viewBox="0 0 180 180">
                <Path d={qrPathData} fill="#17161B" />
              </Svg>
            </View>
            <View style={styles.brandStamp}>
              <Text style={[styles.brandText, { color: palette.royalBlue }]}>ZeroShock · Guide</Text>
            </View>
          </View>

          <View style={styles.identity}>
            <Text style={[styles.name, { color: colors.text }]} numberOfLines={1}>{name}</Text>
            <Text style={[styles.role, { color: palette.royalBlue }]} numberOfLines={1}>{role}</Text>
            <Text style={[styles.city, { color: colors.textMuted }]} numberOfLines={1}>{city}</Text>
          </View>

          <View style={[styles.urlBox, { backgroundColor: colors.surfaceSubtle, borderColor: colors.borderSubtle }]}>
            <Text style={[styles.urlText, { color: colors.textMuted }]} numberOfLines={1} selectable>
              {profileUrl}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('copyLink')}
              onPress={() => void handleCopy()}
              style={({ pressed }) => [
                styles.inlineCopyBtn,
                { backgroundColor: copied ? '#16A34A' : colors.surface, borderColor: colors.border },
                pressed && { opacity: 0.8 },
              ]}
            >
              <Icon name={copied ? 'check' : 'copy'} size={15} color={copied ? '#FFFFFF' : colors.text} strokeWidth={2} />
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(10, 12, 20, 0.64)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 22,
  },
  card: {
    width: '100%',
    maxWidth: 360,
    borderRadius: 26,
    padding: 22,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    gap: 12,
  },
  closeBtn: {
    position: 'absolute',
    top: 14,
    right: 14,
    zIndex: 4,
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  sub: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 18,
    paddingHorizontal: 8,
  },
  qrWrap: {
    alignItems: 'center',
    gap: 6,
    marginTop: 2,
  },
  qrBox: {
    backgroundColor: '#FFFFFF',
    padding: 10,
    borderRadius: 18,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  brandStamp: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingTop: 2,
  },
  brandText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  identity: {
    alignItems: 'center',
    gap: 2,
    maxWidth: '100%',
  },
  name: {
    fontSize: 16,
    fontWeight: '800',
  },
  role: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  city: {
    fontSize: 12,
  },
  urlBox: {
    width: '100%',
    paddingLeft: 12,
    paddingRight: 6,
    paddingVertical: 6,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  urlText: {
    flex: 1,
    fontSize: 12.5,
  },
  inlineCopyBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
