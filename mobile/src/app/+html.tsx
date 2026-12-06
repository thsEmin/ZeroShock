import { ScrollViewStyleReset, useServerDocumentContext } from 'expo-router/html';
import type { PropsWithChildren } from 'react';

const PREPAINT_THEME_SCRIPT = `(function(){try{var raw=localStorage.getItem('zeroshock-app-state');var mode=(raw&&JSON.parse(raw).state&&JSON.parse(raw).state.themeMode)||'light';var dark=mode==='dark'||(mode!=='light'&&window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches);var bg=dark?'#000000':'#F6F7FC';document.documentElement.style.setProperty('--zs-bg',bg);document.documentElement.style.backgroundColor=bg;document.documentElement.style.colorScheme=dark?'dark':'light';document.documentElement.setAttribute('data-zs-theme',dark?'dark':'light');}catch(e){}})();`;

// The loading logo (components/LoadingLogo.web.tsx) moves with CSS, so it moves before the app's code runs.
// Its pieces swap with the theme set by the script above, and it holds still for people who turn motion off.
const LOADER_CSS = `
@keyframes zs-bob{0%,100%{transform:translateY(0)}50%{transform:translateY(var(--zs-lift,-10px))}}
@keyframes zs-shadow{0%,100%{transform:scaleX(1);opacity:.2}50%{transform:scaleX(.7);opacity:.08}}
.zs-loader{display:flex;flex-direction:column;align-items:center;gap:6px}
.zs-loader-pin{animation:zs-bob 1.4s ease-in-out infinite}
.zs-loader-pin img{display:block;object-fit:contain;user-select:none}
.zs-loader-shadow{border-radius:999px;background:#17161B;animation:zs-shadow 1.4s ease-in-out infinite}
html[data-zs-theme="dark"] .zs-loader-shadow{background:#FFFFFF}
html[data-zs-theme="dark"] .zs-loader-light,html:not([data-zs-theme="dark"]) .zs-loader-dark{display:none!important}
@media (prefers-reduced-motion: reduce){.zs-loader-pin,.zs-loader-shadow{animation:none}}
`;

/** Static HTML shell: applies stored light/dark background before JS hydrates while preserving Expo Router server nodes. */
export default function RootHtml({ children }: PropsWithChildren) {
  const { bodyAttributes, bodyNodes, htmlAttributes, headNodes } = useServerDocumentContext();
  return (
    <html lang="az" {...htmlAttributes}>
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no" />
        <ScrollViewStyleReset />
        <style>{`html,body,#root{background-color:var(--zs-bg,#F6F7FC)}`}</style>
        <style>{LOADER_CSS}</style>
        <script dangerouslySetInnerHTML={{ __html: PREPAINT_THEME_SCRIPT }} />
        {headNodes}
      </head>
      <body {...bodyAttributes}>
        {children}
        {bodyNodes}
      </body>
    </html>
  );
}
