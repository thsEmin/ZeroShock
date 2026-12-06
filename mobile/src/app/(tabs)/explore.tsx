import { useState, type ReactNode } from 'react';
import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { CultureView } from '../../components/CultureView';
import { ExploreView } from '../../components/ExploreView';
import { Segmented } from '../../components/ui';
import { useT } from '../../i18n';

type Pane = 'culture' | 'explore';

/** `?view=` picks the pane; an Explore section link (`?tab=events`) opens Explore; otherwise Culture comes first. */
const paneFrom = (p: { view?: string; tab?: string }): Pane =>
  p.view === 'culture' || p.view === 'explore' ? p.view : p.tab ? 'explore' : 'culture';

/** The Explore tab: Culture and Explore pages behind one switcher, Culture shown first. */
export default function ExploreTab() {
  const { t } = useT();
  const params = useLocalSearchParams<{ view?: string; tab?: string }>();
  const [pane, setPane] = useState<Pane>(() => paneFrom(params));
  // A pane stays mounted once opened, so switching back keeps its scroll and filters.
  const [opened, setOpened] = useState<Record<Pane, boolean>>(() => ({ culture: pane === 'culture', explore: pane === 'explore' }));

  const show = (next: Pane) => {
    setPane(next);
    setOpened((o) => (o[next] ? o : { ...o, [next]: true }));
  };

  // Follow links into this tab (Home cards, notifications, Saved) when they change, adjusting state during render.
  const linkKey = `${params.view ?? ''}|${params.tab ?? ''}`;
  const [lastLinkKey, setLastLinkKey] = useState(linkKey);
  if (linkKey !== lastLinkKey) {
    setLastLinkKey(linkKey);
    show(paneFrom(params));
  }

  const switcher = (
    <Segmented
      tone="lime"
      value={pane}
      onChange={(next) => {
        show(next);
        router.setParams({ view: next });
      }}
      options={[
        { value: 'culture', label: t('tabCulture') },
        { value: 'explore', label: t('exploreTitle') },
      ]}
    />
  );

  return (
    <>
      {opened.culture && (
        <Hideable hidden={pane !== 'culture'}>
          <CultureView switcher={switcher} />
        </Hideable>
      )}
      {opened.explore && (
        <Hideable hidden={pane !== 'explore'}>
          <ExploreView switcher={switcher} />
        </Hideable>
      )}
    </>
  );
}

function Hideable({ hidden, children }: { hidden: boolean; children: ReactNode }) {
  return <View style={hidden ? { display: 'none' } : { flex: 1 }}>{children}</View>;
}
