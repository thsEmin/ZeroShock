import { forwardRef, useState, type ComponentRef } from 'react';
import { Pressable, StyleSheet, View, type TextInput as RNTextInput, type TextInputProps } from 'react-native';
import { Text, TextInput } from './AppText';
import { Icon } from './Icon';
import { useT } from '../i18n';
import { passwordChecks } from '../lib/authValidation';
import { useTheme } from '../theme';

/** Inline validation error label rendered under an input field. */
export function FieldError({ message }: { message?: string | null }) {
  const { palette } = useTheme();
  if (!message) return null;
  return (
    <Text style={[styles.fieldError, { color: palette.coralStrong }]} accessibilityLiveRegion="polite">
      {message}
    </Text>
  );
}

/** Form-level alert banner for server or network errors. */
export function AuthBanner({ message, tone = 'error' }: { message?: string | null; tone?: 'error' | 'info' }) {
  const { palette } = useTheme();
  if (!message) return null;
  const isError = tone === 'error';
  return (
    <View
      accessibilityLiveRegion="polite"
      style={[
        styles.banner,
        {
          backgroundColor: isError ? palette.coralTint : palette.tealTint,
          borderColor: isError ? palette.coralTintBorder : palette.tealTintBorder,
        },
      ]}
    >
      <Icon name={isError ? 'warning' : 'info'} size={18} color={isError ? palette.coralStrong : palette.tealStrong} strokeWidth={2.2} />
      <Text style={[styles.bannerText, { color: isError ? palette.coralStrong : palette.tealStrong }]}>{message}</Text>
    </View>
  );
}

type PasswordInputProps = Omit<TextInputProps, 'secureTextEntry'> & {
  invalid?: boolean;
};

/** Password field with show/hide eye toggle and error border state. */
export const PasswordInput = forwardRef<ComponentRef<typeof RNTextInput>, PasswordInputProps>(function PasswordInput(
  { invalid, style, ...rest },
  ref
) {
  const { t } = useT();
  const { colors, palette } = useTheme();
  const [visible, setVisible] = useState(false);

  return (
    <View
      style={[
        styles.inputWrap,
        { borderColor: colors.border, backgroundColor: colors.surface },
        invalid && { borderColor: palette.coralStrong, backgroundColor: palette.coralTint },
        style,
      ]}
    >
      <TextInput
        ref={ref}
        secureTextEntry={!visible}
        autoCapitalize="none"
        placeholderTextColor={colors.textMuted}
        style={[styles.inputInner, { color: colors.text }]}
        {...rest}
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={visible ? t('hidePw') : t('showPw')}
        onPress={() => setVisible((v) => !v)}
        style={styles.eye}
      >
        <Icon name={visible ? 'eyeOff' : 'eye'} size={20} color={colors.textMuted} />
      </Pressable>
    </View>
  );
});

/** Compact live password requirement chips for signup and password reset. */
export function PasswordRules({ password }: { password: string }) {
  const { t } = useT();
  const { colors, palette } = useTheme();
  const { hasLen, hasLetter, hasNumber } = passwordChecks(password);
  const rules = [
    { ok: hasLen, label: t('pwRuleLen') },
    { ok: hasLetter, label: t('pwRuleLetter') },
    { ok: hasNumber, label: t('pwRuleNumber') },
  ];

  return (
    <View style={styles.rulesRow}>
      {rules.map((r) => (
        <View
          key={r.label}
          style={[
            styles.rulePill,
            { borderColor: colors.border, backgroundColor: palette.pricePillBg },
            r.ok && { backgroundColor: palette.tealTint, borderColor: palette.tealTintBorder },
          ]}
        >
          {r.ok && <Icon name="check" size={12} color={palette.tealStrong} strokeWidth={2.8} />}
          <Text style={[styles.ruleText, { color: colors.textMuted }, r.ok && { color: palette.tealStrong }]}>{r.label}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  fieldError: { fontSize: 12.5, fontWeight: '600', marginTop: 2 },
  banner: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12, paddingVertical: 10, borderRadius: 12, borderWidth: 1 },
  bannerText: { flex: 1, fontSize: 13.5, fontWeight: '600', lineHeight: 19 },
  inputWrap: { height: 46, borderWidth: 1, borderRadius: 12, paddingLeft: 14, paddingRight: 4, flexDirection: 'row', alignItems: 'center' },
  inputInner: { flex: 1, fontSize: 15, height: '100%' },
  eye: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  rulesRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 },
  rulePill: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999, borderWidth: 1 },
  ruleText: { fontSize: 11.5, fontWeight: '600' },
});
