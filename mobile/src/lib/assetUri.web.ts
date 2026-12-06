/** Turns a bundled image (`require('…png')`) into a link, so it can go where a photo URL goes. */
export function assetUri(asset: unknown): string | null {
  // On the web, Expo turns an image file into `{ uri, width, height }`.
  if (typeof asset === 'string') return asset;
  if (asset && typeof asset === 'object' && typeof (asset as { uri?: unknown }).uri === 'string') {
    return (asset as { uri: string }).uri;
  }
  return null;
}
