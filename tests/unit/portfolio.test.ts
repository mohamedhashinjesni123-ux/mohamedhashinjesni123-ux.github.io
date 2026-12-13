import { describe, expect, it } from 'vitest';
import {
  createInitialOverviewState,
  resetOverviewToAbout,
  selectOverviewProject,
  selectOverviewStage,
} from '../../src/scripts/home-overview';
import { validateCodingSnapshot, formatMetricValue } from '../../src/data/coding';
import {
  clampPitch,
  computeCompassTelemetry,
  DEFAULT_COMPASS_ANGLES,
  rotateAndProjectPoint,
} from '../../src/simulations/compasslink';
import { moveShip } from '../../src/simulations/compasslink-lab';
import { OneEuroFilter2D, SubpixelAccumulator } from '../../src/simulations/cursorly';
import { evaluateOrbitMigration } from '../../src/simulations/orbit';
import { evaluateFairScoreTeachingModel, FAIRSCORE_PRESETS } from '../../src/simulations/fairscore';
import { resolveLegacyFragment } from '../../src/scripts/legacy-anchors';

describe('Home SystemOverview state machine', () => {
  it('starts in about state and transitions cleanly between projects and stages', () => {
    const s0 = createInitialOverviewState();
    expect(s0.view).toBe('about');
    expect(s0.lastTriggerId).toBeNull();

    const s1 = selectOverviewProject(s0, 'compasslink');
    expect(s1.view).toBe('compasslink');
    expect(s1.activeStageIndex).toBe(0);
    expect(s1.lastTriggerId).toBe('compasslink');

    const s2 = selectOverviewStage(s1, 2, 4);
    expect(s2.activeStageIndex).toBe(2);

    const s3 = selectOverviewProject(s2, 'cursorly');
    expect(s3.view).toBe('cursorly');
    expect(s3.activeStageIndex).toBe(0);

    const s4 = resetOverviewToAbout(s3);
    expect(s4.view).toBe('about');
    expect(s4.lastTriggerId).toBe('cursorly');
  });
});

describe('Coding snapshot validation', () => {
  it('distinguishes valid zeroes from null/missing values and handles malformed payloads', () => {
    const validZero = validateCodingSnapshot({
      schemaVersion: 1,
      status: 'fresh',
      updatedAt: new Date().toISOString(),
      metrics: {
        totalSolved: 0,
        easySolved: 0,
        mediumSolved: 0,
        hardSolved: 0,
        contestRating: null,
        peakContestRating: null,
        contestsAttended: 0,
        globalRanking: null,
      },
    });
    expect(validZero.ok).toBe(true);
    expect(formatMetricValue(validZero.snapshot.metrics.totalSolved)).toBe('0');
    expect(formatMetricValue(validZero.snapshot.metrics.contestRating)).toBe('—');

    const malformed = validateCodingSnapshot('not-an-object');
    expect(malformed.ok).toBe(false);
    expect(malformed.snapshot.status).toBe('unavailable');

    const negativeMetric = validateCodingSnapshot({
      metrics: { totalSolved: -10, easySolved: 5 },
    });
    expect(negativeMetric.ok).toBe(false);
    expect(negativeMetric.snapshot.status).toBe('partial');
    expect(negativeMetric.snapshot.metrics.totalSolved).toBeNull();
  });
});

describe('CompassLink 3D math & telemetry', () => {
  it('dashes in the last direction and keeps movement inside the PC screen', () => {
    const start = { x: 50, y: 50, facing: 'Right' as const };
    const up = moveShip(start, 'Up');
    expect(moveShip(up, 'Dash')).toEqual({ x: 50, y: 25, facing: 'Up' });
    const edge = moveShip({ ...up, y: 5 }, 'Dash');
    expect(edge.y).toBe(0);
    expect(moveShip(edge, 'Up')).toEqual(edge);
    expect(moveShip({ x: 95, y: 50, facing: 'Right' }, 'Dash').x).toBe(100);
    expect(moveShip(edge, 'Center')).toEqual(start);
  });

  it('clamps pitch bounds and outputs deterministic bounded telemetry', () => {
    expect(clampPitch(5)).toBe(1.1);
    expect(clampPitch(-5)).toBe(-1.1);

    const telemetry = computeCompassTelemetry(DEFAULT_COMPASS_ANGLES);
    expect(telemetry.headingDeg).toBeGreaterThanOrEqual(0);
    expect(telemetry.headingDeg).toBeLessThan(360);
    expect(Math.hypot(telemetry.qw, telemetry.qz)).toBeLessThanOrEqual(1.01);

    const projected = rotateAndProjectPoint([0, 0, 0], DEFAULT_COMPASS_ANGLES, 340, 210);
    expect(projected[0]).toBeCloseTo(170, 2);
    expect(projected[1]).toBeCloseTo(105, 2);
  });
});

describe('Cursorly One Euro 2D filter & sub-pixel accumulator', () => {
  it('suppresses jitter and carries fractional sub-pixel motion into integer ticks', () => {
    const filter = new OneEuroFilter2D();
    const [x1, y1] = filter.filter(0.5, 0.5, 0.016, { minCutoff: 1.2, beta: 0.04 });
    expect(x1).toBe(0.5);
    expect(y1).toBe(0.5);

    const [x2] = filter.filter(0.7, 0.5, 0.016, { minCutoff: 1.2, beta: 0.04 });
    expect(x2).toBeGreaterThan(0.5);
    expect(x2).toBeLessThan(0.7);

    const acc = new SubpixelAccumulator();
    const step1 = acc.accumulate(0.45, 0.25);
    expect(step1.ix).toBe(0);
    const step2 = acc.accumulate(0.45, 0.25);
    expect(step2.ix).toBe(0);
    const step3 = acc.accumulate(0.45, 0.6);
    expect(step3.ix).toBe(1);
    expect(step3.iy).toBe(1);
  });
});

describe('ORBIT migration decision controller', () => {
  it('holds on core-1 under steady load and migrates to edge-chennai on surge or high latency', () => {
    const steady = evaluateOrbitMigration({
      forecastLoadRps: 420,
      capacityCapRps: 600,
      wanLatencyMs: 22,
    });
    expect(steady.placement).toBe('core-1');
    expect(steady.action).toBe('HOLD_CORE');

    const surge = evaluateOrbitMigration({
      forecastLoadRps: 710,
      capacityCapRps: 600,
      wanLatencyMs: 24,
    });
    expect(surge.placement).toBe('edge-chennai');
    expect(surge.action).toBe('PREDICTIVE_PREWARM_AND_MIGRATE');
  });
});

describe('FairScore educational model & legacy anchor map', () => {
  it('omits protected attributes and improves parity metrics in Fairlearn mode', () => {
    const base = evaluateFairScoreTeachingModel(FAIRSCORE_PRESETS.elevated, 'baseline');
    const mit = evaluateFairScoreTeachingModel(FAIRSCORE_PRESETS.elevated, 'mitigated');
    expect(base.contributions.some((c) => c.feature.toLowerCase().includes('group'))).toBe(false);
    expect(mit.groupMetrics.demographicParityDiff).toBeLessThan(
      base.groupMetrics.demographicParityDiff
    );
    expect(resolveLegacyFragment('#projects')).toBe('/projects/');
  });
});
