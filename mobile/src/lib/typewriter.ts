/**
 * Shows streamed text a few characters at a time. The model often sends a whole answer in a
 * burst, so without this it would pop in at once; with it the answer reads as it is written.
 * It catches up faster the further behind it is, so it never lags far behind the stream.
 */
export function typewriter(onShow: (text: string) => void) {
  let target = '';
  let shown = 0;
  let onCaughtUp: (() => void) | null = null;
  const timer = setInterval(() => {
    if (shown >= target.length) { onCaughtUp?.(); onCaughtUp = null; return; }
    shown = Math.min(target.length, shown + Math.max(1, Math.ceil((target.length - shown) / 15)));
    onShow(target.slice(0, shown));
  }, 25);
  return {
    set(text: string) { target = text; shown = Math.min(shown, text.length); },
    /** Resolves once the whole text is on screen. */
    done: () => new Promise<void>((resolve) => { if (shown >= target.length) resolve(); else onCaughtUp = resolve; }),
    stop: () => clearInterval(timer),
  };
}
