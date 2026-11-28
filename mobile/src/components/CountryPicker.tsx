import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Text, TextInput } from './AppText';
import { countries, findCountry } from '../data/countries';
import { pick, useT } from '../i18n';
import { colors, palette } from '../theme';
import { Icon } from './Icon';
import { CountryCode } from './ui';

type Props = { label: string; value: string; exclude: string; onChange: (code: string) => void; dark?: boolean };

/** Searchable country dropdown (30 supported countries). */
export function CountryPicker({ label, value, exclude, onChange, dark }: Props) {
  const { t, lang } = useT();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const current = findCountry(value);

  const options = useMemo(() => {
    const needle = q.trim().toLocaleLowerCase();
    return countries
      .filter((c) => c.code !== exclude)
      .filter((c) => !needle || Object.values(c.name).some((n) => n.toLocaleLowerCase().includes(needle)));
  }, [q, exclude]);

  return (
    <View style={{ gap: 6 }}>
      <Text style={styles.label}>{label}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${pick(current.name, lang)}`}
        accessibilityState={{ expanded: open }}
        onPress={() => { setOpen(!open); setQ(''); }}
        style={[styles.field, open && { borderColor: palette.oceanTeal, borderWidth: 2 }]}
      >
        <CountryCode code={current.code} dark={dark} />
        <Text style={styles.value}>{pick(current.name, lang)}</Text>
        <Icon name="chevronDown" size={18} color={colors.textMuted} />
      </Pressable>
      {open && (
        <View style={styles.dropdown}>
          <View style={styles.searchRow}>
            <Icon name="search" size={16} color={colors.textMuted} />
            <TextInput
              autoFocus
              value={q}
              onChangeText={setQ}
              placeholder={t('searchCountry')}
              placeholderTextColor={colors.textMuted}
              accessibilityLabel={t('searchCountry')}
              style={styles.search}
            />
          </View>
          <ScrollView style={{ maxHeight: 220 }} nestedScrollEnabled keyboardShouldPersistTaps="handled">
            {options.map((c) => (
              <Pressable
                key={c.code}
                accessibilityRole="button"
                onPress={() => { onChange(c.code); setOpen(false); setQ(''); }}
                style={[styles.option, c.code === value && { backgroundColor: palette.tealTint }]}
              >
                <CountryCode code={c.code} />
                <Text style={styles.optionText}>{pick(c.name, lang)}</Text>
                <Text style={styles.currency}>{c.currency}</Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: 13, fontWeight: '600', color: colors.textMuted },
  field: { height: 52, borderRadius: 12, borderWidth: 1, borderColor: colors.border, backgroundColor: '#fff', flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12 },
  value: { flex: 1, fontSize: 15, fontWeight: '600', color: colors.text },
  dropdown: { borderWidth: 1, borderColor: colors.border, borderRadius: 12, overflow: 'hidden', backgroundColor: '#fff' },
  searchRow: { flexDirection: 'row', alignItems: 'center', gap: 8, height: 44, paddingHorizontal: 12, borderBottomWidth: 1, borderBottomColor: colors.border, backgroundColor: colors.background },
  search: { flex: 1, fontSize: 14, color: colors.text, height: 44 },
  option: { height: 44, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
  optionText: { flex: 1, fontSize: 14, color: colors.text },
  currency: { fontSize: 12, color: colors.textMuted },
});
