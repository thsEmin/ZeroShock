import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Icon } from '../components/Icon';
import { Card, H1, Muted, PrimaryButton, Screen } from '../components/ui';
import { useT } from '../i18n';
import { openEmailLink } from '../lib/auth';
import { useTheme } from '../theme';

/** Opened from the sign-up confirmation email. */
export default function Confirm() {
  const { t } = useT();
  const { palette } = useTheme();
  const { code, error, error_code } = useLocalSearchParams<{ code?: string; error?: string; error_code?: string }>();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (error_code || error ? Promise.resolve(false) : openEmailLink(code)).then((ok) => {
      if (cancelled) return;
      if (ok) router.replace('/');
      else setFailed(true);
    });
    return () => { cancelled = true; };
    // The link is read once: the code can't be used a second time.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <Screen>
      <H1>{t('confirmTitle')}</H1>
      {failed ? (
        <Card style={{ gap: 14 }}>
          <View style={[styles.warnBadge, { backgroundColor: palette.coralTint, borderColor: palette.coralTintBorder }]}>
            <Icon name="warning" size={20} color={palette.coralStrong} strokeWidth={2.2} />
          </View>
          <Muted style={{ fontSize: 15, lineHeight: 22 }}>{t('confirmFailed')}</Muted>
          <PrimaryButton label={t('tabLogin')} onPress={() => router.replace('/login')} />
        </Card>
      ) : (
        <ActivityIndicator color={palette.tealStrong} style={{ marginTop: 24 }} />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  warnBadge: {
    width: 42,
    height: 42,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
