const mediaSelector = '.portrait-frame, .gallery-thumb, .case-lead-media, .screenshot-figure, .timeline-media, .watch-display';

const surfaceSelector = `main :is(
  section:not(.page-shell), .page-header, .hero-identity, .overview-frame,
  .featured-card, .card-cue-box, .destination-panel, .lab-tile,
  .overview-stage-btn, .overview-visual-host, .overview-telemetry-host, .overview-stage-footnote,
  .surface-card, .evidence-card, .stat-tile, .stage-card, .arch-node-btn,
  ${mediaSelector},
  .lab-stage-box, .trace-compare-box, .orbit-topology, .orbit-node, .workbench-code-scroll,
  .fs-comparison > div, .coding-hero, .coding-rating, .coding-stat-card,
  .rating-selection, .milestone-details, .empty-state
)`;

export function initHoverGlow(glow: HTMLElement): void {
  const hoverInput = window.matchMedia('(any-hover: hover) and (any-pointer: fine)');
  let cursor: { x: number; y: number } | null = null;
  let target: Element | null = null;
  let frame = 0;

  const paint = () => {
    frame = 0;
    const surface = cursor && hoverInput.matches
      ? document.elementFromPoint(cursor.x, cursor.y)?.closest(surfaceSelector)
      : null;

    if (!cursor || !surface) {
      glow.classList.remove('is-visible');
      return;
    }

    const rect = surface.getBoundingClientRect();
    if (surface !== target) {
      const style = getComputedStyle(surface);
      glow.style.borderRadius = style.borderRadius;
      glow.classList.toggle('is-media', surface.matches(mediaSelector));
      target = surface;
    }

    const x = cursor.x - rect.left;
    const y = cursor.y - rect.top;
    const depth = Math.max(0, Math.min(x, y, rect.width - x, rect.height - y));

    glow.style.transform = `translate(${rect.left}px, ${rect.top}px)`;
    glow.style.width = `${rect.width}px`;
    glow.style.height = `${rect.height}px`;
    glow.style.setProperty('--glow-x', `${x}px`);
    glow.style.setProperty('--glow-y', `${y}px`);
    glow.style.setProperty('--glow-spread', `${125 + depth}px`);
    glow.classList.add('is-visible');
  };

  const schedule = () => {
    if (!frame) frame = requestAnimationFrame(paint);
  };
  const clear = () => {
    cursor = null;
    schedule();
  };

  document.addEventListener('pointermove', (event) => {
    if (!hoverInput.matches || event.pointerType !== 'mouse') return;
    cursor = { x: event.clientX, y: event.clientY };
    schedule();
  }, { passive: true });

  document.documentElement.addEventListener('pointerleave', clear);
  document.addEventListener('pointercancel', clear);
  document.addEventListener('pointerdown', (event) => {
    if (event.pointerType !== 'mouse') clear();
  }, { passive: true });
  document.addEventListener('click', schedule);
  document.addEventListener('scroll', schedule, { capture: true, passive: true });
  window.addEventListener('resize', () => {
    target = null;
    schedule();
  });
  window.addEventListener('blur', clear);
  hoverInput.addEventListener('change', clear);
}
