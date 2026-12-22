// Measures Netlify's bottom-right "Powered by Netlify" badge iframe and sets
// --badge-h on <html>. CSS adds that gap to the bottom UI only on screens where
// it can meet the badge (phones, tablets and short landscape screens).
export const BADGE_ID = 'nl-badge-frame';

export interface BadgeBox {
  top: number;
  bottom: number;
  left: number;
  right: number;
  width: number;
  height: number;
}

/** Height to keep clear at the bottom of the viewport. 0 means no badge. */
export function badgeLiftFromRect(rect: BadgeBox | null, viewportHeight: number): number {
  if (!rect || viewportHeight <= 0) return 0;
  if (rect.width <= 0 || rect.height <= 0) return 0;
  if (rect.bottom <= 0 || rect.top >= viewportHeight) return 0;
  const visibleTop = Math.max(0, rect.top);
  return Math.min(200, Math.ceil(viewportHeight - visibleTop));
}

/** Watch for the Netlify badge and keep --badge-h equal to its real height. */
export function initBadgeLift(): () => void {
  if (typeof document === 'undefined' || typeof window === 'undefined') return () => {};
  const root = document.documentElement;
  let frame: HTMLElement | null = null;
  let observer: ResizeObserver | null = null;
  let raf = 0;

  const update = (): void => {
    raf = 0;
    const el = document.getElementById(BADGE_ID);
    if (el !== frame) {
      observer?.disconnect();
      frame = el;
      if (frame && typeof ResizeObserver !== 'undefined') {
        observer = new ResizeObserver(schedule);
        observer.observe(frame);
      }
    }
    const lift = badgeLiftFromRect(frame ? frame.getBoundingClientRect() : null, window.innerHeight);
    // Keep the CSS fallback (66px) while the badge exists but has no size yet.
    if (lift > 0) root.style.setProperty('--badge-h', `${lift}px`);
    else root.style.removeProperty('--badge-h');
  };

  const schedule = (): void => {
    if (raf) return;
    raf = window.requestAnimationFrame(update);
  };

  const mutations = new MutationObserver((list) => {
    if (document.getElementById(BADGE_ID) !== frame) {
      if (raf) { window.cancelAnimationFrame(raf); raf = 0; }
      update();
      return;
    }
    if (list.some((m) => m.target === frame)) schedule();
  });
  mutations.observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ['style', 'class'] });

  window.addEventListener('resize', schedule);
  window.addEventListener('orientationchange', schedule);
  window.visualViewport?.addEventListener('resize', schedule);
  schedule();

  return () => {
    if (raf) window.cancelAnimationFrame(raf);
    mutations.disconnect();
    observer?.disconnect();
    window.removeEventListener('resize', schedule);
    window.removeEventListener('orientationchange', schedule);
    window.visualViewport?.removeEventListener('resize', schedule);
    root.style.removeProperty('--badge-h');
  };
}
