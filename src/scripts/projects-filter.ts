export function initProjectsFilter(): void {
  const buttons = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-filter-cat]'));
  const cards = Array.from(document.querySelectorAll<HTMLElement>('[data-project-categories]'));
  const emptyState = document.getElementById('projects-empty-state');
  const resetBtn = document.getElementById('projects-filter-reset');
  const countEl = document.getElementById('projects-filter-count');

  if (!buttons.length || !cards.length) return;

  const applyFilter = (category: string) => {
    let visibleCount = 0;

    buttons.forEach((btn) => {
      const active = btn.getAttribute('data-filter-cat') === category;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });

    cards.forEach((card) => {
      const cats = (card.getAttribute('data-project-categories') || '').split(',').filter(Boolean);
      const show = category === 'all' || cats.includes(category);
      if (show) {
        card.removeAttribute('hidden');
        visibleCount++;
      } else {
        card.setAttribute('hidden', '');
      }
    });

    if (countEl) {
      countEl.textContent = `Showing ${visibleCount} of ${cards.length} projects`;
    }

    if (emptyState) {
      if (visibleCount === 0) emptyState.removeAttribute('hidden');
      else emptyState.setAttribute('hidden', '');
    }
  };

  buttons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const cat = btn.getAttribute('data-filter-cat') || 'all';
      applyFilter(cat);
    });
  });

  resetBtn?.addEventListener('click', () => {
    applyFilter('all');
    buttons[0]?.focus();
  });

  const initialCat = new URLSearchParams(window.location.search).get('category');
  if (initialCat && buttons.some((b) => b.getAttribute('data-filter-cat') === initialCat)) {
    applyFilter(initialCat);
  }
}
