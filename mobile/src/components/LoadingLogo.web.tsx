import { assetUri } from '../lib/assetUri';

const LIGHT = assetUri(require('../../assets/guide-bot.png'));
const DARK = assetUri(require('../../assets/guide-bot-dark.png'));

/**
 * The AI guide's logo bobbing up and down above a soft shadow while a page loads.
 * Plain HTML moved by CSS (the `zs-loader` rules in app/+html.tsx), so the built page shows it moving
 * before the app's code has loaded. Both theme versions are in the page; CSS shows the one that matches.
 */
export function LoadingLogo({ size }: { size: number }) {
  return (
    <div className="zs-loader" aria-hidden="true">
      <div className="zs-loader-pin" style={{ width: size, height: size, ['--zs-lift' as string]: `${-Math.round(size * 0.1)}px` }}>
        {LIGHT && <img className="zs-loader-light" src={LIGHT} width={size} height={size} alt="" draggable={false} />}
        {DARK && <img className="zs-loader-dark" src={DARK} width={size} height={size} alt="" draggable={false} />}
      </div>
      <div className="zs-loader-shadow" style={{ width: Math.round(size * 0.42), height: Math.max(4, Math.round(size * 0.07)) }} />
    </div>
  );
}
