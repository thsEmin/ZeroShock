import { Alert, Linking, Platform } from 'react-native';

/** Asks before leaving the app for an external site (official ticket platforms). */
export function confirmOpenUrl(url: string, title: string, body: string, cancel: string, ok: string) {
  if (Platform.OS === 'web') {
    if (window.confirm(`${title}\n\n${body}`)) window.open(url, '_blank', 'noopener');
    return;
  }
  Alert.alert(title, body, [
    { text: cancel, style: 'cancel' },
    { text: ok, onPress: () => Linking.openURL(url) },
  ]);
}
