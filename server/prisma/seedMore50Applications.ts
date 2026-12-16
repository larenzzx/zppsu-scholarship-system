import { PrismaClient } from '@prisma/client';
import { SEED_50_RECORDS, type Seed50Record, type SeedStatus } from './seedMore50Data';

const prisma = new PrismaClient();

const FATHER_FIRST_NAMES = [
  'Roberto', 'Eduardo', 'Ramon', 'Arturo', 'Danilo',
  'Ibrahim', 'Abdul', 'Hector', 'Reynaldo', 'Efren',
  'Nestor', 'Rodolfo', 'Ernesto', 'Ismael', 'Mariano',
];

const MOTHER_FIRST_NAMES = [
  'Teresita', 'Marilou', 'Lorna', 'Rosario', 'Norma',
  'Sitti', 'Fatima', 'Erlinda', 'Josefina', 'Evelyn',
  'Natividad', 'Corazon', 'Minda', 'Amina', 'Leticia',
];

const SIBLING_NAMES = [
  ['Jomar', 'Rhea', 'Carlo'],
  ['Nadia', 'Samir', 'Farida'],
  ['Mika', 'Arnel', 'Joy'],
  ['Hazel', 'Dennis', 'Grace'],
];

const MOTHER_MAIDEN_MIDDLE_NAMES = [
  'Reyes', 'Cruz', 'Mendoza', 'Torres', 'Flores',
  'Garcia', 'Ramos', 'Aquino', 'Castillo', 'Navarro',
  'Salazar', 'Villanueva', 'Bautista', 'Ocampo', 'Morales',
];

const STREET_PREFIXES = [
  'Purok 2, Acacia St.', 'Purok 4, Sampaguita Rd.', 'Zone 3, Mabini St.', 'Sitio Maligaya', 'Purok 6, Narra Ave.',
  'Phase 2, Jasmine St.', 'Blk 5 Lot 12, Rizal St.', 'Purok 1, Molave Rd.', 'Zone 1, Bonifacio St.', 'Purok 7, Kamagong St.',
];

/**
 * Rebalance status targets for the existing 20 seeded APP-2026-31xx records
 * (leaves manually entered records such as APP-2026-2747 and APP-2026-6275 untouched).
 * Combined with the 50 new records (36 Approved, 6 Pending, 4 Flagged, 4 Rejected),
 * this brings the 72-application pool to ~70% Approved (51 Approved, 9 Pending, 6 Flagged, 6 Rejected).
 */
const EXISTING_BATCH_STATUS_PLAN: Record<string, { status: SeedStatus; remarks: string | null }> = {
  'APP-2026-3101': { status: 'Approved', remarks: null },
  'APP-2026-3102': { status: 'Approved', remarks: null },
  'APP-2026-3103': { status: 'Approved', remarks: null },
  'APP-2026-3104': { status: 'Approved', remarks: null },
  'APP-2026-3105': { status: 'Approved', remarks: null },
  'APP-2026-3106': { status: 'Approved', remarks: null },
  'APP-2026-3107': { status: 'Approved', remarks: null },
  'APP-2026-3108': { status: 'Approved', remarks: null },
  'APP-2026-3109': { status: 'Approved', remarks: null },
  'APP-2026-3110': { status: 'Approved', remarks: null },
  'APP-2026-3111': { status: 'Approved', remarks: null },
  'APP-2026-3112': { status: 'Pending', remarks: null },
  'APP-2026-3113': { status: 'Approved', remarks: null },
  'APP-2026-3114': { status: 'Pending', remarks: null },
  'APP-2026-3115': {
    status: 'Flagged',
    remarks: 'Duplicate hold: exact name match detected in uploaded TES Masterlist (AY 2025-2026).',
  },
  'APP-2026-3116': { status: 'Approved', remarks: null },
  'APP-2026-3117': { status: 'Approved', remarks: null },
  'APP-2026-3118': {
    status: 'Flagged',
    remarks: 'Duplicate hold: exact name match detected in uploaded TES Masterlist (AY 2025-2026).',
  },
  'APP-2026-3119': {
    status: 'Rejected',
    remarks: 'Incomplete submission: missing certified copy of previous semester grades.',
  },
  'APP-2026-3120': { status: 'Approved', remarks: null },
};

function buildPayload(rec: Seed50Record, idx: number) {
  const createdAt = new Date();
  createdAt.setDate(createdAt.getDate() - rec.daysAgo);

  const fatherFirst = FATHER_FIRST_NAMES[idx % FATHER_FIRST_NAMES.length];
  const motherFirst = MOTHER_FIRST_NAMES[idx % MOTHER_FIRST_NAMES.length];
  const siblingSet = SIBLING_NAMES[idx % SIBLING_NAMES.length];
  const street = STREET_PREFIXES[idx % STREET_PREFIXES.length];
  const mobileSuffix = String(4100000 + idx * 17321).slice(0, 7);
  const mobileNumber = `9${idx % 2 === 0 ? '17' : '26'}${mobileSuffix}`;
  const emailSlug = `${rec.givenName}.${rec.lastName}`
    .toLowerCase()
    .replace(/[^a-z0-9.]/g, '');

  const isMotherHead = Boolean(rec.special.isSoloParent);
  const headFullName = isMotherHead
    ? `${motherFirst} ${rec.middleName} ${rec.lastName}`
    : `${fatherFirst} ${rec.lastName}`;
  const headRelationship = isMotherHead ? 'Mother' : 'Father';

  const memberCount = Math.max(1, rec.members - 1);
  const householdMembers = [
    {
      name: headFullName,
      relationship: headRelationship,
      sex: isMotherHead ? 'Female' : 'Male',
      age: String(45 + (idx % 12)),
      civilStatus: isMotherHead ? 'Widowed' : 'Married',
      education: idx % 3 === 0 ? 'High School Graduate' : 'Elementary Graduate',
      occupation: rec.incomeSource,
      employmentStatus: rec.income === 'No Income' ? 'Unemployed' : 'Self-Employed',
      monthlyIncome: rec.income,
      currentlyStudying: 'No',
    },
    ...Array.from({ length: Math.min(memberCount - 1, 3) }, (_, sIdx) => ({
      name: `${siblingSet[sIdx % siblingSet.length]} ${rec.middleName} ${rec.lastName}`,
      relationship: 'Sibling',
      sex: sIdx % 2 === 0 ? 'Female' : 'Male',
      age: String(10 + sIdx * 3),
      civilStatus: 'Single',
      education: sIdx === 0 ? 'High School Level' : 'Elementary Level',
      occupation: 'Student',
      employmentStatus: 'Student',
      monthlyIncome: 'No Income',
      currentlyStudying: 'Yes',
    })),
  ];

  const address = {
    street,
    barangay: rec.barangay,
    municipality: rec.municipality,
    province: rec.province,
    region: 'Region IX (Zamboanga Peninsula)',
    zipCode: rec.zipCode,
  };

  const sp = rec.special;

  return {
    referenceNumber: rec.ref,
    studentId: rec.studentId,
    lastName: rec.lastName,
    givenName: rec.givenName,
    middleName: rec.middleName,
    college: rec.college,
    course: rec.course,
    status: rec.status,
    remarks: rec.remarks ?? null,
    createdAt,
    personalInfo: {
      noMiddleName: false,
      extension: rec.extension || '',
      major: rec.major || '',
      yearLevel: rec.yearLevel,
      sex: rec.sex,
      age: String(rec.age),
      birthdate: rec.birthdate,
      civilStatus: rec.civilStatus,
      placeOfBirth: rec.municipality,
      religion: rec.religion,
      religionOthers: '',
      mobileNumber,
      emailAddress: `${emailSlug}@example.com`,
      studentClassification: rec.classification,
      uploadDigitalSignature: null,
    },
    addressInfo: {
      current: { houseBlock: '', ...address },
      permanent: { sameAsCurrent: true, houseBlock: '', ...address },
    },
    householdInfo: {
      headFullName,
      headRelationship,
      headRelationshipOthers: '',
      totalMembers: String(rec.members),
      monthlyIncome: rec.income,
      mainSourceOfIncome: rec.incomeSource,
      mainSourceOfIncomeOthers: '',
      govAssistance: rec.govAssistance,
      govAssistanceOthers: '',
    },
    parentGuardianInfo: {
      father: {
        familyName: rec.lastName,
        givenName: fatherFirst,
        middleName: 'Santos',
        noMiddleName: false,
        extension: '',
        livingStatus: isMotherHead ? 'Deceased' : 'Living',
        education: 'High School Graduate',
        employmentStatus: isMotherHead ? 'Not Applicable' : 'Self-Employed',
        occupationCategory: rec.incomeSource,
        specificOccupation: rec.incomeSource,
        occupationOthers: '',
        employer: '',
        monthlyIncome: isMotherHead ? 'No Income' : rec.income,
      },
      mother: {
        familyName: rec.middleName,
        givenName: motherFirst,
        middleName: MOTHER_MAIDEN_MIDDLE_NAMES[idx % MOTHER_MAIDEN_MIDDLE_NAMES.length],
        noMiddleName: false,
        livingStatus: 'Living',
        education: 'High School Level',
        employmentStatus: isMotherHead ? 'Self-Employed' : 'Unemployed',
        occupationCategory: isMotherHead ? rec.incomeSource : 'Homemaker',
        specificOccupation: isMotherHead ? rec.incomeSource : 'Homemaker',
        occupationOthers: '',
        employer: '',
        monthlyIncome: isMotherHead ? rec.income : 'No Income',
      },
      guardian: {
        fullName: '',
        relationship: '',
        relationshipOthers: '',
        contact: '',
      },
    },
    householdMembers,
    academicInfo: {
      previousGwa: rec.gwa,
      academicHonors: rec.honors || '',
      uploadGrades: null,
      uploadRecommendation: null,
      uploadGwaProof: null,
    },
    specialCircumstances: {
      isPwd: sp.isPwd ? 'Yes' : 'No',
      pwdType: sp.pwdType || '',
      pwdTypeOthers: '',
      pwdIdNumber: sp.isPwd ? `PWD-IX-2025-${3201 + idx}` : '',
      pwdLgu: sp.isPwd ? `PDAO ${rec.municipality}` : '',
      pwdDateIssued: sp.isPwd ? '2024-06-10' : '',
      pwdExpiration: sp.isPwd ? '2029-06-10' : '',
      uploadPwdId: null,
      uploadMedicalCert: null,

      isSoloParent: sp.isSoloParent ? 'Yes' : 'No',
      soloParentIdNumber: sp.isSoloParent ? `SP-IX-2025-${3201 + idx}` : '',
      soloParentLgu: sp.isSoloParent ? `CSWDO ${rec.municipality}` : '',
      soloParentDateIssued: sp.isSoloParent ? '2025-02-15' : '',
      soloParentExpiration: sp.isSoloParent ? '2026-02-15' : '',
      uploadSoloParentId: null,

      isIp: sp.isIp ? 'Yes' : 'No',
      ipTribe: sp.ipTribe || '',
      ipTribeOthers: '',
      ipNcipNumber: sp.isIp ? `NCIP-IX-${3201 + idx}` : '',
      ipDomain: sp.isIp ? rec.province : '',
      uploadNcipCct: null,
      uploadNcipConfirmation: null,
      uploadTribalChieftainCert: null,

      isAthleteArtist: sp.isAthleteArtist ? 'Yes' : 'No',
      athleteType: sp.athleteType || '',
      athleteEvent: sp.athleteEvent || '',
      athleteYears: sp.isAthleteArtist ? '3' : '',
      athleteHighestCompetition: sp.athleteHighestCompetition || '',
      athleteAwards: sp.isAthleteArtist ? 'Medalist' : '',
      uploadAthleteCert: null,
      uploadAthleteAwards: null,

      isIndigent: sp.isIndigent ? 'Yes' : 'No',
      indigentVerificationType: sp.indigentVerificationType || '',
      uploadIndigentCert: null,
      uploadSocialCaseStudy: null,
      uploadCertOfIndigency: null,
    },
    verifiedDocuments: [],
  };
}

const FLAGGED_TES_DUPLICATE_REFS: ReadonlyArray<string> = [
  'APP-2026-3243',
  'APP-2026-3244',
  'APP-2026-3245',
  'APP-2026-3246',
  'APP-2026-3115',
  'APP-2026-3118',
];

/** Updates APP-2026-3115 & APP-2026-3118 names to real TES Masterlist PDF rows 6 & 7 so all 6 flagged apps match. */
const EXISTING_TES_IDENTITY_OVERRIDES: Record<
  string,
  { lastName: string; givenName: string; middleName: string; college: string; course: string }
> = {
  'APP-2026-3115': {
    lastName: 'Abbisani',
    givenName: 'Moammar',
    middleName: 'Sariol',
    college: 'College of Engineering and Technology',
    course: 'Bachelor of Science in Civil Engineering',
  },
  'APP-2026-3118': {
    lastName: 'Abdukalim',
    givenName: 'Ben Jamil',
    middleName: 'Usama',
    college: 'College of Information and Computing Sciences',
    course: 'Bachelor of Science in Information Technology',
  },
};

const FALLBACK_TES_RECORDS = [
  { lastName: 'ABA-A', firstName: 'ROLYN JAMES', middleName: 'TAGUIANG', awardNo: 'TES-20250521-08570000000-084199', appId: '09032-20250102-43560' },
  { lastName: 'ABALLE', firstName: 'ELLA MAE', middleName: 'ISIC', awardNo: 'TES-20250521-08570000000-123030', appId: '09032-20250103-42842' },
  { lastName: 'ABARICO', firstName: 'RAFAEL', middleName: 'III PELAEZ', awardNo: 'TES-20250521-08570000000-084536', appId: '09032-20250103-75851' },
  { lastName: 'ABAS', firstName: 'MELOJEAN', middleName: 'SIPADA', awardNo: 'TES-20250521-08570000000-084649', appId: '09032-20250103-103781' },
  { lastName: 'ABBISANI', firstName: 'MOAMMAR', middleName: 'SARIOL', awardNo: 'TES-20250521-08570000000-084687', appId: '09032-20250103-103768' },
  { lastName: 'ABDUKALIM', firstName: 'BEN JAMIL', middleName: 'USAMA', awardNo: 'TES-20250521-08570000000-084709', appId: '09032-20250102-32758' },
];

const escapeRegex = (val: string) => val.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const containsWholePhrase = (haystack: string, needle: string) => {
  const clean = needle.trim();
  if (clean.length < 2) return false;
  return new RegExp(`\\b${escapeRegex(clean)}\\b`, 'i').test(haystack);
};

async function syncDuplicateHolds(pendingTestMode: boolean) {
  const targetApps = await prisma.application.findMany({
    where: { referenceNumber: { in: [...FLAGGED_TES_DUPLICATE_REFS] } },
    select: { id: true, referenceNumber: true, lastName: true, givenName: true },
  });

  if (targetApps.length === 0) return 0;

  // Clear existing flags for these 6 apps so re-running stays clean & idempotent
  await prisma.flaggedApplication.deleteMany({
    where: { applicationId: { in: targetApps.map((a) => a.id) } },
  });

  // In --pending-test mode, leave them Pending with 0 flags so the admin can test live PDF upload detection
  if (pendingTestMode) {
    await prisma.application.updateMany({
      where: { id: { in: targetApps.map((a) => a.id) } },
      data: { status: 'Pending', remarks: null },
    });
    return 0;
  }

  let officialRecords = await prisma.officialScholarRecord.findMany({
    orderBy: { id: 'desc' },
  });

  // Match against existing uploaded TES masterlist records first; seed fallback reference records only if unmatched
  const unmatchedApps: typeof targetApps = [];
  let linkedCount = 0;

  const findMatch = (app: (typeof targetApps)[number], pool: typeof officialRecords) =>
    pool.find((rec) => {
      const full = `${rec.lastName} ${rec.firstName} ${rec.middleName || ''}`.toLowerCase().trim();
      return (
        containsWholePhrase(full, app.lastName.toLowerCase()) &&
        containsWholePhrase(full, app.givenName.toLowerCase())
      );
    });

  for (const app of targetApps) {
    const match = findMatch(app, officialRecords);
    if (match) {
      await prisma.flaggedApplication.create({
        data: {
          applicationId: app.id,
          officialRecordId: match.id,
          matchReason: `Exact Name Match in ${match.scholarshipProgram}`,
        },
      });
      linkedCount++;
    } else {
      unmatchedApps.push(app);
    }
  }

  if (unmatchedApps.length > 0) {
    const upload = await prisma.officialRecordUpload.create({
      data: {
        fileName: 'Zamboanga_Peninsula_Polytechnic_State_University_TES_AY2025-2026.pdf',
        recordCount: FALLBACK_TES_RECORDS.length,
        records: {
          create: FALLBACK_TES_RECORDS.map((r) => ({
            lastName: r.lastName,
            firstName: r.firstName,
            middleName: r.middleName,
            scholarshipProgram: 'TES',
            listReference: r.awardNo,
            studentId: r.appId,
          })),
        },
      },
      include: { records: true },
    });

    for (const app of unmatchedApps) {
      const match = findMatch(app, upload.records);
      if (match) {
        await prisma.flaggedApplication.create({
          data: {
            applicationId: app.id,
            officialRecordId: match.id,
            matchReason: `Exact Name Match in ${match.scholarshipProgram}`,
          },
        });
        linkedCount++;
      }
    }
  }

  return linkedCount;
}

async function seedMore50() {
  const pendingTestMode = process.argv.includes('--pending-test');
  console.log(`Seeding ${SEED_50_RECORDS.length} realistic fictional ZPPSU applications...`);

  let created = 0;
  let updated = 0;

  for (let i = 0; i < SEED_50_RECORDS.length; i++) {
    const rec = SEED_50_RECORDS[i];
    const payload = buildPayload(rec, i);
    const existing = await prisma.application.findUnique({
      where: { referenceNumber: rec.ref },
      select: { id: true },
    });

    if (existing) {
      await prisma.application.update({
        where: { referenceNumber: rec.ref },
        data: payload,
      });
      updated++;
    } else {
      await prisma.application.create({ data: payload });
      created++;
    }
  }

  // Rebalance the existing seeded APP-2026-31xx batch so the combined pool hits ~70% Approved / ~30% Pending, Flagged, Rejected
  let rebalanced = 0;
  for (const [referenceNumber, target] of Object.entries(EXISTING_BATCH_STATUS_PLAN)) {
    const existing = await prisma.application.findUnique({
      where: { referenceNumber },
      select: { id: true },
    });
    if (existing) {
      const identityOverride = EXISTING_TES_IDENTITY_OVERRIDES[referenceNumber];
      await prisma.application.update({
        where: { referenceNumber },
        data: {
          status: target.status,
          remarks: target.remarks,
          ...(identityOverride ?? {}),
        },
      });
      rebalanced++;
    }
  }

  const duplicateHoldsLinked = await syncDuplicateHolds(pendingTestMode);

  const allApps = await prisma.application.findMany({ select: { status: true } });
  const total = allApps.length;
  const counts: Record<string, number> = {};
  for (const a of allApps) {
    counts[a.status] = (counts[a.status] ?? 0) + 1;
  }

  const approvedCount = (counts.Approved ?? 0) + (counts.Accepted ?? 0);
  const approvedPct = total > 0 ? ((approvedCount / total) * 100).toFixed(1) : '0.0';

  console.log(`50-record batch: ${created} created, ${updated} updated.`);
  console.log(`Existing seeded batch rebalanced: ${rebalanced} records.`);
  if (pendingTestMode) {
    console.log(`--pending-test mode: 6 TES-matching applicants set to Pending with 0 flags (ready for live PDF upload test).`);
  } else {
    console.log(`Real Step 1 duplicate holds linked: ${duplicateHoldsLinked}/6.`);
  }
  console.log(`Combined database total: ${total} applications`);
  console.log(`Status breakdown:`, counts);
  console.log(`Approved share: ${approvedCount}/${total} (${approvedPct}%)`);
}

seedMore50()
  .catch((err) => {
    console.error('Failed to seed 50 applications:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
