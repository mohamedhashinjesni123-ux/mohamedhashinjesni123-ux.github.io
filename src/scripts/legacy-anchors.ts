export const LEGACY_FRAGMENT_MAP: Readonly<Record<string, string>> = {
  '#projects': '/projects/',
  '#skills': '/skills/',
  '#about': '/journey/',
  '#achievements': '/projects/orbit/',
  '#certifications': '/journey/#credentials',
  '#dsa': '/coding/',
  '#contact': '/contact/',
};

export function resolveLegacyFragment(hash: string): string | null {
  return LEGACY_FRAGMENT_MAP[hash] ?? null;
}

export function initLegacyFragmentRecovery(): void {
  const hash = window.location.hash;
  if (!hash || hash === '#home' || hash === '#main-content' || hash === '#featured-projects') return;

  const destination = resolveLegacyFragment(hash);
  const banner = document.getElementById('legacy-route-banner');
  const link = document.getElementById('legacy-route-link') as HTMLAnchorElement | null;
  if (!destination || !banner || !link) return;

  link.href = destination;
  link.textContent = `Continue to ${destination}`;
  banner.removeAttribute('hidden');
}
