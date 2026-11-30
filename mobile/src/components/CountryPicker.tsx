import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Text, TextInput } from './AppText';
import { countries, findCountry } from '../data/countries';
import { pick, useT } from '../i18n';
import { useTheme } from '../theme';
import { Icon } from './Icon';
import { CountryFlag } from './ui';

type Props = { label: string; value: string; exclude: string; onChange: (code: string) => void; dark?: boolean };

/** Searchable country dropdown (30 supported countries). */
export function CountryPicker({ label, value, exclude, onChange, dark }: Props) {
  const { t, lang } = useT();
  const { colors, palette } = useTheme();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const current = findCountry(value);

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
  }, [q, exclude]);

  return (
    <View style={{ gap: 6 }}>
      <Text style={[styles.label, { color: colors.textMuted }]}>{label}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${pick(current.name, lang)}`}
        accessibilityState={{ expanded: open }}
        onPress={() => { setOpen(!open); setQ(''); }}
        style={[
          styles.field,
          { borderColor: colors.border, backgroundColor: colors.surface },
          open && { borderColor: palette.oceanTeal, borderWidth: 2 },
        ]}
      >
        <CountryFlag code={current.code} size="lg" />
        <Text style={[styles.value, { color: colors.text }]}>{pick(current.name, lang)}</Text>
        <Text style={[styles.codeBadge, { color: dark ? colors.text : colors.textMuted }]}>{current.code}</Text>
        <Icon name="chevronDown" size={18} color={colors.textMuted} />
      </Pressable>
      {open && (
        <View style={[styles.dropdown, { borderColor: colors.border, backgroundColor: colors.surface }]}>
          <View style={[styles.searchRow, { borderBottomColor: colors.border, backgroundColor: colors.surfaceSubtle }]}>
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
          </View>
          <ScrollView style={{ maxHeight: 220 }} nestedScrollEnabled keyboardShouldPersistTaps="handled">
            {options.map((c) => (
              <Pressable
                key={c.code}
                accessibilityRole="button"
                onPress={() => { onChange(c.code); setOpen(false); setQ(''); }}
                style={[
                  styles.option,
                  { borderBottomColor: colors.borderSubtle },
                  c.code === value && { backgroundColor: palette.tealTint },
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
  field: { height: 52, borderRadius: 12, borderWidth: 1, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12 },
  value: { flex: 1, fontSize: 15, fontWeight: '600' },
  dropdown: { borderWidth: 1, borderRadius: 12, overflow: 'hidden' },
  searchRow: { flexDirection: 'row', alignItems: 'center', gap: 8, height: 44, paddingHorizontal: 12, borderBottomWidth: 1 },
  search: { flex: 1, fontSize: 14, height: 44 },
  option: { height: 44, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12, borderBottomWidth: 1 },
  optionText: { flex: 1, fontSize: 14 },
  codeBadge: { fontSize: 12, fontWeight: '700' },
  currency: { fontSize: 12 },
});
