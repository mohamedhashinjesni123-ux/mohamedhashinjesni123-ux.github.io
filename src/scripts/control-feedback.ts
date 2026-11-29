const clickable = [
  'a[href]', 'button', 'summary', 'select', '[role="button"]', '[role="tab"]',
  'input:is([type="button"], [type="submit"], [type="reset"], [type="checkbox"], [type="radio"], [type="range"])',
].join(', ');

export function initControlFeedback(): void {
  const flashTimers = new WeakMap<HTMLElement, number>();
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let navigationTimer: number | undefined;

  document.addEventListener('click', (event) => {
    const control = event.target instanceof Element ? event.target.closest<HTMLElement>(clickable) : null;
    if (!control || control.matches(':disabled, [aria-disabled="true"], [data-hover-only]')) return;

    window.clearTimeout(flashTimers.get(control));
    control.classList.add('is-press-flashing');
    flashTimers.set(control, window.setTimeout(() => {
      control.classList.remove('is-press-flashing');
      flashTimers.delete(control);
    }, 200));

    if (
      !(control instanceof HTMLAnchorElement) ||
      !control.matches('.nav-item, .mobile-nav-link, .brand-link') ||
      control.origin !== window.location.origin ||
      (control.target && control.target !== '_self') ||
      control.hasAttribute('download') ||
      reducedMotion.matches || event.defaultPrevented || !event.isTrusted ||
      event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey
    ) return;

    // Give the press a frame to paint before the header leaves this page.
    event.preventDefault();
    window.clearTimeout(navigationTimer);
    const href = control.href;
    navigationTimer = window.setTimeout(() => window.location.assign(href), 100);
  }, { capture: true });
}
