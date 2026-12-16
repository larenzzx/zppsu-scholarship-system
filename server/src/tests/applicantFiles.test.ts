import assert from 'node:assert/strict';
import fs from 'fs';
import path from 'path';
import { fileRefOf, isSafeFileRef, localFilePath, withInlineImages } from '../services/applicantFiles';

const REF = 'APP-1999-0001'; // a year no real application uses
const dir = path.resolve(process.cwd(), 'uploads', REF);
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3]);

const cases: Array<[string, () => void | Promise<void>]> = [
  ['only <ref>/<ref>_<field>.<ext> names are allowed', () => {
    assert.ok(isSafeFileRef(REF, `${REF}_uploadGrades.pdf`));
    for (const [ref, name] of <Array<[string, string]>>[
      [REF, '..'], [REF, `../${REF}_x.pdf`], ['..', `${REF}_x.pdf`], [REF, `${REF}_x.exe`],
      [REF, 'APP-2026-1234_uploadGrades.pdf'], ['uploads', 'masterlist.xlsx'], [REF, `${REF}_a%2F..%2Fb.pdf`],
    ]) {
      assert.equal(isSafeFileRef(ref, name), false, `${ref}/${name} must be refused`);
    }
  }],
  ['stored local paths, storage keys and old public URLs all resolve', () => {
    const want = { ref: REF, name: `${REF}_uploadPwdId.png` };
    assert.deepEqual(fileRefOf(`uploads\\${REF}\\${REF}_uploadPwdId.png`), want);
    assert.deepEqual(fileRefOf(`${REF}/${REF}_uploadPwdId.png`), want);
    assert.deepEqual(fileRefOf(`https://x.supabase.co/storage/v1/object/public/b/${REF}/${REF}_uploadPwdId.png?t=1`), want);
    assert.equal(fileRefOf('data:image/png;base64,AAAA'), null);
    assert.equal(fileRefOf(undefined), null);
  }],
  ['local files are found only inside uploads/', () => {
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, `${REF}_digitalSignature.png`), PNG);
    assert.ok(localFilePath(REF, `${REF}_digitalSignature.png`));
    assert.equal(localFilePath(REF, `${REF}_missing.pdf`), null);
    assert.equal(localFilePath('..', 'package.json'), null);
  }],
  ['the applicant copy carries the signature and photo as data URLs, or none', async () => {
    fs.writeFileSync(path.join(dir, `${REF}_uploadIdPhoto.png`), PNG);
    const app = { referenceNumber: REF, personalInfo: { lastName: 'X', uploadDigitalSignature: `uploads/${REF}/${REF}_digitalSignature.png`, uploadIdPhoto: `uploads/${REF}/${REF}_uploadIdPhoto.png` } };
    const out = await withInlineImages(app);
    assert.equal(out.personalInfo.uploadDigitalSignature, `data:image/png;base64,${PNG.toString('base64')}`);
    assert.equal(out.personalInfo.uploadIdPhoto, `data:image/png;base64,${PNG.toString('base64')}`);
    assert.equal(out.personalInfo.lastName, 'X');
    assert.match(String(app.personalInfo.uploadDigitalSignature), /^uploads\//, 'the input record is not changed');
    const missing = await withInlineImages({ personalInfo: { uploadDigitalSignature: `uploads/${REF}/${REF}_gone.png` } });
    assert.equal(missing.personalInfo.uploadDigitalSignature, null);
    assert.equal(missing.personalInfo.uploadIdPhoto, null, 'no photo attached -> the printout shows the empty box');
  }],
];

(async () => {
  let passed = 0;
  try {
    for (const [name, fn] of cases) {
      try {
        await fn();
        console.log(`PASS  ${name}`);
        passed += 1;
      } catch (error) {
        console.error(`FAIL  ${name}`);
        console.error(error);
        process.exitCode = 1;
      }
    }
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
  console.log(`\n${passed}/${cases.length} applicant file tests passed.`);
})();
