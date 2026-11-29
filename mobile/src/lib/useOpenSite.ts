import { useT } from '../i18n';
import { confirmOpenUrl, showMessage } from './confirm';

/** Opens the website of a place or event (after asking), or says there is none. */
export function useOpenSite() {
  const { t, tf } = useT();
  return (name: string, url?: string) => {
    if (!url) showMessage(tf('noSite', { name }));
    else confirmOpenUrl(url, t('siteTitle'), tf('siteBody', { name }), t('cancel'), t('continueBtn'));
  };
}
