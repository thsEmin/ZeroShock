import { useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Text, TextInput } from './AppText';
import { Icon, type IconName } from './Icon';
import { EmptyState } from './ui';
import { useTheme } from '../theme';
import { useT } from '../i18n';

export type DropdownOption<T extends string = string> = {
  value: T;
  label: string;
  sub?: string;
};

type Props<T extends string> = {
  value: T;
  options: DropdownOption<T>[];
  onChange: (value: T) => void;
  icon?: IconName;
  title?: string;
  searchable?: boolean;
  searchPlaceholder?: string;
  triggerStyle?: object;
  compact?: boolean;
};

/** Clean modal-backed dropdown supporting optional live search (never clipped inside scrollviews or maps). */
export function DropdownSelect<T extends string>({
  value,
  options,
  onChange,
  icon,
  title,
  searchable = false,
  searchPlaceholder,
  triggerStyle,
  compact = false,
}: Props<T>) {
  const { t } = useT();
  const { colors, palette, shadow, isDark } = useTheme();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');

  const selected = options.find((o) => o.value === value) ?? options[0];
  const filtered = useMemo(() => {
    const q = query.trim().toLocaleLowerCase();
    if (!searchable || !q) return options;
    return options.filter(
      (o) => o.label.toLocaleLowerCase().includes(q) || (o.sub && o.sub.toLocaleLowerCase().includes(q))
    );
  }, [options, query, searchable]);

  const close = () => {
    setOpen(false);
    setQuery('');
  };

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={selected?.label ?? title}
        accessibilityState={{ expanded: open }}
        onPress={() => { setQuery(''); setOpen(true); }}
        style={({ pressed }) => [
          styles.trigger,
          compact && styles.triggerCompact,
          !isDark && shadow.card,
          {
            backgroundColor: isDark ? '#0D0D12' : colors.surface,
            borderColor: open ? palette.royalBlue : isDark ? colors.borderSubtle : colors.borderSubtle,
            borderWidth: 1,
          },
          triggerStyle,
          pressed && { opacity: 0.85 },
        ]}
      >
        {icon && <Icon name={icon} size={15} color={palette.royalBlue} strokeWidth={1.85} />}
        <Text style={[styles.triggerText, { color: colors.text }]} numberOfLines={1} ellipsizeMode="tail">
          {selected?.label ?? ''}
        </Text>
        <Icon name="chevronDown" size={15} color={colors.textMuted} strokeWidth={1.8} />
      </Pressable>

      <Modal visible={open} transparent animationType="fade" onRequestClose={close}>
        <View style={styles.backdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={close} />
          <View style={[styles.sheet, shadow.card, { backgroundColor: isDark ? '#0A0A0D' : colors.surface, borderColor: colors.borderSubtle }]}>
            <View style={[styles.header, { borderBottomColor: colors.borderSubtle }]}>
              <Text style={[styles.title, { color: colors.text }]}>{title ?? selected?.label ?? ''}</Text>
              <Pressable accessibilityRole="button" accessibilityLabel={t('close')} onPress={close} hitSlop={10}>
                <Icon name="close" size={18} color={colors.textMuted} />
              </Pressable>
            </View>

            {searchable && (
              <View style={[styles.searchRow, { borderColor: colors.borderSubtle, backgroundColor: isDark ? '#14141A' : colors.surfaceSubtle }]}>
                <Icon name="search" size={16} color={colors.textMuted} />
                <TextInput
                  autoFocus
                  value={query}
                  onChangeText={setQuery}
                  placeholder={searchPlaceholder ?? t('searchCityPh')}
                  placeholderTextColor={colors.textMuted}
                  accessibilityLabel={searchPlaceholder ?? t('searchCityPh')}
                  style={[styles.searchInput, { color: colors.text }]}
                />
                {query.length > 0 && (
                  <Pressable accessibilityRole="button" accessibilityLabel={t('cancel')} onPress={() => setQuery('')} hitSlop={8}>
                    <Icon name="close" size={15} color={colors.textMuted} />
                  </Pressable>
                )}
              </View>
            )}

            <ScrollView style={styles.list} keyboardShouldPersistTaps="handled">
              {filtered.length === 0 ? (
                <EmptyState
                  card={false}
                  icon="search"
                  message={t('noResults')}
                  actionLabel={t('clearSearch')}
                  onAction={() => setQuery('')}
                />
              ) : (
                filtered.map((opt, idx) => {
                  const active = opt.value === value;
                  return (
                    <Pressable
                      key={opt.value}
                      accessibilityRole="button"
                      accessibilityState={{ selected: active }}
                      onPress={() => {
                        onChange(opt.value);
                        close();
                      }}
                      style={({ pressed }) => [
                        styles.option,
                        idx < filtered.length - 1 && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.borderSubtle },
                        active && { backgroundColor: isDark ? '#14141D' : colors.surfaceSubtle },
                        pressed && { opacity: 0.78 },
                      ]}
                    >
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.optionLabel, { color: colors.text }, active && { fontWeight: '700', color: isDark ? palette.lime : palette.royalBlue }]}>
                          {opt.label}
                        </Text>
                        {opt.sub ? <Text style={[styles.optionSub, { color: colors.textMuted }]}>{opt.sub}</Text> : null}
                      </View>
                      {active && <Icon name="check" size={16} color={isDark ? palette.lime : palette.royalBlue} strokeWidth={2.4} />}
                    </Pressable>
                  );
                })
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  trigger: {
    height: 40,
    borderRadius: 11,
    paddingHorizontal: 11,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minWidth: 0,
  },
  triggerCompact: {
    height: 38,
    paddingHorizontal: 10,
  },
  triggerText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  sheet: {
    width: '100%',
    maxWidth: 420,
    maxHeight: '72%',
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  title: {
    fontSize: 15.5,
    fontWeight: '700',
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: 14,
    marginTop: 12,
    marginBottom: 4,
    paddingHorizontal: 12,
    height: 42,
    borderRadius: 11,
    borderWidth: 1,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    height: 42,
  },
  list: {
    maxHeight: 340,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 13,
  },
  optionLabel: {
    fontSize: 14.5,
    fontWeight: '500',
  },
  optionSub: {
    fontSize: 12,
    marginTop: 2,
  },
});
