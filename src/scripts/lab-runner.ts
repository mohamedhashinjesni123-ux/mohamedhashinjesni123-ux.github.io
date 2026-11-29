import {
  DEFAULT_COMPASS_ANGLES,
  degToRad,
  mountCompassCanvas,
  radToDeg,
  type CompassAxisKey,
} from '../simulations/compasslink';
import {
  mountCursorlySimulator,
  type CursorlyTransport,
} from '../simulations/cursorly';
import {
  ORBIT_RECORDED_STAGES,
  evaluateOrbitMigration,
} from '../simulations/orbit';
import {
  FAIRSCORE_PRESETS,
  evaluateFairScoreTeachingModel,
  type FairScoreApplicantInput,
} from '../simulations/fairscore';
import { WORKBENCH_MODULES } from '../simulations/workbench';

function setActiveArchitectureStage(index: number): void {
  const btns = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-arch-node-btn]'));
  const target = btns[index];
  if (!target) return;
  btns.forEach((b, idx) => {
    const active = idx === index;
    b.classList.toggle('is-active', active);
    b.setAttribute('aria-pressed', String(active));
  });
  const selTitle = document.getElementById('lab-arch-selected-title');
  const selMetric = document.getElementById('lab-arch-selected-metric');
  const selDesc = document.getElementById('lab-arch-selected-desc');
  if (selTitle) selTitle.textContent = target.querySelector('strong')?.textContent ?? '';
  if (selMetric) selMetric.textContent = target.getAttribute('data-arch-metric') ?? '';
  if (selDesc) selDesc.textContent = target.getAttribute('data-arch-summary') ?? '';
}

export function initLabExperiment(kind: string): () => void {
  if (kind === 'compasslink') return mountCompassLab();
  if (kind === 'cursorly') return mountCursorlyLab();
  if (kind === 'orbit') return mountOrbitLab();
  if (kind === 'fairscore') return mountFairScoreLab();
  if (kind === 'workbench') return mountWorkbenchLab();
  if (kind === 'smartwatch') return mountSmartwatchLab();
  return () => {};
}

function mountCompassLab(): () => void {
  const canvas = document.getElementById('lab-compass-canvas') as HTMLCanvasElement | null;
  const pitchSlider = document.getElementById('lab-compass-pitch') as HTMLInputElement | null;
  const rollSlider = document.getElementById('lab-compass-roll') as HTMLInputElement | null;
  const yawSlider = document.getElementById('lab-compass-yaw') as HTMLInputElement | null;
  const pitchLabel = document.getElementById('lab-compass-pitch-val');
  const rollLabel = document.getElementById('lab-compass-roll-val');
  const yawLabel = document.getElementById('lab-compass-yaw-val');
  const readHeading = document.getElementById('lab-read-heading');
  const readPitch = document.getElementById('lab-read-pitch');
  const readRoll = document.getElementById('lab-read-roll');
  const readQuat = document.getElementById('lab-read-quat');
  const needle = document.getElementById('lab-compass-needle');
  const tilePitch = document.getElementById('lab-tile-pitch');
  const tileRoll = document.getElementById('lab-tile-roll');
  const tileYaw = document.getElementById('lab-tile-yaw');
  const autoBtn = document.getElementById('lab-compass-auto');
  const sampleBtn = document.getElementById('lab-compass-sample');
  const resetBtn = document.getElementById('lab-compass-reset');

  if (!canvas) return () => {};

  let autoOrbit = false;
  let playingSample = false;
  let sampleTimer: number | null = null;

  const highlightAxisTile = (axis: CompassAxisKey) => {
    tilePitch?.classList.toggle('is-highlighted-tile', axis === 'pitch');
    tileRoll?.classList.toggle('is-highlighted-tile', axis === 'roll');
    tileYaw?.classList.toggle('is-highlighted-tile', axis === 'yaw');
  };

  const syncSliders = (pitchDeg: number, rollDeg: number, yawDeg: number) => {
    if (pitchSlider) pitchSlider.value = String(Math.round(pitchDeg));
    if (rollSlider) rollSlider.value = String(Math.round(rollDeg));
    if (yawSlider) yawSlider.value = String(Math.round(yawDeg));
    if (pitchLabel) pitchLabel.textContent = `${Math.round(pitchDeg)}°`;
    if (rollLabel) rollLabel.textContent = `${Math.round(rollDeg)}°`;
    if (yawLabel) yawLabel.textContent = `${Math.round(yawDeg)}°`;
  };

  const controller = mountCompassCanvas({
    canvas,
    logicalWidth: 380,
    logicalHeight: 240,
    autoOrbit: false,
    onTelemetry(t, angles) {
      if (readHeading) readHeading.textContent = `${t.headingDeg.toFixed(1)}°`;
      if (readPitch) readPitch.textContent = `${t.pitchDeg >= 0 ? '+' : ''}${t.pitchDeg.toFixed(1)}°`;
      if (readRoll) readRoll.textContent = `${t.rollDeg >= 0 ? '+' : ''}${t.rollDeg.toFixed(1)}°`;
      if (readQuat) readQuat.textContent = `${t.qw.toFixed(2)}, ${t.qz.toFixed(2)}`;
      if (needle) needle.style.rotate = `${t.headingDeg}deg`;
      syncSliders(radToDeg(angles.pitch), radToDeg(angles.roll), radToDeg(angles.yaw));
    },
  });

  const stopSample = () => {
    if (sampleTimer !== null) {
      window.clearInterval(sampleTimer);
      sampleTimer = null;
    }
    playingSample = false;
    if (sampleBtn) {
      sampleBtn.setAttribute('aria-pressed', 'false');
      sampleBtn.textContent = 'Play Sample';
    }
  };

  const stopAutoOrbit = () => {
    autoOrbit = false;
    controller.setAutoOrbit(false);
    autoBtn?.setAttribute('aria-pressed', 'false');
    if (autoBtn) autoBtn.textContent = 'Auto Orbit';
  };

  const applyFromSliders = (axis: CompassAxisKey) => {
    stopSample();
    stopAutoOrbit();
    controller.setActiveAxis(axis);
    highlightAxisTile(axis);
    setActiveArchitectureStage(2);
    controller.setAngles({
      pitch: degToRad(Number(pitchSlider?.value ?? 0)),
      roll: degToRad(Number(rollSlider?.value ?? 0)),
      yaw: degToRad(Number(yawSlider?.value ?? 0)),
    });
  };

  pitchSlider?.addEventListener('input', () => applyFromSliders('pitch'));
  rollSlider?.addEventListener('input', () => applyFromSliders('roll'));
  yawSlider?.addEventListener('input', () => applyFromSliders('yaw'));
  document.querySelectorAll<HTMLButtonElement>('[data-compass-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const [pitch, roll, yaw] = (btn.dataset.compassPreset ?? '').split(',').map(Number);
      syncSliders(pitch, roll, yaw);
      applyFromSliders(pitch ? 'pitch' : roll ? 'roll' : yaw ? 'yaw' : null);
    });
  });

  canvas.addEventListener('pointerdown', () => {
    stopSample();
    stopAutoOrbit();
    highlightAxisTile(null);
    controller.setActiveAxis(null);
    setActiveArchitectureStage(0);
  });

  autoBtn?.addEventListener('click', () => {
    stopSample();
    autoOrbit = !autoOrbit;
    autoBtn.setAttribute('aria-pressed', String(autoOrbit));
    autoBtn.textContent = autoOrbit ? 'Pause Orbit' : 'Auto Orbit';
    controller.setActiveAxis(null);
    highlightAxisTile(null);
    setActiveArchitectureStage(autoOrbit ? 3 : 0);
    controller.setAutoOrbit(autoOrbit);
  });

  sampleBtn?.addEventListener('click', () => {
    if (playingSample) {
      stopSample();
      return;
    }
    stopAutoOrbit();
    playingSample = true;
    sampleBtn.setAttribute('aria-pressed', 'true');
    sampleBtn.textContent = 'Pause Sample';

    let step = 0;
    const frames: Array<{ axis: CompassAxisKey; pitch: number; roll: number; yaw: number }> = [
      { axis: 'pitch', pitch: -0.45, roll: 0.12, yaw: 0.6 },
      { axis: 'roll', pitch: 0.1, roll: -0.42, yaw: 1.1 },
      { axis: 'yaw', pitch: -0.15, roll: 0.12, yaw: 2.05 },
      { axis: null, ...DEFAULT_COMPASS_ANGLES },
    ];
    sampleTimer = window.setInterval(() => {
      const f = frames[step];
      if (!f) {
        stopSample();
        controller.setActiveAxis(null);
        highlightAxisTile(null);
        return;
      }
      controller.setActiveAxis(f.axis);
      highlightAxisTile(f.axis);
      setActiveArchitectureStage(Math.min(3, step));
      controller.setAngles(f);
      step++;
    }, 480);
  });

  resetBtn?.addEventListener('click', () => {
    stopSample();
    stopAutoOrbit();
    highlightAxisTile(null);
    setActiveArchitectureStage(0);
    controller.reset();
  });

  return () => {
    stopSample();
    controller.destroy();
  };
}

function mountCursorlyLab(): () => void {
  const surface = document.getElementById('lab-cursorly-surface');
  const pointerEl = document.getElementById('lab-cursorly-pointer');
  const rawDotEl = document.getElementById('lab-cursorly-raw');
  const traceRaw = document.getElementById('lab-cursorly-trace-raw');
  const traceSmooth = document.getElementById('lab-cursorly-trace-smooth');
  const cutoffSlider = document.getElementById('lab-cursorly-cutoff') as HTMLInputElement | null;
  const betaSlider = document.getElementById('lab-cursorly-beta') as HTMLInputElement | null;
  const cutoffVal = document.getElementById('lab-cursorly-cutoff-val');
  const betaVal = document.getElementById('lab-cursorly-beta-val');
  const readTransport = document.getElementById('lab-cursorly-transport');
  const readDelta = document.getElementById('lab-cursorly-delta');
  const readSubpixel = document.getElementById('lab-cursorly-subpixel');
  const readPacket = document.getElementById('lab-cursorly-packet');
  const readGap = document.getElementById('lab-cursorly-gap');
  const replayBtn = document.getElementById('lab-cursorly-replay');
  const resetBtn = document.getElementById('lab-cursorly-reset');

  if (!surface || !pointerEl) return () => {};

  const renderTraceSvg = (history: ReadonlyArray<{ rawX: number; smoothX: number }>) => {
    if (!traceRaw || !traceSmooth || history.length < 2) return;
    const w = 320;
    const h = 68;
    const toPoints = (getter: (pt: { rawX: number; smoothX: number }) => number) =>
      history
        .map((pt, idx) => {
          const x = (idx / Math.max(1, history.length - 1)) * w;
          const y = h - Math.min(0.95, Math.max(0.05, getter(pt))) * h;
          return `${x.toFixed(1)},${y.toFixed(1)}`;
        })
        .join(' ');
    traceRaw.setAttribute('points', toPoints((p) => p.rawX));
    traceSmooth.setAttribute('points', toPoints((p) => p.smoothX));
  };

  const controller = mountCursorlySimulator({
    surface,
    pointerEl,
    rawDotEl,
    inputMode: 'trackpad',
    autoDemo: false,
    onUpdate(r) {
      if (readTransport) readTransport.textContent = r.transport;
      if (readDelta) {
        const sx = r.dxPx >= 0 ? '+' : '';
        const sy = r.dyPx >= 0 ? '+' : '';
        readDelta.textContent = `${sx}${r.dxPx.toFixed(2)}, ${sy}${r.dyPx.toFixed(2)} px`;
      }
      if (readSubpixel) {
        readSubpixel.textContent = `(${r.subpixelRemX.toFixed(3)}, ${r.subpixelRemY.toFixed(3)})`;
      }
      if (readPacket) {
        readPacket.textContent = `${r.packetBytes} B`;
      }
      if (readGap) {
        const gap = Math.hypot(r.rawX - r.smoothX, r.rawY - r.smoothY) * 160;
        readGap.textContent = `${gap.toFixed(1)} px`;
      }
      renderTraceSvg(r.traceHistory);
    },
  });

  const transportBtns = document.querySelectorAll<HTMLButtonElement>('[data-lab-transport]');
  transportBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const next = (btn.getAttribute('data-lab-transport') || 'WebSocket') as CursorlyTransport;
      transportBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', String(active));
      });
      setActiveArchitectureStage(2);
      controller.setTransport(next);
    });
  });

  const presetBtns = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-cursorly-preset]'));
  const syncParams = () => {
    const minCutoff = Number(cutoffSlider?.value ?? 1.2);
    const beta = Number(betaSlider?.value ?? 0.04);
    if (cutoffVal) cutoffVal.textContent = `${minCutoff.toFixed(1)} Hz`;
    if (betaVal) betaVal.textContent = beta.toFixed(3);
    presetBtns.forEach((btn) => {
      const active = btn.dataset.cursorlyPreset === `${minCutoff},${beta}`;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
    setActiveArchitectureStage(1);
    controller.setParams({ minCutoff, beta });
  };

  cutoffSlider?.addEventListener('input', syncParams);
  betaSlider?.addEventListener('input', syncParams);
  presetBtns.forEach((btn) => btn.addEventListener('click', () => {
    const [cutoff, beta] = (btn.dataset.cursorlyPreset ?? '').split(',');
    if (cutoffSlider) cutoffSlider.value = cutoff;
    if (betaSlider) betaSlider.value = beta;
    syncParams();
  }));

  document.querySelectorAll<HTMLButtonElement>('[data-nudge]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const [dx, dy] = (btn.getAttribute('data-nudge') || '0,0').split(',').map(Number);
      setActiveArchitectureStage(3);
      controller.nudge(dx, dy);
    });
  });

  replayBtn?.addEventListener('click', () => {
    setActiveArchitectureStage(1);
    controller.reset();
    controller.replaySample();
  });

  resetBtn?.addEventListener('click', () => {
    if (cutoffSlider) cutoffSlider.value = '1.2';
    if (betaSlider) betaSlider.value = '0.04';
    syncParams();
    transportBtns.forEach((b, idx) => {
      b.classList.toggle('is-active', idx === 0);
      b.setAttribute('aria-pressed', String(idx === 0));
    });
    setActiveArchitectureStage(0);
    controller.setTransport('WebSocket');
    controller.reset();
  });

  return () => controller.destroy();
}

function mountOrbitLab(): () => void {
  const img = document.getElementById('lab-orbit-img') as HTMLImageElement | null;
  const badge = document.getElementById('lab-orbit-badge');
  const caption = document.getElementById('lab-orbit-caption');
  const placementEl = document.getElementById('lab-orbit-placement');
  const p95El = document.getElementById('lab-orbit-p95');
  const p95Label = document.getElementById('lab-orbit-p95-label');
  const budget = document.getElementById('lab-orbit-budget');
  const budgetValue = document.getElementById('lab-orbit-budget-value');
  const meter = document.querySelector<HTMLMeterElement>('#lab-orbit-meter');
  const reasonEl = document.getElementById('lab-orbit-reason');
  const logEl = document.getElementById('lab-orbit-log');
  const topologyEl = document.getElementById('lab-orbit-topology');
  const coreNodeEl = document.getElementById('orbit-node-core');
  const edgeNodeEl = document.getElementById('orbit-node-edge');
  const loadSlider = document.getElementById('lab-orbit-load') as HTMLInputElement | null;
  const capSlider = document.getElementById('lab-orbit-cap') as HTMLInputElement | null;
  const latSlider = document.getElementById('lab-orbit-lat') as HTMLInputElement | null;
  const loadVal = document.getElementById('lab-orbit-load-val');
  const capVal = document.getElementById('lab-orbit-cap-val');
  const latVal = document.getElementById('lab-orbit-lat-val');
  const evalBtn = document.getElementById('lab-orbit-eval');
  const playBtn = document.getElementById('lab-orbit-play');
  const resetBtn = document.getElementById('lab-orbit-reset');
  const stepBtns = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-lab-orbit-step]'));

  let current = 0;
  let playing = false;
  let timerId: number | null = null;

  const appendLog = (entry: string) => {
    if (!logEl) return;
    const row = document.createElement('div');
    row.textContent = entry;
    logEl.prepend(row);
    if (logEl.children.length > 8) logEl.lastElementChild?.remove();
  };

  const syncTopology = (placement: 'core-1' | 'edge-chennai', migrating: boolean) => {
    topologyEl?.setAttribute('data-migrating', String(migrating));
    coreNodeEl?.classList.toggle('is-active', placement === 'core-1');
    edgeNodeEl?.classList.toggle('is-active', placement === 'edge-chennai');
  };

  const renderStage = (idx: number) => {
    current = (idx + ORBIT_RECORDED_STAGES.length) % ORBIT_RECORDED_STAGES.length;
    const st = ORBIT_RECORDED_STAGES[current];
    if (img) {
      img.src = st.src;
      img.alt = st.alt;
    }
    if (badge) badge.textContent = st.badge;
    if (caption) caption.textContent = st.caption;
    if (placementEl) placementEl.textContent = st.activeNode;
    if (p95El) p95El.textContent = `${st.p95LatencyMs.toFixed(1)} ms`;
    if (p95Label) p95Label.textContent = 'Recorded p95';
    if (reasonEl) reasonEl.hidden = true;
    syncTopology(st.activeNode, current === 2);
    setActiveArchitectureStage(current);
    stepBtns.forEach((b, i) => {
      const active = i === current;
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-pressed', String(active));
    });
  };

  const runDecision = (recordEvent = true) => {
    stopAuto();
    const forecastLoadRps = Number(loadSlider?.value ?? 420);
    const capacityCapRps = Number(capSlider?.value ?? 600);
    const wanLatencyMs = Number(latSlider?.value ?? 24);
    if (loadVal) loadVal.textContent = `${forecastLoadRps} rps`;
    if (capVal) capVal.textContent = `${capacityCapRps} rps`;
    if (latVal) latVal.textContent = `${wanLatencyMs} ms`;
    const loadShare = Math.round((forecastLoadRps / capacityCapRps) * 100);
    if (budget) budget.dataset.overCap = String(forecastLoadRps > capacityCapRps);
    if (budgetValue) budgetValue.textContent = `${loadShare}%`;
    if (meter) meter.value = Math.min(100, loadShare);

    const decision = evaluateOrbitMigration({ forecastLoadRps, capacityCapRps, wanLatencyMs });
    renderStage(decision.stageIndex);
    syncTopology(decision.placement, decision.action === 'PREDICTIVE_PREWARM_AND_MIGRATE');
    if (placementEl) placementEl.textContent = decision.placement;
    if (p95El) p95El.textContent = `${decision.modeledP95Ms.toFixed(1)} ms`;
    if (p95Label) p95Label.textContent = 'Modeled p95';
    if (reasonEl) {
      reasonEl.textContent = decision.reason;
      reasonEl.hidden = false;
    }
    if (recordEvent) appendLog(`[${decision.action}] ${decision.placement} · ${decision.modeledP95Ms} ms — ${decision.reason}`);
  };

  const stopAuto = () => {
    if (timerId !== null) {
      window.clearInterval(timerId);
      timerId = null;
    }
    playing = false;
    playBtn?.setAttribute('aria-pressed', 'false');
    if (playBtn) playBtn.textContent = 'Play Trace';
  };

  stepBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      stopAuto();
      renderStage(Number(btn.getAttribute('data-lab-orbit-step') || 0));
    });
  });

  playBtn?.addEventListener('click', () => {
    const start = !playing;
    stopAuto();
    if (start) {
      playing = true;
      playBtn.setAttribute('aria-pressed', 'true');
      playBtn.textContent = 'Pause Trace';
      renderStage(current);
      timerId = window.setInterval(() => renderStage(current + 1), 1600);
    }
  });

  [loadSlider, capSlider, latSlider].forEach((s) => {
    s?.addEventListener('input', () => runDecision(false));
    s?.addEventListener('change', () => runDecision());
  });
  evalBtn?.addEventListener('click', () => runDecision());
  document.querySelectorAll<HTMLButtonElement>('[data-orbit-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const [load, cap, latency] = (btn.dataset.orbitPreset ?? '').split(',');
      if (loadSlider) loadSlider.value = load;
      if (capSlider) capSlider.value = cap;
      if (latSlider) latSlider.value = latency;
      runDecision();
    });
  });

  resetBtn?.addEventListener('click', () => {
    if (loadSlider) loadSlider.value = '420';
    if (capSlider) capSlider.value = '600';
    if (latSlider) latSlider.value = '24';
    if (logEl) logEl.innerHTML = '<div>[INIT] Steady baseline on core-1.</div>';
    runDecision(false);
  });

  renderStage(0);
  return () => stopAuto();
}

function mountFairScoreLab(): () => void {
  const durationEl = document.getElementById('lab-fs-duration') as HTMLInputElement | null;
  const amountEl = document.getElementById('lab-fs-amount') as HTMLInputElement | null;
  const rateEl = document.getElementById('lab-fs-rate') as HTMLInputElement | null;
  const creditsEl = document.querySelector<HTMLInputElement>('#lab-fs-credits');
  const savingsEl = document.getElementById('lab-fs-savings') as HTMLSelectElement | null;
  const groupEl = document.getElementById('lab-fs-group') as HTMLSelectElement | null;
  const durationVal = document.getElementById('lab-fs-duration-val');
  const amountVal = document.getElementById('lab-fs-amount-val');
  const rateVal = document.getElementById('lab-fs-rate-val');
  const creditsVal = document.getElementById('lab-fs-credits-val');
  const baselineRisk = document.getElementById('lab-fs-baseline-risk');
  const mitigatedRisk = document.getElementById('lab-fs-mitigated-risk');
  const riskVal = document.getElementById('lab-fs-risk-val');
  const bandVal = document.getElementById('lab-fs-band-val');
  const barsHost = document.getElementById('lab-fs-bars');
  const metricsHost = document.getElementById('lab-fs-metrics');
  const resetBtn = document.getElementById('lab-fs-reset');
  const modeBtns = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-lab-fs-mode]'));

  let mode: 'baseline' | 'mitigated' = 'mitigated';

  const render = () => {
    const input: FairScoreApplicantInput = {
      durationMonths: Number(durationEl?.value ?? 18),
      creditAmount: Number(amountEl?.value ?? 2400),
      installmentRate: Number(rateEl?.value ?? 2),
      savingsTier: (savingsEl?.value as FairScoreApplicantInput['savingsTier']) ?? 'moderate',
      existingCredits: Number(creditsEl?.value ?? 1),
      groupLabel: (groupEl?.value as FairScoreApplicantInput['groupLabel']) ?? 'Group A',
    };

    if (durationVal) durationVal.textContent = `${input.durationMonths} mo`;
    if (amountVal) amountVal.textContent = `${input.creditAmount} DM`;
    if (rateVal) rateVal.textContent = `${input.installmentRate} / 4`;
    if (creditsVal) creditsVal.textContent = String(input.existingCredits);

    const baseline = evaluateFairScoreTeachingModel(input, 'baseline');
    const mitigated = evaluateFairScoreTeachingModel(input, 'mitigated');
    const result = mode === 'baseline' ? baseline : mitigated;
    if (baselineRisk) baselineRisk.textContent = `${baseline.riskProbabilityPct}%`;
    if (mitigatedRisk) mitigatedRisk.textContent = `${mitigated.riskProbabilityPct}%`;
    if (riskVal) riskVal.textContent = `${result.riskProbabilityPct}%`;
    if (bandVal) bandVal.textContent = result.band;

    if (barsHost) {
      const existingFills = Array.from(barsHost.querySelectorAll<HTMLElement>('[data-fs-bar-fill]'));
      if (existingFills.length === result.contributions.length) {
        result.contributions.forEach((c, idx) => {
          const fill = existingFills[idx];
          const label = barsHost.querySelectorAll<HTMLElement>('[data-fs-bar-note]')[idx];
          if (fill) {
            fill.style.width = `${c.magnitudePct}%`;
            fill.style.background = c.direction === 'reduces-risk' ? '#22c55e' : '#ef4444';
          }
          if (label) {
            label.textContent = `${c.note} (${c.direction === 'reduces-risk' ? 'reduces risk' : 'increases risk'} · ${c.magnitudePct}%)`;
          }
        });
      } else {
        barsHost.innerHTML = result.contributions
          .map(
            (c) => `
            <div style="display:grid;gap:4px;">
              <div style="display:flex;justify-content:space-between;gap:0.5rem;font-size:0.82rem;">
                <strong>${c.feature}</strong>
                <span data-fs-bar-note style="color:var(--text-muted);">${c.note} (${c.direction === 'reduces-risk' ? 'reduces risk' : 'increases risk'} · ${c.magnitudePct}%)</span>
              </div>
              <div style="height:8px;border-radius:4px;background:rgba(255,255,255,0.08);overflow:hidden;">
                <div data-fs-bar-fill style="width:${c.magnitudePct}%;height:100%;transition:width 220ms cubic-bezier(0.16, 1, 0.3, 1);background:${c.direction === 'reduces-risk' ? '#22c55e' : '#ef4444'};"></div>
              </div>
            </div>`
          )
          .join('');
      }
    }

    if (metricsHost) {
      const m = result.groupMetrics;
      metricsHost.innerHTML = `
        <div class="stat-tile"><span class="stat-tile-label">Mode Accuracy / ROC-AUC</span><span class="stat-tile-value" style="font-size:1.15rem;">${m.accuracyPct}% / ${m.rocAucPct}%</span></div>
        <div class="stat-tile"><span class="stat-tile-label">Demographic Parity Δ</span><span class="stat-tile-value" style="font-size:1.15rem;">${m.demographicParityDiff.toFixed(2)}</span></div>
        <div class="stat-tile"><span class="stat-tile-label">Disparate Impact</span><span class="stat-tile-value" style="font-size:1.15rem;">${m.disparateImpactRatio.toFixed(2)}</span></div>
        <div class="stat-tile"><span class="stat-tile-label">Equal Opportunity Δ</span><span class="stat-tile-value" style="font-size:1.15rem;">${m.equalOpportunityDiff.toFixed(2)}</span></div>
      `;
    }
  };

  [durationEl, amountEl, rateEl, creditsEl, savingsEl, groupEl].forEach((el) =>
    el?.addEventListener('input', () => {
      setActiveArchitectureStage(2);
      render();
    })
  );

  modeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      mode = (btn.getAttribute('data-lab-fs-mode') as 'baseline' | 'mitigated') || 'mitigated';
      modeBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', String(active));
      });
      setActiveArchitectureStage(3);
      render();
    });
  });

  const applyPreset = (key: string) => {
    const p = FAIRSCORE_PRESETS[key] ?? FAIRSCORE_PRESETS.balanced;
    if (durationEl) durationEl.value = String(p.durationMonths);
    if (amountEl) amountEl.value = String(p.creditAmount);
    if (rateEl) rateEl.value = String(p.installmentRate);
    if (creditsEl) creditsEl.value = String(p.existingCredits);
    if (savingsEl) savingsEl.value = p.savingsTier;
    if (groupEl) groupEl.value = p.groupLabel;
  };
  document.querySelectorAll<HTMLButtonElement>('[data-lab-fs-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      applyPreset(btn.dataset.labFsPreset ?? 'balanced');
      setActiveArchitectureStage(1);
      render();
    });
  });

  resetBtn?.addEventListener('click', () => {
    applyPreset('balanced');
    mode = 'mitigated';
    modeBtns.forEach((b) => {
      const active = b.getAttribute('data-lab-fs-mode') === 'mitigated';
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-pressed', String(active));
    });
    setActiveArchitectureStage(0);
    render();
  });

  render();
  return () => {};
}

function mountWorkbenchLab(): () => void {
  const tabs = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-wb-tab]'));
  const activeBadge = document.getElementById('lab-wb-active-module');
  const fileEl = document.getElementById('lab-wb-file');
  const codeEl = document.getElementById('lab-wb-code');
  const channelEl = document.getElementById('lab-wb-channel');
  const stateEl = document.getElementById('lab-wb-state');
  const nodesEl = document.getElementById('lab-wb-nodes');
  const stageNote = document.getElementById('lab-wb-stage-note');
  const repo = document.querySelector<HTMLAnchorElement>('#lab-wb-repo');
  if (!nodesEl || !codeEl) return () => {};

  const selectModule = (key: keyof typeof WORKBENCH_MODULES) => {
    const spec = WORKBENCH_MODULES[key];
    if (!spec) return;
    tabs.forEach((tab) => {
      const active = tab.dataset.wbTab === key;
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-pressed', String(active));
    });

    if (activeBadge) activeBadge.textContent = spec.module;
    if (fileEl) fileEl.textContent = spec.file;
    if (channelEl) channelEl.textContent = spec.channel;
    if (stateEl) stateEl.textContent = spec.state;
    if (repo) repo.href = spec.repoUrl;

    const lines = spec.codeLines.map((line) => {
      const row = document.createElement('span');
      row.className = 'wb-code-line';
      const pattern = /("(?:[^"\\]|\\.)*"|#.*|\/\/.*|\b(?:def|return|override|fun|val|if|in|and|continue)\b)/g;
      let previous = 0;
      for (const match of line.matchAll(pattern)) {
        row.append(line.slice(previous, match.index));
        const token = document.createElement('span');
        token.textContent = match[0];
        token.className = match[0].startsWith('#') || match[0].startsWith('//') ? 'wb-comment'
          : match[0].startsWith('"') ? 'wb-string' : 'wb-keyword';
        row.append(token);
        previous = match.index + match[0].length;
      }
      row.append(line.slice(previous));
      return row;
    });
    codeEl.replaceChildren(...lines);

    const selectStage = (index: number) => {
      const stage = spec.stages[index];
      if (stageNote) stageNote.textContent = stage.summary;
      buttons.forEach((btn, idx) => {
        btn.classList.toggle('is-active', idx === index);
        btn.setAttribute('aria-pressed', String(idx === index));
      });
      lines.forEach((line, idx) => line.classList.toggle(
        'is-highlighted', idx >= stage.lines[0] && idx <= stage.lines[1],
      ));
    };

    const buttons = spec.stages.map((stage, index) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'filter-btn';
      btn.textContent = stage.label;
      btn.addEventListener('click', () => selectStage(index));
      return btn;
    });
    nodesEl.replaceChildren(...buttons);
    selectStage(0);
  };

  tabs.forEach((tab) => tab.addEventListener('click', () =>
    selectModule((tab.dataset.wbTab ?? 'cursorly') as keyof typeof WORKBENCH_MODULES)
  ));

  selectModule('cursorly');
  return () => {};
}

function mountSmartwatchLab(): () => void {
  const tabs = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-watch-shot]'));
  const display = document.getElementById('lab-watch-display');
  const img = document.querySelector<HTMLImageElement>('#lab-watch-img');
  const caption = document.getElementById('lab-watch-caption');
  const name = document.getElementById('lab-watch-name');
  const index = document.getElementById('lab-watch-index');
  const prevBtn = document.getElementById('lab-watch-prev');
  const nextBtn = document.getElementById('lab-watch-next');
  const resetBtn = document.getElementById('lab-watch-reset');
  if (!display || !img || !tabs.length) return () => {};

  let currentIdx = 0;
  let gesture: { id: number; x: number; y: number } | null = null;
  let transition: Animation | undefined;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  const selectIndex = (idx: number) => {
    const nextIdx = (idx + tabs.length) % tabs.length;
    const btn = tabs[nextIdx];
    if (nextIdx === currentIdx) return;
    currentIdx = nextIdx;

    tabs.forEach((tab, i) => {
      const active = i === nextIdx;
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-pressed', String(active));
    });

    img.src = btn.dataset.watchShot ?? img.src;
    img.alt = btn.dataset.watchAlt ?? '';
    if (caption) caption.textContent = btn.dataset.watchCaption ?? '';
    if (name) name.textContent = btn.textContent?.trim() ?? '';
    if (index) index.textContent = `${nextIdx + 1} / ${tabs.length}`;
    setActiveArchitectureStage(1);

    transition?.cancel();
    if (!reducedMotion.matches) {
      transition = img.animate([{ opacity: .55 }, { opacity: 1 }], { duration: 200, easing: 'ease-out' });
    }
  };

  tabs.forEach((btn, idx) => btn.addEventListener('click', () => selectIndex(idx)));
  prevBtn?.addEventListener('click', () => selectIndex(currentIdx - 1));
  nextBtn?.addEventListener('click', () => selectIndex(currentIdx + 1));
  resetBtn?.addEventListener('click', () => selectIndex(0));
  display.addEventListener('keydown', (event) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    selectIndex(currentIdx + (event.key === 'ArrowRight' ? 1 : -1));
  });
  display.addEventListener('pointerdown', (event) => {
    if (!event.isPrimary || event.button !== 0) return;
    gesture = { id: event.pointerId, x: event.clientX, y: event.clientY };
    display.setPointerCapture(event.pointerId);
  });
  display.addEventListener('pointerup', (event) => {
    if (gesture?.id !== event.pointerId) return;
    const dx = event.clientX - gesture.x;
    const dy = event.clientY - gesture.y;
    gesture = null;
    if (Math.abs(dx) > 38 && Math.abs(dx) > Math.abs(dy)) selectIndex(currentIdx + (dx < 0 ? 1 : -1));
  });
  display.addEventListener('pointercancel', () => { gesture = null; });
  return () => transition?.cancel();
}
