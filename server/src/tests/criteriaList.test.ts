import assert from 'node:assert/strict';
import ExcelJS from 'exceljs';
import XlsxPopulate from 'xlsx-populate';
import { resolveSelectedColumns, DEFAULT_EXPORT_COLUMNS } from '../services/criteriaColumns';
import {
  filterAndSortApplicants,
  normalizeYearLevel,
  type RawApplicationRecord,
} from '../services/criteriaListService';
import {
  generateCustomListCsv,
  generateCustomListWorkbook,
} from '../services/criteriaExportService';
import { sanitizeCriteriaFilters } from '../controllers/criteriaList.controller';
import { generateAnnex1Buffer } from '../controllers/reportController';

interface TestCase {
  readonly name: string;
  readonly fn: () => void | Promise<void>;
}

const tests: TestCase[] = [];
const test = (name: string, fn: () => void | Promise<void>) => {
  tests.push({ name, fn });
};

const makeApp = (overrides: Partial<RawApplicationRecord> & { id: number }): RawApplicationRecord => ({
  id: overrides.id,
  referenceNumber: overrides.referenceNumber ?? `APP-2026-000${overrides.id}`,
  studentId: overrides.studentId ?? `2025-100${overrides.id}`,
  lastName: overrides.lastName ?? 'Dela Cruz',
  givenName: overrides.givenName ?? 'Juan',
  middleName: overrides.middleName ?? 'Reyes',
  college: overrides.college ?? 'College of Information and Computing Sciences',
  course: overrides.course ?? 'Bachelor of Science in Information Technology',
  status: overrides.status ?? 'Approved',
  createdAt: overrides.createdAt ?? new Date('2026-12-01T10:00:00.000Z'),
  personalInfo:
    'personalInfo' in overrides
      ? overrides.personalInfo
      : {
          yearLevel: '1',
          sex: 'Male',
          age: '19',
          birthdate: '2007-04-12',
          civilStatus: 'Single',
          religion: 'Roman Catholic',
          mobileNumber: '9171234567',
          emailAddress: 'juan@zppsu.edu.ph',
          studentClassification: 'Regular',
        },
  addressInfo:
    'addressInfo' in overrides
      ? overrides.addressInfo
      : {
          current: {
            street: 'Purok 2',
            barangay: 'Talon-Talon',
            municipality: 'Zamboanga City',
            province: 'Zamboanga del Sur',
            region: 'Region IX',
            zipCode: '7000',
          },
          permanent: { sameAsCurrent: true },
        },
  householdInfo:
    'householdInfo' in overrides
      ? overrides.householdInfo
      : {
          headFullName: 'Pedro Dela Cruz',
          headRelationship: 'Father',
          totalMembers: '5',
          monthlyIncome: 'Less than P11,000',
          mainSourceOfIncome: 'Farming',
          govAssistance: '4Ps',
        },
  parentGuardianInfo:
    'parentGuardianInfo' in overrides
      ? overrides.parentGuardianInfo
      : {
          father: { familyName: 'Dela Cruz', givenName: 'Pedro', middleName: 'Santos' },
          mother: { familyName: 'Reyes', givenName: 'Maria', middleName: 'Lim' },
        },
  householdMembers: overrides.householdMembers ?? [],
  academicInfo:
    'academicInfo' in overrides
      ? overrides.academicInfo
      : {
          previousGwa: '1.75',
          academicHonors: "Dean's Lister",
        },
  specialCircumstances:
    'specialCircumstances' in overrides
      ? overrides.specialCircumstances
      : {
          isPwd: 'No',
          isSoloParent: 'No',
          isIp: 'No',
          isAthleteArtist: 'No',
          isIndigent: 'Yes',
          indigentVerificationType: 'Barangay Certificate',
        },
  verifiedDocuments: overrides.verifiedDocuments ?? [],
  flags: overrides.flags ?? [],
});

const SAMPLE_APPS: ReadonlyArray<RawApplicationRecord> = [
  // 1. Approved CICS BSIT 1st Year Female PWD (custom Others disability) + No Income
  makeApp({
    id: 1,
    lastName: 'Alvarez',
    givenName: 'Ana',
    college: 'College of Information and Computing Sciences',
    course: 'Bachelor of Science in Information Technology',
    status: 'Approved',
    createdAt: new Date('2026-12-05T08:00:00.000Z'),
    personalInfo: {
      yearLevel: '1',
      sex: 'Female',
      age: '18',
      birthdate: '2008-01-15',
      civilStatus: 'Single',
      religion: 'Others',
      religionOthers: 'Baptist',
      mobileNumber: '+639175551111',
      emailAddress: 'ana.alvarez@zppsu.edu.ph',
      studentClassification: 'Regular',
    },
    householdInfo: {
      totalMembers: '6',
      monthlyIncome: 'No Income',
      mainSourceOfIncome: 'Others',
      mainSourceOfIncomeOthers: 'Laundry Service',
      govAssistance: '4Ps',
    },
    academicInfo: { previousGwa: '1.50', academicHonors: 'Dean Lister - 2nd Sem' },
    specialCircumstances: {
      isPwd: true,
      pwdType: 'Others',
      pwdTypeOthers: 'Mobility Impairment',
      isSoloParent: false,
      isIp: 'No',
      isIndigent: true,
      indigentVerificationType: 'DSWD-Assessed',
      isAthleteArtist: 'No',
    },
  }),
  // 2. Approved CICS BSIS 2nd Year Male Solo Parent + IP (Others custom tribe)
  makeApp({
    id: 2,
    lastName: 'Bautista',
    givenName: 'Carlo',
    college: 'College of Information and Computing Sciences',
    course: 'Bachelor of Science in Information Systems',
    status: 'Approved',
    createdAt: new Date('2026-11-28T08:00:00.000Z'),
    personalInfo: {
      yearLevel: '2nd Year',
      sex: 'Male',
      age: '20',
      birthdate: '2006-05-20',
      civilStatus: 'Single',
      religion: 'Islam',
      mobileNumber: '09182223333',
      emailAddress: 'carlo.b@zppsu.edu.ph',
      studentClassification: 'Irregular',
    },
    householdInfo: {
      totalMembers: '4',
      monthlyIncome: 'P11,000 - P21,999',
      mainSourceOfIncome: 'Fishing',
      govAssistance: 'None',
    },
    academicInfo: { previousGwa: '2.10', academicHonors: 'None' },
    specialCircumstances: {
      isPwd: 'No',
      isSoloParent: 'Yes',
      isIp: 'Yes',
      ipTribe: 'Others',
      ipTribeOthers: 'Badjao',
      isIndigent: 'No',
      isAthleteArtist: 'Yes',
      athleteType: 'Track',
      athleteHighestCompetition: 'Regional',
    },
  }),
  // 3. Approved CTE BSE (Secondary Education) — tests BSE acronym disambiguation!
  makeApp({
    id: 3,
    lastName: 'Castro',
    givenName: 'Elena',
    college: 'College of Teacher Education',
    course: 'Bachelor of Secondary Education',
    status: 'Approved',
    createdAt: new Date('2026-12-03T12:00:00.000Z'),
    personalInfo: {
      yearLevel: '3rd Year',
      sex: 'Female',
      major: 'Major in Mathematics',
      birthdate: '2005-09-10',
      civilStatus: 'Single',
      religion: 'Roman Catholic',
      mobileNumber: '639193334444',
      emailAddress: 'elena@zppsu.edu.ph',
      studentClassification: 'Regular',
    },
    householdInfo: {
      totalMembers: '3',
      monthlyIncome: 'P22,000 - P43,999',
      mainSourceOfIncome: 'Private Employment',
      govAssistance: 'None',
    },
    academicInfo: { previousGwa: '92.5', academicHonors: "President's Lister" },
    specialCircumstances: {
      isPwd: 'No',
      isSoloParent: 'No',
      isIp: 'Yes',
      ipTribe: 'Subanen',
      isIndigent: 'No',
      isAthleteArtist: 'No',
    },
  }),
  // 4. Approved SBA BSE (Entrepreneurship) — tests BSE disambiguation + CSV formula injection defense!
  makeApp({
    id: 4,
    lastName: '=SUM(A1:A2)',
    givenName: 'Diego',
    college: 'School of Business Administration',
    course: 'Bachelor of Science in Entrepreneurship',
    status: 'Approved',
    createdAt: new Date('2026-10-01T08:00:00.000Z'),
    personalInfo: {
      yearLevel: '',
      sex: 'Male',
      birthdate: '2004-02-02',
      civilStatus: 'Married',
      religion: 'Roman Catholic',
      mobileNumber: '9174445555',
      emailAddress: 'diego@zppsu.edu.ph',
      studentClassification: 'Transferee',
    },
    addressInfo: {
      current: {
        street: '+cmd|calc',
        barangay: 'Tetuan',
        municipality: 'Zamboanga City',
        province: 'Zamboanga del Sur',
        zipCode: '7000',
      },
      permanent: { sameAsCurrent: true },
    },
    householdInfo: {
      totalMembers: '2',
      monthlyIncome: 'Less than P11,000',
      mainSourceOfIncome: 'Small Business',
      govAssistance: 'AKAP',
    },
    academicInfo: { previousGwa: '', academicHonors: '' },
    specialCircumstances: { isPwd: 'No', isSoloParent: 'No', isIp: 'No', isIndigent: 'No', isAthleteArtist: 'No' },
  }),
  // 5. Pending record (MUST ALWAYS BE EXCLUDED)
  makeApp({
    id: 5,
    lastName: 'PendingStudent',
    givenName: 'Liza',
    status: 'Pending',
  }),
  // 6. Rejected record (MUST ALWAYS BE EXCLUDED)
  makeApp({
    id: 6,
    lastName: 'RejectedStudent',
    givenName: 'Mark',
    status: 'Rejected',
  }),
  // 7. Approved but has unresolved duplicate flag (MUST ALWAYS BE EXCLUDED)
  makeApp({
    id: 7,
    lastName: 'FlaggedDuplicate',
    givenName: 'Rico',
    status: 'Approved',
    flags: [{ matchReason: 'Exact Name Match in TES', isResolved: false }],
  }),
  // 8. Approved with completely malformed/null JSON fields (MUST NEVER CRASH)
  makeApp({
    id: 8,
    lastName: 'NullSafe',
    givenName: 'Nina',
    status: 'Approved',
    personalInfo: null,
    addressInfo: 'not-valid-json',
    householdInfo: null,
    parentGuardianInfo: null,
    academicInfo: null,
    specialCircumstances: null,
  }),
];

test('1. Enforces Approved-only scope & excludes duplicate holds even if spoofed', () => {
  const filters = sanitizeCriteriaFilters({
    statuses: ['Pending', 'Rejected', 'Flagged'],
    excludeFlagged: false,
  });
  assert.deepEqual(filters.statuses, ['Approved']);
  assert.equal(filters.excludeFlagged, true);

  const res = filterAndSortApplicants(SAMPLE_APPS, filters);
  // Approved non-flagged: IDs 1, 2, 3, 4, 8 (5 scholars)
  assert.equal(res.summary.totalPool, 5);
  assert.equal(res.summary.matchingCount, 5);
  assert.equal(res.summary.annex1EligibleCount, 5);
  assert.equal(res.summary.flaggedInPoolCount, 1);
  assert.equal(res.rows.some((r) => r.id === 5 || r.id === 6 || r.id === 7), false);
});

test('2. Normalizes yearLevel, mobileNumber, GWA percentage, and null JSON safely', () => {
  assert.deepEqual(normalizeYearLevel('1'), { num: '1', label: '1st Year' });
  assert.deepEqual(normalizeYearLevel('2nd Year'), { num: '2', label: '2nd Year' });
  assert.deepEqual(normalizeYearLevel('Fourth Year'), { num: '4', label: '4th Year' });

  const filters = sanitizeCriteriaFilters({});
  const res = filterAndSortApplicants(SAMPLE_APPS, filters);
  const ana = res.rows.find((r) => r.id === 1)!;
  const carlo = res.rows.find((r) => r.id === 2)!;
  const elena = res.rows.find((r) => r.id === 3)!;
  const nina = res.rows.find((r) => r.id === 8)!;

  assert.equal(ana.mobileNumber, '9175551111');
  assert.equal(carlo.mobileNumber, '9182223333');
  assert.equal(elena.mobileNumber, '9193334444');
  assert.equal(elena.previousGwa !== null && elena.previousGwa >= 1 && elena.previousGwa <= 5, true);
  assert.equal(nina.fullName, 'NullSafe, Nina R.');
  assert.equal(nina.previousGwaDisplay, '—');
});

test('3. Filters College + Course + Year + Sex + Monthly Income accurately', () => {
  const cicsBsit = filterAndSortApplicants(
    SAMPLE_APPS,
    sanitizeCriteriaFilters({
      colleges: ['CICS'],
      courses: ['Bachelor of Science in Information Technology'],
      yearLevels: ['1'],
      sexes: ['Female'],
      monthlyIncomeBrackets: ['No Income'],
    })
  );
  assert.deepEqual(cicsBsit.rows.map((r) => r.id), [1]);

  // Impossible combination -> clean empty list
  const empty = filterAndSortApplicants(
    SAMPLE_APPS,
    sanitizeCriteriaFilters({ colleges: ['CICS'], sexes: ['Male'], yearLevels: ['4'] })
  );
  assert.equal(empty.rows.length, 0);
  assert.equal(empty.summary.matchingCount, 0);
});

test('4. Priority Sectors Match ANY vs Match ALL + "Others" custom value filters', () => {
  const anyPriority = filterAndSortApplicants(
    SAMPLE_APPS,
    sanitizeCriteriaFilters({ prioritySectors: ['pwd', 'soloParent'], priorityMatchMode: 'any' })
  );
  assert.deepEqual(anyPriority.rows.map((r) => r.id).sort(), [1, 2]);

  const allPriority = filterAndSortApplicants(
    SAMPLE_APPS,
    sanitizeCriteriaFilters({ prioritySectors: ['pwd', 'indigent'], priorityMatchMode: 'all' })
  );
  assert.deepEqual(allPriority.rows.map((r) => r.id), [1]);

  // "Others" matches custom values and never matches blank values
  const pwdOthers = filterAndSortApplicants(SAMPLE_APPS, sanitizeCriteriaFilters({ pwdTypes: ['Others'] }));
  assert.deepEqual(pwdOthers.rows.map((r) => r.id), [1]);

  const ipOthers = filterAndSortApplicants(SAMPLE_APPS, sanitizeCriteriaFilters({ ipTribes: ['Others'] }));
  assert.deepEqual(ipOthers.rows.map((r) => r.id), [2]);

  const incomeSourceOthers = filterAndSortApplicants(
    SAMPLE_APPS,
    sanitizeCriteriaFilters({ mainIncomeSources: ['Others'] })
  );
  assert.deepEqual(incomeSourceOthers.rows.map((r) => r.id), [1]);

  const religionOthers = filterAndSortApplicants(
    SAMPLE_APPS,
    sanitizeCriteriaFilters({ religions: ['Others'] })
  );
  assert.deepEqual(religionOthers.rows.map((r) => r.id), [1]); // Excludes id=8 (blank religion)
});

test('5. Deep criteria: Honors fuzzy match, GWA range, custom local date range, and sorting', () => {
  const honors = filterAndSortApplicants(
    SAMPLE_APPS,
    sanitizeCriteriaFilters({ academicHonors: ["Dean's Lister"] })
  );
  assert.deepEqual(honors.rows.map((r) => r.id), [1]);

  const customDate = filterAndSortApplicants(
    SAMPLE_APPS,
    sanitizeCriteriaFilters({ dateRange: 'custom', fromDate: '2026-12-01', toDate: '2026-12-05' })
  );
  assert.deepEqual(customDate.rows.map((r) => r.id).sort(), [1, 3, 8]);

  const byYear = filterAndSortApplicants(SAMPLE_APPS, sanitizeCriteriaFilters({ sortBy: 'year_level' }));
  // Empty year levels (ids 4 & 8) sort AFTER 1st/2nd/3rd year
  assert.deepEqual(byYear.rows.slice(0, 3).map((r) => r.id), [1, 2, 3]);

  const byIncome = filterAndSortApplicants(SAMPLE_APPS, sanitizeCriteriaFilters({ sortBy: 'income_lowest' }));
  assert.equal(byIncome.rows[0]?.id, 1); // No Income first
});

test('6. Custom Excel (.xlsx) exports ONLY chosen columns and disambiguates BSE (CTE) vs BSE (SBA)', async () => {
  const res = filterAndSortApplicants(SAMPLE_APPS, sanitizeCriteriaFilters({}));
  const cols = resolveSelectedColumns(['studentId', 'fullName', 'collegeAbbr', 'courseAbbr', 'mobileNumber']);

  // Single sheet
  const flatBuf = await generateCustomListWorkbook({
    rows: res.rows,
    columns: cols,
    groupBy: 'none',
    criteriaSummary: 'Approved Scholars Only',
  });
  const wbFlat = new ExcelJS.Workbook();
  await wbFlat.xlsx.load(flatBuf as unknown as ArrayBuffer);
  const sheet = wbFlat.getWorksheet('Student List');
  assert.ok(sheet, 'Student List worksheet must exist');
  const headerCells = Array.from({ length: 6 }, (_, idx) => sheet.getRow(5).getCell(idx + 1).value);
  assert.deepEqual(headerCells, [
    '#',
    'Student ID',
    'Full Name',
    'College',
    'Program',
    'Mobile No.',
  ]);
  assert.equal(sheet.rowCount, 5 + res.rows.length);
  assert.equal(sheet.getRow(6).getCell(2).value, res.rows[0]?.studentId);

  // Split by course — BSE (CTE) and BSE (SBA) must be separate sheets!
  const splitBuf = await generateCustomListWorkbook({
    rows: res.rows,
    columns: resolveSelectedColumns(DEFAULT_EXPORT_COLUMNS),
    groupBy: 'course',
    criteriaSummary: 'Approved Scholars Only',
  });
  const wbSplit = new ExcelJS.Workbook();
  await wbSplit.xlsx.load(splitBuf as unknown as ArrayBuffer);
  const sheetNames = wbSplit.worksheets.map((w) => w.name);
  assert.ok(sheetNames.includes('Overview Summary'), 'Overview Summary sheet must exist');
  assert.ok(sheetNames.includes('BSE (CTE)'), 'BSE (CTE) sheet must exist separately');
  assert.ok(sheetNames.includes('BSE (SBA)'), 'BSE (SBA) sheet must exist separately');
});

test('7. Custom CSV (.csv) includes UTF-8 BOM, chosen columns, and neutralizes formula injection', () => {
  const res = filterAndSortApplicants(SAMPLE_APPS, sanitizeCriteriaFilters({}));
  const cols = resolveSelectedColumns(['lastName', 'currentAddress', 'mobileNumber']);
  const csv = generateCustomListCsv(res.rows, cols).toString('utf8');

  assert.ok(csv.startsWith('\uFEFF'), 'CSV must start with UTF-8 BOM');
  assert.ok(csv.includes("'=SUM(A1:A2)"), 'Leading = must be neutralized');
  assert.ok(csv.includes("'+cmd|calc"), 'Leading + must be neutralized');
  assert.ok(csv.includes('09175551111'), 'Mobile number formatted cleanly without +63 formula issue');
});

test('8. Official CHED/UniFAST Annex 1 (.xlsm) preserves native template, General Instructions types, registry courses, and Others IP tribe', async () => {
  const approvedApps = SAMPLE_APPS.filter((a) => a.id === 1 || a.id === 2 || a.id === 3);
  const xlsmBuf = await generateAnnex1Buffer(approvedApps);
  const wb = await XlsxPopulate.fromDataAsync(xlsmBuf);
  const sheet = wb.sheet('Annex 1');
  assert.ok(sheet, 'Annex 1 sheet must remain intact');

  // Row 9 = Ana Alvarez (numeric Female 1, numeric Year 1, BSIT, PWD Others -> MOBILITY IMPAIRMENT, numeric zip & phone, IP -> NO)
  assert.equal(Number(sheet.row(9).cell(1).value()), 1);
  assert.equal(sheet.row(9).cell(3).value(), 'ALVAREZ');
  assert.equal(sheet.row(9).cell(7).value(), 1);
  assert.equal(sheet.row(9).cell(8).style('numberFormat'), 'yyyy-mm-dd');
  assert.equal(sheet.row(9).cell(9).value(), 'BACHELOR OF SCIENCE IN INFORMATION TECHNOLOGY');
  assert.equal(sheet.row(9).cell(10).value(), 1);
  assert.equal(sheet.row(9).cell(18).value(), 7000);
  assert.equal(sheet.row(9).cell(19).value(), 'MOBILITY IMPAIRMENT');
  assert.equal(sheet.row(9).cell(20).value(), 9175551111);
  assert.equal(sheet.row(9).cell(22).value(), 'NO');

  // Row 10 = Carlo Bautista (numeric Male 0, numeric Year 2, IP Others -> BADJAO, numeric 10-digit mobile)
  assert.equal(Number(sheet.row(10).cell(1).value()), 2);
  assert.equal(sheet.row(10).cell(7).value(), 0);
  assert.equal(sheet.row(10).cell(10).value(), 2);
  assert.equal(sheet.row(10).cell(20).value(), 9182223333);
  assert.equal(sheet.row(10).cell(22).value(), 'BADJAO');

  // Row 11 = Elena Castro (BSE + Major in Mathematics -> exact HEI Registry string, numeric Year 3)
  assert.equal(sheet.row(11).cell(9).value(), 'BACHELOR OF SECONDARY EDUCATION MAJOR IN MATHEMATICS');
  assert.equal(sheet.row(11).cell(10).value(), 3);
  assert.equal(sheet.row(11).cell(22).value(), 'SUBANEN');

  // Row 12 must be cleanly cleared
  assert.equal(sheet.row(12).cell(1).value(), undefined);
});

test('9. PSGC location filters (Region, Province, City alias, Barangay, ZIP) and "Others" specify inputs', () => {
  // "City of Zamboanga" (PSGC format) matches "Zamboanga City" stored in applications
  const psgcZamboanga = filterAndSortApplicants(
    SAMPLE_APPS,
    sanitizeCriteriaFilters({
      region: 'Zamboanga Peninsula',
      province: 'Zamboanga del Sur',
      municipality: 'City of Zamboanga',
      barangay: 'Talon-Talon',
      zipCode: '7000',
    })
  );
  assert.deepEqual(psgcZamboanga.rows.map((r) => r.id).sort(), [1, 2, 3]);

  const tetuanOnly = filterAndSortApplicants(
    SAMPLE_APPS,
    sanitizeCriteriaFilters({ municipality: 'City of Zamboanga', barangay: 'Tetuan', zipCode: '7000' })
  );
  assert.deepEqual(tetuanOnly.rows.map((r) => r.id), [4]);

  const wrongZip = filterAndSortApplicants(SAMPLE_APPS, sanitizeCriteriaFilters({ zipCode: '7001' }));
  assert.equal(wrongZip.rows.length, 0);

  // "Others" + specify narrows custom non-standard values
  const baptist = filterAndSortApplicants(
    SAMPLE_APPS,
    sanitizeCriteriaFilters({ religions: ['Others'], religionOther: 'Baptist' })
  );
  assert.deepEqual(baptist.rows.map((r) => r.id), [1]);

  const buddhist = filterAndSortApplicants(
    SAMPLE_APPS,
    sanitizeCriteriaFilters({ religions: ['Others'], religionOther: 'Buddhism' })
  );
  assert.equal(buddhist.rows.length, 0);

  const mobilityPwd = filterAndSortApplicants(
    SAMPLE_APPS,
    sanitizeCriteriaFilters({ pwdTypes: ['Others'], pwdTypeOther: 'Mobility' })
  );
  assert.deepEqual(mobilityPwd.rows.map((r) => r.id), [1]);

  const badjaoIp = filterAndSortApplicants(
    SAMPLE_APPS,
    sanitizeCriteriaFilters({ ipTribes: ['Others'], ipTribeOther: 'Badjao' })
  );
  assert.deepEqual(badjaoIp.rows.map((r) => r.id), [2]);

  const laundryIncome = filterAndSortApplicants(
    SAMPLE_APPS,
    sanitizeCriteriaFilters({ mainIncomeSources: ['Others'], mainIncomeSourceOther: 'Laundry' })
  );
  assert.deepEqual(laundryIncome.rows.map((r) => r.id), [1]);
});

const runAll = async () => {
  let passed = 0;
  for (const tc of tests) {
    try {
      await tc.fn();
      console.log(`PASS  ${tc.name}`);
      passed += 1;
    } catch (error) {
      console.error(`FAIL  ${tc.name}`);
      console.error(error);
      process.exitCode = 1;
    }
  }
  console.log(`\n${passed}/${tests.length} backend criteria & export tests passed.`);
};

runAll();
