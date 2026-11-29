import rawSnapshot from './coding-snapshot.json';

export interface DifficultyBreakdown {
  totalSolved: number | null;
  easySolved: number | null;
  mediumSolved: number | null;
  hardSolved: number | null;
  contestRating: number | null;
  peakContestRating: number | null;
  contestsAttended: number | null;
  globalRanking: number | null;
  topPercentage: number | null;
}

export interface ContestEntry {
  title: string;
  date: string;
  rating: number;
  ranking: number | null;
}

export interface CodingSnapshot {
  schemaVersion: number;
  platform: string;
  profileUrl: string | null;
  username: string | null;
  status: 'fresh' | 'stale' | 'partial' | 'unavailable';
  statusReason: string;
  updatedAt: string | null;
  metrics: DifficultyBreakdown;
  contestHistory: ContestEntry[];
}

export interface SnapshotValidationResult {
  ok: boolean;
  snapshot: CodingSnapshot;
  warnings: string[];
}

function isNonNegativeNumberOrNull(val: unknown): val is number | null {
  if (val === null) return true;
  return typeof val === 'number' && Number.isFinite(val) && val >= 0;
}

export function validateCodingSnapshot(
  candidate: unknown,
  fallback?: CodingSnapshot
): SnapshotValidationResult {
  const warnings: string[] = [];

  const safeFallback: CodingSnapshot = fallback ?? {
    schemaVersion: 1,
    platform: 'LeetCode',
    profileUrl: null,
    username: null,
    status: 'unavailable',
    statusReason: 'LeetCode statistics are temporarily unavailable.',
    updatedAt: null,
    metrics: {
      totalSolved: null,
      easySolved: null,
      mediumSolved: null,
      hardSolved: null,
      contestRating: null,
      peakContestRating: null,
      contestsAttended: null,
      globalRanking: null,
      topPercentage: null,
    },
    contestHistory: [],
  };

  if (!candidate || typeof candidate !== 'object') {
    return {
      ok: false,
      snapshot: safeFallback,
      warnings: ['Snapshot payload is not an object.'],
    };
  }

  const obj = candidate as Record<string, unknown>;
  const metricsRaw = (obj.metrics && typeof obj.metrics === 'object' ? obj.metrics : {}) as Record<string, unknown>;

  const metricKeys: (keyof DifficultyBreakdown)[] = [
    'totalSolved',
    'easySolved',
    'mediumSolved',
    'hardSolved',
    'contestRating',
    'peakContestRating',
    'contestsAttended',
    'globalRanking',
    'topPercentage',
  ];

  const metrics: DifficultyBreakdown = { ...safeFallback.metrics };
  let validMetricCount = 0;
  let invalidMetricFound = false;

  for (const key of metricKeys) {
    const val = metricsRaw[key];
    if (isNonNegativeNumberOrNull(val)) {
      metrics[key] = val;
      if (val !== null) validMetricCount++;
    } else if (val !== undefined) {
      metrics[key] = null;
      invalidMetricFound = true;
      warnings.push(`Invalid value for metric "${key}" treated as unavailable.`);
    }
  }

  const updatedAt = typeof obj.updatedAt === 'string' && !Number.isNaN(Date.parse(obj.updatedAt))
    ? obj.updatedAt
    : null;

  let status: CodingSnapshot['status'] = 'unavailable';
  if (
    obj.status === 'fresh' ||
    obj.status === 'stale' ||
    obj.status === 'partial' ||
    obj.status === 'unavailable'
  ) {
    status = obj.status as CodingSnapshot['status'];
  }
  if (validMetricCount === 0) {
    status = 'unavailable';
  } else if (invalidMetricFound || validMetricCount < 4) {
    status = 'partial';
  } else if (updatedAt) {
    const ageDays = (Date.now() - Date.parse(updatedAt)) / (1000 * 60 * 60 * 24);
    if (ageDays > 30 && status === 'fresh') {
      status = 'stale';
      warnings.push('Snapshot timestamp is older than 30 days.');
    }
  }

  const profileUrl = typeof obj.profileUrl === 'string' && obj.profileUrl.startsWith('https://')
    ? obj.profileUrl
    : null;

  const username = typeof obj.username === 'string' && obj.username.trim().length > 0
    ? obj.username.trim()
    : null;

  const contestHistory: ContestEntry[] = Array.isArray(obj.contestHistory)
    ? obj.contestHistory
        .filter((item): item is ContestEntry =>
          Boolean(
            item &&
            typeof item === 'object' &&
            typeof (item as ContestEntry).title === 'string' &&
            typeof (item as ContestEntry).date === 'string' &&
            Number.isFinite(Date.parse((item as ContestEntry).date)) &&
            (item as ContestEntry).rating !== null &&
            isNonNegativeNumberOrNull((item as ContestEntry).rating) &&
            isNonNegativeNumberOrNull((item as ContestEntry).ranking)
          )
        )
    : [];

  return {
    ok: !invalidMetricFound,
    warnings,
    snapshot: {
      schemaVersion: typeof obj.schemaVersion === 'number' ? obj.schemaVersion : 1,
      platform: typeof obj.platform === 'string' ? obj.platform : 'LeetCode',
      profileUrl,
      username,
      status,
      statusReason:
        typeof obj.statusReason === 'string' && obj.statusReason.trim()
          ? obj.statusReason
          : safeFallback.statusReason,
      updatedAt,
      metrics,
      contestHistory,
    },
  };
}

export function formatMetricValue(val: number | null, suffix = ''): string {
  if (val === null) return '—';
  return `${val.toLocaleString('en-US')}${suffix}`;
}

export const CODING_SNAPSHOT: CodingSnapshot = validateCodingSnapshot(rawSnapshot).snapshot;
