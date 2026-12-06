// Web-only exports for the brochure viewer: a Canvas 2D renderer that draws the tri-fold into a
// print-size PNG, a download helper, print, and share with a clipboard fallback.
// Nothing here throws to the caller: each action resolves to an outcome the UI turns into a toast.
import { Platform, Share } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import type { BrochureData } from './brochure';
import { assetUri } from './assetUri';
import { bt } from '../i18n/brochure';

// A4 landscape at 10 px/mm: three 990 px panels. Layout is written in "design px" (a 360 px panel).
export const PNG_WIDTH = 2970;
export const PNG_HEIGHT = 2100;
const PANEL = 360;
const S = PNG_WIDTH / 3 / PANEL; // 2.75
const PH = PNG_HEIGHT / S; // panel height in design px (~763)
const PAD = 26;

const C = {
  paper: '#F7F2E8', paperAlt: '#EFE6D5', ink: '#1E1B16', inkSoft: '#5E564A', rule: '#D8CBB4',
  terracotta: '#B4472C', teal: '#1F4F59', tealSoft: '#DCE6E3', gold: '#B38A35',
};
const SERIF = 'Georgia, "Times New Roman", Times, serif';
const sans = (w: 400 | 500 | 600 | 700 | 800) =>
  `${{ 400: 'Montserrat_400Regular', 500: 'Montserrat_500Medium', 600: 'Montserrat_600SemiBold', 700: 'Montserrat_700Bold', 800: 'Montserrat_800ExtraBold' }[w]}, "Helvetica Neue", Arial, sans-serif`;

type Ctx = CanvasRenderingContext2D;

const isWeb = Platform.OS === 'web' && typeof document !== 'undefined';

/** Loads an image the canvas may read back; null when it fails, times out or would taint the canvas. */
function loadImage(src: string, timeoutMs = 6000): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new window.Image();
    let done = false;
    const finish = (v: HTMLImageElement | null) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      resolve(v);
    };
    const timer = setTimeout(() => finish(null), timeoutMs);
    img.crossOrigin = 'anonymous';
    img.decoding = 'async';
    img.onload = () => {
      try {
        const probe = document.createElement('canvas');
        probe.width = 1;
        probe.height = 1;
        const pctx = probe.getContext('2d');
        pctx?.drawImage(img, 0, 0, 1, 1);
        pctx?.getImageData(0, 0, 1, 1); // throws SecurityError if the image would taint the canvas
        finish(img);
      } catch {
        finish(null);
      }
    };
    img.onerror = () => finish(null);
    img.src = src;
  });
}

function heroSrc(d: BrochureData): string | null {
  const photo = d.hero?.photo;
  if (!photo) return null;
  if (typeof photo === 'object' && photo && 'uri' in photo && typeof photo.uri === 'string') return photo.uri;
  return assetUri(photo);
}

async function ensureFonts() {
  const fonts = (document as Document & { fonts?: FontFaceSet }).fonts;
  if (!fonts) return;
  try {
    await Promise.race([
      Promise.all([fonts.ready, ...[sans(700), sans(800), sans(400), sans(600)].map((f) => fonts.load(`16px ${f}`).catch(() => []))]),
      new Promise((r) => setTimeout(r, 2500)),
    ]);
  } catch {
    // Fall back to whatever is loaded.
  }
}

// ---- text helpers (design px; the context is pre-scaled)
function setFont(ctx: Ctx, size: number, family: string, style = '') {
  ctx.font = `${style} ${size}px ${family}`.trim();
}

/** Word-wraps `text`; returns the y below the last line. The last allowed line ends with "…" if cut. */
function wrap(ctx: Ctx, text: string, x: number, y: number, maxW: number, lineH: number, maxLines = 99): number {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = '';
  let i = 0;
  for (; i < words.length; i++) {
    const next = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(next).width <= maxW || !line) {
      line = next;
    } else {
      lines.push(line);
      line = words[i];
      if (lines.length === maxLines) break;
    }
  }
  if (lines.length < maxLines && line) lines.push(line);
  const cut = i < words.length || lines.length > maxLines;
  const shown = lines.slice(0, maxLines);
  if (cut && shown.length) {
    let last = shown[shown.length - 1];
    while (last.length > 1 && ctx.measureText(`${last}…`).width > maxW) last = last.slice(0, -1);
    shown[shown.length - 1] = `${last.replace(/[\s,.;:]+$/, '')}…`;
  }
  shown.forEach((l, k) => ctx.fillText(l, x, y + k * lineH));
  return y + shown.length * lineH;
}

function fit(ctx: Ctx, text: string, maxW: number): string {
  if (ctx.measureText(text).width <= maxW) return text;
  let s = text;
  while (s.length > 1 && ctx.measureText(`${s}…`).width > maxW) s = s.slice(0, -1);
  return `${s}…`;
}

function kicker(ctx: Ctx, text: string, x: number, y: number, color: string, maxW: number) {
  ctx.fillStyle = color;
  setFont(ctx, 9.5, sans(700));
  ctx.letterSpacing = '1.5px';
  ctx.fillText(fit(ctx, text.toLocaleUpperCase(), maxW), x, y);
  ctx.letterSpacing = '0px';
}

function roundRect(ctx: Ctx, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawCover(ctx: Ctx, d: BrochureData, hero: HTMLImageElement | null) {
  const x = PAD;
  const w = PANEL - PAD * 2;
  let y = PAD + 10;
  ctx.fillStyle = C.ink;
  setFont(ctx, 12.5, sans(800));
  ctx.fillText('ZeroShock', x, y);
  ctx.textAlign = 'right';
  ctx.fillStyle = C.inkSoft;
  setFont(ctx, 8.5, sans(600));
  ctx.fillText(fit(ctx, bt(d.lang, 'edition').toLocaleUpperCase(), w * 0.55), x + w, y);
  ctx.textAlign = 'left';

  // Hero (cover-cropped) or typographic fallback
  y += 14;
  const hh = Math.round(w / (4 / 3.3));
  ctx.save();
  roundRect(ctx, x, y, w, hh, 3);
  ctx.clip();
  ctx.fillStyle = C.teal;
  ctx.fillRect(x, y, w, hh);
  if (hero) {
    const scale = Math.max(w / hero.naturalWidth, hh / hero.naturalHeight);
    const sw = w / scale;
    const sh = hh / scale;
    ctx.drawImage(hero, (hero.naturalWidth - sw) / 2, (hero.naturalHeight - sh) / 2, sw, sh, x, y, w, hh);
  } else {
    ctx.textAlign = 'center';
    ctx.fillStyle = C.paper;
    setFont(ctx, 72, SERIF);
    ctx.fillText(d.dest.code, x + w / 2, y + hh / 2 + 18);
    ctx.fillStyle = C.tealSoft;
    setFont(ctx, 11, sans(700));
    ctx.fillText(d.city.toLocaleUpperCase(), x + w / 2, y + hh / 2 + 44);
    ctx.textAlign = 'left';
  }
  ctx.restore();
  // Route badge
  setFont(ctx, 11, sans(800));
  const badge = `${d.home.code}  →  ${d.dest.code}`;
  const bw = ctx.measureText(badge).width + 22;
  ctx.fillStyle = C.paper;
  roundRect(ctx, x + 10, y + hh - 34, bw, 24, 12);
  ctx.fill();
  ctx.fillStyle = C.ink;
  ctx.fillText(badge, x + 21, y + hh - 18);
  y += hh + 28;

  kicker(ctx, d.route, x, y, C.terracotta, w);
  y += 40;
  ctx.fillStyle = C.ink;
  let size = 40;
  setFont(ctx, size, SERIF);
  while (size > 24 && ctx.measureText(d.title).width > w) {
    size -= 2;
    setFont(ctx, size, SERIF);
  }
  ctx.fillText(d.title, x, y);
  y += 24;
  ctx.fillStyle = C.inkSoft;
  setFont(ctx, 15, SERIF, 'italic');
  y = wrap(ctx, d.tagline, x, y, w, 20, 2);

  if (d.distance != null) {
    y += 14;
    ctx.fillStyle = C.inkSoft;
    kicker(ctx, bt(d.lang, 'cultureGap'), x, y, C.inkSoft, w * 0.5);
    ctx.textAlign = 'right';
    ctx.fillStyle = C.ink;
    setFont(ctx, 11, sans(700));
    ctx.fillText(`${d.distance}/100 · ${d.distanceLabel}`, x + w, y);
    ctx.textAlign = 'left';
    y += 9;
    ctx.fillStyle = C.paperAlt;
    roundRect(ctx, x, y, w, 4, 2);
    ctx.fill();
    ctx.fillStyle = C.terracotta;
    roundRect(ctx, x, y, Math.max(8, (w * d.distance) / 100), 4, 2);
    ctx.fill();
    y += 8;
  }

  // Facts 2×2
  y += 12;
  ctx.fillStyle = C.rule;
  ctx.fillRect(x, y, w, 0.6);
  const colW = w / 2;
  d.facts.forEach((f, i) => {
    const fx = x + (i % 2) * colW;
    const fy = y + 20 + Math.floor(i / 2) * 50;
    kicker(ctx, f.label, fx, fy, C.inkSoft, colW - 8);
    ctx.fillStyle = C.ink;
    setFont(ctx, 13.5, sans(700));
    ctx.fillText(fit(ctx, f.value, colW - 8), fx, fy + 17);
    if (f.note) {
      ctx.fillStyle = C.inkSoft;
      setFont(ctx, 10, sans(400));
      ctx.fillText(fit(ctx, f.note, colW - 8), fx, fy + 31);
    }
  });

  ctx.fillStyle = C.inkSoft;
  setFont(ctx, 9.5, sans(500));
  ctx.fillText(`${bt(d.lang, 'madeWith')} · zeroshock`, x, PH - PAD);
}

function heading(ctx: Ctx, n: string, kick: string, color: string, title: string, x: number, w: number): number {
  let y = PAD + 10;
  kicker(ctx, `${n}  ·  ${kick}`, x, y, color, w);
  y += 34;
  ctx.fillStyle = C.ink;
  setFont(ctx, 26, SERIF);
  y = wrap(ctx, title, x, y, w, 29, 2);
  y += 2;
  ctx.fillRect(x, y, 36, 2);
  return y + 26;
}

function drawCulture(ctx: Ctx, d: BrochureData) {
  const x = PAD;
  const w = PANEL - PAD * 2;
  const t = (k: Parameters<typeof bt>[1]) => bt(d.lang, k);
  let y = heading(ctx, '02', t('cultureKicker'), C.terracotta, t('cultureHeading'), x, w);
  if (!d.hasCulture) {
    ctx.fillStyle = C.paperAlt;
    ctx.fillRect(x, y - 14, w, 90);
    ctx.fillStyle = C.ink;
    setFont(ctx, 13, sans(400));
    wrap(ctx, t('noCulture'), x + 14, y + 8, w - 28, 19, 4);
    return;
  }
  d.shocks.forEach((s, i) => {
    ctx.fillStyle = C.terracotta;
    setFont(ctx, 22, SERIF);
    ctx.fillText(String(i + 1).padStart(2, '0'), x, y + 6);
    ctx.fillStyle = C.ink;
    setFont(ctx, 13, sans(700));
    let yy = wrap(ctx, s.title, x + 38, y, w - 38, 17, 2);
    if (s.detail) {
      ctx.fillStyle = C.inkSoft;
      setFont(ctx, 11.5, sans(400));
      yy = wrap(ctx, s.detail, x + 38, yy + 2, w - 38, 16, 3);
    }
    y = yy + 12;
  });
  const list = (label: string, items: { title: string }[], color: string, glyph: string) => {
    if (!items.length) return;
    y += 8;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x + 8, y - 4, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    setFont(ctx, 10, sans(800));
    ctx.textAlign = 'center';
    ctx.fillText(glyph, x + 8, y);
    ctx.textAlign = 'left';
    kicker(ctx, label, x + 22, y, color, w - 22);
    y += 18;
    ctx.fillStyle = C.ink;
    setFont(ctx, 12, sans(400));
    for (const it of items) y = wrap(ctx, it.title, x + 22, y, w - 22, 16, 2) + 4;
  };
  list(t('doLabel'), d.dos, C.teal, '✓');
  list(t('dontLabel'), d.donts, C.terracotta, '×');

  if (d.phrases.length && y < PH - 120) {
    y += 10;
    const boxH = 30 + d.phrases.length * 40;
    ctx.fillStyle = C.tealSoft;
    ctx.fillRect(x, y, w, boxH);
    kicker(ctx, t('sayIt'), x + 12, y + 20, C.teal, w - 24);
    d.phrases.forEach((p, i) => {
      const py = y + 42 + i * 40;
      ctx.fillStyle = C.teal;
      setFont(ctx, 16, SERIF);
      ctx.fillText(fit(ctx, p.local, w - 24), x + 12, py);
      ctx.fillStyle = C.inkSoft;
      setFont(ctx, 11, sans(400));
      ctx.fillText(fit(ctx, `${p.pronunciation} — ${p.meaning}`, w - 24), x + 12, py + 16);
    });
  }
  if (d.familiar) {
    ctx.fillStyle = C.inkSoft;
    setFont(ctx, 9.5, sans(500));
    ctx.fillText(fit(ctx, `${t('familiarLabel')}: ${d.familiar}`, w), x, PH - PAD);
  }
}

function drawFood(ctx: Ctx, d: BrochureData) {
  const x = PAD;
  const w = PANEL - PAD * 2;
  const t = (k: Parameters<typeof bt>[1]) => bt(d.lang, k);
  let y = heading(ctx, '03', t('foodKicker'), C.teal, t('foodHeading'), x, w);
  const section = (label: string, spots: BrochureData['localSpots']) => {
    if (!spots.length) return;
    kicker(ctx, label, x, y, C.inkSoft, w);
    y += 22;
    for (const s of spots) {
      ctx.textAlign = 'right';
      ctx.fillStyle = C.teal;
      setFont(ctx, 10.5, sans(700));
      const price = s.price ?? '';
      const pw = price ? ctx.measureText(price).width + 8 : 0;
      if (price) ctx.fillText(price, x + w, y);
      ctx.textAlign = 'left';
      ctx.fillStyle = C.ink;
      setFont(ctx, 16, SERIF);
      ctx.fillText(fit(ctx, s.name, w - pw), x, y);
      ctx.fillStyle = C.inkSoft;
      setFont(ctx, 11.5, sans(400));
      ctx.fillText(fit(ctx, [s.kind, s.area].filter(Boolean).join(' · '), w), x, y + 17);
      y += 17;
      if (s.diets.length) {
        setFont(ctx, 9, sans(700));
        let dx = x;
        for (const dl of s.diets) {
          const tw = ctx.measureText(dl).width + 12;
          ctx.strokeStyle = C.gold;
          ctx.lineWidth = 0.8;
          roundRect(ctx, dx, y + 6, tw, 14, 7);
          ctx.stroke();
          ctx.fillStyle = C.gold;
          ctx.fillText(dl, dx + 6, y + 16);
          dx += tw + 4;
        }
        y += 18;
      }
      y += 11;
      ctx.fillStyle = C.rule;
      ctx.fillRect(x, y, w, 0.6);
      y += 22;
    }
  };
  section(t('localPicks'), d.localSpots);
  if (d.familiarSpots.length) {
    y += 4;
    section(t('familiarPicks'), d.familiarSpots);
  }
  const tips = [d.tipping && `${t('tipping')}. ${d.tipping}`, d.greeting && `${t('greeting')}. ${d.greeting}`].filter(Boolean) as string[];
  if (tips.length && y < PH - 110) {
    const top = y - 6;
    ctx.fillStyle = C.inkSoft;
    setFont(ctx, 11.5, sans(400));
    for (const tip of tips) {
      if (y > PH - 70) break;
      y = wrap(ctx, tip, x + 12, y + 8, w - 12, 16, 3) + 4;
    }
    ctx.fillStyle = C.gold;
    ctx.fillRect(x, top, 2, y - top - 4);
  }
  ctx.fillStyle = C.inkSoft;
  setFont(ctx, 9.5, sans(500));
  ctx.fillText(fit(ctx, `${t('pricesNote')} · ${d.route}`, w), x, PH - PAD);
}

/** Draws the brochure. Never rejects because of an image: a tainted or missing hero gets the typographic cover. */
export async function renderBrochurePng(d: BrochureData): Promise<Blob | null> {
  if (!isWeb) return null;
  try {
    await ensureFonts();
    const src = heroSrc(d);
    const hero = src ? await loadImage(src) : null;
    const draw = (withHero: boolean) => {
      const canvas = document.createElement('canvas');
      canvas.width = PNG_WIDTH;
      canvas.height = PNG_HEIGHT;
      const ctx = canvas.getContext('2d');
      if (!ctx) return null;
      ctx.fillStyle = C.paper;
      ctx.fillRect(0, 0, PNG_WIDTH, PNG_HEIGHT);
      [drawCover, drawCulture, drawFood].forEach((fn, i) => {
        ctx.save();
        ctx.translate((PNG_WIDTH / 3) * i, 0);
        ctx.scale(S, S);
        if (i % 2 === 1) {
          ctx.fillStyle = 'rgba(60,40,10,0.025)';
          ctx.fillRect(0, 0, PANEL, PH);
        }
        if (fn === drawCover) drawCover(ctx, d, withHero ? hero : null);
        else (fn as (c: Ctx, d: BrochureData) => void)(ctx, d);
        if (i < 2) {
          ctx.fillStyle = C.rule;
          ctx.fillRect(PANEL - 0.5, 0, 0.5, PH);
        }
        ctx.restore();
      });
      return canvas;
    };
    const toBlob = (canvas: HTMLCanvasElement) =>
      new Promise<Blob | null>((resolve) => {
        try {
          canvas.toBlob((b) => resolve(b), 'image/png');
        } catch {
          resolve(null); // SecurityError on a tainted canvas
        }
      });
    let canvas = draw(true);
    let blob = canvas ? await toBlob(canvas) : null;
    if (!blob && hero) {
      canvas = draw(false);
      blob = canvas ? await toBlob(canvas) : null;
    }
    return blob;
  } catch {
    return null;
  }
}

export type ExportOutcome = 'downloaded' | 'shared' | 'copied' | 'cancelled' | 'failed';

export async function downloadBrochurePng(d: BrochureData): Promise<ExportOutcome> {
  const blob = await renderBrochurePng(d);
  if (!blob) return 'failed';
  try {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = d.fileName;
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    return 'downloaded';
  } catch {
    return 'failed';
  }
}

const PRINT_CSS_ID = 'zs-brochure-print-css';
export const PRINT_SHEET_ID = 'zs-brochure-print';

/** Print rules: only the brochure sheet, A4 landscape, no margins. Installed once while the viewer is open. */
export function installPrintStyles(): () => void {
  if (!isWeb || document.getElementById(PRINT_CSS_ID)) return () => {};
  const style = document.createElement('style');
  style.id = PRINT_CSS_ID;
  style.textContent = `
@media screen { #${PRINT_SHEET_ID} { visibility: hidden !important; } }
@media print {
  @page { size: A4 landscape; margin: 0; }
  html, body { background: #F7F2E8 !important; height: auto !important; overflow: visible !important; }
  body * { visibility: hidden !important; }
  #${PRINT_SHEET_ID}, #${PRINT_SHEET_ID} * { visibility: visible !important; }
  #${PRINT_SHEET_ID} { display: flex !important; opacity: 1 !important; position: fixed !important; left: 0 !important; top: 0 !important;
    width: 297mm !important; height: 210mm !important; z-index: 2147483647 !important;
    -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
}`;
  document.head.appendChild(style);
  return () => style.remove();
}

/** Opens the browser print dialog (Save as PDF lives there). False when printing is unavailable. */
export function printBrochure(): boolean {
  if (!isWeb || typeof window.print !== 'function') return false;
  try {
    window.print();
    return true;
  } catch {
    return false;
  }
}

async function copy(text: string): Promise<ExportOutcome> {
  try {
    const ok = await Clipboard.setStringAsync(text);
    return ok === false ? 'failed' : 'copied';
  } catch {
    return 'failed';
  }
}

/**
 * Web: the Web Share API (with the PNG when the browser can share files), else the clipboard.
 * Native: the system share sheet. `png` should be rendered ahead of the tap so sharing keeps
 * the user gesture.
 */
export async function shareBrochure(d: BrochureData, text: string, url: string | undefined, png: Blob | null): Promise<ExportOutcome> {
  const title = `ZeroShock · ${bt(d.lang, 'docTitle')} · ${d.route}`;
  if (Platform.OS !== 'web') {
    try {
      const res = await Share.share({ title, message: text });
      return res.action === Share.dismissedAction ? 'cancelled' : 'shared';
    } catch {
      return copy(text);
    }
  }
  const nav = typeof navigator !== 'undefined' ? navigator : undefined;
  if (nav && typeof nav.share === 'function') {
    try {
      const file = png && typeof File !== 'undefined' ? new File([png], d.fileName, { type: 'image/png' }) : null;
      if (file && nav.canShare?.({ files: [file] })) await nav.share({ files: [file], title, text });
      else await nav.share({ title, text, url });
      return 'shared';
    } catch (e) {
      if (e instanceof Error && e.name === 'AbortError') return 'cancelled';
      // NotAllowedError / TypeError (e.g. lost user gesture): fall through to the clipboard.
    }
  }
  return copy(text);
}
