export type CursorlyTransport = 'WebSocket' | 'ADB Kernel' | 'BLE HID';

export interface OneEuroParams {
  minCutoff: number;
  beta: number;
  dCutoff?: number;
}

class OneEuroFilter1D {
  private prevX: number | null = null;
  private prevDx = 0;

  private alpha(cutoff: number, dt: number): number {
    const tau = 1.0 / (2 * Math.PI * Math.max(cutoff, 0.001));
    return 1.0 / (1.0 + tau / Math.max(dt, 0.001));
  }

  filter(x: number, dt: number, params: OneEuroParams): number {
    if (this.prevX === null) {
      this.prevX = x;
      this.prevDx = 0;
      return x;
    }

    const dx = (x - this.prevX) / Math.max(dt, 0.001);
    const aD = this.alpha(params.dCutoff ?? 1.0, dt);
    const edx = aD * dx + (1 - aD) * this.prevDx;
    const cutoff = params.minCutoff + params.beta * Math.abs(edx);
    const a = this.alpha(cutoff, dt);
    const filtered = a * x + (1 - a) * this.prevX;

    this.prevX = filtered;
    this.prevDx = edx;
    return filtered;
  }

  reset(): void {
    this.prevX = null;
    this.prevDx = 0;
  }
}

export class OneEuroFilter2D {
  private fx = new OneEuroFilter1D();
  private fy = new OneEuroFilter1D();

  filter(x: number, y: number, dt: number, params: OneEuroParams): [number, number] {
    return [this.fx.filter(x, dt, params), this.fy.filter(y, dt, params)];
  }

  reset(): void {
    this.fx.reset();
    this.fy.reset();
  }
}

export class SubpixelAccumulator {
  private remX = 0;
  private remY = 0;

  accumulate(dx: number, dy: number): { ix: number; iy: number; remX: number; remY: number } {
    this.remX += dx;
    this.remY += dy;
    const ix = Math.trunc(this.remX);
    const iy = Math.trunc(this.remY);
    this.remX -= ix;
    this.remY -= iy;
    return {
      ix,
      iy,
      remX: Number(this.remX.toFixed(3)),
      remY: Number(this.remY.toFixed(3)),
    };
  }

  reset(): void {
    this.remX = 0;
    this.remY = 0;
  }
}

export const CURSORLY_SAMPLE_TRACE: ReadonlyArray<{ x: number; y: number }> = Array.from(
  { length: 40 },
  (_, idx) => {
    const t = (idx / 39) * Math.PI * 2;
    const jitter = idx % 2 === 0 ? 0.012 : -0.012;
    return {
      x: 0.5 + Math.cos(t) * 0.28 + jitter,
      y: 0.5 + Math.sin(t * 1.5) * 0.22 - jitter * 0.8,
    };
  }
);

export interface CursorlyReadout {
  transport: CursorlyTransport;
  rawX: number;
  rawY: number;
  smoothX: number;
  smoothY: number;
  dxPx: number;
  dyPx: number;
  subpixelRemX: number;
  subpixelRemY: number;
  packetBytes: number;
  traceHistory: ReadonlyArray<{ rawX: number; smoothX: number }>;
}

export interface CursorlyMountOptions {
  surface: HTMLElement;
  pointerEl: HTMLElement;
  rawDotEl?: HTMLElement | null;
  params?: OneEuroParams;
  transport?: CursorlyTransport;
  autoDemo?: boolean;
  inputMode?: 'hover' | 'trackpad';
  onUpdate?: (readout: CursorlyReadout) => void;
}

export interface CursorlyController {
  setTransport: (transport: CursorlyTransport) => void;
  setParams: (params: Partial<OneEuroParams>) => void;
  nudge: (dxNorm: number, dyNorm: number) => void;
  replaySample: () => void;
  reset: () => void;
  destroy: () => void;
}

export function mountCursorlySimulator(options: CursorlyMountOptions): CursorlyController {
  const { surface, pointerEl, rawDotEl, onUpdate } = options;
  const isTrackpad = options.inputMode === 'trackpad';
  const prefersReducedMotion = () =>
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let params: OneEuroParams = {
    minCutoff: options.params?.minCutoff ?? 1.2,
    beta: options.params?.beta ?? 0.04,
    dCutoff: 1.0,
  };
  let transport: CursorlyTransport = options.transport ?? 'WebSocket';

  const filter = new OneEuroFilter2D();
  const accumulator = new SubpixelAccumulator();

  let rawX = 0.5;
  let rawY = 0.48;
  let smoothX = 0.5;
  let smoothY = 0.48;
  let pointerInside = false;
  let drag: { pointerId: number; x: number; y: number } | null = null;
  let autoDemo = options.autoDemo ?? !prefersReducedMotion();
  let replayIndex: number | null = null;
  let isInViewport = true;
  let rafId: number | null = null;
  let replayTimer: number | null = null;
  let destroyed = false;
  const traceHistory: Array<{ rawX: number; smoothX: number }> = [
    { rawX: 0.5, smoothX: 0.5 },
  ];

  const packetSizes: Record<CursorlyTransport, number> = {
    WebSocket: 18,
    'ADB Kernel': 18,
    'BLE HID': 6,
  };

  const emit = (dxPx: number, dyPx: number) => {
    const acc = accumulator.accumulate(dxPx, dyPx);
    traceHistory.push({ rawX, smoothX });
    if (traceHistory.length > 28) traceHistory.shift();
    const xPct = `${(smoothX * 100).toFixed(2)}%`;
    const yPct = `${(smoothY * 100).toFixed(2)}%`;
    pointerEl.style.left = xPct;
    pointerEl.style.top = yPct;

    if (rawDotEl) {
      rawDotEl.style.left = `${(rawX * 100).toFixed(2)}%`;
      rawDotEl.style.top = `${(rawY * 100).toFixed(2)}%`;
    }

    if (onUpdate) {
      onUpdate({
        transport,
        rawX: Number(rawX.toFixed(3)),
        rawY: Number(rawY.toFixed(3)),
        smoothX: Number(smoothX.toFixed(3)),
        smoothY: Number(smoothY.toFixed(3)),
        dxPx: Number(dxPx.toFixed(2)),
        dyPx: Number(dyPx.toFixed(2)),
        subpixelRemX: acc.remX,
        subpixelRemY: acc.remY,
        packetBytes: packetSizes[transport],
        traceHistory: traceHistory.slice(),
      });
    }
  };

  const stepFilter = (dt: number) => {
    const prevX = smoothX;
    const prevY = smoothY;
    const [fx, fy] = filter.filter(rawX, rawY, dt, params);
    smoothX = Math.min(0.94, Math.max(0.06, fx));
    smoothY = Math.min(0.88, Math.max(0.1, fy));
    const dxPx = (smoothX - prevX) * 160;
    const dyPx = (smoothY - prevY) * 160;
    emit(dxPx, dyPx);
  };

  const stopRaf = () => {
    if (rafId !== null) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
    }
  };

  const shouldAnimate = () => !prefersReducedMotion() && (isTrackpad
    ? replayIndex === null && Math.abs(rawX - smoothX) + Math.abs(rawY - smoothY) > 0.0005
    : pointerInside || autoDemo);

  const tick = (now: number) => {
    rafId = null;
    if (destroyed || !isInViewport || document.hidden) return;

    if (!pointerInside && autoDemo && replayIndex === null && !prefersReducedMotion()) {
      const t = now * 0.0015;
      rawX = 0.5 + Math.cos(t) * 0.19;
      rawY = 0.48 + Math.sin(t * 1.4) * 0.14;
    }

    if (replayIndex === null) stepFilter(0.016);
    if (shouldAnimate()) {
      rafId = window.requestAnimationFrame(tick);
    }
  };

  const ensureRunning = () => {
    if (!destroyed && isInViewport && !document.hidden && rafId === null && shouldAnimate()) {
      rafId = window.requestAnimationFrame(tick);
    }
  };

  const stopReplay = () => {
    if (replayTimer !== null) window.clearInterval(replayTimer);
    replayTimer = null;
    replayIndex = null;
  };

  const clearDrag = () => {
    if (!drag) return;
    const { pointerId } = drag;
    drag = null;
    surface.classList.remove('is-dragging');
    if (surface.hasPointerCapture(pointerId)) surface.releasePointerCapture(pointerId);
  };

  const onPointerEnter = () => {
    pointerInside = true;
    ensureRunning();
  };

  const onPointerLeave = () => {
    pointerInside = false;
  };

  const onPointerDown = (event: PointerEvent) => {
    if (drag || !event.isPrimary || event.button !== 0) return;
    stopReplay();
    autoDemo = false;
    surface.setPointerCapture(event.pointerId);
    drag = { pointerId: event.pointerId, x: event.clientX, y: event.clientY };
    surface.classList.add('is-dragging');
  };

  const onPointerEnd = (event: PointerEvent) => {
    if (drag?.pointerId === event.pointerId) clearDrag();
  };

  const setRawPosition = (x: number, y: number) => {
    rawX = Math.min(0.94, Math.max(0.06, x));
    rawY = Math.min(0.88, Math.max(0.1, y));
  };

  const onPointerMove = (e: PointerEvent) => {
    if (replayIndex !== null) return;
    if (isTrackpad && drag?.pointerId !== e.pointerId) return;

    const rect = surface.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    if (drag) {
      setRawPosition(rawX + (e.clientX - drag.x) / rect.width, rawY + (e.clientY - drag.y) / rect.height);
      drag.x = e.clientX;
      drag.y = e.clientY;
    } else {
      setRawPosition((e.clientX - rect.left) / rect.width, (e.clientY - rect.top) / rect.height);
    }

    if (prefersReducedMotion()) stepFilter(0.016);
    else if (isTrackpad) ensureRunning();
  };

  const listeners = new AbortController();
  const eventOptions = { signal: listeners.signal };
  if (isTrackpad) {
    surface.addEventListener('pointerdown', onPointerDown, eventOptions);
    surface.addEventListener('pointerup', onPointerEnd, eventOptions);
    surface.addEventListener('pointercancel', onPointerEnd, eventOptions);
    surface.addEventListener('lostpointercapture', onPointerEnd, eventOptions);
  } else {
    surface.addEventListener('pointerenter', onPointerEnter, eventOptions);
    surface.addEventListener('pointerleave', onPointerLeave, eventOptions);
  }
  surface.addEventListener('pointermove', onPointerMove, eventOptions);

  const onVisibility = () => {
    if (document.hidden) stopRaf();
    else ensureRunning();
  };
  document.addEventListener('visibilitychange', onVisibility, eventOptions);

  let io: IntersectionObserver | null = null;
  if ('IntersectionObserver' in window) {
    io = new IntersectionObserver(
      (entries) => {
        isInViewport = entries[0]?.isIntersecting ?? true;
        if (isInViewport) ensureRunning();
        else stopRaf();
      },
      { threshold: 0.05 }
    );
    io.observe(surface);
  }

  emit(0, 0);
  ensureRunning();

  return {
    setTransport(next) {
      transport = next;
      emit(0, 0);
    },
    setParams(next) {
      params = { ...params, ...next };
      stepFilter(0.016);
    },
    nudge(dxNorm, dyNorm) {
      autoDemo = false;
      setRawPosition(rawX + dxNorm, rawY + dyNorm);
      stepFilter(0.016);
      if (isTrackpad) ensureRunning();
    },
    replaySample() {
      stopReplay();
      autoDemo = false;
      replayIndex = 0;
      replayTimer = window.setInterval(() => {
        if (destroyed || replayIndex === null) return;
        const pt = CURSORLY_SAMPLE_TRACE[replayIndex];
        if (!pt) {
          stopReplay();
          return;
        }
        rawX = pt.x;
        rawY = pt.y;
        stepFilter(0.024);
        replayIndex++;
      }, 45);
    },
    reset() {
      clearDrag();
      stopReplay();
      filter.reset();
      accumulator.reset();
      traceHistory.length = 0;
      traceHistory.push({ rawX: 0.5, smoothX: 0.5 });
      rawX = 0.5;
      rawY = 0.48;
      smoothX = 0.5;
      smoothY = 0.48;
      autoDemo = options.autoDemo ?? !prefersReducedMotion();
      emit(0, 0);
      ensureRunning();
    },
    destroy() {
      destroyed = true;
      stopRaf();
      clearDrag();
      stopReplay();
      io?.disconnect();
      listeners.abort();
    },
  };
}
