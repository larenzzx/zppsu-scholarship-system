import { test, expect, type Page } from '@playwright/test';
import { TEST_ADMIN_CREDENTIALS } from './helpers';

// Minimal valid 1x1 PNG & PDF buffers for realistic file uploads without polluting repo fixtures
const VALID_PNG_BUFFER = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64'
);

const VALID_PDF_BUFFER = Buffer.from(
  '%PDF-1.4\n1 0 obj<< /Type /Catalog /Pages 2 0 R >>endobj\n2 0 obj<< /Type /Pages /Kids [3 0 R] /Count 1 >>endobj\n3 0 obj<< /Type /Page /Parent 2 0 R /MediaBox [0 0 200 200] >>endobj\nxref\n0 4\n0000000000 65535 f \n0000000009 00000 n \n0000000058 00000 n \n0000000115 00000 n \ntrailer<< /Size 4 /Root 1 0 R >>\nstartxref\n190\n%%EOF\n',
  'utf8'
);

function pngFile(name: string) {
  return { name, mimeType: 'image/png', buffer: VALID_PNG_BUFFER };
}

function pdfFile(name: string) {
  return { name, mimeType: 'application/pdf', buffer: VALID_PDF_BUFFER };
}

async function selectPsgcAddress(page: Page, prefix: 'current' | 'permanent', zipCode: string) {
  const region = page.locator(`select[name="${prefix}Region"]`);
  const province = page.locator(`select[name="${prefix}Province"]`);
  const city = page.locator(`select[name="${prefix}Municipality"]`);
  const barangay = page.locator(`select[name="${prefix}Barangay"]`);

  await expect(region.locator('option')).not.toHaveCount(1, { timeout: 10_000 });
  const regionVal = await region
    .locator('option', { hasText: /Zamboanga Peninsula/i })
    .first()
    .getAttribute('value');
  expect(regionVal).toBeTruthy();
  await region.selectOption(regionVal!);

  await expect(province).toBeEnabled();
  await expect(province.locator('option')).not.toHaveCount(1, { timeout: 10_000 });
  const provVal = await province
    .locator('option', { hasText: /Zamboanga del Sur/i })
    .first()
    .getAttribute('value');
  expect(provVal).toBeTruthy();
  await province.selectOption(provVal!);

  await expect(city).toBeEnabled();
  await expect(city.locator('option')).not.toHaveCount(1, { timeout: 10_000 });
  const cityVal = await city
    .locator('option', { hasText: /Zamboanga/i })
    .first()
    .getAttribute('value');
  expect(cityVal).toBeTruthy();
  await city.selectOption(cityVal!);

  await expect(barangay).toBeEnabled();
  await expect(barangay.locator('option')).not.toHaveCount(1, { timeout: 10_000 });
  const brgyVal = await barangay.locator('option').nth(1).getAttribute('value');
  expect(brgyVal).toBeTruthy();
  await barangay.selectOption(brgyVal!);

  await page.locator(`input[name="${prefix}ZipCode"]`).fill(zipCode);
}

async function clickRadio(page: Page, name: string, value: string) {
  const label = page.locator(`label:has(input[name="${name}"][value="${value}"])`).first();
  await label.scrollIntoViewIfNeeded();
  await label.click();
}

async function attachFile(page: Page, inputName: string, file: ReturnType<typeof pdfFile>) {
  const input = page.locator(`input[type="file"]#${inputName}`);
  await input.setInputFiles(file);
  await expect(page.getByText(file.name).first()).toBeVisible();
}

async function drawDigitalSignature(page: Page) {
  const canvas = page.locator('canvas').first();
  await canvas.scrollIntoViewIfNeeded();
  await expect(canvas).toBeVisible();
  const box = await canvas.boundingBox();
  expect(box, 'Signature canvas must have visible bounds').toBeTruthy();

  const x0 = box!.x + box!.width * 0.18;
  const y0 = box!.y + box!.height * 0.55;
  await page.mouse.move(x0, y0);
  await page.mouse.down();
  await page.mouse.move(x0 + 55, y0 - 24, { steps: 6 });
  await page.mouse.move(x0 + 115, y0 + 20, { steps: 6 });
  await page.mouse.move(x0 + 175, y0 - 14, { steps: 6 });
  await page.mouse.up();

  await expect(page.locator('button[title="Clear Signature"]')).toBeVisible();
}

async function clickNextStep(page: Page, expectedNextStepNum: number) {
  await page.getByRole('button', { name: /Next Step/i }).click();
  await expect(page.getByText(`Step ${expectedNextStepNum} of 11:`)).toBeVisible({
    timeout: 8000,
  });
}

async function fillParentsStep3(page: Page, fatherLast: string, motherMaiden: string) {
  await page.locator('input[name="fatherFamilyName"]').fill(fatherLast);
  await page.locator('input[name="fatherGivenName"]').fill('Roberto');
  await page.locator('input[name="fatherMiddleName"]').fill('Santos');
  await page.locator('select[name="fatherLivingStatus"]').selectOption('Living');
  await page.locator('select[name="fatherEducation"]').selectOption('Senior High School Graduate');
  await page.locator('select[name="fatherEmploymentStatus"]').selectOption('Self-employed');
  await page.locator('select[name="fatherOccupationCategory"]').selectOption('Driver');
  await page.locator('select[name="fatherMonthlyIncome"]').selectOption('Less than P11,000');

  await page.locator('input[name="motherFamilyName"]').fill(motherMaiden);
  await page.locator('input[name="motherGivenName"]').fill('Marilou');
  await page.locator('input[name="motherMiddleName"]').fill('Cruz');
  await page.locator('select[name="motherLivingStatus"]').selectOption('Living');
  await page.locator('select[name="motherEducation"]').selectOption('Senior High School Graduate');
  await page.locator('select[name="motherEmploymentStatus"]').selectOption('Self-employed');
  await page.locator('select[name="motherOccupationCategory"]').selectOption('Vendor');
  await page.locator('select[name="motherMonthlyIncome"]').selectOption('No Income');
}

async function fillHouseholdMember(
  page: Page,
  index: number,
  member: {
    name: string;
    relationship: string;
    sex: 'Male' | 'Female';
    age: string;
    civilStatus: string;
    education: string;
    employmentStatus: string;
    currentlyStudying: 'Yes' | 'No';
  }
) {
  await page.locator(`input[name="householdMembers.${index}.name"]`).fill(member.name);
  await page
    .locator(`select[name="householdMembers.${index}.relationship"]`)
    .selectOption(member.relationship);
  await page.locator(`select[name="householdMembers.${index}.sex"]`).selectOption(member.sex);
  await page.locator(`input[name="householdMembers.${index}.age"]`).fill(member.age);
  await page
    .locator(`select[name="householdMembers.${index}.civilStatus"]`)
    .selectOption(member.civilStatus);
  await page
    .locator(`select[name="householdMembers.${index}.education"]`)
    .selectOption(member.education);
  await page
    .locator(`select[name="householdMembers.${index}.employmentStatus"]`)
    .selectOption(member.employmentStatus);
  await page
    .locator(`select[name="householdMembers.${index}.currentlyStudying"]`)
    .selectOption(member.currentlyStudying);
}

test.describe('Student Application Real-User Workflows (Files + Digital Signature)', () => {
  test('Scenario 1: First-time Regular Scholar (Landing -> 11 Steps -> Files & Drawn Signature -> Admin Verification)', async ({
    page,
  }) => {
    test.setTimeout(90_000);

    // Start from public landing page like a real first-time student
    await page.goto('/');
    await page.getByRole('link', { name: /Start Application|Apply Now/i }).first().click();
    await expect(page).toHaveURL(/\/apply/);
    await expect(page.getByText('Step 1 of 11:')).toBeVisible();

    // Step 1: Personal Info & PSGC Address
    const uniqueSuffix = String(Date.now()).slice(-4);
    await page.locator('input[name="studentId"]').fill(`2026-8${uniqueSuffix}`);
    await page.locator('input[name="lastName"]').fill('Delfin');
    await page.locator('input[name="givenName"]').fill('Clara Mae');
    await page.locator('input[name="middleName"]').fill('Ramos');
    await page
      .locator('select[name="college"]')
      .selectOption('College of Information and Computing Sciences');
    await page
      .locator('select[name="course"]')
      .selectOption('Bachelor of Science in Information Technology');
    await page.locator('select[name="yearLevel"]').selectOption('1');
    await page.locator('select[name="sex"]').selectOption('Female');
    await page.locator('input[name="birthdate"]').fill('2008-03-15');
    await page.locator('input[name="age"]').fill('18');
    await page.locator('select[name="civilStatus"]').selectOption('Single');
    await page.locator('input[name="placeOfBirth"]').fill('Zamboanga City');
    await page.locator('select[name="religion"]').selectOption('Roman Catholic');
    await page.locator('input[name="emailAddress"]').fill(`claramae.delfin.${uniqueSuffix}@example.com`);
    await page.locator('input[name="mobileNumber"]').fill('9178801234');

    await page.locator('input[name="currentStreet"]').fill('Purok 3, Sampaguita St.');
    await selectPsgcAddress(page, 'current', '7000');

    // Check Same as Current Address
    const sameCheckbox = page.locator('#sameAsCurrent');
    if (!(await sameCheckbox.isChecked())) {
      await sameCheckbox.check();
    }
    await page.locator('select[name="studentClassification"]').selectOption('Regular');
    await clickNextStep(page, 2);

    // Step 2: Household Head
    await page.locator('input[name="headFullName"]').fill('Marilou Ramos Delfin');
    await page.locator('select[name="headRelationship"]').selectOption('Mother');
    await page.locator('input[name="totalMembers"]').fill('5');
    await page.locator('select[name="monthlyIncome"]').selectOption('Less than P11,000');
    await clickRadio(page, 'mainSourceOfIncome', 'Small Business');
    await clickRadio(page, 'govAssistance', '4Ps');
    await clickNextStep(page, 3);

    // Step 3: Parent / Guardian
    await fillParentsStep3(page, 'Delfin', 'Ramos');
    await clickNextStep(page, 4);

    // Step 4: Household Composition (add 2 members)
    await fillHouseholdMember(page, 0, {
      name: 'Marilou Ramos Delfin',
      relationship: 'Mother',
      sex: 'Female',
      age: '46',
      civilStatus: 'Married',
      education: 'High School Graduate',
      employmentStatus: 'Self-employed',
      currentlyStudying: 'No',
    });
    await page.getByRole('button', { name: /\+ Add Another Member/i }).click();
    await fillHouseholdMember(page, 1, {
      name: 'Paolo Ramos Delfin',
      relationship: 'Sibling',
      sex: 'Male',
      age: '14',
      civilStatus: 'Single',
      education: 'High School Undergraduate',
      employmentStatus: 'Student',
      currentlyStudying: 'Yes',
    });
    await clickNextStep(page, 5);

    // Step 5: Academic Info + 3 Real File Uploads
    await page.locator('input[name="previousGwa"]').fill('1.45');
    await page.locator('select[name="academicHonors"]').selectOption("Dean's Lister");
    await attachFile(page, 'uploadGrades', pdfFile('grade-sheet-clara.pdf'));
    await attachFile(page, 'uploadRecommendation', pngFile('recommendation-clara.png'));
    await attachFile(page, 'uploadGwaProof', pdfFile('gwa-proof-clara.pdf'));
    await clickNextStep(page, 6);

    // Steps 6-9: Default "No"
    await clickNextStep(page, 7);
    await clickNextStep(page, 8);
    await clickNextStep(page, 9);
    await clickNextStep(page, 10);

    // Step 10: Indigent = Yes + Certificate Upload
    await clickRadio(page, 'isIndigent', 'Yes');
    await page
      .locator('select[name="indigentVerificationType"]')
      .selectOption('Barangay Certificate');
    await attachFile(page, 'uploadCertOfIndigency', pdfFile('barangay-indigency-clara.pdf'));
    await clickNextStep(page, 11);

    // Step 11: Certification Checkboxes + Drawn Signature on Canvas
    await page.locator('input[name="certifyTrue"]').check();
    await page.locator('input[name="certifyAuthentic"]').check();
    await page.locator('input[name="dataPrivacyConsent"]').check();
    await drawDigitalSignature(page);

    await page.getByRole('button', { name: /Submit Application/i }).click();
    await expect(page.getByRole('heading', { name: /Application Submitted!/i })).toBeVisible({
      timeout: 20_000,
    });

    const refEl = page.locator('p', { hasText: /^APP-\d{4}-\d+$/ }).first();
    await expect(refEl).toBeVisible();
    const submittedRef = (await refEl.textContent())!.trim();
    expect(submittedRef).toMatch(/^APP-\d{4}-\d+$/);

    // Verify real persistence via Admin API + Admin Application Detail view
    const loginRes = await page.request.post('/api/auth/login', { data: TEST_ADMIN_CREDENTIALS });
    expect(loginRes.ok()).toBeTruthy();
    const loginData = await loginRes.json();

    const detailRes = await page.request.get(`/api/applications/${submittedRef}`);
    expect(detailRes.ok()).toBeTruthy();
    const detailJson = await detailRes.json();
    expect(detailJson.success).toBe(true);
    expect(detailJson.application.referenceNumber).toBe(submittedRef);
    expect(detailJson.application.personalInfo.uploadDigitalSignature).toBeTruthy();
    expect(detailJson.application.academicInfo.uploadGrades).toBeTruthy();

    await page.addInitScript((user) => {
      localStorage.setItem('isLoggedIn', 'true');
      localStorage.setItem('userRole', String(user?.role || 'admin').toLowerCase());
      localStorage.setItem('userName', String(user?.name || 'Super Admin'));
      localStorage.setItem('user', JSON.stringify(user || { id: 1, role: 'admin' }));
    }, loginData.user);

    await page.goto(`/admin/applications/${submittedRef}`);
    await expect(page.getByRole('heading', { name: /Delfin, Clara Mae/ })).toBeVisible({ timeout: 10_000 });
    await expect(page.getByText(`ID: ${submittedRef}`)).toBeVisible();
  });

  test('Scenario 2: High-Priority Special Circumstances Scholar (Separate Permanent Address + Others + PWD/Solo Parent/IP/Athlete/Indigent Files + Signature)', async ({
    page,
  }) => {
    test.setTimeout(90_000);
    await page.goto('/apply');
    await expect(page.getByText('Step 1 of 11:')).toBeVisible();

    const uniqueSuffix = String(Date.now()).slice(-4);
    await page.locator('input[name="studentId"]').fill(`2025-9${uniqueSuffix}`);
    await page.locator('input[name="lastName"]').fill('Bantug');
    await page.locator('input[name="givenName"]').fill('Maricel');
    await page.locator('input[name="noMiddleName"]').check();
    await expect(page.locator('input[name="middleName"]')).toHaveValue('N/A');

    await page
      .locator('select[name="college"]')
      .selectOption('College of Teacher Education');
    await page
      .locator('select[name="course"]')
      .selectOption('Bachelor of Secondary Education');
    await page.locator('select[name="major"]').selectOption('Major in Mathematics');
    await page.locator('select[name="yearLevel"]').selectOption('2');
    await page.locator('select[name="sex"]').selectOption('Female');
    await page.locator('input[name="birthdate"]').fill('2004-06-20');
    await page.locator('input[name="age"]').fill('22');
    await page.locator('select[name="civilStatus"]').selectOption('Separated');
    await page.locator('input[name="placeOfBirth"]').fill('Zamboanga City');
    await page.locator('select[name="religion"]').selectOption('Others');
    await page.locator('input[name="religionOthers"]').fill('Baptist');
    await page.locator('input[name="emailAddress"]').fill(`maricel.bantug.${uniqueSuffix}@example.com`);
    await page.locator('input[name="mobileNumber"]').fill('9269904321');

    // Separate Current & Permanent PSGC addresses
    await selectPsgcAddress(page, 'current', '7000');
    const sameCheckbox = page.locator('#sameAsCurrent');
    if (await sameCheckbox.isChecked()) {
      await sameCheckbox.uncheck();
    }
    await selectPsgcAddress(page, 'permanent', '7000');
    await page.locator('select[name="studentClassification"]').selectOption('Transferee');
    await clickNextStep(page, 2);

    // Step 2: Household Head with "Others" income source
    await page.locator('input[name="headFullName"]').fill('Maricel Bantug');
    await page.locator('select[name="headRelationship"]').selectOption('Others');
    await page.locator('input[name="totalMembers"]').fill('3');
    await page.locator('select[name="monthlyIncome"]').selectOption('No Income');
    await clickRadio(page, 'mainSourceOfIncome', 'Others');
    await clickRadio(page, 'govAssistance', 'AKAP');
    await clickNextStep(page, 3);

    // Step 3: Parents
    await fillParentsStep3(page, 'Bantug', 'Pineda');
    await clickNextStep(page, 4);

    // Step 4: Household Composition
    await fillHouseholdMember(page, 0, {
      name: 'Elena Pineda Bantug',
      relationship: 'Mother',
      sex: 'Female',
      age: '52',
      civilStatus: 'Widowed',
      education: 'Elementary Graduate',
      employmentStatus: 'Unemployed',
      currentlyStudying: 'No',
    });
    await clickNextStep(page, 5);

    // Step 5: Academic Info + Required Files
    await page.locator('input[name="previousGwa"]').fill('1.60');
    await page.locator('select[name="academicHonors"]').selectOption('With Academic Honors');
    await attachFile(page, 'uploadGrades', pdfFile('grades-maricel.pdf'));
    await attachFile(page, 'uploadRecommendation', pdfFile('rec-maricel.pdf'));
    await attachFile(page, 'uploadGwaProof', pngFile('gwa-maricel.png'));
    await clickNextStep(page, 6);

    // Step 6: PWD = Yes + Others + ID & Medical Cert
    await clickRadio(page, 'isPwd', 'Yes');
    await page.locator('select[name="pwdType"]').selectOption('Others');
    await page.locator('input[name="pwdTypeOthers"]').fill('Mobility Impairment');
    await attachFile(page, 'uploadPwdId', pngFile('pwd-id-maricel.png'));
    await attachFile(page, 'uploadMedicalCert', pdfFile('med-cert-maricel.pdf'));
    await clickNextStep(page, 7);

    // Step 7: Solo Parent = Yes + Solo Parent ID
    await clickRadio(page, 'isSoloParent', 'Yes');
    await attachFile(page, 'uploadSoloParentId', pngFile('solo-parent-id.png'));
    await clickNextStep(page, 8);

    // Step 8: IP = Yes + NCIP uploads
    await clickRadio(page, 'isIp', 'Yes');
    await page.locator('select[name="ipTribe"]').selectOption('Subanen');
    await attachFile(page, 'uploadNcipCct', pdfFile('ncip-cct.pdf'));
    await attachFile(page, 'uploadNcipConfirmation', pdfFile('ncip-confirm.pdf'));
    await clickNextStep(page, 9);

    // Step 9: Sports / Arts = Yes + Certificate & Awards uploads
    await clickRadio(page, 'isAthleteArtist', 'Yes');
    await attachFile(page, 'uploadAthleteCert', pdfFile('athlete-cert.pdf'));
    await attachFile(page, 'uploadAthleteAwards', pngFile('athlete-award.png'));
    await clickNextStep(page, 10);

    // Step 10: Indigent = Yes + Certificate upload
    await clickRadio(page, 'isIndigent', 'Yes');
    await attachFile(page, 'uploadIndigentCert', pdfFile('indigent-cert.pdf'));
    await clickNextStep(page, 11);

    // Step 11: Certification + Drawn Signature + Submit
    await page.locator('input[name="certifyTrue"]').check();
    await page.locator('input[name="certifyAuthentic"]').check();
    await page.locator('input[name="dataPrivacyConsent"]').check();
    await drawDigitalSignature(page);

    await page.getByRole('button', { name: /Submit Application/i }).click();
    await expect(page.getByRole('heading', { name: /Application Submitted!/i })).toBeVisible({
      timeout: 20_000,
    });
    await expect(page.locator('p', { hasText: /^APP-\d{4}-\d+$/ }).first()).toBeVisible();
  });

  test('Scenario 3: Real-User Validation Guardrails & Previous/Next Form State Recovery', async ({
    page,
  }) => {
    await page.goto('/apply');
    await expect(page.getByText('Step 1 of 11:')).toBeVisible();

    // 1. Clicking Next Step with empty form must block advancement
    await page.getByRole('button', { name: /Next Step/i }).click();
    await expect(page.getByText('Step 1 of 11:')).toBeVisible();

    // 2. Fill invalid email & mobile, verify still blocked
    await page.locator('input[name="studentId"]').fill('2026-7777');
    await page.locator('input[name="lastName"]').fill('Rivera');
    await page.locator('input[name="givenName"]').fill('Miguel');
    await page.locator('input[name="middleName"]').fill('Torres');
    await page
      .locator('select[name="college"]')
      .selectOption('College of Maritime Education');
    await page
      .locator('select[name="course"]')
      .selectOption('Bachelor of Science in Marine Engineering');
    await page.locator('select[name="yearLevel"]').selectOption('3');
    await page.locator('select[name="sex"]').selectOption('Male');
    await page.locator('input[name="birthdate"]').fill('2005-08-12');
    await page.locator('input[name="age"]').fill('21');
    await page.locator('select[name="civilStatus"]').selectOption('Single');
    await page.locator('input[name="placeOfBirth"]').fill('Zamboanga City');
    await page.locator('select[name="religion"]').selectOption('Roman Catholic');
    await page.locator('input[name="emailAddress"]').fill('invalid-email');
    await page.locator('input[name="mobileNumber"]').fill('12345');
    await selectPsgcAddress(page, 'current', '7000');
    // Leaving the ZIP field clears its error and shifts the page, so blur it before ticking the box
    await page.locator('input[name="currentZipCode"]').blur();
    await page.locator('#sameAsCurrent').check();
    await page.locator('select[name="studentClassification"]').selectOption('Regular');

    await page.getByRole('button', { name: /Next Step/i }).click();
    await expect(page.getByText('Step 1 of 11:')).toBeVisible();

    // 3. Fix email & mobile -> advances cleanly to Step 2
    await page.locator('input[name="emailAddress"]').fill('miguel.rivera@example.com');
    await page.locator('input[name="mobileNumber"]').fill('9175559876');
    await clickNextStep(page, 2);

    // 4. Fill Step 2, navigate Previous back to Step 1 and verify all state is intact
    await page.locator('input[name="headFullName"]').fill('Arturo Rivera');
    await page.getByRole('button', { name: /^Previous$/i }).click();
    await expect(page.getByText('Step 1 of 11:')).toBeVisible();
    await expect(page.locator('input[name="studentId"]')).toHaveValue('2026-7777');
    await expect(page.locator('input[name="lastName"]')).toHaveValue('Rivera');
    await expect(page.locator('input[name="emailAddress"]')).toHaveValue(
      'miguel.rivera@example.com'
    );

    // Return to Step 2 and confirm Step 2 state is preserved
    await clickNextStep(page, 2);
    await expect(page.locator('input[name="headFullName"]')).toHaveValue('Arturo Rivera');
  });
});
