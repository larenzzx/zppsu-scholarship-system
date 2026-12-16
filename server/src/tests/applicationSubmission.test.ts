import assert from 'node:assert/strict';
import { contentMatchesType, submissionSchema } from '../middlewares/applicationSubmission';

const file = (mimetype: string, bytes: number[] | string) =>
  ({ mimetype, buffer: Buffer.from(bytes as never) }) as Express.Multer.File;

const valid = {
  studentId: '2023-00123',
  lastName: 'Abubakar',
  givenName: 'Rohaina',
  birthdate: '2004-05-17',
  college: 'College of Engineering and Technology',
  course: 'BS Civil Engineering',
  emailAddress: 'rohaina@example.com',
  certifyTrue: 'true',
  certifyAuthentic: 'true',
  dataPrivacyConsent: 'true',
};

const cases: Array<[string, () => void]> = [
  ['real JPG, PNG and PDF content is accepted', () => {
    assert.ok(contentMatchesType(file('image/jpeg', [0xff, 0xd8, 0xff, 0xe0])));
    assert.ok(contentMatchesType(file('image/png', [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])));
    assert.ok(contentMatchesType(file('application/pdf', '%PDF-1.4 minimal')));
  }],
  ['a program renamed to .png, or an unknown type, is refused', () => {
    assert.equal(contentMatchesType(file('image/png', 'MZ\x90\x00 windows executable')), false);
    assert.equal(contentMatchesType(file('application/pdf', 'not a pdf')), false);
    assert.equal(contentMatchesType(file('application/x-msdownload', 'MZ')), false);
  }],
  ['a complete submission passes the key-field check', () => {
    assert.ok(submissionSchema.safeParse(valid).success);
  }],
  ['missing name, bad birthdate, bad email or no consent is refused', () => {
    const fails = (patch: Record<string, unknown>, field: string) => {
      const r = submissionSchema.safeParse({ ...valid, ...patch });
      assert.equal(r.success, false, `${field} should fail`);
      assert.ok(r.error!.issues.some((i) => i.path[0] === field), `issue should name ${field}`);
    };
    fails({ lastName: '   ' }, 'lastName');
    fails({ birthdate: undefined }, 'birthdate');
    fails({ birthdate: '2099-01-01' }, 'birthdate');
    fails({ emailAddress: 'not-an-email' }, 'emailAddress');
    fails({ dataPrivacyConsent: 'false' }, 'dataPrivacyConsent');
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
console.log(`\n${passed}/${cases.length} application submission tests passed.`);
