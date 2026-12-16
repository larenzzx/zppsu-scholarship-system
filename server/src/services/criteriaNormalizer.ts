import { ZPPSU_COLLEGES } from '../utils/collegeMapper';
import type { CriteriaApplicantRow } from './criteriaColumns';

/**
 * Parses household monthly income from form bracket labels or raw numeric values into PHP.
 */
export const parseMonthlyIncome = (rawValue: unknown): number => {
  if (typeof rawValue === 'number' && Number.isFinite(rawValue)) {
    return Math.max(0, rawValue);
  }
  if (!rawValue) return 20000;

  const str = String(rawValue).toLowerCase().trim();
  if (!str) return 20000;

  if (str.includes('no income')) return 0;
  if (str.includes('less than') || str.includes('< 10') || str.includes('< 11')) return 8000;
  if (str.includes('11,000') || str.includes('21,999') || str.includes('11000')) return 16500;
  if (str.includes('22,000') || str.includes('43,999') || str.includes('22000')) return 33000;
  if (str.includes('44,000') || str.includes('76,999') || str.includes('44000')) return 60000;
  if (str.includes('77,000') || str.includes('131,999') || str.includes('77000')) return 104000;
  if (str.includes('132,000') || str.includes('219,999') || str.includes('132000')) return 175000;
  if (str.includes('220,000') || str.includes('above')) return 250000;

  const matches = str.match(/\d[\d,]*(?:\.\d+)?/g);
  if (matches && matches.length > 0) {
    const parsedNums = matches
      .map((m) => Number.parseFloat(m.replace(/,/g, '')))
      .filter((n) => Number.isFinite(n));
    const first = parsedNums[0];
    const second = parsedNums[1];
    if (first !== undefined && second !== undefined) {
      return Math.round((first + second) / 2);
    }
    if (first !== undefined) {
      return Math.max(0, first);
    }
  }

  return 20000;
};

/**
 * Parses GWA on the Philippine 1.00 (highest) to 5.00 (lowest) scale and inverts it for SAW benefit scoring.
 */
export const parseGwa = (rawGwa: unknown): { gwa: number | null; gwaInverted: number } => {
  if (rawGwa === null || rawGwa === undefined || rawGwa === '') {
    return { gwa: null, gwaInverted: 2.5 };
  }
  const num = Number.parseFloat(String(rawGwa).trim());
  if (!Number.isFinite(num) || num <= 0) {
    return { gwa: null, gwaInverted: 2.5 };
  }

  // Handle percentage-style grades (e.g. 92 -> approx 1.50) if encountered
  const normalizedGwa = num > 5 ? Math.max(1, Math.min(5, 5 - ((num - 75) / 25) * 4)) : Math.max(1, Math.min(5, num));
  const roundedGwa = Math.round(normalizedGwa * 100) / 100;
  const gwaInverted = Math.round(Math.max(0, Math.min(4, 5 - roundedGwa)) * 1000) / 1000;

  return { gwa: roundedGwa, gwaInverted };
};

export interface RawApplicationRecord {
  readonly id: number;
  readonly referenceNumber: string;
  readonly studentId: string;
  readonly lastName: string;
  readonly givenName: string;
  readonly middleName: string | null;
  readonly college: string;
  readonly course: string;
  readonly status: string;
  readonly createdAt: Date;
  readonly schoolYear?: string;
  readonly semester?: string;
  readonly personalInfo: unknown;
  readonly addressInfo: unknown;
  readonly householdInfo: unknown;
  readonly parentGuardianInfo: unknown;
  readonly householdMembers: unknown;
  readonly academicInfo: unknown;
  readonly specialCircumstances: unknown;
  readonly verifiedDocuments?: unknown;
  readonly flags?: ReadonlyArray<{ readonly matchReason: string; readonly isResolved: boolean }>;
}

const COURSE_ABBR_BY_NAME: Readonly<Record<string, string>> = {
  'bachelor of elementary education': 'BEE',
  'bachelor of secondary education': 'BSE',
  'bachelor of technical-vocational teacher education': 'BTTE',
  'bachelor of technology and livelihood education': 'BTLE',
  'bachelor of physical education (bped)': 'BPE',
  'bachelor of science in exercise and sports sciences': 'BSESS',
  'bachelor of science in marine engineering': 'BSME',
  'bachelor of science in information technology': 'BSIT',
  'bachelor of science in information systems': 'BSIS',
  'bachelor of science in civil engineering': 'BSCE',
  'bachelor of industrial technology': 'BIT',
  'bachelor of science in development communication': 'BSDC',
  'batsilyer ng sining sa filipino': 'BSF',
  'bachelor in fine arts': 'BFA',
  'bachelor of science in entrepreneurship': 'BSE',
  'bachelor of science in hospitality management': 'BSHM',
  '2-year associate in industrial technology': 'AIT',
  '2-year trade technical education': 'TTE',
  '3-year diploma of technology': 'DT',
  '3-year trade industrial technical education': 'TITE',
};

const parseObj = (val: unknown): Record<string, unknown> => {
  if (!val) return {};
  if (typeof val === 'string') {
    try {
      const parsed: unknown = JSON.parse(val);
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
        ? (parsed as Record<string, unknown>)
        : {};
    } catch {
      return {};
    }
  }
  return typeof val === 'object' && !Array.isArray(val) ? (val as Record<string, unknown>) : {};
};

const parseArr = (val: unknown): unknown[] => {
  if (Array.isArray(val)) return val;
  if (typeof val === 'string') {
    try {
      const parsed: unknown = JSON.parse(val);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
};

const str = (val: unknown): string => (val === null || val === undefined ? '' : String(val).trim());
const isAffirmative = (val: unknown): boolean =>
  val === true || ['yes', 'true', '1'].includes(str(val).toLowerCase());

export const normalizeYearLevel = (raw: unknown): { readonly num: string; readonly label: string } => {
  const s = str(raw).toLowerCase();
  if (s === '1' || s.startsWith('1st') || s.includes('first')) return { num: '1', label: '1st Year' };
  if (s === '2' || s.startsWith('2nd') || s.includes('second')) return { num: '2', label: '2nd Year' };
  if (s === '3' || s.startsWith('3rd') || s.includes('third')) return { num: '3', label: '3rd Year' };
  if (s === '4' || s.startsWith('4th') || s.includes('fourth')) return { num: '4', label: '4th Year' };
  if (s === '5' || s.startsWith('5th') || s.includes('fifth')) return { num: '5', label: '5th Year' };
  return { num: s, label: str(raw) || '—' };
};

const resolveCollegeAbbr = (college: string): string => {
  const lower = college.trim().toLowerCase();
  const match = ZPPSU_COLLEGES.find(
    (c) => c.name.toLowerCase() === lower || c.abbr.toLowerCase() === lower
  );
  return match ? match.abbr : college;
};

const resolveCourseAbbr = (course: string): string =>
  COURSE_ABBR_BY_NAME[course.trim().toLowerCase()] ?? course;

const formatPersonName = (family: string, given: string, middle: string, ext = ''): string =>
  [given, middle && middle.toLowerCase() !== 'n/a' ? middle : '', family, ext]
    .map((p) => p.trim())
    .filter(Boolean)
    .join(' ');

export const normalizeApplicantRow = (app: RawApplicationRecord): CriteriaApplicantRow => {
  const personal = parseObj(app.personalInfo);
  const address = parseObj(app.addressInfo);
  const currentAddr = parseObj(address.current);
  const household = parseObj(app.householdInfo);
  const parentGuardian = parseObj(app.parentGuardianInfo);
  const father = parseObj(parentGuardian.father);
  const mother = parseObj(parentGuardian.mother);
  const membersArr = parseArr(app.householdMembers);
  const academic = parseObj(app.academicInfo);
  const special = parseObj(app.specialCircumstances);

  const unresolvedFlags = (app.flags ?? []).filter((f) => !f.isResolved);
  const isFlagged = app.status === 'Flagged' || unresolvedFlags.length > 0;
  const flagReasons = unresolvedFlags.map((f) => f.matchReason);
  if (isFlagged && flagReasons.length === 0) {
    flagReasons.push('Flagged for duplicate verification');
  }

  const middleRaw = str(app.middleName);
  const middleClean = middleRaw.toLowerCase() === 'n/a' ? '' : middleRaw;
  const extension = str(personal.extension || personal.extensionName);
  const fullName = `${app.lastName}, ${app.givenName}${middleClean ? ` ${middleClean.charAt(0)}.` : ''}${extension ? ` ${extension}` : ''}`.trim();

  const yearInfo = normalizeYearLevel(personal.yearLevel || personal.year);
  const { gwa } = parseGwa(academic.previousGwa);

  const monthlyIncomeBracket = str(household.monthlyIncome);
  const monthlyIncomeEstimate = parseMonthlyIncome(
    monthlyIncomeBracket || father.monthlyIncome || mother.monthlyIncome
  );
  const parsedMembers = Number.parseInt(str(household.totalMembers), 10);
  const totalMembers =
    Number.isFinite(parsedMembers) && parsedMembers > 0
      ? parsedMembers
      : Math.max(1, membersArr.length + 1);

  const govAssistanceRaw = str(household.govAssistance);
  const govAssistance =
    govAssistanceRaw === 'Others' && str(household.govAssistanceOthers)
      ? str(household.govAssistanceOthers)
      : govAssistanceRaw || 'None';

  const mainSourceRaw = str(household.mainSourceOfIncome);
  const mainSourceOfIncome =
    mainSourceRaw === 'Others' && str(household.mainSourceOfIncomeOthers)
      ? str(household.mainSourceOfIncomeOthers)
      : mainSourceRaw;

  const religionRaw = str(personal.religion);
  const religion =
    religionRaw === 'Others' && str(personal.religionOthers)
      ? str(personal.religionOthers)
      : religionRaw;

  const isPwd = isAffirmative(special.isPwd);
  const pwdTypeRaw = str(special.pwdType);
  const pwdType =
    pwdTypeRaw === 'Others' && str(special.pwdTypeOthers) ? str(special.pwdTypeOthers) : pwdTypeRaw;

  const isSoloParent = isAffirmative(special.isSoloParent);
  const isIp = isAffirmative(special.isIp);
  const ipTribeRaw = str(special.ipTribe);
  const ipTribe =
    ipTribeRaw === 'Others' && str(special.ipTribeOthers) ? str(special.ipTribeOthers) : ipTribeRaw;

  const isAthleteArtist = isAffirmative(special.isAthleteArtist);
  const isIndigent = isAffirmative(special.isIndigent);
  const is4Ps = govAssistance.toLowerCase().includes('4ps');

  const priorityTags: string[] = [];
  if (isPwd) priorityTags.push('PWD');
  if (isSoloParent) priorityTags.push('Solo Parent');
  if (isIp) priorityTags.push('IP');
  if (isIndigent) priorityTags.push('Indigent');
  if (is4Ps) priorityTags.push('4Ps');
  if (isAthleteArtist) priorityTags.push('Sports & Arts');

  const currentBarangay = str(currentAddr.barangay);
  const currentMunicipality = str(currentAddr.municipality);
  const currentProvince = str(currentAddr.province);
  const currentRegion = str(currentAddr.region);
  const currentZipCode = str(currentAddr.zipCode);
  const currentAddress = [
    str(currentAddr.houseBlock),
    str(currentAddr.street),
    currentBarangay,
    currentMunicipality,
    currentProvince,
  ]
    .filter(Boolean)
    .join(', ');

  const uploadedDocs = [
    academic.uploadGrades,
    academic.uploadRecommendation,
    academic.uploadGwaProof,
    special.uploadPwdId,
    special.uploadMedicalCert,
    special.uploadSoloParentId,
    special.uploadNcipCct,
    special.uploadNcipConfirmation,
    special.uploadTribalChieftainCert,
    special.uploadAthleteCert,
    special.uploadAthleteAwards,
    special.uploadCertOfIndigency,
    special.uploadIndigentCert,
    special.uploadSocialCaseStudy,
  ].filter((v) => str(v).length > 0);
  const verifiedArr = parseArr(app.verifiedDocuments).filter((v) => str(v).length > 0);

  let mobileNumber = str(personal.mobileNumber || personal.contactNumber).replace(/[\s-]/g, '');
  if (mobileNumber.startsWith('+63')) {
    mobileNumber = mobileNumber.slice(3);
  } else if (mobileNumber.startsWith('63') && mobileNumber.length === 12) {
    mobileNumber = mobileNumber.slice(2);
  } else if (mobileNumber.startsWith('09') && mobileNumber.length === 11) {
    mobileNumber = mobileNumber.slice(1);
  }

  return {
    id: app.id,
    referenceNumber: app.referenceNumber,
    studentId: app.studentId,
    lastName: app.lastName,
    givenName: app.givenName,
    middleName: middleClean,
    extension,
    fullName,
    sex: str(personal.sex),
    age: str(personal.age),
    birthdate: str(personal.birthdate).slice(0, 10),
    civilStatus: str(personal.civilStatus),
    religion,
    mobileNumber,
    emailAddress: str(personal.emailAddress || personal.email),
    college: app.college,
    collegeAbbr: resolveCollegeAbbr(app.college),
    course: app.course,
    courseAbbr: resolveCourseAbbr(app.course),
    major: str(personal.major),
    yearLevel: yearInfo.label,
    yearLevelNum: yearInfo.num,
    studentClassification: str(personal.studentClassification),
    previousGwa: gwa,
    previousGwaDisplay: gwa !== null ? gwa.toFixed(2) : '—',
    academicHonors: str(academic.academicHonors) || 'None',
    currentBarangay,
    currentMunicipality,
    currentProvince,
    currentRegion,
    currentZipCode,
    currentAddress,
    headFullName: str(household.headFullName),
    headRelationship: str(household.headRelationship),
    totalMembers,
    monthlyIncomeBracket,
    monthlyIncomeEstimate,
    mainSourceOfIncome,
    govAssistance,
    fatherFullName: formatPersonName(
      str(father.familyName || father.lastName),
      str(father.givenName),
      str(father.middleName),
      str(father.extension)
    ),
    motherFullName: formatPersonName(
      str(mother.familyName || mother.lastName),
      str(mother.givenName),
      str(mother.middleName)
    ),
    isPwd,
    pwdType,
    isSoloParent,
    isIp,
    ipTribe,
    isAthleteArtist,
    athleteType: str(special.athleteType),
    athleteHighestCompetition: str(special.athleteHighestCompetition),
    isIndigent,
    indigentVerificationType: str(special.indigentVerificationType),
    is4Ps,
    priorityTags,
    status: app.status,
    isFlagged,
    flagReasons,
    isAnnex1Eligible: app.status === 'Approved',
    verifiedDocsCount: Math.min(uploadedDocs.length, verifiedArr.length),
    totalDocsCount: uploadedDocs.length,
    createdAt: app.createdAt.toISOString(),
  };
};
