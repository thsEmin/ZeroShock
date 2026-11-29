import { Alert, Linking, Platform } from 'react-native';

/** A message with a single button. */
export function showMessage(text: string) {
  if (Platform.OS === 'web') window.alert(text);
  else Alert.alert(text);
}

/** Asks before something that cannot be undone. */
export function confirmAction(title: string, body: string, cancel: string, ok: string, onOk: () => void) {
  if (Platform.OS === 'web') {
    if (window.confirm(`${title}\n\n${body}`)) onOk();
    return;
  }
  Alert.alert(title, body, [{ text: cancel, style: 'cancel' }, { text: ok, style: 'destructive', onPress: onOk }]);
}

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
