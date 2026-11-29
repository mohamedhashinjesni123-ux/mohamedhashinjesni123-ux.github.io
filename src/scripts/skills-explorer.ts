export interface SkillEvidenceEntry {
  id: string;
  name: string;
  groupId: string;
  groupTitle: string;
  isLearning?: boolean;
  levelNote?: string;
  evidence: Array<{
    targetType: 'project' | 'lab';
    label: string;
    href: string;
    usage: string;
  }>;
}

export function initSkillsExplorer(skillsMap: Record<string, SkillEvidenceEntry>): void {
  const skillButtons = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-skill-id]'));
  const panel = document.getElementById('skill-evidence-panel');
  const desktopHost = document.getElementById('skills-desktop-aside-host');
  const titleEl = document.getElementById('skill-evidence-title');
  const groupEl = document.getElementById('skill-evidence-group');
  const noteEl = document.getElementById('skill-evidence-note');
  const listEl = document.getElementById('skill-evidence-list');

  if (!skillButtons.length || !panel || !desktopHost || !titleEl || !listEl) return;

  let activeSkillId = skillButtons[0]?.getAttribute('data-skill-id') || 'python';
  let fadeTimer: number | null = null;
  const mobileMq = window.matchMedia('(max-width: 900px)');

  const placePanelForViewport = (groupId: string) => {
    if (mobileMq.matches) {
      const mobileSlot = document.querySelector(`[data-mobile-slot="${groupId}"]`);
      if (mobileSlot && panel.parentElement !== mobileSlot) {
        mobileSlot.appendChild(panel);
      }
    } else if (panel.parentElement !== desktopHost) {
      desktopHost.appendChild(panel);
    }
  };

  const renderEvidence = (entry: SkillEvidenceEntry) => {
    titleEl.textContent = entry.name;
    if (groupEl) groupEl.textContent = `${entry.groupTitle} · Selected Evidence`;

    if (noteEl) {
      if (entry.isLearning && entry.levelNote) {
        noteEl.textContent = `Currently learning: ${entry.levelNote}`;
        noteEl.removeAttribute('hidden');
      } else {
        noteEl.setAttribute('hidden', '');
      }
    }

    listEl.innerHTML = '';
    entry.evidence.forEach((ev) => {
      const li = document.createElement('li');
      li.className = 'evidence-card';
      li.innerHTML = `
        <div class="evidence-card-top">
          <span class="evidence-kind-pill">${ev.targetType === 'lab' ? 'Lab / Practice' : 'Project Case Study'}</span>
          <a href="${ev.href}" class="evidence-link">${ev.label} →</a>
        </div>
        <p class="evidence-usage">${ev.usage}</p>
      `;
      listEl.appendChild(li);
    });
  };

  const selectSkill = (skillId: string, animate = true) => {
    const entry = skillsMap[skillId];
    if (!entry) return;
    activeSkillId = skillId;

    skillButtons.forEach((btn) => {
      const active = btn.getAttribute('data-skill-id') === skillId;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });

    placePanelForViewport(entry.groupId);

    const reduced =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (!animate || reduced) {
      panel.classList.remove('is-fading');
      renderEvidence(entry);
      return;
    }

    if (fadeTimer !== null) window.clearTimeout(fadeTimer);
    panel.classList.add('is-fading');
    fadeTimer = window.setTimeout(() => {
      renderEvidence(entry);
      panel.classList.remove('is-fading');
    }, 95);
  };

  skillButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-skill-id');
      if (id) selectSkill(id, true);
    });
  });

  mobileMq.addEventListener('change', () => {
    const entry = skillsMap[activeSkillId];
    if (entry) placePanelForViewport(entry.groupId);
  });

  selectSkill(activeSkillId, false);
}
