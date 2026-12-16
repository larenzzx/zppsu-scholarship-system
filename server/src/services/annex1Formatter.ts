import { normalizeYearLevel } from './criteriaNormalizer';

export const ANNEX_1_COURSES: ReadonlyArray<string> = [
  "BACHELOR IN PHYSICAL EDUCATION",
  "BACHELOR OF ELEMENTARY EDUCATION",
  "BACHELOR OF FINE ARTS MAJOR IN INDUSTRIAL DESIGN",
  "BACHELOR OF INDUSTRIAL TECHNOLOGY MAJOR IN AUTOMOTIVE TECHNOLOGY",
  "BACHELOR OF SCIENCE IN COMPUTER TECHNOLOGY",
  "BACHELOR OF SCIENCE IN DEVELOPMENT COMMUNICATION",
  "BACHELOR OF INDUSTRIAL TECHNOLOGY MAJOR IN ELECTRICAL TECHNOLOGY",
  "BACHELOR OF INDUSTRIAL TECHNOLOGY MAJOR IN ELECTRONICS TECHNOLOGY",
  "BACHELOR OF SCIENCE IN ENTREPRENEURSHIP",
  "BACHELOR OF SCIENCE IN HOTEL AND RESTAURANT MANAGEMENT",
  "BACHELOR OF INDUSTRIAL TECHNOLOGY MAJOR IN ARCHITECTURAL DRAFTING TECHNOLOGY",
  "BACHELOR OF INDUSTRIAL TECHNOLOGY MAJOR IN CONSTRUCTION TECHNOLOGY",
  "BACHELOR OF INDUSTRIAL TECHNOLOGY MAJOR IN CULINARY TECHNOLOGY",
  "BACHELOR OF INDUSTRIAL TECHNOLOGY MAJOR IN APPAREL AND FASHION TECHNOLOGY",
  "BACHELOR OF INDUSTRIAL TECHNOLOGY MAJOR IN MECHANICAL TECHNOLOGY",
  "BACHELOR OF INDUSTRIAL TECHNOLOGY MAJOR IN POWER PLANT TECHNOLOGY",
  "BACHELOR OF SCIENCE IN INFORMATION TECHNOLOGY",
  "BACHELOR OF SCIENCE IN MECHANICAL TECHNOLOGY",
  "BACHELOR OF SCIENCE IN REFRIGERATION AND AIR CONDITIONING TECHNOLOGY",
  "BACHELOR OF SECONDARY EDUCATION MAJOR IN MATHEMATICS",
  "BACHELOR OF SECONDARY EDUCATION MAJOR IN MUSIC, ARTS, PHYSICAL EDUCATION AND HEALTH",
  "BACHELOR OF SECONDARY EDUCATION MAJOR IN TECHNOLOGY AND LIVELIHOOD EDUCATION",
  "BACHELOR OF TECHNICAL VOCATIONAL TEACHER EDUCATION MAJOR IN AUTOMOTIVE TECHNOLOGY",
  "BACHELOR OF TECHNICAL VOCATIONAL TEACHER EDUCATION MAJOR IN CIVIL TECHNOLOGY",
  "BACHELOR OF TECHNICAL VOCATIONAL TEACHER EDUCATION MAJOR IN DRAFTING TECHNOLOGY",
  "BACHELOR OF TECHNICAL VOCATIONAL TEACHER EDUCATION MAJOR IN ELECTRICAL TECHNOLOGY",
  "BACHELOR OF TECHNICAL VOCATIONAL TEACHER EDUCATION MAJOR IN ELECTRONICS TECHNOLOGY",
  "BACHELOR OF TECHNICAL VOCATIONAL TEACHER EDUCATION MAJOR IN FOOD SERVICES MANAGEMENT",
  "BACHELOR OF TECHNICAL VOCATIONAL TEACHER EDUCATION MAJOR IN GARMENTS AND FASHION DESIGN TECHNOLOGY",
  "BACHELOR OF TECHNICAL VOCATIONAL TEACHER EDUCATION MAJOR IN HEATING, VENTILATING, AIR CONDITIONING AND REFRIGERATION TECHNOLOGY",
  "BACHELOR OF TECHNICAL VOCATIONAL TEACHER EDUCATION MAJOR IN MECHANICAL TECHNOLOGY",
  "BACHELOR OF TECHNICAL VOCATIONAL TEACHER EDUCATION MAJOR IN WELDING AND FABRICATION TECHNOLOGY",
  "BACHELOR OF SCIENCE IN CIVIL ENGINEERING",
  "BACHELOR OF SCIENCE IN MARINE ENGINEERING",
  "BRIDGING PROGRAM- BACHELOR OF SCIENCE IN ELECTRICAL ENGINEERING TO BACHELOR OF SCIENCE IN MARINE ENGINEERING",
  "BRIDGING PROGRAM- BACHELOR OF SCIENCE IN ELECTRONICS COMMUNICATION ENGINEERING TO BACHELOR OF SCIENCE IN MARINE ENGINEERING",
  "BRIDGING PROGRAM- BACHELOR OF SCIENCE IN MECHANICAL ENGINEERING TO BACHELOR OF SCIENCE IN MARINE ENGINEERING",
  "BACHELOR OF TECHNICAL TEACHER EDUCATION MAJOR IN AUTOMOTIVE TECHNOLOGY",
  "BACHELOR OF TECHNICAL TEACHER EDUCATION MAJOR IN CIVIL TECHNOLOGY",
  "BACHELOR OF TECHNICAL TEACHER EDUCATION MAJOR IN DRAFTING TECHNOLOGY",
  "BACHELOR OF TECHNICAL TEACHER EDUCATION MAJOR IN ELECTRICAL TECHNOLOGY",
  "BACHELOR OF TECHNICAL TEACHER EDUCATION MAJOR IN ELECTRONICS TECHNOLOGY",
  "BACHELOR OF TECHNICAL TEACHER EDUCATION MAJOR IN FOOD AND SERVICE MANAGEMENT",
  "BACHELOR OF TECHNICAL TEACHER EDUCATION MAJOR IN GARMENTS, FASHION AND DESIGN TECHNOLOGY",
  "BACHELOR OF TECHNICAL TEACHER EDUCATION MAJOR IN HEATING, VENTILATING, AIR CONDITIONING, REFRIGIRATION TECHNOLOGY",
  "BACHELOR OF TECHNICAL TEACHER EDUCATION MAJOR IN WELDING AND FABRICATION TECHNOLOGY",
  "BACHELOR OF TECHNICAL TEACHER EDUCATION MAJOR IN MECHANICAL TECHNOLOGY",
  "BACHELOR OF TECHNICAL LIVELIHOOD EDUCATION MAJOR IN INDUSTRIAL ARTS",
  "BACHELOR OF TECHNICAL LIVELIHOOD EDUCATION MAJOR IN HOME ECONOMICS",
  "BACHELOR OF TECHNICAL LIVELIHOOD EDUCATION MAJOR IN INFORMATION AND COMMUNICATION TECHNOLOGY",
  "BACHELOR OF SCIENCE IN HOSPITALITY MANAGEMENT",
  "BATSILYER NG SINING SA FILIPINO",
  "BACHELOR OF SECONDARY EDUCATION MAJOR IN ENGLISH",
  "BACHELOR OF SCIENCE IN INFORMATION SYSTEMS",
  "BACHELOR OF SCIENCE  IN EXERCISE & SPORTS SCIENCE (FITNESS & SPORTS COACHING)",
  "BACHELOR OF SCIENCE IN EXERCISE & SPORTS SCIENCE (FITNESS & SPORTS MANAGEMENT)",
  "BACHELOR OF SCIENCE IN INDUSTRIAL TECHNOLOGY MAJOR IN CIVIL TECHNOLOGY",
  "BACHELOR OF SCIENCE IN INDUSTRIAL TECHNOLOGY MAJOR IN ARCHITECTURAL DRAFTING TECHNOLOGY",
  "BACHELOR OF SCIENCE IN INDUSTRIAL TECHNOLOGY MAJOR IN FOOD TECHNOLOGY",
  "BACHELOR OF SCIENCE IN INDUSTRIAL TECHNOLOGY MAJOR IN GARMENTS & TEXTILE TECHNOLOGY",
  "BACHELOR OF SCIENCE IN INDUSTRIAL TECHNOLOGY MAJOR IN POWER PLANT ENGINEERING TECHNOLOGY",
  "BACHELOR OF SCIENCE IN INDUSTRIAL TECHNOLOGY MAJOR IN MECHATRONICS TECHNOLOGY",
  "BACHELOR OF SCIENCE IN AUTOMOTIVE TECHNOLOGY",
  "BACHELOR OF SCIENCE IN ELECTRICAL TECHNOLOGY",
  "BACHELOR OF SCIENCE IN ELECTRONICS TECHNOLOGY",
  "BACHELOR OF INDUSTRIAL TECHNOLOGY MAJOR IN COMPUTER TECHNOLOGY",
  "BACHELOR OF INDUSTRIAL TECHNOLOGY MAJOR IN HEATING, VENTILATING AND AIR CONDITIONING TECHNOLOGY",
  "BACHELOR OF INDUSTRIAL TECHNOLOGY MAJOR IN MECHATRONICS TECHNOLOGY",
  "BACHELOR OF TECHNOLOGY AND LIVELIHOOD EDUCATION MAJOR IN INFORMATION COMMUNICATION TECHNOLOGY",
  "BACHELOR OF TECHNOLOGY AND LIVELIHOOD EDUCATION MAJOR IN HOME ECONOMICS",
  "BACHELOR OF TECHNOLOGY AND LIVELIHOOD EDUCATION MAJOR IN INDUSTRIAL ARTS",
];

const simplifyCourseKey = (raw: string): string =>
  raw
    .toUpperCase()
    .replace(/\(BPED\)/g, '')
    .replace(/&/g, ' AND ')
    .replace(/[-,()]/g, ' ')
    .replace(/\bSCIENCES\b/g, 'SCIENCE')
    .replace(/\bVENTILATION\b/g, 'VENTILATING')
    .replace(/\s+/g, ' ')
    .trim();

const REGISTRY_BY_SIMPLIFIED = new Map<string, string>(
  ANNEX_1_COURSES.map((entry) => [simplifyCourseKey(entry), entry])
);

const EXPLICIT_COURSE_ALIASES: Record<string, string> = {
  'BACHELOR OF PHYSICAL EDUCATION': 'BACHELOR IN PHYSICAL EDUCATION',
  'BACHELOR IN FINE ARTS MAJOR IN INDUSTRIAL DESIGN': 'BACHELOR OF FINE ARTS MAJOR IN INDUSTRIAL DESIGN',
  'BACHELOR OF SCIENCE IN EXERCISE AND SPORTS SCIENCE MAJOR IN FITNESS AND SPORTS COACHING':
    'BACHELOR OF SCIENCE  IN EXERCISE & SPORTS SCIENCE (FITNESS & SPORTS COACHING)',
  'BACHELOR OF SCIENCE IN EXERCISE AND SPORTS SCIENCE MAJOR IN FITNESS AND SPORTS MANAGEMENT':
    'BACHELOR OF SCIENCE IN EXERCISE & SPORTS SCIENCE (FITNESS & SPORTS MANAGEMENT)',
  'BACHELOR OF TECHNICAL VOCATIONAL TEACHER EDUCATION MAJOR IN FOOD AND SERVICES MANAGEMENT':
    'BACHELOR OF TECHNICAL VOCATIONAL TEACHER EDUCATION MAJOR IN FOOD SERVICES MANAGEMENT',
  'BACHELOR OF TECHNICAL VOCATIONAL TEACHER EDUCATION MAJOR IN GARMENTS FASHION AND DESIGN':
    'BACHELOR OF TECHNICAL VOCATIONAL TEACHER EDUCATION MAJOR IN GARMENTS AND FASHION DESIGN TECHNOLOGY',
  'BACHELOR OF TECHNICAL VOCATIONAL TEACHER EDUCATION MAJOR IN HEATING VENTILATING AND AIR CONDITIONING TECHNOLOGY':
    'BACHELOR OF TECHNICAL VOCATIONAL TEACHER EDUCATION MAJOR IN HEATING, VENTILATING, AIR CONDITIONING AND REFRIGERATION TECHNOLOGY',
  'BACHELOR OF INDUSTRIAL TECHNOLOGY MAJOR IN CIVIL TECHNOLOGY':
    'BACHELOR OF SCIENCE IN INDUSTRIAL TECHNOLOGY MAJOR IN CIVIL TECHNOLOGY',
  'BACHELOR OF INDUSTRIAL TECHNOLOGY MAJOR IN HEATING VENTILATING AIR CONDITIONING AND REFRIGERATION TECHNOLOGY':
    'BACHELOR OF INDUSTRIAL TECHNOLOGY MAJOR IN HEATING, VENTILATING AND AIR CONDITIONING TECHNOLOGY',
};

/**
 * Resolves a student's course + optional major to the exact official HEI Registry string in Annex 1.
 */
export const normalizeAnnex1Course = (course: string, major?: string): string => {
  const cleanCourse = (course || '').trim();
  if (!cleanCourse) return '';

  const cleanMajor = (major || '').trim();
  const combined =
    cleanMajor && !cleanCourse.toUpperCase().includes('MAJOR IN')
      ? `${cleanCourse} ${cleanMajor.toUpperCase().startsWith('MAJOR IN') ? cleanMajor : `Major in ${cleanMajor}`}`
      : cleanCourse;

  const upperCombined = combined.toUpperCase().replace(/\s+/g, ' ').trim();
  const exact = ANNEX_1_COURSES.find((c) => c === upperCombined);
  if (exact) return exact;

  const simplified = simplifyCourseKey(combined);
  if (EXPLICIT_COURSE_ALIASES[simplified]) return EXPLICIT_COURSE_ALIASES[simplified];
  const fuzzy = REGISTRY_BY_SIMPLIFIED.get(simplified);
  if (fuzzy) return fuzzy;

  const simplifiedCourseOnly = simplifyCourseKey(cleanCourse);
  if (EXPLICIT_COURSE_ALIASES[simplifiedCourseOnly]) {
    return EXPLICIT_COURSE_ALIASES[simplifiedCourseOnly];
  }
  const courseOnlyMatch = REGISTRY_BY_SIMPLIFIED.get(simplifiedCourseOnly);
  if (!cleanMajor && courseOnlyMatch) return courseOnlyMatch;

  return upperCombined;
};

/** Numeric year level (1..6) as required by Annex 1 General Instructions. */
export const formatAnnex1YearLevel = (raw: unknown): number | undefined => {
  const { num } = normalizeYearLevel(raw);
  if (!num) return undefined;
  const parsed = Number.parseInt(num, 10);
  return Number.isFinite(parsed) && parsed >= 1 && parsed <= 6 ? parsed : undefined;
};

/** Numeric sex code: 0 = Male, 1 = Female. */
export const formatAnnex1Sex = (raw: unknown): 0 | 1 | undefined => {
  if (raw === 0 || raw === '0') return 0;
  if (raw === 1 || raw === '1') return 1;
  const s = String(raw ?? '').trim().toLowerCase();
  if (s === 'male' || s === 'm') return 0;
  if (s === 'female' || s === 'f') return 1;
  return undefined;
};

/** Parses YYYY-MM-DD into a real Date for Excel date formatting (yyyy-mm-dd). */
export const formatAnnex1Birthdate = (raw: unknown): Date | string | undefined => {
  const str = String(raw ?? '').trim();
  if (!str) return undefined;
  const isoPart = str.length >= 10 ? str.slice(0, 10) : str;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoPart);
  if (!match) return isoPart;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return isoPart;
  return new Date(year, month - 1, day);
};

/** Formats House/Block, Street & Barangay cleanly without repeating the barangay name. */
export const formatAnnex1StreetBarangay = (address: {
  houseBlock?: unknown;
  street?: unknown;
  barangay?: unknown;
}): string | undefined => {
  const houseBlock = String(address.houseBlock ?? '').trim();
  const street = String(address.street ?? '').trim();
  const barangay = String(address.barangay ?? '').trim();

  const parts: string[] = [];
  if (houseBlock) parts.push(houseBlock);
  if (street) parts.push(street);
  if (barangay) {
    const joinedLower = parts.join(' ').toLowerCase();
    if (!joinedLower.includes(barangay.toLowerCase())) {
      parts.push(barangay);
    }
  }
  const result = parts.join(', ').trim();
  return result ? result.toUpperCase() : undefined;
};

/** Numeric ZIP code (or 0 if unavailable, per General Instructions). */
export const formatAnnex1ZipCode = (raw: unknown): number => {
  const digits = String(raw ?? '').replace(/\D/g, '');
  if (!digits) return 0;
  const parsed = Number.parseInt(digits, 10);
  return Number.isFinite(parsed) ? parsed : 0;
};

const OFFICIAL_DISABILITY_MAP: Record<string, string> = {
  'communication disability': 'COMMUNICATION DISABILITY',
  'chronic illness': 'DISABILITY DUE TO CHRONIC ILLNESS',
  'disability due to chronic illness': 'DISABILITY DUE TO CHRONIC ILLNESS',
  'learning disability': 'LEARNING DISABILITY',
  'intellectual disability': 'INTELLECTUAL DISABILITY',
  'orthopedic disability': 'ORTHOPEDIC DISABILITY',
  'orthopedic (physical) disability': 'ORTHOPEDIC DISABILITY',
  'physical disability': 'PHYSICAL DISABILITY',
  'psychosocial disability': 'MENTAL/ PSYCHOSOCIAL DISABILITY',
  'mental disability': 'MENTAL/ PSYCHOSOCIAL DISABILITY',
  'mental/ psychosocial disability': 'MENTAL/ PSYCHOSOCIAL DISABILITY',
  'visual disability': 'VISUAL DISABILITY',
  'hearing disability': 'HEARING DISABILITY',
  cancer: 'CANCER',
};

/** Maps disability to the exact spelled-out UniFAST Annex 1 General Instructions values. */
export const formatAnnex1Disability = (
  personalInfo: Record<string, unknown>,
  specialCircs: Record<string, unknown>
): string | undefined => {
  const isPwdFlag = specialCircs.isPwd === 'Yes' || specialCircs.isPwd === true;
  let raw = String(personalInfo.disability || specialCircs.pwdType || '').trim();
  if (raw.toLowerCase() === 'others') {
    raw = String(specialCircs.pwdTypeOthers || '').trim();
  }
  if (!raw) {
    return isPwdFlag ? 'PHYSICAL DISABILITY' : undefined;
  }
  const canonical = OFFICIAL_DISABILITY_MAP[raw.toLowerCase()];
  return canonical ?? raw.toUpperCase();
};

/** Formats Contact Number as 10-digit mobile starting with 9 (or 8-digit landline), numeric. */
export const formatAnnex1ContactNumber = (raw: unknown): number | undefined => {
  let digits = String(raw ?? '').replace(/\D/g, '');
  if (!digits) return undefined;
  if (digits.startsWith('639') && digits.length === 12) {
    digits = digits.slice(2);
  } else if (digits.startsWith('09') && digits.length === 11) {
    digits = digits.slice(1);
  }
  const parsed = Number(digits);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : undefined;
};
