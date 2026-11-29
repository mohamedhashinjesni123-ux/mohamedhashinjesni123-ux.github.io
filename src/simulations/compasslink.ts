export interface CompassAngles {
  yaw: number; // radians
  pitch: number; // radians
  roll: number; // radians
}

export interface CompassTelemetry {
  headingDeg: number;
  pitchDeg: number;
  rollDeg: number;
  qw: number;
  qz: number;
}

export const DEFAULT_COMPASS_ANGLES: CompassAngles = {
  yaw: 0.48,
  pitch: -0.32,
  roll: 0.16,
};

export function clampPitch(pitch: number): number {
  return Math.max(-1.1, Math.min(1.1, pitch));
}

export function degToRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

export function radToDeg(rad: number): number {
  return (rad * 180) / Math.PI;
}

export function computeCompassTelemetry(angles: CompassAngles): CompassTelemetry {
  const headingDeg = (((radToDeg(angles.yaw) + 142) % 360) + 360) % 360;
  const pitchDeg = radToDeg(angles.pitch);
  const rollDeg = radToDeg(angles.roll);

  // Simplified yaw+pitch quaternion readout matching the baseline CompassLink visualization
  const qw = Math.cos(angles.yaw * 0.5) * Math.cos(angles.pitch * 0.5);
  const qz = Math.sin(angles.yaw * 0.5) * Math.cos(angles.pitch * 0.5);

  return {
    headingDeg: Number(headingDeg.toFixed(1)),
    pitchDeg: Number(pitchDeg.toFixed(1)),
    rollDeg: Number(rollDeg.toFixed(1)),
    qw: Number(qw.toFixed(2)),
    qz: Number(qz.toFixed(2)),
  };
}

export function rotateAndProjectPoint(
  point: readonly [number, number, number],
  angles: CompassAngles,
  width: number,
  height: number,
  fov = 340
): [number, number, number] {
  const [x, y, z] = point;

  const cz = Math.cos(angles.roll);
  const sz = Math.sin(angles.roll);
  const x1 = x * cz - y * sz;
  const y1 = x * sz + y * cz;
  const z1 = z;

  const cx = Math.cos(angles.pitch);
  const sx = Math.sin(angles.pitch);
  const y2 = y1 * cx - z1 * sx;
  const z2 = y1 * sx + z1 * cx;
  const x2 = x1;

  const cy = Math.cos(angles.yaw);
  const sy = Math.sin(angles.yaw);
  const x3 = x2 * cy + z2 * sy;
  const z3 = -x2 * sy + z2 * cy;
  const y3 = y2;

  const scale = fov / (fov + z3 + 90);
  return [width / 2 + x3 * scale, height / 2 + y3 * scale, z3];
}

export type CompassAxisKey = 'pitch' | 'roll' | 'yaw' | null;

export interface CompassCanvasOptions {
  canvas: HTMLCanvasElement;
  logicalWidth?: number;
  logicalHeight?: number;
  autoOrbit?: boolean;
  onTelemetry?: (telemetry: CompassTelemetry, angles: CompassAngles) => void;
}

export interface CompassController {
  setAngles: (angles: Partial<CompassAngles>) => void;
  setActiveAxis: (axis: CompassAxisKey) => void;
  setAutoOrbit: (enabled: boolean) => void;
  reset: () => void;
  destroy: () => void;
}

export function mountCompassCanvas(options: CompassCanvasOptions): CompassController {
  const { canvas, logicalWidth = 340, logicalHeight = 210, onTelemetry } = options;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return {
      setAngles: () => {},
      setActiveAxis: () => {},
      setAutoOrbit: () => {},
      reset: () => {},
      destroy: () => {},
    };
  }

  const prefersReducedMotion = () =>
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let angles: CompassAngles = { ...DEFAULT_COMPASS_ANGLES };
  let activeAxis: CompassAxisKey = null;
  let velYaw = 0;
  let velPitch = 0;
  let isDragging = false;
  let autoOrbit = options.autoOrbit ?? !prefersReducedMotion();
  let isInViewport = true;
  let rafId: number | null = null;
  let lastPointer = { x: 0, y: 0 };
  let lastTime = 0;
  let destroyed = false;

  const syncCanvasDpr = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = logicalWidth * dpr;
    canvas.height = logicalHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  const w = 38;
  const h = 74;
  const d = 5.5;
  const vertices: ReadonlyArray<readonly [number, number, number]> = [
    [-w, -h, -d],
    [w, -h, -d],
    [w, h, -d],
    [-w, h, -d],
    [-w, -h, d],
    [w, -h, d],
    [w, h, d],
    [-w, h, d],
  ];
  const sw = 32;
  const sh = 63;
  const screenVerts: ReadonlyArray<readonly [number, number, number]> = [
    [-sw, -sh, d + 0.5],
    [sw, -sh, d + 0.5],
    [sw, sh, d + 0.5],
    [-sw, sh, d + 0.5],
  ];
  const edges: ReadonlyArray<readonly [number, number]> = [
    [0, 1],
    [1, 2],
    [2, 3],
    [3, 0],
    [4, 5],
    [5, 6],
    [6, 7],
    [7, 4],
    [0, 4],
    [1, 5],
    [2, 6],
    [3, 7],
  ];

  const drawFrame = () => {
    if (destroyed) return;
    const isLight = document.documentElement.getAttribute('data-theme') === 'light';
    ctx.clearRect(0, 0, logicalWidth, logicalHeight);

    // Base concentric reference grid rings matching the mockup
    const cx = logicalWidth / 2;
    const cy = logicalHeight / 2 + 44;
    for (let r = 1; r <= 3; r++) {
      ctx.beginPath();
      ctx.ellipse(cx, cy, r * 34, r * 10, 0, 0, Math.PI * 2);
      ctx.strokeStyle = isLight ? 'rgba(220, 38, 38, 0.16)' : 'rgba(248, 113, 113, 0.16)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    const proj = vertices.map((p) => rotateAndProjectPoint(p, angles, logicalWidth, logicalHeight));
    const projScreen = screenVerts.map((p) =>
      rotateAndProjectPoint(p, angles, logicalWidth, logicalHeight)
    );

    // Coordinate axes (X, Y, Z)
    const origin = rotateAndProjectPoint([0, 0, 0], angles, logicalWidth, logicalHeight);
    const xAxis = rotateAndProjectPoint([-82, 0, 0], angles, logicalWidth, logicalHeight);
    const yAxis = rotateAndProjectPoint([82, 0, 0], angles, logicalWidth, logicalHeight);
    const zAxis = rotateAndProjectPoint([0, -96, 0], angles, logicalWidth, logicalHeight);

    const drawAxis = (end: [number, number, number], label: string, accent: boolean) => {
      ctx.beginPath();
      ctx.moveTo(origin[0], origin[1]);
      ctx.lineTo(end[0], end[1]);
      ctx.strokeStyle = accent
        ? isLight
          ? '#dc2626'
          : '#ef4444'
        : isLight
          ? 'rgba(17, 17, 20, 0.45)'
          : 'rgba(245, 245, 247, 0.45)';
      ctx.lineWidth = accent ? 1.8 : 1.2;
      ctx.stroke();

      ctx.fillStyle = accent
        ? isLight
          ? '#dc2626'
          : '#f87171'
        : isLight
          ? '#4b5563'
          : '#a1a1aa';
      ctx.font = '600 11px "JetBrains Mono", monospace';
      ctx.fillText(label, end[0] + 4, end[1] + 4);
    };

    drawAxis(xAxis, 'X', activeAxis === 'pitch');
    drawAxis(yAxis, 'Y', activeAxis === 'roll');
    drawAxis(zAxis, 'Z', activeAxis === null || activeAxis === 'yaw');

    // Screen plane
    ctx.beginPath();
    ctx.moveTo(projScreen[0][0], projScreen[0][1]);
    for (let i = 1; i < projScreen.length; i++) {
      ctx.lineTo(projScreen[i][0], projScreen[i][1]);
    }
    ctx.closePath();
    ctx.fillStyle = isLight ? 'rgba(220, 38, 38, 0.09)' : 'rgba(20, 18, 22, 0.85)';
    ctx.fill();
    ctx.strokeStyle = isLight ? 'rgba(185, 28, 28, 0.65)' : 'rgba(239, 68, 68, 0.72)';
    ctx.lineWidth = 1.25;
    ctx.stroke();

    // Wireframe phone chassis
    ctx.beginPath();
    edges.forEach(([a, b]) => {
      ctx.moveTo(proj[a][0], proj[a][1]);
      ctx.lineTo(proj[b][0], proj[b][1]);
    });
    ctx.strokeStyle = isLight ? 'rgba(17, 17, 20, 0.85)' : 'rgba(245, 245, 247, 0.82)';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Center crosshair reticle on screen
    ctx.beginPath();
    ctx.arc(origin[0], origin[1], 7, 0, Math.PI * 2);
    ctx.moveTo(origin[0] - 12, origin[1]);
    ctx.lineTo(origin[0] + 12, origin[1]);
    ctx.moveTo(origin[0], origin[1] - 12);
    ctx.lineTo(origin[0], origin[1] + 12);
    ctx.strokeStyle = isLight ? 'rgba(220, 38, 38, 0.7)' : 'rgba(248, 113, 113, 0.78)';
    ctx.lineWidth = 1;
    ctx.stroke();

    if (onTelemetry) {
      onTelemetry(computeCompassTelemetry(angles), { ...angles });
    }
  };

  const stopRaf = () => {
    if (rafId !== null) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
    }
  };

  const tick = (ts: number) => {
    rafId = null;
    if (destroyed || !isInViewport || document.hidden) {
      lastTime = 0;
      return;
    }

    const dt = lastTime ? Math.min(0.05, (ts - lastTime) / 1000) : 0.016;
    lastTime = ts;

    if (!isDragging && autoOrbit && !prefersReducedMotion()) {
      angles.yaw += dt * 0.45 + velYaw;
      angles.pitch = clampPitch(angles.pitch + velPitch);
      velYaw *= 0.92;
      velPitch *= 0.92;
      if (Math.abs(velPitch) < 0.0005) {
        angles.pitch += (-0.28 + Math.sin(ts * 0.0011) * 0.14 - angles.pitch) * 0.06;
      }
      angles.roll = Math.cos(ts * 0.0009) * 0.14;
    }

    drawFrame();
    if (autoOrbit && !prefersReducedMotion()) {
      rafId = window.requestAnimationFrame(tick);
    }
  };

  const ensureRunning = () => {
    if (!destroyed && autoOrbit && !prefersReducedMotion() && isInViewport && !document.hidden && !rafId) {
      rafId = window.requestAnimationFrame(tick);
    }
  };

  const onPointerDown = (e: PointerEvent) => {
    isDragging = true;
    velYaw = 0;
    velPitch = 0;
    lastPointer = { x: e.clientX, y: e.clientY };
    if (canvas.setPointerCapture) {
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch {
        // Ignore in synthetic tests
      }
    }
  };

  const onPointerMove = (e: PointerEvent) => {
    if (!isDragging) return;
    const dx = e.clientX - lastPointer.x;
    const dy = e.clientY - lastPointer.y;
    lastPointer = { x: e.clientX, y: e.clientY };
    velYaw = dx * 0.012;
    velPitch = dy * 0.012;
    angles.yaw += velYaw;
    angles.pitch = clampPitch(angles.pitch + velPitch);
    drawFrame();
  };

  const onPointerStop = () => {
    isDragging = false;
  };

  const onResize = () => {
    syncCanvasDpr();
    drawFrame();
  };

  const onVisibility = () => {
    if (document.hidden) stopRaf();
    else ensureRunning();
  };

  const onThemeChange = () => drawFrame();

  syncCanvasDpr();
  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerStop);
  canvas.addEventListener('pointercancel', onPointerStop);
  window.addEventListener('resize', onResize, { passive: true });
  document.addEventListener('visibilitychange', onVisibility);
  document.addEventListener('portfolio:themechange', onThemeChange);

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
    io.observe(canvas);
  }

  drawFrame();
  ensureRunning();

  return {
    setAngles(next) {
      if (typeof next.yaw === 'number') angles.yaw = next.yaw;
      if (typeof next.pitch === 'number') angles.pitch = clampPitch(next.pitch);
      if (typeof next.roll === 'number') angles.roll = next.roll;
      drawFrame();
    },
    setActiveAxis(axis) {
      activeAxis = axis;
      drawFrame();
    },
    setAutoOrbit(enabled) {
      autoOrbit = enabled;
      if (enabled) ensureRunning();
      else stopRaf();
    },
    reset() {
      angles = { ...DEFAULT_COMPASS_ANGLES };
      activeAxis = null;
      velYaw = 0;
      velPitch = 0;
      drawFrame();
    },
    destroy() {
      destroyed = true;
      stopRaf();
      io?.disconnect();
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerStop);
      canvas.removeEventListener('pointercancel', onPointerStop);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', onVisibility);
      document.removeEventListener('portfolio:themechange', onThemeChange);
    },
  };
}
