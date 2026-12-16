import assert from 'node:assert/strict';
import { matchApplicant, type IdentityRecord } from '../services/applicantHistory';
import { normalizeName } from '../utils/normalizeName';

const person = (overrides: Partial<IdentityRecord> & { birthdate?: string }): IdentityRecord => ({
  studentId: overrides.studentId ?? '',
  lastName: overrides.lastName ?? 'Peña',
  givenName: overrides.givenName ?? 'Juan',
  personalInfo: { birthdate: overrides.birthdate ?? '2005-03-14' },
});

const cases: Array<[string, () => void]> = [
  ['normalizeName strips accents, case and punctuation', () => {
    assert.equal(normalizeName('PEÑA, Juan-Carlos'), 'penajuancarlos');
  }],
  ['same student ID matches even with a different spelling', () => {
    assert.equal(matchApplicant(person({ studentId: '2023-1001' }), person({ studentId: '2023-1001', lastName: 'Pena' })), 'Student ID');
  }],
  ['different student IDs never match, even with the same name and birthdate', () => {
    assert.equal(matchApplicant(person({ studentId: '2023-1001' }), person({ studentId: '2024-2002' })), null);
  }],
  ['without both IDs, name + birthdate matches across ñ/n and case', () => {
    assert.equal(matchApplicant(person({ studentId: '2023-1001' }), person({ lastName: 'PENA', givenName: 'juan' })), 'Name + birthdate');
  }],
  ['a different birthdate does not match', () => {
    assert.equal(matchApplicant(person({}), person({ birthdate: '2006-01-01' })), null);
  }],
  ['a missing birthdate does not match on name alone', () => {
    assert.equal(matchApplicant(person({ birthdate: '' }), person({ birthdate: '' })), null);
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
console.log(`\n${passed}/${cases.length} applicant history tests passed.`);
