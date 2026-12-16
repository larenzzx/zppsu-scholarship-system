/**
 * Final-defense demo data (P1-9). Run with `npm run seed:demo` after `npx prisma db seed`.
 * Safe to re-run: it removes only its own records (5-digit APP-YYYY-9xxxx references, the sample
 * TES upload and every list that contains a demo applicant) and recreates them. See docs/demo-setup.md.
 */
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import prisma from '../src/config/db';
import { crossReferenceUpload } from '../src/services/masterlistMatcher';
import { generateList } from '../src/services/generatedListService';
import { sanitizeCriteriaFilters } from '../src/controllers/criteriaList.controller';
import { buildApplicationPayload, type SeedProfile } from './seedApplications';
import { ensureScholarshipPrograms } from './scholarshipPrograms';

const TES_FILE = path.join(__dirname, 'demo', 'sample-tes-masterlist.csv');
const PREVIOUS = { schoolYear: '2025-2026', semester: '2nd' } as const;
const CURRENT = { schoolYear: '2026-2027', semester: '1st' } as const;

const PAIRS: ReadonlyArray<readonly [string, string]> = [
  ['College of Information and Computing Sciences', 'Bachelor of Science in Information Technology'], // 0
  ['College of Information and Computing Sciences', 'Bachelor of Science in Information Systems'], // 1
  ['College of Teacher Education', 'Bachelor of Elementary Education'], // 2
  ['College of Teacher Education', 'Bachelor of Secondary Education'], // 3
  ['College of Teacher Education', 'Bachelor of Technology and Livelihood Education'], // 4
  ['College of Engineering and Technology', 'Bachelor of Science in Civil Engineering'], // 5
  ['College of Engineering and Technology', 'Bachelor of Industrial Technology'], // 6
  ['School of Business Administration', 'Bachelor of Science in Entrepreneurship'], // 7
  ['School of Business Administration', 'Bachelor of Science in Hospitality Management'], // 8
  ['College of Arts, Humanities, and Social Sciences', 'Bachelor of Science in Development Communication'], // 9
  ['College of Arts, Humanities, and Social Sciences', 'Bachelor in Fine Arts'], // 10
  ['College of Maritime Education', 'Bachelor of Science in Marine Engineering'], // 11
  ['College of Physical Education and Sports', 'Bachelor of Physical Education (BPED)'], // 12
  ['College of Physical Education and Sports', 'Bachelor of Science in Exercise and Sports Sciences'], // 13
  ['Pre-Baccalaureate / Non-Degree Programs', '2-Year Associate in Industrial Technology'], // 14
  ['Pre-Baccalaureate / Non-Degree Programs', '3-Year Diploma of Technology'], // 15
];

type Status = 'Pending' | 'Flagged' | 'Approved' | 'Rejected';
// ref suffix | cycle | student ID | last, first, middle | sex | birthdate | PAIRS index | year | GWA | income | members | sectors | status | remarks
type Row = [number, 'prev' | 'cur', string, string, string, string, 'M' | 'F', string, number, number, string, string, number, string, Status, string?];

const LOW = 'Less than P11,000';
const MID = 'P11,000 - P21,999';
const UPPER = 'P22,000 - P43,999';
const HIGH = 'P44,000 - P76,999';
const TOP = 'P77,000 - P131,999';
const NONE = 'No Income';

const ROWS: ReadonlyArray<Row> = [
  // SY 2025-2026, 2nd semester: the Coronel list that awarded the returning applicant (90001)
  [90001, 'prev', '2023-7101', 'Abubakar', 'Rohaina', 'Sahibul', 'F', '2004-08-19', 0, 2, '1.80', NONE, 7, 'pwd', 'Approved'],
  [90002, 'prev', '2023-7102', 'Lim', 'Danilo', 'Cruz', 'M', '2003-11-02', 6, 3, '2.10', LOW, 5, 'pwd indigent', 'Approved'],
  [90003, 'prev', '2023-7103', 'Hadjula', 'Sitti', 'Amil', 'F', '2004-02-27', 2, 2, '1.95', LOW, 6, 'pwd ip', 'Approved'],
  [90004, 'prev', '2023-7104', 'Ramos', 'Edgar', 'Villanueva', 'M', '2002-06-11', 7, 4, '2.35', MID, 4, 'pwd', 'Approved'],
  [90005, 'prev', '2023-7105', 'Caballero', 'Jenny', 'Rojas', 'F', '2004-12-05', 9, 2, '2.25', MID, 5, 'pwd solo', 'Approved'],
  [90006, 'prev', '2023-7106', 'Mustafa', 'Ali', 'Jumdail', 'M', '2003-09-30', 11, 3, '2.50', UPPER, 3, 'pwd', 'Approved'],
  [90007, 'prev', '2023-7107', 'Torres', 'Mylene', 'Garcia', 'F', '2004-03-03', 3, 2, '1.60', UPPER, 4, '', 'Approved'],
  [90008, 'prev', '2023-7108', 'Gonzales', 'Ryan', 'Pe', 'M', '2003-01-21', 1, 3, '2.80', HIGH, 3, '', 'Rejected', 'Family income above the program ceiling.'],
  // SY 2026-2027, 1st semester (current). 90001 is the same student as last semester's awardee.
  [90001, 'cur', '2023-7101', 'Abubakar', 'Rohaina', 'Sahibul', 'F', '2004-08-19', 0, 3, '1.85', NONE, 7, 'pwd', 'Approved'],
  [90002, 'cur', '2024-7201', 'Saavedra', 'Kristoffer', 'Dela Cruz', 'M', '2005-04-12', 1, 2, '1.15', UPPER, 4, 'pwd', 'Approved'],
  [90003, 'cur', '2024-7202', 'Jalani', 'Nurmina', 'Asdali', 'F', '2005-07-08', 2, 2, '2.05', LOW, 8, 'pwd indigent ip', 'Approved'],
  [90004, 'cur', '2024-7203', 'Bernardo', 'Jose Miguel', 'Santos', 'M', '2004-10-17', 5, 3, '2.40', LOW, 6, 'pwd', 'Approved'],
  [90005, 'cur', '2024-7204', 'Ismael', 'Aisha', 'Tahir', 'F', '2005-01-29', 8, 2, '1.90', MID, 5, 'pwd solo', 'Approved'],
  [90006, 'cur', '2024-7205', 'Villanueva', 'Mark', 'Ocampo', 'M', '2004-05-05', 12, 3, '2.60', NONE, 6, 'pwd athlete', 'Approved'],
  [90007, 'cur', '2024-7206', 'Fernandez', 'Clarisse', 'Uy', 'F', '2005-09-14', 10, 1, '2.20', MID, 3, 'pwd', 'Approved'],
  [90008, 'cur', '2024-7207', 'Akbar', 'Rashid', 'Indanan', 'M', '2004-11-23', 11, 3, '2.75', UPPER, 4, 'pwd', 'Approved'],
  [90009, 'cur', '2024-7208', 'Santiago', 'Patricia', 'Lopez', 'F', '2005-02-02', 3, 2, '1.25', HIGH, 4, '', 'Approved'],
  [90010, 'cur', '2024-7209', 'Reyes', 'Christian', 'Mendoza', 'M', '2004-07-19', 0, 3, '1.35', UPPER, 5, '', 'Approved'],
  [90011, 'cur', '2024-7210', 'Abdurahman', 'Hadja', 'Salih', 'F', '2005-12-01', 4, 1, '1.80', LOW, 9, 'indigent ip', 'Approved'],
  [90012, 'cur', '2024-7211', 'Castro', 'Leonardo', 'Perez', 'M', '2004-03-28', 6, 3, '2.15', LOW, 7, 'indigent', 'Approved'],
  [90013, 'cur', '2024-7212', 'Dimaporo', 'Farhana', 'Lucman', 'F', '2005-06-16', 7, 2, '1.55', MID, 5, 'solo', 'Approved'],
  [90014, 'cur', '2024-7213', 'Ong', 'Bea', 'Tan', 'F', '2005-08-08', 1, 2, '1.45', TOP, 3, '', 'Approved'],
  [90015, 'cur', '2024-7214', 'Marquez', 'Joel', 'Domingo', 'M', '2004-01-15', 14, 2, '2.30', NONE, 6, 'indigent', 'Approved'],
  [90016, 'cur', '2024-7215', 'Sahiron', 'Jamila', 'Abdulla', 'F', '2005-05-25', 9, 2, '1.65', LOW, 6, 'ip', 'Approved'],
  [90017, 'cur', '2024-7216', 'Aquino', 'Raphael', 'Torres', 'M', '2004-09-09', 13, 3, '1.95', MID, 4, 'athlete', 'Approved'],
  [90018, 'cur', '2024-7217', 'Navarro', 'Lovely', 'Santos', 'F', '2005-10-30', 2, 1, '2.45', UPPER, 5, '', 'Approved'],
  // On the sample TES file: flagged by the real matcher when the file is "uploaded" below
  [90019, 'cur', '2024-7218', 'Dela Pena', 'Maricar', 'Santos', 'F', '2004-04-04', 3, 3, '1.85', LOW, 6, 'indigent', 'Pending'],
  [90020, 'cur', '2023-7114', 'Alawi', 'Nurhaida', 'Jaafar', 'F', '2003-12-12', 0, 4, '2.00', MID, 5, '', 'Pending'],
  [90021, 'cur', '2024-7219', 'Cruz', 'Angelo', 'Ramirez', 'M', '2005-03-17', 5, 2, '1.70', MID, 5, '', 'Pending'],
  [90022, 'cur', '2024-7220', 'Mohammad', 'Sittie', 'Usman', 'F', '2005-11-11', 8, 1, '2.10', LOW, 7, 'pwd indigent', 'Pending'],
  [90023, 'cur', '2024-7221', 'Garcia', 'Paolo', 'Lim', 'M', '2004-12-20', 0, 3, '2.20', UPPER, 4, '', 'Pending'],
  [90024, 'cur', '2024-7222', 'Tulawie', 'Rahima', 'Ali', 'F', '2005-07-27', 2, 2, '1.90', NONE, 8, 'ip indigent', 'Pending'],
  [90025, 'cur', '2024-7223', 'Flores', 'Kevin', 'Bautista', 'M', '2004-06-06', 11, 2, '2.55', MID, 5, 'athlete', 'Pending'],
  [90026, 'cur', '2024-7224', 'Mendoza', 'Grace', 'Aquino', 'F', '2005-01-09', 10, 1, '1.80', HIGH, 3, '', 'Pending'],
  [90027, 'cur', '2024-7225', 'Salazar', 'Vincent', 'Ong', 'M', '2004-08-31', 15, 2, '2.65', LOW, 6, 'solo', 'Pending'],
  [90028, 'cur', '2024-7226', 'Hassan', 'Nurjana', 'Kamlon', 'F', '2005-04-21', 12, 2, '2.00', MID, 6, '', 'Pending'],
  [90029, 'cur', '2024-7227', 'Uy', 'Bryan', 'Co', 'M', '2004-02-14', 7, 3, '2.90', TOP, 3, '', 'Rejected', 'Family income above the program ceiling.'],
  [90030, 'cur', '2024-7228', 'Pascual', 'Diane', 'Rivera', 'F', '2005-06-03', 3, 2, '3.00', HIGH, 4, '', 'Rejected', 'GWA below the minimum requirement.'],
  [90031, 'cur', '2024-7229', 'Lopez', 'Arnold', 'Reyes', 'M', '2004-10-10', 6, 3, '2.20', UPPER, 5, '', 'Rejected', 'Incomplete documents after two follow-ups.'],
  [90032, 'cur', '2024-7230', 'Jumaani', 'Sherwin', 'Abu', 'M', '2005-03-08', 1, 1, '2.50', MID, 4, '', 'Rejected', 'Not enrolled for the current semester.'],
];

const YEARS = ['1st Year', '2nd Year', '3rd Year', '4th Year'];
const BARANGAYS = ['Tetuan', 'Sta. Maria', 'Tumaga', 'Putik', 'Talon-Talon', 'Guiwan', 'Baliwasan', 'Pasonanca'];
const refOf = (row: Row) => `APP-${row[1] === 'prev' ? 2025 : 2026}-${row[0]}`;
const ageOn = (birthdate: string) => String(2026 - Number(birthdate.slice(0, 4)) - (birthdate.slice(5) > '12-14' ? 1 : 0));

const toProfile = (row: Row, index: number): SeedProfile => {
  const [suffix, cycle, studentId, lastName, givenName, middleName, sex, birthdate, pair, year, gwa, income, members, sectorText] = row;
  const sectors = new Set(sectorText.split(' ').filter(Boolean));
  const poor = income === NONE || income === LOW;
  const slug = `${givenName}.${lastName}`.toLowerCase().replace(/[^a-z.]/g, '');
  return {
    referenceNumber: refOf(row),
    studentId,
    lastName,
    givenName,
    middleName,
    sex: sex === 'M' ? 'Male' : 'Female',
    age: ageOn(birthdate),
    birthdate,
    civilStatus: 'Single',
    placeOfBirth: 'Zamboanga City',
    religion: index % 3 === 0 ? 'Islam' : 'Roman Catholic',
    mobileNumber: `917${String(5000000 + suffix).slice(-7)}`,
    emailAddress: `${slug}@example.com`,
    college: PAIRS[pair][0],
    course: PAIRS[pair][1],
    yearLevel: YEARS[year - 1],
    studentClassification: 'Regular',
    previousGwa: gwa,
    academicHonors: Number(gwa) <= 1.5 ? "Dean's Lister" : '',
    address: {
      street: `Purok ${(index % 7) + 1}`,
      barangay: BARANGAYS[index % BARANGAYS.length],
      municipality: 'Zamboanga City',
      province: 'Zamboanga del Sur',
      region: 'Region IX (Zamboanga Peninsula)',
      zipCode: '7000',
    },
    household: {
      headFullName: `${sectors.has('solo') ? givenName : 'Ernesto'} ${lastName}`,
      headRelationship: sectors.has('solo') ? 'Self' : 'Father',
      totalMembers: String(members),
      monthlyIncome: income,
      mainSourceOfIncome: poor ? 'Daily Wage' : 'Private Employment',
      govAssistance: sectors.has('indigent') ? '4Ps' : 'None',
    },
    father: {
      familyName: lastName, givenName: 'Ernesto', middleName, livingStatus: 'Living',
      education: poor ? 'Elementary Graduate' : 'College Graduate', employmentStatus: poor ? 'Self-Employed' : 'Employed',
      occupationCategory: poor ? 'Labor' : 'Office Work', specificOccupation: poor ? 'Construction Worker' : 'Office Clerk',
      monthlyIncome: income,
    },
    mother: {
      familyName: middleName, givenName: 'Rosario', middleName: 'Reyes', livingStatus: 'Living',
      education: 'High School Graduate', employmentStatus: 'Unemployed', occupationCategory: 'Homemaker', monthlyIncome: NONE,
    },
    special: {
      isPwd: sectors.has('pwd'),
      pwdType: index % 2 === 0 ? 'Orthopedic Disability' : 'Visual Disability (Low Vision)',
      pwdIdNumber: sectors.has('pwd') ? `ZC-PWD-${studentId}` : '',
      pwdLgu: sectors.has('pwd') ? 'Zamboanga City' : '',
      isSoloParent: sectors.has('solo'),
      soloParentIdNumber: sectors.has('solo') ? `ZC-SP-${studentId}` : '',
      soloParentLgu: sectors.has('solo') ? 'Zamboanga City' : '',
      isIp: sectors.has('ip'),
      ipTribe: ['Subanen', 'Yakan', 'Sama-Bajau'][index % 3],
      ipNcipNumber: sectors.has('ip') ? `NCIP-IX-${studentId}` : '',
      ipDomain: sectors.has('ip') ? 'Zamboanga Peninsula' : '',
      isAthleteArtist: sectors.has('athlete'),
      athleteType: sectors.has('athlete') ? 'Varsity Sports' : '',
      athleteEvent: sectors.has('athlete') ? 'Athletics' : '',
      athleteYears: sectors.has('athlete') ? '3' : '',
      athleteHighestCompetition: sectors.has('athlete') ? 'Regional' : '',
      isIndigent: sectors.has('indigent'),
      indigentVerificationType: sectors.has('indigent') ? '4Ps Pantawid Pamilya Beneficiary' : '',
    },
    // previous semester: January 2026; current semester: the last few weeks
    daysAgo: cycle === 'prev' ? 320 + index : 2 + (index % 24),
  };
};

const removePreviousDemo = async (refs: string[]) => {
  const apps = await prisma.application.findMany({ where: { referenceNumber: { in: refs } }, select: { id: true } });
  const ids = apps.map((a) => a.id);
  // Lists first: entries block deleting their application
  const lists = await prisma.generatedList.deleteMany({ where: { entries: { some: { applicationId: { in: ids } } } } });
  const uploads = await prisma.officialRecordUpload.deleteMany({ where: { fileName: path.basename(TES_FILE) } });
  const removed = await prisma.application.deleteMany({ where: { id: { in: ids } } });
  console.log(`Removed previous demo data: ${removed.count} applications, ${lists.count} lists, ${uploads.count} uploads.`);
};

const seedTesUpload = async (uploaderId: number | null) => {
  const buffer = fs.readFileSync(TES_FILE);
  const [header, ...lines] = buffer.toString('utf8').trim().split(/\r?\n/);
  const columns = header.split(',');
  const records = lines.map((line, i) => {
    const values = line.split(',');
    const cell = (name: string) => values[columns.indexOf(name)]?.trim() ?? '';
    const rawData: Record<string, string> = Object.fromEntries(columns.map((c, j) => [c, values[j] ?? '']));
    // Same fingerprint the upload endpoint stores, so re-uploading this file is caught as a duplicate
    if (i === 0) rawData.fileHash = crypto.createHash('sha256').update(buffer).digest('hex');
    return {
      lastName: cell('Last Name'), firstName: cell('First Name'), middleName: cell('Middle Name') || null,
      studentId: cell('Student ID') || null, listReference: cell('Award No.') || null, scholarshipProgram: 'TES', rawData,
    };
  });
  const upload = await prisma.officialRecordUpload.create({
    data: {
      fileName: path.basename(TES_FILE), recordCount: records.length, uploaderId,
      uploadDate: new Date(Date.now() - 5 * 86_400_000), records: { create: records },
    },
  });
  return crossReferenceUpload(upload.id);
};

/** Generates a list with the real SAW engine, awards the top `awardCount`, then finalizes it. */
const seedFinalizedList = async (programId: number, cycle: { schoolYear: string; semester: string }, awardCount: number, userId: number | null, generatedAt: Date) => {
  const program = await prisma.scholarshipProgram.findUniqueOrThrow({ where: { id: programId } });
  const filters = { ...sanitizeCriteriaFilters(program.criteria as Record<string, unknown>), search: '', ...cycle };
  const list = await generateList({ programId, ...cycle, filters, userId });
  const entries = await prisma.generatedListEntry.findMany({ where: { listId: list.id }, orderBy: { rank: 'asc' } });
  for (const entry of entries) {
    await prisma.generatedListEntry.update({
      where: { id: entry.id },
      data: { decision: entry.rank <= awardCount ? 'Awarded' : 'Not Awarded', decidedAt: generatedAt },
    });
  }
  await prisma.generatedList.update({
    where: { id: list.id },
    data: { status: 'Finalized', generatedAt, finalizedAt: new Date(generatedAt.getTime() + 86_400_000) },
  });
  return { title: list.title, awarded: entries.filter((e) => e.rank <= awardCount).map((e) => e.applicationId) };
};

async function seedDemo() {
  const refs = ROWS.map(refOf);
  await removePreviousDemo(refs);

  for (const [key, value] of [['currentSchoolYear', CURRENT.schoolYear], ['currentSemester', CURRENT.semester]]) {
    await prisma.systemSetting.upsert({ where: { key }, update: { value }, create: { key, value } });
  }
  const programIds = await ensureScholarshipPrograms(prisma, { reset: true });
  const admin = await prisma.user.findFirst({ where: { role: { equals: 'admin', mode: 'insensitive' } }, orderBy: { id: 'asc' }, select: { id: true } });

  for (const [index, row] of ROWS.entries()) {
    const cycle = row[1] === 'prev' ? PREVIOUS : CURRENT;
    await prisma.application.create({
      data: { ...buildApplicationPayload(toProfile(row, index)), ...cycle, status: row[14], remarks: row[15] ?? null },
    });
  }
  console.log(`Created ${ROWS.length} demo applications across SY ${PREVIOUS.schoolYear} and SY ${CURRENT.schoolYear}.`);

  const flagged = await seedTesUpload(admin?.id ?? null);
  console.log(`Sample TES masterlist loaded; ${flagged} applicant(s) flagged by the matcher.`);

  const coronel = programIds['Coronel Scholarship'];
  const merit = programIds['Academic Merit Scholarship'];
  const past = await seedFinalizedList(coronel, PREVIOUS, 5, admin?.id ?? null, new Date('2026-03-10T09:00:00+08:00'));
  const now = await seedFinalizedList(merit, CURRENT, 3, admin?.id ?? null, new Date(Date.now() - 3 * 86_400_000));

  // The demo story depends on these two facts; fail loudly if the data or the ranking ever changes them
  const byRef = async (ref: string) => (await prisma.application.findUniqueOrThrow({ where: { referenceNumber: ref } })).id;
  if (!past.awarded.includes(await byRef('APP-2025-90001'))) throw new Error('Returning applicant was not awarded last semester.');
  const pwdPool = await prisma.application.findMany({ where: { referenceNumber: { in: refs.filter((r) => r.startsWith('APP-2026')) }, status: 'Approved' } });
  const pwdAwarded = pwdPool.filter((a) => now.awarded.includes(a.id) && (a.specialCircumstances as { isPwd?: string }).isPwd === 'Yes');
  if (pwdAwarded.length !== 1) throw new Error(`Expected exactly one PWD merit awardee, got ${pwdAwarded.length}.`);
  console.log(`Finalized "${past.title}" and "${now.title}". "Already awarded" will show for ${pwdAwarded[0].referenceNumber}.`);
}

seedDemo()
  .catch((err) => {
    console.error('Failed to seed demo data:', err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
