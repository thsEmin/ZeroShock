// Drop-in Text / TextInput that render in the app typeface.
// Custom fonts ship one file per weight, so `fontWeight` is mapped to the matching
// family here — screens keep writing `fontWeight: '700'` as before.
import { type ComponentProps } from 'react';
import { StyleSheet, Text as RNText, TextInput as RNTextInput, type TextStyle } from 'react-native';
import { fontFamilyFor } from '../theme';

function withFamily<S>(style: S): S {
  const flat = (StyleSheet.flatten(style as never) ?? {}) as TextStyle;
  if (flat.fontFamily) return style;
  const { fontWeight, ...rest } = flat;
  return { ...rest, fontFamily: fontFamilyFor(fontWeight) } as S;
}

export function Text({ style, ...props }: ComponentProps<typeof RNText>) {
  return <RNText {...props} style={withFamily(style)} />;
}

export function TextInput({ style, ...props }: ComponentProps<typeof RNTextInput>) {
  return <RNTextInput {...props} style={withFamily(style)} />;
}
