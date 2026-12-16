import assert from 'node:assert/strict';
import { newPasswordError } from '../utils/passwordPolicy';

const tests: Array<{ name: string; fn: () => void }> = [
  { name: 'a different password of 8+ characters is accepted', fn: () => assert.equal(newPasswordError('OldPass123', 'NewPass456'), null) },
  { name: 'missing current password is refused', fn: () => assert.match(newPasswordError('', 'NewPass456') ?? '', /Current password/) },
  { name: 'short or blank new password is refused', fn: () => {
    assert.match(newPasswordError('OldPass123', 'short') ?? '', /at least 8/);
    assert.match(newPasswordError('OldPass123', '          ') ?? '', /at least 8/);
    assert.match(newPasswordError('OldPass123', undefined) ?? '', /at least 8/);
  } },
  { name: 'reusing the current password is refused', fn: () => assert.match(newPasswordError('SamePass123', 'SamePass123') ?? '', /different/) },
];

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
console.log(`\n${passed}/${tests.length} password policy tests passed.`);
