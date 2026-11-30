import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Text, TextInput } from './AppText';
import { useCountriesCatalog } from '../lib/catalog';
import { pick, useT } from '../i18n';
import { useTheme } from '../theme';
import { Icon } from './Icon';
import { CountryFlag } from './ui';

type Props = { label: string; value: string; exclude: string; onChange: (code: string) => void; dark?: boolean };

/** Searchable country dropdown (30 supported countries). */
export function CountryPicker({ label, value, exclude, onChange, dark }: Props) {
  const { t, lang } = useT();
  const { colors, palette, shadow } = useTheme();
  const countries = useCountriesCatalog();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const current = countries.find((x) => x.code === value) ?? countries[5] ?? countries[0];

  const options = useMemo(() => {
    const needle = q.trim().toLocaleLowerCase();
    return countries
      .filter((c) => c.code !== exclude)
      .filter((c) =>
        !needle
        || c.code.toLocaleLowerCase().includes(needle)
        || c.currency.toLocaleLowerCase().includes(needle)
        || Object.values(c.name).some((n) => n.toLocaleLowerCase().includes(needle)),
      );
  }, [countries, q, exclude]);

  return (
    <View style={{ gap: 6 }}>
      <Text style={[styles.label, { color: colors.textMuted }]}>{label}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${pick(current.name, lang)}`}
        accessibilityState={{ expanded: open }}
        onPress={() => { setOpen(!open); setQ(''); }}
        style={({ pressed }) => [
          styles.field,
          { borderColor: open ? palette.royalBlue : colors.borderSubtle, backgroundColor: colors.surfaceSubtle },
          pressed && { opacity: 0.88 },
        ]}
      >
        <CountryFlag code={current.code} size="lg" />
        <Text style={[styles.value, { color: colors.text }]}>{pick(current.name, lang)}</Text>
        <Text style={[styles.codeBadge, { color: dark ? colors.text : colors.textMuted }]}>{current.code}</Text>
        <Icon name="chevronDown" size={18} color={colors.textMuted} />
      </Pressable>
      {open && (
        <View style={[styles.dropdown, shadow.card, { borderColor: colors.borderSubtle, backgroundColor: colors.surface }]}>
          <View style={[styles.searchRow, { borderBottomColor: colors.borderSubtle, backgroundColor: colors.surfaceSubtle }]}>
            <Icon name="search" size={16} color={colors.textMuted} />
            <TextInput
              autoFocus
              value={q}
              onChangeText={setQ}
              placeholder={t('searchCountry')}
              placeholderTextColor={colors.textMuted}
              accessibilityLabel={t('searchCountry')}
              style={[styles.search, { color: colors.text }]}
            />
            {q.length > 0 && (
              <Pressable accessibilityRole="button" accessibilityLabel={t('cancel')} onPress={() => setQ('')} hitSlop={8}>
                <Icon name="close" size={15} color={colors.textMuted} />
              </Pressable>
            )}
          </View>
          <ScrollView style={{ maxHeight: 220 }} nestedScrollEnabled keyboardShouldPersistTaps="handled">
            {options.length === 0 ? (
              <View style={styles.empty}>
                <Text style={[styles.emptyText, { color: colors.textMuted }]}>{t('noResults')}</Text>
              </View>
            ) : options.map((c, idx) => (
              <Pressable
                key={c.code}
                accessibilityRole="button"
                onPress={() => { onChange(c.code); setOpen(false); setQ(''); }}
                style={({ pressed }) => [
                  styles.option,
                  idx < options.length - 1 && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.borderSubtle },
                  c.code === value && { backgroundColor: colors.surfaceSubtle },
                  pressed && { opacity: 0.8 },
                ]}
              >
                <CountryFlag code={c.code} size="md" />
                <Text style={[styles.optionText, { color: colors.text }]}>{pick(c.name, lang)}</Text>
                <Text style={[styles.currency, { color: colors.textMuted }]}>{c.code} · {c.currency}</Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: 13, fontWeight: '600' },
  field: { height: 52, borderRadius: 12, borderWidth: StyleSheet.hairlineWidth, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12 },
  value: { flex: 1, fontSize: 15, fontWeight: '600' },
  dropdown: { borderWidth: StyleSheet.hairlineWidth, borderRadius: 12, overflow: 'hidden' },
  searchRow: { flexDirection: 'row', alignItems: 'center', gap: 8, height: 44, paddingHorizontal: 12, borderBottomWidth: StyleSheet.hairlineWidth },
  search: { flex: 1, fontSize: 14, height: 44 },
  option: { height: 46, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12 },
  optionText: { flex: 1, fontSize: 14 },
  codeBadge: { fontSize: 12, fontWeight: '700' },
  currency: { fontSize: 12 },
  empty: { paddingVertical: 18, alignItems: 'center' },
  emptyText: { fontSize: 13 },
});
