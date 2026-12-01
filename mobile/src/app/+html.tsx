import { ScrollViewStyleReset } from 'expo-router/html';
import type { PropsWithChildren } from 'react';

const PREPAINT_THEME_SCRIPT = `(function(){try{var raw=localStorage.getItem('zeroshock-app-state');var mode=raw?JSON.parse(raw).state&&JSON.parse(raw).state.themeMode:'system';var dark=mode==='dark'||(mode!=='light'&&window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches);var bg=dark?'#000000':'#F6F7FC';document.documentElement.style.backgroundColor=bg;document.documentElement.style.colorScheme=dark?'dark':'light';}catch(e){}})();`;

/** Static HTML shell: applies stored light/dark background before JS hydrates so cold loads never flash white. */
export default function RootHtml({ children }: PropsWithChildren) {
  return (
    <html lang="az">
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no" />
        <ScrollViewStyleReset />
        <style>{`html,body,#root{background-color:#F6F7FC}@media (prefers-color-scheme:dark){html,body,#root{background-color:#000000}}`}</style>
        <script dangerouslySetInnerHTML={{ __html: PREPAINT_THEME_SCRIPT }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
