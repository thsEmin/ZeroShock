import { StyleSheet, View } from 'react-native';
import { Text } from './AppText';
import { useNetworkState } from 'expo-network';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useT } from '../i18n';
import { useTheme } from '../theme';
import { Icon } from './Icon';

/** Thin bar shown above every tab while the device has no internet. */
export function OfflineBanner() {
  const { t } = useT();
  const { colors } = useTheme();
  const net = useNetworkState();
  const insets = useSafeAreaInsets();
  if (net.isInternetReachable !== false && net.isConnected !== false) return null;
  return (
    <View style={[styles.bar, { paddingTop: insets.top + 6, backgroundColor: colors.offlineBg }]} accessibilityRole="alert" accessibilityLiveRegion="polite">
      <Icon name="warning" size={14} color={colors.offlineIcon} strokeWidth={2.4} />
      <Text style={[styles.text, { color: colors.offlineText }]}>{t('offline')}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingBottom: 6, paddingHorizontal: 16 },
  text: { fontSize: 12.5, fontWeight: '700' },
});
