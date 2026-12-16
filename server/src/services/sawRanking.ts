/**
 * Simple Additive Weighting (SAW), the MCDA ranking stage of decision support.
 * Stage 1 (screening) is the criteria filter; this module ranks the applicants who passed it.
 *
 *   benefit: r = (x - min) / (max - min)      cost: r = (max - x) / (max - min)
 *   score   = 100 * sum(w_j * r_j), with sum(w_j) = 1
 *
 * Min-max (not the textbook min/x) is used so an income of 0 cannot divide by zero.
 */
import type { CriteriaApplicantRow } from './criteriaColumns';
import type { PrioritySectorKey } from './criteriaListService';

export type SawCriterionKey = 'gwa' | 'income' | 'sector' | 'household';

export type SawWeights = Readonly<Record<SawCriterionKey, number>>;

export const DEFAULT_SAW_WEIGHTS: SawWeights = { gwa: 0.35, income: 0.35, sector: 0.2, household: 0.1 };

export const SAW_CRITERIA: ReadonlyArray<{
  readonly key: SawCriterionKey;
  readonly label: string;
  readonly type: 'cost' | 'benefit';
}> = [
  { key: 'gwa', label: 'GWA (1.00 is best)', type: 'cost' },
  { key: 'income', label: 'Monthly family income', type: 'cost' },
  { key: 'sector', label: 'Priority-sector membership', type: 'benefit' },
  { key: 'household', label: 'Household size', type: 'benefit' },
];

export const ALL_PRIORITY_SECTORS: ReadonlyArray<PrioritySectorKey> = [
  'pwd',
  'soloParent',
  'ip',
  'indigent',
  'fourPs',
  'athleteArtist',
];

export interface SawCriterionBreakdown {
  readonly raw: number | null;
  readonly normalized: number;
  readonly weight: number;
  readonly points: number;
  readonly missing: boolean;
}

export interface SawRankedApplicant {
  readonly row: CriteriaApplicantRow;
  readonly rank: number;
  readonly score: number;
  readonly breakdown: Readonly<Record<SawCriterionKey, SawCriterionBreakdown>>;
  readonly hasMissingData: boolean;
}

const SECTOR_FLAGS: Readonly<Record<PrioritySectorKey, (r: CriteriaApplicantRow) => boolean>> = {
  pwd: (r) => r.isPwd,
  soloParent: (r) => r.isSoloParent,
  ip: (r) => r.isIp,
  indigent: (r) => r.isIndigent,
  fourPs: (r) => r.is4Ps,
  athleteArtist: (r) => r.isAthleteArtist,
};

const round = (value: number, digits: number): number => {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
};

/** Raw criterion values; null means the applicant did not provide it. */
const rawValues = (
  row: CriteriaApplicantRow,
  sectors: ReadonlyArray<PrioritySectorKey>
): Record<SawCriterionKey, number | null> => ({
  gwa: row.previousGwa,
  // An empty bracket is parsed to a placeholder estimate, so treat it as missing instead.
  income: row.monthlyIncomeBracket ? row.monthlyIncomeEstimate : null,
  sector: sectors.filter((s) => SECTOR_FLAGS[s](row)).length,
  household: Number.isFinite(row.totalMembers) ? row.totalMembers : null,
});

const normalize = (value: number, min: number, max: number, type: 'cost' | 'benefit'): number => {
  if (max === min) return 1;
  return type === 'benefit' ? (value - min) / (max - min) : (max - value) / (max - min);
};

// Ties: lower income, then better (lower) GWA, then earlier submission. Missing values sort last.
const tieBreak = (a: SawRankedApplicantDraft, b: SawRankedApplicantDraft): number => {
  const incomeA = a.raw.income ?? Number.POSITIVE_INFINITY;
  const incomeB = b.raw.income ?? Number.POSITIVE_INFINITY;
  if (incomeA !== incomeB) return incomeA - incomeB;
  const gwaA = a.raw.gwa ?? Number.POSITIVE_INFINITY;
  const gwaB = b.raw.gwa ?? Number.POSITIVE_INFINITY;
  if (gwaA !== gwaB) return gwaA - gwaB;
  return new Date(a.row.createdAt).getTime() - new Date(b.row.createdAt).getTime();
};

interface SawRankedApplicantDraft {
  readonly row: CriteriaApplicantRow;
  readonly raw: Record<SawCriterionKey, number | null>;
  readonly exactScore: number;
  readonly breakdown: Record<SawCriterionKey, SawCriterionBreakdown>;
}

export const rankSAW = (
  rows: ReadonlyArray<CriteriaApplicantRow>,
  weights: SawWeights = DEFAULT_SAW_WEIGHTS,
  targetSectors: ReadonlyArray<PrioritySectorKey> = []
): SawRankedApplicant[] => {
  const sectors = targetSectors.length > 0 ? targetSectors : ALL_PRIORITY_SECTORS;
  const raws = rows.map((row) => ({ row, raw: rawValues(row, sectors) }));

  const bounds = Object.fromEntries(
    SAW_CRITERIA.map(({ key }) => {
      const present = raws.map((r) => r.raw[key]).filter((v): v is number => v !== null);
      return [key, { min: Math.min(...present), max: Math.max(...present) }];
    })
  ) as Record<SawCriterionKey, { min: number; max: number }>;

  const drafts: SawRankedApplicantDraft[] = raws.map(({ row, raw }) => {
    let exactScore = 0;
    const breakdown = {} as Record<SawCriterionKey, SawCriterionBreakdown>;
    for (const { key, type } of SAW_CRITERIA) {
      const value = raw[key];
      const weight = weights[key];
      const normalized = value === null ? 0 : normalize(value, bounds[key].min, bounds[key].max, type);
      exactScore += 100 * weight * normalized;
      breakdown[key] = {
        raw: value,
        normalized: round(normalized, 3),
        weight,
        points: round(100 * weight * normalized, 2),
        missing: value === null,
      };
    }
    return { row, raw, exactScore, breakdown };
  });

  drafts.sort((a, b) => {
    const diff = round(b.exactScore, 6) - round(a.exactScore, 6);
    return diff !== 0 ? diff : tieBreak(a, b);
  });

  return drafts.map((d, index) => ({
    row: d.row,
    rank: index + 1,
    score: round(d.exactScore, 1),
    breakdown: d.breakdown,
    hasMissingData: SAW_CRITERIA.some(({ key }) => d.breakdown[key].missing),
  }));
};
