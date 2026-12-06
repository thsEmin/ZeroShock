import { Image } from 'react-native';

/** Turns a bundled image (`require('…png')`) into a link, so it can go where a photo URL goes. */
export function assetUri(asset: unknown): string | null {
  return Image.resolveAssetSource(asset as number)?.uri ?? null;
}
