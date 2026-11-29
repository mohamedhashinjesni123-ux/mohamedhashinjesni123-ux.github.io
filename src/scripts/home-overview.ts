import type { CursorlyTransport } from '../simulations/cursorly';

export type OverviewProjectId = 'compasslink' | 'cursorly' | 'fairscore';
export type OverviewViewState = 'about' | OverviewProjectId;

export interface OverviewStageSpec {
  id: string;
  label: string;
  summary: string;
  metric: string;
}

export interface OverviewProjectSpec {
  id: OverviewProjectId;
  title: string;
  subtitle: string;
  caseStudyHref: string;
  labHref: string;
  repoUrl: string;
  diagramSummary: string;
  stages: OverviewStageSpec[];
}

export interface OverviewStateSnapshot {
  view: OverviewViewState;
  activeStageIndex: number;
  lastTriggerId: OverviewProjectId | null;
}

export function createInitialOverviewState(): OverviewStateSnapshot {
  return {
    view: 'about',
    activeStageIndex: 0,
    lastTriggerId: null,
  };
}

export function selectOverviewProject(
  _state: OverviewStateSnapshot,
  projectId: OverviewProjectId
): OverviewStateSnapshot {
  return {
    view: projectId,
    activeStageIndex: 0,
    lastTriggerId: projectId,
  };
}

export function selectOverviewStage(
  state: OverviewStateSnapshot,
  stageIndex: number,
  stageCount: number
): OverviewStateSnapshot {
  if (state.view === 'about' || stageCount <= 0) return state;
  const clamped = Math.max(0, Math.min(stageCount - 1, stageIndex));
  return {
    ...state,
    activeStageIndex: clamped,
  };
}

export function resetOverviewToAbout(state: OverviewStateSnapshot): OverviewStateSnapshot {
  return {
    view: 'about',
    activeStageIndex: 0,
    lastTriggerId: state.lastTriggerId,
  };
}

export function initHomeOverview(projectsMap: Record<OverviewProjectId, OverviewProjectSpec>): void {
  const panel = document.getElementById('system-overview-panel');
  const panelHeading = document.getElementById('system-overview-heading');
  const statusLive = document.getElementById('overview-live-status');
  const aboutView = document.getElementById('overview-about-view');
  const projectView = document.getElementById('overview-project-view');
  const backBtn = document.getElementById('overview-back-btn');
  const projectHeaderTitle = document.getElementById('overview-project-title');
  const projectSubtitle = document.getElementById('overview-project-subtitle');
  const stageList = document.getElementById('overview-stage-list');
  const stageDetailTitle = document.getElementById('overview-stage-detail-title');
  const stageDetailText = document.getElementById('overview-stage-detail-text');
  const stageDetailMetric = document.getElementById('overview-stage-detail-metric');
  const visualHost = document.getElementById('overview-visual-host');
  const telemetryHost = document.getElementById('overview-telemetry-host');
  const diagramSummaryEl = document.getElementById('overview-diagram-summary');
  const projectLabLink = document.getElementById('overview-lab-link') as HTMLAnchorElement | null;
  const projectCaseLink = document.getElementById('overview-case-link') as HTMLAnchorElement | null;
  const detailsToggleBtn = document.getElementById('overview-details-toggle');
  const isoStack = document.getElementById('hero-iso-stack');

  if (!panel || !aboutView || !projectView || !stageList || !visualHost || !telemetryHost) {
    return;
  }

  let state = createInitialOverviewState();
  let switchCounter = 0;
  let activeCleanup: (() => void) | null = null;
  let crossfadeTimer: number | null = null;
  let flashTimer: number | null = null;

  const prefersReduced = () =>
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const triggerInnerCrossfade = (targetEl: HTMLElement) => {
    if (prefersReduced()) return;
    if (crossfadeTimer !== null) window.clearTimeout(crossfadeTimer);
    targetEl.classList.add('is-crossfading');
    crossfadeTimer = window.setTimeout(() => {
      targetEl.classList.remove('is-crossfading');
    }, 30);
  };

  const triggerStackHighlight = () => {
    if (!isoStack || prefersReduced()) return;
    if (flashTimer !== null) window.clearTimeout(flashTimer);
    isoStack.classList.remove('is-flash');
    void isoStack.offsetWidth;
    isoStack.classList.add('is-flash');
    flashTimer = window.setTimeout(() => {
      isoStack.classList.remove('is-flash');
    }, 650);
  };

  detailsToggleBtn?.addEventListener('click', () => {
    const expanded = panel.getAttribute('data-mobile-details') === 'expanded';
    const next = !expanded;
    panel.setAttribute('data-mobile-details', next ? 'expanded' : 'collapsed');
    detailsToggleBtn.setAttribute('aria-expanded', String(next));
    detailsToggleBtn.textContent = next ? 'Hide details' : 'Show details';
  });

  const previewButtons = new Map<OverviewProjectId, HTMLButtonElement>();
  document.querySelectorAll<HTMLButtonElement>('[data-preview-btn]').forEach((btn) => {
    const id = btn.getAttribute('data-preview-btn') as OverviewProjectId | null;
    if (id) previewButtons.set(id, btn);
  });

  const projectCards = new Map<OverviewProjectId, HTMLElement>();
  document.querySelectorAll<HTMLElement>('[data-featured-card]').forEach((card) => {
    const id = card.getAttribute('data-featured-card') as OverviewProjectId | null;
    if (id) projectCards.set(id, card);
  });

  const jumpLinks = new Map<OverviewProjectId, HTMLButtonElement>();
  document.querySelectorAll<HTMLButtonElement>('[data-overview-jump]').forEach((btn) => {
    const id = btn.getAttribute('data-overview-jump') as OverviewProjectId | null;
    if (id) jumpLinks.set(id, btn);
  });

  const cleanupActiveSimulation = () => {
    if (activeCleanup) {
      activeCleanup();
      activeCleanup = null;
    }
  };

  const announce = (message: string) => {
    if (!statusLive) return;
    statusLive.textContent = '';
    window.requestAnimationFrame(() => {
      statusLive.textContent = message;
    });
  };

  const syncCardSelectionUI = () => {
    previewButtons.forEach((btn, id) => {
      const selected = state.view === id;
      btn.setAttribute('aria-pressed', String(selected));
      btn.classList.toggle('is-active', selected);
    });

    projectCards.forEach((card, id) => {
      const selected = state.view === id;
      card.classList.toggle('is-selected', selected);
    });

    jumpLinks.forEach((jumpBtn, id) => {
      const selected = state.view === id;
      if (selected) jumpBtn.removeAttribute('hidden');
      else jumpBtn.setAttribute('hidden', '');
    });
  };

  const renderStageButtons = (spec: OverviewProjectSpec) => {
    stageList.innerHTML = '';
    spec.stages.forEach((stage, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `overview-stage-btn${idx === state.activeStageIndex ? ' is-active' : ''}`;
      btn.setAttribute('aria-pressed', String(idx === state.activeStageIndex));
      btn.innerHTML = `<span class="stage-dot" aria-hidden="true"></span><span>${stage.label}</span>`;
      btn.addEventListener('click', () => {
        state = selectOverviewStage(state, idx, spec.stages.length);
        updateStageDetails(spec);
        stageList.querySelectorAll<HTMLButtonElement>('.overview-stage-btn').forEach((el, elIdx) => {
          const active = elIdx === state.activeStageIndex;
          el.classList.toggle('is-active', active);
          el.setAttribute('aria-pressed', String(active));
        });
      });
      stageList.appendChild(btn);
    });
    updateStageDetails(spec);
  };

  const updateStageDetails = (spec: OverviewProjectSpec) => {
    const stage = spec.stages[state.activeStageIndex] ?? spec.stages[0];
    if (!stage) return;
    if (stageDetailTitle) stageDetailTitle.textContent = stage.label;
    if (stageDetailText) stageDetailText.textContent = stage.summary;
    if (stageDetailMetric) stageDetailMetric.textContent = stage.metric;
  };

  const mountCompassOverview = async (token: number) => {
    const { mountCompassCanvas } = await import('../simulations/compasslink');
    if (token !== switchCounter || state.view !== 'compasslink') return;

    visualHost.innerHTML = `
      <div class="overview-canvas-stage">
        <canvas id="home-compass-canvas" width="240" height="190" aria-label="Simulated 3D smartphone orientation model for CompassLink"></canvas>
        <span class="overview-sim-badge">Simulated · Drag to orbit</span>
      </div>
    `;

    telemetryHost.innerHTML = `
      <div class="telemetry-panel-head">
        <span class="telemetry-dot" aria-hidden="true"></span>
        <span>TELEMETRY (SIMULATED)</span>
      </div>
      <div class="telemetry-spark-rows">
        <div class="telemetry-spark-row">
          <span class="telemetry-axis">Pitch</span>
          <svg class="spark-svg" viewBox="0 0 110 22" aria-hidden="true"><path d="M2 12 Q 20 4, 38 11 T 74 10 T 108 12" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>
          <span class="telemetry-num" id="home-compass-pitch">+0.0°</span>
        </div>
        <div class="telemetry-spark-row">
          <span class="telemetry-axis">Roll</span>
          <svg class="spark-svg" viewBox="0 0 110 22" aria-hidden="true"><path d="M2 14 Q 24 19, 44 10 T 82 14 T 108 9" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>
          <span class="telemetry-num" id="home-compass-roll">+0.0°</span>
        </div>
        <div class="telemetry-spark-row">
          <span class="telemetry-axis">Yaw</span>
          <svg class="spark-svg" viewBox="0 0 110 22" aria-hidden="true"><path d="M2 11 Q 28 5, 55 15 T 90 8 T 108 13" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>
          <span class="telemetry-num" id="home-compass-yaw">142.0°</span>
        </div>
      </div>
    `;

    const canvas = document.getElementById('home-compass-canvas') as HTMLCanvasElement | null;
    const pitchEl = document.getElementById('home-compass-pitch');
    const rollEl = document.getElementById('home-compass-roll');
    const yawEl = document.getElementById('home-compass-yaw');
    if (!canvas) return;

    const controller = mountCompassCanvas({
      canvas,
      logicalWidth: 240,
      logicalHeight: 184,
      onTelemetry(t) {
        if (pitchEl) pitchEl.textContent = `${t.pitchDeg >= 0 ? '+' : ''}${t.pitchDeg.toFixed(1)}°`;
        if (rollEl) rollEl.textContent = `${t.rollDeg >= 0 ? '+' : ''}${t.rollDeg.toFixed(1)}°`;
        if (yawEl) yawEl.textContent = `${t.headingDeg.toFixed(1)}°`;
      },
    });

    activeCleanup = () => controller.destroy();
  };

  const mountCursorlyOverview = async (token: number) => {
    const { mountCursorlySimulator } = await import('../simulations/cursorly');
    if (token !== switchCounter || state.view !== 'cursorly') return;

    visualHost.innerHTML = `
      <div class="overview-trackpad-stage" id="home-cursorly-surface" aria-label="Interactive Cursorly trackpad sample surface">
        <div class="overview-trackpad-grid" aria-hidden="true"></div>
        <span class="overview-raw-dot" id="home-cursorly-raw" aria-hidden="true"></span>
        <span class="overview-smooth-cursor" id="home-cursorly-pointer" aria-hidden="true">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M5 3L19 12L12 14L9 21L5 3Z" fill="#f5f5f7" stroke="#ef4444" stroke-width="1.8"/></svg>
        </span>
        <span class="overview-sim-badge">Move pointer or replay sample</span>
      </div>
    `;

    telemetryHost.innerHTML = `
      <div class="telemetry-panel-head">
        <span class="telemetry-dot" aria-hidden="true"></span>
        <span>SIGNAL PIPELINE (SIMULATED)</span>
      </div>
      <div class="telemetry-kv-list">
        <div class="telemetry-kv">
          <span>Transport</span>
          <div class="mini-pill-row" role="group" aria-label="Simulated transport">
            <button type="button" class="mini-pill is-active" data-home-transport="WebSocket">WS</button>
            <button type="button" class="mini-pill" data-home-transport="ADB Kernel">ADB</button>
            <button type="button" class="mini-pill" data-home-transport="BLE HID">HID</button>
          </div>
        </div>
        <div class="telemetry-kv">
          <span>Smoothed Delta</span>
          <strong id="home-cursorly-delta">+0.00, +0.00 px</strong>
        </div>
        <div class="telemetry-kv">
          <span>Packet Frame</span>
          <strong id="home-cursorly-packet">18 B (!BBffd)</strong>
        </div>
      </div>
    `;

    const surface = document.getElementById('home-cursorly-surface');
    const pointer = document.getElementById('home-cursorly-pointer');
    const rawDot = document.getElementById('home-cursorly-raw');
    const deltaEl = document.getElementById('home-cursorly-delta');
    const packetEl = document.getElementById('home-cursorly-packet');
    if (!surface || !pointer) return;

    const controller = mountCursorlySimulator({
      surface,
      pointerEl: pointer,
      rawDotEl: rawDot,
      onUpdate(r) {
        if (deltaEl) {
          const sx = r.dxPx >= 0 ? '+' : '';
          const sy = r.dyPx >= 0 ? '+' : '';
          deltaEl.textContent = `${sx}${r.dxPx.toFixed(2)}, ${sy}${r.dyPx.toFixed(2)} px`;
        }
        if (packetEl) {
          packetEl.textContent = `${r.packetBytes} B (${r.transport})`;
        }
      },
    });

    const transportBtns = telemetryHost.querySelectorAll<HTMLButtonElement>('[data-home-transport]');
    transportBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const next = (btn.getAttribute('data-home-transport') || 'WebSocket') as CursorlyTransport;
        transportBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
        controller.setTransport(next);
      });
    });

    activeCleanup = () => controller.destroy();
  };

  const mountFairScoreOverview = async (token: number) => {
    const { evaluateFairScoreTeachingModel, FAIRSCORE_PRESETS } = await import('../simulations/fairscore');
    if (token !== switchCounter || state.view !== 'fairscore') return;

    let currentPresetKey: 'balanced' | 'elevated' = 'balanced';
    let currentMode: 'baseline' | 'mitigated' = 'mitigated';

    const renderFairScore = () => {
      const evaluation = evaluateFairScoreTeachingModel(
        FAIRSCORE_PRESETS[currentPresetKey],
        currentMode
      );

      visualHost.innerHTML = `
        <div class="overview-fairscore-bars">
          <div class="fairscore-mini-head">
            <span>Sample Contributions</span>
            <span class="fairscore-band-pill">${evaluation.band} (${evaluation.riskProbabilityPct}%)</span>
          </div>
          ${evaluation.contributions
            .map(
              (c) => `
            <div class="fairscore-bar-row">
              <span class="fairscore-bar-label">${c.feature}</span>
              <span class="fairscore-bar-track" aria-hidden="true">
                <span class="fairscore-bar-fill ${c.direction === 'reduces-risk' ? 'is-positive' : 'is-risk'}" style="width: ${c.magnitudePct}%"></span>
              </span>
            </div>`
            )
            .join('')}
          <p class="fairscore-guard-note">Protected attributes omitted</p>
        </div>
      `;

      telemetryHost.innerHTML = `
        <div class="telemetry-panel-head">
          <span class="telemetry-dot is-green" aria-hidden="true"></span>
          <span>FAIRNESS AUDIT (SAMPLE)</span>
        </div>
        <div class="telemetry-kv-list">
          <div class="telemetry-kv">
            <span>Sample Case</span>
            <div class="mini-pill-row">
              <button type="button" class="mini-pill${currentPresetKey === 'balanced' ? ' is-active' : ''}" data-fs-preset="balanced">Balanced</button>
              <button type="button" class="mini-pill${currentPresetKey === 'elevated' ? ' is-active' : ''}" data-fs-preset="elevated">Higher Risk</button>
            </div>
          </div>
          <div class="telemetry-kv">
            <span>Model Mode</span>
            <div class="mini-pill-row">
              <button type="button" class="mini-pill${currentMode === 'baseline' ? ' is-active' : ''}" data-fs-mode="baseline">Baseline</button>
              <button type="button" class="mini-pill${currentMode === 'mitigated' ? ' is-active' : ''}" data-fs-mode="mitigated">Fairlearn</button>
            </div>
          </div>
          <div class="telemetry-kv">
            <span>Disparate Impact</span>
            <strong>${evaluation.groupMetrics.disparateImpactRatio.toFixed(2)} (Parity Δ ${evaluation.groupMetrics.demographicParityDiff.toFixed(2)})</strong>
          </div>
        </div>
      `;

      telemetryHost.querySelectorAll<HTMLButtonElement>('[data-fs-preset]').forEach((btn) => {
        btn.addEventListener('click', () => {
          currentPresetKey = (btn.getAttribute('data-fs-preset') as 'balanced' | 'elevated') || 'balanced';
          renderFairScore();
        });
      });

      telemetryHost.querySelectorAll<HTMLButtonElement>('[data-fs-mode]').forEach((btn) => {
        btn.addEventListener('click', () => {
          currentMode = (btn.getAttribute('data-fs-mode') as 'baseline' | 'mitigated') || 'mitigated';
          renderFairScore();
        });
      });
    };

    renderFairScore();
    activeCleanup = () => {};
  };

  const showProject = async (projectId: OverviewProjectId) => {
    const spec = projectsMap[projectId];
    if (!spec) return;

    const myToken = ++switchCounter;
    cleanupActiveSimulation();
    state = selectOverviewProject(state, projectId);
    syncCardSelectionUI();

    aboutView.setAttribute('hidden', '');
    projectView.removeAttribute('hidden');
    panel.setAttribute('data-overview-state', projectId);
    panel.setAttribute('data-mobile-details', 'collapsed');
    if (detailsToggleBtn) {
      detailsToggleBtn.setAttribute('aria-expanded', 'false');
      detailsToggleBtn.textContent = 'Show details';
    }
    triggerInnerCrossfade(projectView);
    triggerStackHighlight();

    if (panelHeading) {
      panelHeading.textContent = `SYSTEM OVERVIEW`;
    }
    if (projectHeaderTitle) projectHeaderTitle.textContent = spec.title;
    if (projectSubtitle) projectSubtitle.textContent = spec.subtitle;
    if (diagramSummaryEl) diagramSummaryEl.textContent = spec.diagramSummary;
    if (projectLabLink) projectLabLink.href = spec.labHref;
    if (projectCaseLink) projectCaseLink.href = spec.caseStudyHref;

    renderStageButtons(spec);
    announce(`System Overview updated to ${spec.title}`);

    if (projectId === 'compasslink') await mountCompassOverview(myToken);
    else if (projectId === 'cursorly') await mountCursorlyOverview(myToken);
    else if (projectId === 'fairscore') await mountFairScoreOverview(myToken);
  };

  const showAbout = () => {
    switchCounter++;
    const focusWasInsidePanel = panel.contains(document.activeElement);
    const triggerToRestore = state.lastTriggerId ? previewButtons.get(state.lastTriggerId) : null;

    cleanupActiveSimulation();
    state = resetOverviewToAbout(state);
    syncCardSelectionUI();

    projectView.setAttribute('hidden', '');
    aboutView.removeAttribute('hidden');
    panel.setAttribute('data-overview-state', 'about');
    panel.setAttribute('data-mobile-details', 'collapsed');
    if (detailsToggleBtn) {
      detailsToggleBtn.setAttribute('aria-expanded', 'false');
      detailsToggleBtn.textContent = 'Show details';
    }
    triggerInnerCrossfade(aboutView);

    if (panelHeading) {
      panelHeading.textContent = 'SYSTEM OVERVIEW';
    }
    announce('Returned to About overview');

    if (focusWasInsidePanel && triggerToRestore) {
      triggerToRestore.focus();
    }
  };

  previewButtons.forEach((btn, id) => {
    btn.addEventListener('click', () => {
      if (state.view === id) {
        showAbout();
      } else {
        void showProject(id);
      }
    });
  });

  // Make clicking or tapping a card's preview area also toggle preview without nesting interactive controls
  document.querySelectorAll<HTMLElement>('[data-card-preview-trigger]').forEach((previewArea) => {
    const id = previewArea.getAttribute('data-card-preview-trigger') as OverviewProjectId | null;
    if (!id) return;
    previewArea.addEventListener('click', () => {
      void showProject(id);
    });
  });

  jumpLinks.forEach((btn) => {
    btn.addEventListener('click', () => {
      panel.scrollIntoView({ behavior: 'smooth', block: 'center' });
      panelHeading?.focus();
    });
  });

  backBtn?.addEventListener('click', showAbout);
}
