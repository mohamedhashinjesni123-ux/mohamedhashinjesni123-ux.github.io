export function initLabFilter(): void {
  const buttons = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-lab-filter]'));
  const cards = Array.from(document.querySelectorAll<HTMLElement>('[data-lab-category]'));
  const emptyState = document.getElementById('lab-empty-state');
  const resetBtn = document.getElementById('lab-filter-reset');

  if (!buttons.length || !cards.length) return;

  const applyFilter = (cat: string) => {
    let visible = 0;

    buttons.forEach((btn) => {
      const active = btn.getAttribute('data-lab-filter') === cat;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });

    cards.forEach((card) => {
      const cardCat = card.getAttribute('data-lab-category');
      const show = cat === 'all' || cardCat === cat;
      if (show) {
        card.removeAttribute('hidden');
        visible++;
      } else {
        card.setAttribute('hidden', '');
      }
    });

    if (emptyState) {
      if (visible === 0) emptyState.removeAttribute('hidden');
      else emptyState.setAttribute('hidden', '');
    }
  };

  buttons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const cat = btn.getAttribute('data-lab-filter') || 'all';
      applyFilter(cat);
    });
  });

  resetBtn?.addEventListener('click', () => {
    applyFilter('all');
    buttons[0]?.focus();
  });

  const queryFilter = new URLSearchParams(window.location.search).get('filter');
  if (queryFilter && buttons.some((b) => b.getAttribute('data-lab-filter') === queryFilter)) {
    applyFilter(queryFilter);
  }
}
