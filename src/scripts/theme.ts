const STORAGE_KEY = 'portfolio-theme';

export type PortfolioTheme = 'dark' | 'light';

export function getActiveTheme(): PortfolioTheme {
  return document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
}

export function applyTheme(theme: PortfolioTheme): void {
  const isLight = theme === 'light';
  document.documentElement.setAttribute('data-theme', theme);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute('content', isLight ? '#f8f8fa' : '#09090d');
  }
  const toggleBtn = document.getElementById('theme-toggle');
  if (toggleBtn) {
    const nextLabel = isLight ? 'Switch to dark mode' : 'Switch to light mode';
    toggleBtn.setAttribute('aria-pressed', String(isLight));
    toggleBtn.setAttribute('aria-label', nextLabel);
    toggleBtn.setAttribute('data-tooltip', nextLabel);
    toggleBtn.removeAttribute('title');
  }
}

export function initThemeController(): void {
  const toggleBtn = document.getElementById('theme-toggle');
  applyTheme(getActiveTheme());

  if (!toggleBtn) return;

  toggleBtn.addEventListener('click', () => {
    const nextTheme: PortfolioTheme = getActiveTheme() === 'light' ? 'dark' : 'light';
    applyTheme(nextTheme);
    try {
      window.localStorage.setItem(STORAGE_KEY, nextTheme);
    } catch {
      // Ignore storage errors in restricted contexts
    }
    document.dispatchEvent(
      new CustomEvent('portfolio:themechange', { detail: { theme: nextTheme } })
    );
  });
}
