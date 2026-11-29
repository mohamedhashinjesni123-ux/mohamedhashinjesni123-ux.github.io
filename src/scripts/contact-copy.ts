export function initContactCopy(email: string): void {
  const copyBtn = document.getElementById('copy-email-btn');
  const statusEl = document.getElementById('copy-email-status');
  if (!copyBtn) return;

  let timerId: number | null = null;

  copyBtn.addEventListener('click', async () => {
    let copied = false;

    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(email);
        copied = true;
      } catch {
        copied = false;
      }
    }

    if (!copied) {
      const textarea = document.createElement('textarea');
      textarea.value = email;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      try {
        copied = document.execCommand('copy');
      } catch {
        copied = false;
      }
      document.body.removeChild(textarea);
    }

    const label = copyBtn.querySelector('span');
    if (copied) {
      copyBtn.classList.add('is-copied');
      if (label) label.textContent = 'Email copied!';
      if (statusEl) statusEl.textContent = `Copied ${email} to clipboard.`;
    } else {
      if (statusEl) {
        statusEl.textContent = `Clipboard unavailable — select and copy ${email} above.`;
      }
    }

    if (timerId !== null) window.clearTimeout(timerId);
    timerId = window.setTimeout(() => {
      copyBtn.classList.remove('is-copied');
      if (label) label.textContent = 'Copy email';
    }, 2400);
  });
}
