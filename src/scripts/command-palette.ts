export interface SearchIndexItem {
  title: string;
  subtitle: string;
  kind: 'Page' | 'Project' | 'Lab' | 'Skill';
  href: string;
  keywords: string;
}

export function initCommandPalette(items: SearchIndexItem[]): void {
  const openBtn = document.getElementById('command-palette-trigger');
  const backdrop = document.getElementById('command-palette');
  const dialog = document.getElementById('command-palette-dialog');
  const input = document.getElementById('command-palette-input') as HTMLInputElement | null;
  const resultsList = document.getElementById('command-palette-results');
  const closeBtn = document.getElementById('command-palette-close');
  const statusEl = document.getElementById('command-palette-status');

  if (!backdrop || !dialog || !input || !resultsList) return;

  let isOpen = false;
  let lastFocused: HTMLElement | null = null;
  let activeIdx = 0;
  let filtered: SearchIndexItem[] = items.slice(0, 8);

  const renderResults = () => {
    resultsList.innerHTML = '';
    if (!filtered.length) {
      const empty = document.createElement('li');
      empty.className = 'palette-empty';
      empty.textContent = 'No matching pages, projects, or experiments.';
      resultsList.appendChild(empty);
      if (statusEl) statusEl.textContent = '0 results found.';
      return;
    }

    if (activeIdx >= filtered.length) activeIdx = 0;
    if (activeIdx < 0) activeIdx = filtered.length - 1;

    filtered.forEach((item, idx) => {
      const li = document.createElement('li');
      li.setAttribute('role', 'option');
      li.setAttribute('aria-selected', String(idx === activeIdx));

      const link = document.createElement('a');
      link.href = item.href;
      link.className = `palette-item${idx === activeIdx ? ' is-highlighted' : ''}`;

      const left = document.createElement('span');
      left.className = 'palette-item-main';

      const title = document.createElement('strong');
      title.textContent = item.title;
      const sub = document.createElement('span');
      sub.className = 'palette-item-sub';
      sub.textContent = item.subtitle;

      left.append(title, sub);

      const badge = document.createElement('span');
      badge.className = 'palette-item-kind';
      badge.textContent = item.kind;

      link.append(left, badge);
      link.addEventListener('mouseenter', () => {
        activeIdx = idx;
        syncHighlight();
      });

      li.appendChild(link);
      resultsList.appendChild(li);
    });

    if (statusEl) {
      statusEl.textContent = `${filtered.length} result${filtered.length === 1 ? '' : 's'} available.`;
    }
  };

  const syncHighlight = () => {
    const rows = resultsList.querySelectorAll('li[role="option"]');
    rows.forEach((row, idx) => {
      const active = idx === activeIdx;
      row.setAttribute('aria-selected', String(active));
      const a = row.querySelector('a');
      a?.classList.toggle('is-highlighted', active);
    });
  };

  const filterItems = (query: string) => {
    const q = query.trim().toLowerCase();
    if (!q) {
      filtered = items.slice(0, 8);
    } else {
      filtered = items
        .filter((item) => {
          const haystack = `${item.title} ${item.subtitle} ${item.kind} ${item.keywords}`.toLowerCase();
          return haystack.includes(q);
        })
        .slice(0, 10);
    }
    activeIdx = 0;
    renderResults();
  };

  const openPalette = () => {
    if (isOpen) return;
    lastFocused = document.activeElement instanceof HTMLElement ? document.activeElement : openBtn;
    isOpen = true;
    backdrop.removeAttribute('hidden');
    backdrop.setAttribute('aria-hidden', 'false');
    openBtn?.setAttribute('aria-expanded', 'true');
    input.value = '';
    filterItems('');
    window.requestAnimationFrame(() => input.focus());
  };

  const closePalette = () => {
    if (!isOpen) return;
    isOpen = false;
    backdrop.setAttribute('hidden', '');
    backdrop.setAttribute('aria-hidden', 'true');
    openBtn?.setAttribute('aria-expanded', 'false');
    if (lastFocused && document.contains(lastFocused)) {
      lastFocused.focus();
    }
  };

  openBtn?.addEventListener('click', openPalette);
  closeBtn?.addEventListener('click', closePalette);

  backdrop.addEventListener('click', (event) => {
    if (event.target === backdrop) closePalette();
  });

  input.addEventListener('input', () => filterItems(input.value));

  dialog.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      closePalette();
      return;
    }

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (filtered.length) {
        activeIdx = (activeIdx + 1) % filtered.length;
        syncHighlight();
      }
      return;
    }

    if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (filtered.length) {
        activeIdx = (activeIdx - 1 + filtered.length) % filtered.length;
        syncHighlight();
      }
      return;
    }

    if (event.key === 'Enter') {
      const target = filtered[activeIdx];
      if (target) {
        event.preventDefault();
        window.location.href = target.href;
      }
      return;
    }

    if (event.key === 'Tab') {
      const focusables = Array.from(
        dialog.querySelectorAll<HTMLElement>(
          'input, button, a[href], [tabindex]:not([tabindex="-1"])'
        )
      ).filter((el) => !el.hasAttribute('disabled'));
      if (!focusables.length) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  });

  document.addEventListener('keydown', (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      if (isOpen) closePalette();
      else openPalette();
    }
  });
}
