import assert from 'node:assert/strict';
import { normalizeApplicantRow } from '../services/criteriaNormalizer';
import type { CriteriaApplicantRow } from '../services/criteriaColumns';
import { rankSAW } from '../services/sawRanking';

interface TestCase {
  readonly name: string;
  readonly fn: () => void;
}

const tests: TestCase[] = [];
const test = (name: string, fn: () => void) => {
  tests.push({ name, fn });
};

const baseRow = normalizeApplicantRow({
  id: 0,
  referenceNumber: 'APP-2026-0000',
  studentId: '2026-0000',
  lastName: 'Base',
  givenName: 'Row',
  middleName: null,
  college: 'College of Information and Computing Sciences',
  course: 'Bachelor of Science in Information Technology',
  status: 'Approved',
  createdAt: new Date('2026-12-01T08:00:00.000Z'),
  personalInfo: {},
  addressInfo: {},
  householdInfo: {},
  parentGuardianInfo: {},
  householdMembers: [],
  academicInfo: {},
  specialCircumstances: {},
});

const NO_SECTORS = {
  isPwd: false,
  isSoloParent: false,
  isIp: false,
  isIndigent: false,
  is4Ps: false,
  isAthleteArtist: false,
};

const makeRow = (
  id: number,
  gwa: number | null,
  income: number | null,
  sectors: Partial<typeof NO_SECTORS>,
  household: number,
  createdAt = '2026-12-01T08:00:00.000Z'
): CriteriaApplicantRow => ({
  ...baseRow,
  ...NO_SECTORS,
  ...sectors,
  id,
  createdAt,
  previousGwa: gwa,
  monthlyIncomeBracket: income === null ? '' : `PHP ${income}`,
  monthlyIncomeEstimate: income ?? 20000,
  totalMembers: household,
});

const scoresById = (rows: ReadonlyArray<CriteriaApplicantRow>) =>
  Object.fromEntries(rankSAW(rows).map((r) => [r.row.id, { score: r.score, rank: r.rank }]));

// Part 6 worked example of the defense assessment: A = 1, B = 2, C = 3
const A = makeRow(1, 1.5, 8000, { isPwd: true }, 6);
const B = makeRow(2, 1.25, 15000, {}, 4);
const C = makeRow(3, 2.0, 5000, { isPwd: true, isIndigent: true }, 7);

test('1. Worked example: C = 65.0 (rank 1), A = 64.5 (rank 2), B = 35.0 (rank 3)', () => {
  const result = scoresById([A, B, C]);
  assert.deepEqual(result[3], { score: 65.0, rank: 1 });
  assert.deepEqual(result[1], { score: 64.5, rank: 2 });
  assert.deepEqual(result[2], { score: 35.0, rank: 3 });
});

test('2. Breakdown exposes normalized values and points for A', () => {
  const a = rankSAW([A, B, C]).find((r) => r.row.id === 1);
  assert.ok(a);
  assert.equal(a.breakdown.gwa.normalized, 0.667);
  assert.equal(a.breakdown.income.normalized, 0.7);
  assert.equal(a.breakdown.sector.normalized, 0.5);
  assert.equal(a.breakdown.household.normalized, 0.667);
  assert.equal(a.breakdown.income.points, 24.5);
  assert.equal(a.hasMissingData, false);
});

test('3. Zero income never produces NaN and still ranks lowest income best on that criterion', () => {
  const ranked = rankSAW([makeRow(1, 1.5, 0, {}, 5), makeRow(2, 1.5, 10000, {}, 5)]);
  for (const r of ranked) assert.ok(Number.isFinite(r.score), `score for ${r.row.id} is ${r.score}`);
  assert.equal(ranked[0].row.id, 1);
  assert.equal(ranked[0].breakdown.income.normalized, 1);
  assert.equal(ranked[1].breakdown.income.normalized, 0);
});

test('4. Identical values give r = 1 for everyone and no NaN', () => {
  const ranked = rankSAW([makeRow(1, 1.75, 9000, { isIp: true }, 5), makeRow(2, 1.75, 9000, { isIp: true }, 5)]);
  for (const r of ranked) {
    assert.equal(r.score, 100);
    for (const c of Object.values(r.breakdown)) assert.equal(c.normalized, 1);
  }
});

test('5. Ties break by lower income, then better GWA, then earlier submission', () => {
  // Zero GWA/income weight makes both scores equal (100), so the tie-break order decides
  const lowIncome = makeRow(1, 1.5, 8000, {}, 5);
  const highIncome = makeRow(2, 1.5, 9000, {}, 5);
  const byIncome = rankSAW([highIncome, lowIncome], { gwa: 0, income: 0, sector: 0.5, household: 0.5 });
  assert.deepEqual(byIncome.map((r) => r.row.id), [1, 2]);

  const betterGwa = makeRow(3, 1.25, 8000, {}, 5);
  const worseGwa = makeRow(4, 2.0, 8000, {}, 5);
  const byGwa = rankSAW([worseGwa, betterGwa], { gwa: 0, income: 0, sector: 0.5, household: 0.5 });
  assert.deepEqual(byGwa.map((r) => r.row.id), [3, 4]);

  const early = makeRow(5, 1.5, 8000, {}, 5, '2026-12-01T08:00:00.000Z');
  const late = makeRow(6, 1.5, 8000, {}, 5, '2026-12-02T08:00:00.000Z');
  const byDate = rankSAW([late, early]);
  assert.deepEqual(byDate.map((r) => r.row.id), [5, 6]);
});

test('6. Missing GWA or income scores r = 0 with a missing flag, never NaN', () => {
  const ranked = rankSAW([makeRow(1, null, null, {}, 5), makeRow(2, 1.5, 8000, {}, 5)]);
  const missing = ranked.find((r) => r.row.id === 1);
  assert.ok(missing);
  assert.equal(missing.breakdown.gwa.missing, true);
  assert.equal(missing.breakdown.gwa.normalized, 0);
  assert.equal(missing.breakdown.income.missing, true);
  assert.equal(missing.hasMissingData, true);
  assert.ok(Number.isFinite(missing.score));
  assert.equal(ranked[0].row.id, 2);
});

test('7. Target sectors restrict which memberships count', () => {
  const pwdOnly = makeRow(1, 1.5, 8000, { isPwd: true }, 5);
  const ipOnly = makeRow(2, 1.5, 8000, { isIp: true }, 5);
  const ranked = rankSAW([ipOnly, pwdOnly], { gwa: 0, income: 0, sector: 1, household: 0 }, ['pwd']);
  assert.deepEqual(ranked.map((r) => r.row.id), [1, 2]);
  assert.equal(ranked[0].score, 100);
  assert.equal(ranked[1].score, 0);
});

let passed = 0;
for (const tc of tests) {
  try {
    tc.fn();
    console.log(`PASS  ${tc.name}`);
    passed += 1;
  } catch (error) {
    console.error(`FAIL  ${tc.name}`);
    console.error(error);
    process.exitCode = 1;
  }
}
console.log(`\n${passed}/${tests.length} SAW ranking tests passed.`);
