// Drop-in Text / TextInput that render in the app typeface.
// Custom fonts ship one file per weight, so `fontWeight` is mapped to the matching
// family here — screens keep writing `fontWeight: '700'` as before.
import { type ComponentProps } from 'react';
import { Platform, StyleSheet, Text as RNText, TextInput as RNTextInput, type TextStyle } from 'react-native';
import { fontFamilyFor } from '../theme';

const webNoOutline = Platform.OS === 'web' ? ({ outlineStyle: 'none', outlineWidth: 0 } as unknown as TextStyle) : undefined;

function withFamily<S>(style: S, extra?: TextStyle): S {
  const flat = (StyleSheet.flatten(style as never) ?? {}) as TextStyle;
  const merged = extra ? { ...flat, ...extra } : flat;
  if (merged.fontFamily) return merged as S;
  const { fontWeight, ...rest } = merged;
  return { ...rest, fontFamily: fontFamilyFor(fontWeight) } as S;
}

export function Text({ style, ...props }: ComponentProps<typeof RNText>) {
  return <RNText {...props} style={withFamily(style)} />;
}

export function TextInput({ style, ...props }: ComponentProps<typeof RNTextInput>) {
  return <RNTextInput {...props} style={withFamily(style, webNoOutline)} />;
}
