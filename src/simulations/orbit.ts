export interface OrbitStageInfo {
  index: number;
  label: string;
  src: string;
  alt: string;
  badge: string;
  caption: string;
  activeNode: 'core-1' | 'edge-chennai';
  p95LatencyMs: number;
}

export const ORBIT_RECORDED_STAGES: OrbitStageInfo[] = [
  {
    index: 0,
    label: '1. Steady',
    src: '/assets/projects/orbit/frame-1.webp',
    alt: 'ORBIT Edge-Core workload orchestrator steady state with inference-api on core-1',
    badge: '1 / 4 · Steady State',
    caption: 'inference-api running on core-1',
    activeNode: 'core-1',
    p95LatencyMs: 28.4,
  },
  {
    index: 1,
    label: '2. Surge',
    src: '/assets/projects/orbit/frame-2.webp',
    alt: 'ORBIT surge forecast showing chennai spike expected above capacity cap',
    badge: '2 / 4 · Surge Forecast',
    caption: 'Chennai +60s forecast exceeds 600 cap',
    activeNode: 'core-1',
    p95LatencyMs: 41.2,
  },
  {
    index: 2,
    label: '3. Migrate',
    src: '/assets/projects/orbit/frame-3.webp',
    alt: 'ORBIT rolling migration moving inference-api from core-1 to edge-chennai with zero dropped requests',
    badge: '3 / 4 · Core → Edge',
    caption: 'PREDICTIVE_PREWARM: core-1 → edge-chennai',
    activeNode: 'edge-chennai',
    p95LatencyMs: 14.6,
  },
  {
    index: 3,
    label: '4. Settled',
    src: '/assets/projects/orbit/frame-5.webp',
    alt: 'ORBIT stabilized edge-chennai serving inference-api with improved 9.2ms p95 latency',
    badge: '4 / 4 · SLA Stabilized',
    caption: 'inference-api active on edge-chennai (9.2ms p95)',
    activeNode: 'edge-chennai',
    p95LatencyMs: 9.2,
  },
];

export interface OrbitConditionInput {
  forecastLoadRps: number;
  capacityCapRps: number;
  wanLatencyMs: number;
}

export interface OrbitMigrationDecision {
  placement: 'core-1' | 'edge-chennai';
  action: 'HOLD_CORE' | 'PREDICTIVE_PREWARM_AND_MIGRATE';
  stageIndex: number;
  modeledP95Ms: number;
  reason: string;
}

export function evaluateOrbitMigration(input: OrbitConditionInput): OrbitMigrationDecision {
  const load = Math.max(50, Math.min(1200, input.forecastLoadRps));
  const cap = Math.max(200, Math.min(1000, input.capacityCapRps));
  const wanMs = Math.max(5, Math.min(180, input.wanLatencyMs));

  const overCap = load > cap;
  const highWanPenalty = wanMs >= 45;

  if (overCap || highWanPenalty) {
    const modeledP95Ms = Number((8.5 + wanMs * 0.04 + (load / cap) * 1.4).toFixed(1));
    const trigger = overCap
      ? `Forecast load (${load} rps) exceeded capacity cap (${cap} rps)`
      : `WAN netem latency (${wanMs} ms) exceeded SLA threshold (45 ms)`;

    return {
      placement: 'edge-chennai',
      action: 'PREDICTIVE_PREWARM_AND_MIGRATE',
      stageIndex: load > cap * 1.12 ? 3 : 2,
      modeledP95Ms,
      reason: `${trigger}; controller triggered PREDICTIVE_PREWARM from core-1 to edge-chennai.`,
    };
  }

  const modeledP95Ms = Number((12.0 + wanMs * 0.65 + (load / cap) * 6.0).toFixed(1));
  return {
    placement: 'core-1',
    action: 'HOLD_CORE',
    stageIndex: load > cap * 0.85 ? 1 : 0,
    modeledP95Ms,
    reason: `Load (${load}/${cap} rps) and WAN latency (${wanMs} ms) remain within core-1 SLA budget.`,
  };
}
