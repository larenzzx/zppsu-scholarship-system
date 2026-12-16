import assert from 'node:assert/strict';
import { buildMatchReason, matchApplicant, type MasterlistRow } from '../services/masterlistMatcher';

// Masterlist row "PEÑA, JUAN A." stored as separate columns by the upload parser
const tesRow: MasterlistRow = {
  id: 1,
  studentId: null,
  lastName: 'PEÑA',
  firstName: 'JUAN',
  middleName: 'A.',
  scholarshipProgram: 'TES',
  upload: { fileName: 'tes_2026.xlsx', uploadDate: new Date('2026-12-10T00:00:00Z') },
};
const applicant = (overrides: Partial<{ studentId: string; lastName: string; givenName: string; middleName: string | null }>) => ({
  studentId: overrides.studentId ?? '2026-0001',
  lastName: overrides.lastName ?? 'Pena',
  givenName: overrides.givenName ?? 'Juan',
  middleName: overrides.middleName === undefined ? 'Andres' : overrides.middleName,
});

const cases: Array<[string, () => void]> = [
  ['"Juan A. Pena" matches "PEÑA, JUAN A." as Name + MI', () => {
    assert.equal(matchApplicant(applicant({}), tesRow), 'Name + MI');
  }],
  ['"Juan B. Pena" does not match (different middle initial)', () => {
    assert.equal(matchApplicant(applicant({ middleName: 'Bautista' }), tesRow), null);
  }],
  ['missing middle name on one side is "Name only – review"', () => {
    assert.equal(matchApplicant(applicant({ middleName: null }), tesRow), 'Name only – review');
  }],
  ['same student ID wins even when names differ', () => {
    assert.equal(matchApplicant(applicant({ lastName: 'Cruz' }), { ...tesRow, studentId: '2026 0001' }), 'Exact (ID)');
  }],
  ['different student IDs never match, even with the same name', () => {
    assert.equal(matchApplicant(applicant({}), { ...tesRow, studentId: '2025-9999' }), null);
  }],
  ['different first name does not match', () => {
    assert.equal(matchApplicant(applicant({ givenName: 'Jose' }), tesRow), null);
  }],
  ['match reason names the list, file, upload date and confidence', () => {
    assert.equal(
      buildMatchReason(tesRow, 'Name + MI'),
      'Matched TES list (tes_2026.xlsx, uploaded 2026-12-10) | Confidence: Name + MI'
    );
  }],
];

let passed = 0;
for (const [name, fn] of cases) {
  try {
    fn();
    console.log(`PASS  ${name}`);
    passed += 1;
  } catch (error) {
    console.error(`FAIL  ${name}`);
    console.error(error);
    process.exitCode = 1;
  }
}
console.log(`\n${passed}/${cases.length} masterlist matcher tests passed.`);
