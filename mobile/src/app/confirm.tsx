import { useEffect, useState } from 'react';
import { ActivityIndicator } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { H1, Muted, PrimaryButton, Screen } from '../components/ui';
import { useT } from '../i18n';
import { openEmailLink } from '../lib/auth';
import { palette } from '../theme';

/** Opened from the sign-up confirmation email. */
export default function Confirm() {
  const { t } = useT();
  const { code, error_code } = useLocalSearchParams<{ code?: string; error_code?: string }>();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (error_code ? Promise.resolve(false) : openEmailLink(code)).then((ok) => {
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
        <>
          <Muted>{t('confirmFailed')}</Muted>
          <PrimaryButton label={t('tabLogin')} onPress={() => router.replace('/login')} />
        </>
      ) : <ActivityIndicator color={palette.tealStrong} />}
    </Screen>
  );
}
