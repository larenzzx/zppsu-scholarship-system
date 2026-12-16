import assert from 'node:assert/strict';
import { birthdateMatches } from '../controllers/printableApplication.controller';

const cases: Array<[string, () => void]> = [
  ['same YYYY-MM-DD matches', () => assert.equal(birthdateMatches('2004-05-15', '2004-05-15'), true)],
  ['stored ISO timestamp matches on the date part', () => assert.equal(birthdateMatches('2004-05-15T00:00:00.000Z', '2004-05-15'), true)],
  ['different day does not match', () => assert.equal(birthdateMatches('2004-05-15', '2004-05-16'), false)],
  ['missing stored birthdate never matches', () => {
    assert.equal(birthdateMatches(undefined, '2004-05-15'), false);
    assert.equal(birthdateMatches('', ''), false);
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
console.log(`\n${passed}/${cases.length} printable application tests passed.`);
