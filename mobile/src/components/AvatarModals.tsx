import { useMemo, useRef, useState } from 'react';
import {
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import { Text } from './AppText';
import { Icon } from './Icon';
import { Muted } from './ui';
import { useT } from '../i18n';
import { useTheme } from '../theme';

const CROP_SIZE = 240;
const OUT_SIZE = 256;
const MIN_ZOOM = 1;
const MAX_ZOOM = 3;

function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
}

/** Fullscreen centered avatar preview with blurred background. */
export function AvatarLightboxModal({
  visible,
  uri,
  name,
  onClose,
}: {
  visible: boolean;
  uri: string | null | undefined;
  name: string;
  onClose: () => void;
}) {
  const { t } = useT();
  const { colors } = useTheme();
  if (!visible || !uri) return null;

  const blurStyle =
    Platform.OS === 'web'
      ? ({ backdropFilter: 'blur(20px)', WebkitBackdropFilter: 'blur(20px)' } as object)
      : undefined;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={[styles.lightboxBackdrop, blurStyle]}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel={t('close')}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('close')}
          onPress={onClose}
          style={({ pressed }) => [
            styles.lightboxClose,
            { backgroundColor: 'rgba(23, 22, 27, 0.65)' },
            pressed && { opacity: 0.78 },
          ]}
        >
          <Icon name="close" size={20} color="#FFFFFF" strokeWidth={2.2} />
        </Pressable>
        <View style={[styles.lightboxFrame, { borderColor: colors.surface }]}>
          <Image
            source={{ uri }}
            style={styles.lightboxImage}
            contentFit="cover"
            accessibilityLabel={name}
          />
        </View>
      </View>
    </Modal>
  );
}

/** Edit modal shown when modifying an existing profile photo: preview, top-right close, and side-by-side Delete / Add. */
export function AvatarEditModal({
  visible,
  uri,
  name,
  onClose,
  onChangePhoto,
  onDeletePhoto,
}: {
  visible: boolean;
  uri: string | null | undefined;
  name: string;
  onClose: () => void;
  onChangePhoto: () => void;
  onDeletePhoto: () => void;
}) {
  const { t } = useT();
  const { colors, palette } = useTheme();

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.modalBackdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={[styles.actionCard, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}>
          <View style={styles.editHeaderRow}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>{t('editPhotoTitle')}</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('close')}
              onPress={onClose}
              hitSlop={8}
              style={({ pressed }) => [styles.editCloseBtn, pressed && { opacity: 0.7 }]}
            >
              <Icon name="close" size={19} color={colors.textMuted} strokeWidth={2.2} />
            </Pressable>
          </View>

          {!!uri && (
            <View style={[styles.editPreviewWrap, { borderColor: colors.borderSubtle, backgroundColor: colors.surfaceSubtle }]}>
              <Image
                source={{ uri }}
                style={StyleSheet.absoluteFill}
                contentFit="cover"
                accessibilityLabel={name}
              />
            </View>
          )}

          <View style={styles.editActionsRow}>
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                onClose();
                onDeletePhoto();
              }}
              style={({ pressed }) => [
                styles.editActionBtn,
                { backgroundColor: colors.surfaceSubtle, borderWidth: 1, borderColor: 'rgba(231,0,0,0.35)' },
                pressed && { opacity: 0.82 },
              ]}
            >
              <Icon name="trash" size={16} color="#E70000" strokeWidth={2} />
              <Text style={[styles.actionBtnText, { color: '#E70000' }]}>{t('removePhoto')}</Text>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              onPress={() => {
                onClose();
                onChangePhoto();
              }}
              style={({ pressed }) => [
                styles.editActionBtn,
                { backgroundColor: palette.royalBlue },
                pressed && { opacity: 0.85 },
              ]}
            >
              <Icon name="cameraPlus" size={16} color="#FFFFFF" strokeWidth={2} />
              <Text style={[styles.actionBtnText, { color: '#FFFFFF' }]}>{t('changePhotoBtn')}</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

/** Interactive zoom-and-pan cropper modal returning a 256x256 JPEG data URL on confirm. */
export function AvatarCropModal({
  visible,
  imageUri,
  naturalSize,
  onCancel,
  onConfirm,
  onError,
}: {
  visible: boolean;
  imageUri: string | null;
  naturalSize: { width: number; height: number } | null;
  onCancel: () => void;
  onConfirm: (croppedDataUrl: string) => void;
  onError: () => void;
}) {
  const { t } = useT();
  const { colors, palette } = useTheme();
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const dragOrigin = useRef({ px: 0, py: 0, ox: 0, oy: 0 });
  const sliderWidthRef = useRef(200);

  const dims = useMemo(() => {
    const w = naturalSize?.width || CROP_SIZE;
    const h = naturalSize?.height || CROP_SIZE;
    const baseScale = CROP_SIZE / Math.min(w, h);
    const totalScale = baseScale * zoom;
    const dispW = w * totalScale;
    const dispH = h * totalScale;
    const maxX = Math.max(0, (dispW - CROP_SIZE) / 2);
    const maxY = Math.max(0, (dispH - CROP_SIZE) / 2);
    return { w, h, totalScale, dispW, dispH, maxX, maxY };
  }, [naturalSize, zoom]);

  const clampedOffset = useMemo(
    () => ({
      x: clamp(offset.x, -dims.maxX, dims.maxX),
      y: clamp(offset.y, -dims.maxY, dims.maxY),
    }),
    [offset.x, offset.y, dims.maxX, dims.maxY]
  );

  const updateZoom = (next: number) => {
    const z = clamp(Number(next.toFixed(2)), MIN_ZOOM, MAX_ZOOM);
    setZoom(z);
  };

  const handleConfirm = () => {
    if (!imageUri || Platform.OS !== 'web' || typeof document === 'undefined') {
      onError();
      return;
    }
    const img = new window.Image();
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = OUT_SIZE;
        canvas.height = OUT_SIZE;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          onError();
          return;
        }
        const srcX = (dims.dispW / 2 - CROP_SIZE / 2 - clampedOffset.x) / dims.totalScale;
        const srcY = (dims.dispH / 2 - CROP_SIZE / 2 - clampedOffset.y) / dims.totalScale;
        const srcSize = CROP_SIZE / dims.totalScale;
        ctx.drawImage(img, srcX, srcY, srcSize, srcSize, 0, 0, OUT_SIZE, OUT_SIZE);
        onConfirm(canvas.toDataURL('image/jpeg', 0.85));
      } catch {
        onError();
      }
    };
    img.onerror = () => onError();
    img.src = imageUri;
  };

  const zoomRatio = (zoom - MIN_ZOOM) / (MAX_ZOOM - MIN_ZOOM);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View style={styles.modalBackdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onCancel} />
        <View style={[styles.cropCard, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}>
          <View style={styles.cropHeader}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>{t('cropPhotoTitle')}</Text>
            <Muted>{t('dragToCropHint')}</Muted>
          </View>

          <View
            style={[styles.cropViewport, { borderColor: palette.royalBlue, backgroundColor: colors.surfaceSubtle }]}
            onStartShouldSetResponder={() => true}
            onMoveShouldSetResponder={() => true}
            onResponderGrant={(e) => {
              dragOrigin.current = {
                px: e.nativeEvent.pageX,
                py: e.nativeEvent.pageY,
                ox: clampedOffset.x,
                oy: clampedOffset.y,
              };
            }}
            onResponderMove={(e) => {
              const dx = e.nativeEvent.pageX - dragOrigin.current.px;
              const dy = e.nativeEvent.pageY - dragOrigin.current.py;
              setOffset({
                x: clamp(dragOrigin.current.ox + dx, -dims.maxX, dims.maxX),
                y: clamp(dragOrigin.current.oy + dy, -dims.maxY, dims.maxY),
              });
            }}
          >
            {!!imageUri && (
              <Image
                source={{ uri: imageUri }}
                style={{
                  position: 'absolute',
                  width: dims.dispW,
                  height: dims.dispH,
                  left: (CROP_SIZE - dims.dispW) / 2 + clampedOffset.x,
                  top: (CROP_SIZE - dims.dispH) / 2 + clampedOffset.y,
                }}
                contentFit="cover"
              />
            )}
          </View>

          <View style={styles.zoomRow}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="-"
              onPress={() => updateZoom(zoom - 0.25)}
              style={({ pressed }) => [
                styles.zoomBtn,
                { backgroundColor: colors.surfaceSubtle },
                pressed && { opacity: 0.75 },
              ]}
            >
              <Text style={[styles.zoomBtnText, { color: colors.text }]}>−</Text>
            </Pressable>

            <Pressable
              style={[styles.zoomTrack, { backgroundColor: colors.surfaceSubtle }]}
              onLayout={(e) => {
                sliderWidthRef.current = Math.max(1, e.nativeEvent.layout.width);
              }}
              onPress={(e) => {
                const lx = e.nativeEvent.locationX;
                const frac = clamp(lx / sliderWidthRef.current, 0, 1);
                updateZoom(MIN_ZOOM + frac * (MAX_ZOOM - MIN_ZOOM));
              }}
            >
              <View
                style={[
                  styles.zoomFill,
                  { backgroundColor: palette.royalBlue, width: `${Math.round(zoomRatio * 100)}%` },
                ]}
              />
              <View
                style={[
                  styles.zoomThumb,
                  {
                    backgroundColor: palette.royalBlue,
                    borderColor: colors.surface,
                    left: `${Math.round(zoomRatio * 100)}%`,
                  },
                ]}
              />
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="+"
              onPress={() => updateZoom(zoom + 0.25)}
              style={({ pressed }) => [
                styles.zoomBtn,
                { backgroundColor: colors.surfaceSubtle },
                pressed && { opacity: 0.75 },
              ]}
            >
              <Text style={[styles.zoomBtnText, { color: colors.text }]}>+</Text>
            </Pressable>
          </View>

          <View style={styles.cropActions}>
            <Pressable
              accessibilityRole="button"
              onPress={onCancel}
              style={({ pressed }) => [
                styles.cropBtn,
                { backgroundColor: colors.surfaceSubtle },
                pressed && { opacity: 0.8 },
              ]}
            >
              <Text style={[styles.actionBtnText, { color: colors.text }]}>{t('cancel')}</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={handleConfirm}
              style={({ pressed }) => [
                styles.cropBtn,
                { backgroundColor: palette.royalBlue },
                pressed && { opacity: 0.85 },
              ]}
            >
              <Text style={[styles.actionBtnText, { color: '#FFFFFF' }]}>{t('confirmBtn')}</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  lightboxBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(10, 12, 20, 0.75)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  lightboxClose: {
    position: 'absolute',
    top: 24,
    right: 20,
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
  },
  lightboxFrame: {
    width: 280,
    height: 280,
    borderRadius: 32,
    borderWidth: 3,
    overflow: 'hidden',
  },
  lightboxImage: {
    width: '100%',
    height: '100%',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(10, 12, 20, 0.62)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  actionCard: {
    width: '100%',
    maxWidth: 340,
    borderRadius: 22,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 18,
    gap: 14,
  },
  cropCard: {
    width: '100%',
    maxWidth: 350,
    borderRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 20,
    alignItems: 'center',
    gap: 16,
  },
  cropHeader: {
    alignItems: 'center',
    gap: 4,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '700',
    textAlign: 'center',
  },
  editHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  editCloseBtn: {
    padding: 4,
  },
  editPreviewWrap: {
    width: 148,
    height: 148,
    borderRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    alignSelf: 'center',
  },
  editActionsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  editActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: 14,
  },
  actionBtnText: {
    fontSize: 14,
    fontWeight: '700',
  },
  cropViewport: {
    width: CROP_SIZE,
    height: CROP_SIZE,
    borderRadius: 28,
    borderWidth: 2,
    overflow: 'hidden',
    position: 'relative',
  },
  zoomRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  zoomBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  zoomBtnText: {
    fontSize: 18,
    fontWeight: '700',
    lineHeight: 20,
  },
  zoomTrack: {
    flex: 1,
    height: 8,
    borderRadius: 4,
    position: 'relative',
    justifyContent: 'center',
  },
  zoomFill: {
    height: '100%',
    borderRadius: 4,
  },
  zoomThumb: {
    position: 'absolute',
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    marginLeft: -9,
  },
  cropActions: {
    width: '100%',
    flexDirection: 'row',
    gap: 10,
  },
  cropBtn: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
