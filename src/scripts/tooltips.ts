export function initTooltips(): void {
  const triggers = Array.from(document.querySelectorAll<HTMLElement>('[data-tooltip]'));
  if (!triggers.length) return;

  let tooltipEl = document.getElementById('site-tooltip');
  if (!tooltipEl) {
    tooltipEl = document.createElement('div');
    tooltipEl.id = 'site-tooltip';
    tooltipEl.className = 'site-tooltip';
    tooltipEl.setAttribute('role', 'tooltip');
    tooltipEl.setAttribute('hidden', '');
    document.body.appendChild(tooltipEl);
  }

  let showTimer: number | null = null;
  let hideTimer: number | null = null;
  let activeTrigger: HTMLElement | null = null;

  const clearTimers = () => {
    if (showTimer !== null) {
      window.clearTimeout(showTimer);
      showTimer = null;
    }
    if (hideTimer !== null) {
      window.clearTimeout(hideTimer);
      hideTimer = null;
    }
  };

  const hideNow = () => {
    clearTimers();
    if (activeTrigger) {
      activeTrigger.removeAttribute('aria-describedby');
      activeTrigger = null;
    }
    tooltipEl?.setAttribute('hidden', '');
    tooltipEl?.classList.remove('is-visible');
  };

  const positionTooltip = (target: HTMLElement) => {
    if (!tooltipEl) return;
    const rect = target.getBoundingClientRect();
    tooltipEl.removeAttribute('hidden');
    const tipRect = tooltipEl.getBoundingClientRect();

    let top = rect.bottom + 8;
    if (top + tipRect.height > window.innerHeight - 8) {
      top = Math.max(8, rect.top - tipRect.height - 8);
    }

    let left = rect.left + rect.width / 2 - tipRect.width / 2;
    left = Math.max(8, Math.min(window.innerWidth - tipRect.width - 8, left));

    tooltipEl.style.top = `${Math.round(top)}px`;
    tooltipEl.style.left = `${Math.round(left)}px`;
  };

  const showFor = (target: HTMLElement, immediate: boolean) => {
    const text = target.getAttribute('data-tooltip');
    if (!text || !tooltipEl) return;

    clearTimers();
    const open = () => {
      if (!tooltipEl) return;
      if (activeTrigger && activeTrigger !== target) {
        activeTrigger.removeAttribute('aria-describedby');
      }
      activeTrigger = target;
      tooltipEl.textContent = text;
      positionTooltip(target);
      tooltipEl.classList.add('is-visible');

      const label = target.getAttribute('aria-label') || '';
      if (label.trim().toLowerCase() !== text.trim().toLowerCase()) {
        target.setAttribute('aria-describedby', tooltipEl.id);
      }
    };

    if (immediate) open();
    else showTimer = window.setTimeout(open, 300);
  };

  const scheduleHide = () => {
    if (hideTimer !== null) window.clearTimeout(hideTimer);
    hideTimer = window.setTimeout(hideNow, 120);
  };

  triggers.forEach((trigger) => {
    trigger.addEventListener('pointerenter', (e) => {
      if (e.pointerType === 'touch') return;
      showFor(trigger, false);
    });
    trigger.addEventListener('pointerleave', scheduleHide);
    trigger.addEventListener('focusin', () => showFor(trigger, true));
    trigger.addEventListener('focusout', scheduleHide);
  });

  tooltipEl.addEventListener('pointerenter', () => {
    if (hideTimer !== null) {
      window.clearTimeout(hideTimer);
      hideTimer = null;
    }
  });
  tooltipEl.addEventListener('pointerleave', scheduleHide);

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && activeTrigger) {
      hideNow();
    }
  });

  window.addEventListener('scroll', hideNow, { passive: true });
}
