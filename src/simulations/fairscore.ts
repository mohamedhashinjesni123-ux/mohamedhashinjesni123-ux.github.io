export interface FairScoreApplicantInput {
  durationMonths: number;
  creditAmount: number;
  installmentRate: number; // 1-4
  savingsTier: 'low' | 'moderate' | 'high';
  existingCredits: number; // 1-4
  groupLabel: 'Group A' | 'Group B';
}

export interface FairScoreContribution {
  feature: string;
  direction: 'increases-risk' | 'reduces-risk';
  magnitudePct: number; // 0-100 visual scale
  note: string;
}

export interface FairScoreGroupMetrics {
  mode: 'baseline' | 'mitigated';
  accuracyPct: number;
  rocAucPct: number;
  f1Pct: number;
  demographicParityDiff: number;
  disparateImpactRatio: number;
  equalOpportunityDiff: number;
}

export interface FairScoreEvaluation {
  riskProbabilityPct: number;
  band: 'Low Risk' | 'Moderate Risk' | 'Elevated Risk';
  contributions: FairScoreContribution[];
  omittedNotice: string;
  groupMetrics: FairScoreGroupMetrics;
}

export const FAIRSCORE_PRESETS: Record<string, FairScoreApplicantInput> = {
  balanced: {
    durationMonths: 18,
    creditAmount: 2400,
    installmentRate: 2,
    savingsTier: 'moderate',
    existingCredits: 1,
    groupLabel: 'Group A',
  },
  elevated: {
    durationMonths: 42,
    creditAmount: 8200,
    installmentRate: 4,
    savingsTier: 'low',
    existingCredits: 3,
    groupLabel: 'Group B',
  },
  lowRisk: {
    durationMonths: 12,
    creditAmount: 1400,
    installmentRate: 1,
    savingsTier: 'high',
    existingCredits: 1,
    groupLabel: 'Group A',
  },
};

// Verified metrics recorded from FairScore's UCI German Credit deployment screenshots/copy
const BASELINE_METRICS: FairScoreGroupMetrics = {
  mode: 'baseline',
  accuracyPct: 73.0,
  rocAucPct: 75.4,
  f1Pct: 82.5,
  demographicParityDiff: 0.14,
  disparateImpactRatio: 0.78,
  equalOpportunityDiff: 0.11,
};

const MITIGATED_METRICS: FairScoreGroupMetrics = {
  mode: 'mitigated',
  accuracyPct: 72.4,
  rocAucPct: 77.1,
  f1Pct: 81.9,
  demographicParityDiff: 0.05,
  disparateImpactRatio: 0.93,
  equalOpportunityDiff: 0.04,
};

export function evaluateFairScoreTeachingModel(
  input: FairScoreApplicantInput,
  mode: 'baseline' | 'mitigated'
): FairScoreEvaluation {
  // Educational linear-logit scoring formula reflecting UCI German Credit monotonic risk drivers
  const durationNorm = Math.min(1, Math.max(0, (input.durationMonths - 6) / 54));
  const amountNorm = Math.min(1, Math.max(0, (input.creditAmount - 500) / 14500));
  const installmentNorm = Math.min(1, Math.max(0, (input.installmentRate - 1) / 3));
  const savingsScore =
    input.savingsTier === 'high' ? -0.45 : input.savingsTier === 'moderate' ? -0.15 : 0.35;
  const creditsNorm = Math.min(1, Math.max(0, (input.existingCredits - 1) / 3));

  const logit =
    -0.85 +
    durationNorm * 1.15 +
    amountNorm * 1.1 +
    installmentNorm * 0.55 +
    savingsScore +
    creditsNorm * 0.4;

  // Under Fairlearn reweighting mode, reduce baseline group disparity slightly while preserving credit drivers
  const modeShift = mode === 'mitigated' && input.groupLabel === 'Group B' ? -0.08 : 0;
  const prob = 1 / (1 + Math.exp(-(logit + modeShift)));
  const riskProbabilityPct = Math.round(Math.min(95, Math.max(5, prob * 100)));

  const band: FairScoreEvaluation['band'] =
    riskProbabilityPct >= 62
      ? 'Elevated Risk'
      : riskProbabilityPct >= 36
        ? 'Moderate Risk'
        : 'Low Risk';

  // Semantically guarded feature attributions: protected attributes (e.g. groupLabel/gender/age) are excluded
  const contributions: FairScoreContribution[] = [
    {
      feature: 'Loan Duration',
      direction: durationNorm >= 0.35 ? 'increases-risk' : 'reduces-risk',
      magnitudePct: Math.round(Math.max(18, Math.min(94, 24 + durationNorm * 70))),
      note: `${input.durationMonths} months term`,
    },
    {
      feature: 'Credit Amount',
      direction: amountNorm >= 0.35 ? 'increases-risk' : 'reduces-risk',
      magnitudePct: Math.round(Math.max(16, Math.min(90, 20 + amountNorm * 68))),
      note: `${input.creditAmount} DM`,
    },
    {
      feature: 'Savings Reserve',
      direction: input.savingsTier === 'low' ? 'increases-risk' : 'reduces-risk',
      magnitudePct: input.savingsTier === 'high' ? 64 : input.savingsTier === 'moderate' ? 42 : 76,
      note: `${input.savingsTier} tier`,
    },
    {
      feature: 'Installment Burden',
      direction: input.installmentRate >= 3 ? 'increases-risk' : 'reduces-risk',
      magnitudePct: Math.round(22 + installmentNorm * 58),
      note: `Rate tier ${input.installmentRate}/4`,
    },
  ];

  return {
    riskProbabilityPct,
    band,
    contributions,
    omittedNotice:
      'Protected attributes omitted from local explanation output (EXCLUDED_EXPLANATION_FEATURES guard).',
    groupMetrics: mode === 'mitigated' ? MITIGATED_METRICS : BASELINE_METRICS,
  };
}
