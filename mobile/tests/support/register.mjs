// Lets `node --test` import the app's TypeScript data modules without Metro:
// extensionless/`.ts` resolution, bundled images stubbed to an asset id, JSON as a module,
// and tiny stand-ins for the React Native modules the rates store touches.
import { registerHooks } from 'node:module';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ASSET = /\.(png|jpe?g|webp|gif|svg|ttf|otf)$/i;
const STUBS = {
  'react-native': 'export const Platform = { OS: "web", select: (o) => o.web ?? o.default }; export const Image = { resolveAssetSource: () => null }; export default {};',
  '@react-native-async-storage/async-storage':
    'const m = new Map(); export default { getItem: async (k) => m.get(k) ?? null, setItem: async (k, v) => { m.set(k, v); }, removeItem: async (k) => { m.delete(k); } };',
};

registerHooks({
  resolve(specifier, context, next) {
    if (STUBS[specifier]) return { url: `stub:${specifier}`, shortCircuit: true };
    if (ASSET.test(specifier)) return { url: `asset:${specifier}`, shortCircuit: true };
    if ((specifier.startsWith('.') || specifier.startsWith('/')) && context.parentURL?.startsWith('file:')) {
      const base = fileURLToPath(new URL(specifier, context.parentURL));
      for (const ext of ['', '.ts', '.tsx', '/index.ts']) {
        if (existsSync(base + ext) && (ext || /\.\w+$/.test(base))) return { url: pathToFileURL(base + ext).href, shortCircuit: true };
      }
    }
    return next(specifier, context);
  },
  load(url, context, next) {
    if (url.startsWith('stub:')) return { format: 'module', source: STUBS[url.slice(5)], shortCircuit: true };
    if (url.startsWith('asset:')) return { format: 'module', source: `export default ${JSON.stringify(url.slice(6))};`, shortCircuit: true };
    if (url.endsWith('.json')) {
      return { format: 'module', source: `export default ${readFileSync(fileURLToPath(url), 'utf8')};`, shortCircuit: true };
    }
    return next(url, context);
  },
});

// Data files load bundled images with CommonJS `require(...)` inside ES modules.
globalThis.require ??= (id) => `asset:${id}`;
