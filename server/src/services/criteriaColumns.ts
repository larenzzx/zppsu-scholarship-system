export type CriteriaColumnGroupId =
  | 'identity'
  | 'academic'
  | 'priority'
  | 'household'
  | 'address_family';

export type CriteriaColumnKey =
  | 'studentId'
  | 'referenceNumber'
  | 'fullName'
  | 'lastName'
  | 'givenName'
  | 'middleName'
  | 'extension'
  | 'sex'
  | 'age'
  | 'birthdate'
  | 'civilStatus'
  | 'religion'
  | 'mobileNumber'
  | 'emailAddress'
  | 'college'
  | 'collegeAbbr'
  | 'course'
  | 'courseAbbr'
  | 'major'
  | 'yearLevel'
  | 'studentClassification'
  | 'previousGwa'
  | 'academicHonors'
  | 'priorityTags'
  | 'pwdStatus'
  | 'soloParentStatus'
  | 'ipStatus'
  | 'indigentStatus'
  | 'athleteArtistStatus'
  | 'monthlyIncomeBracket'
  | 'totalMembers'
  | 'govAssistance'
  | 'mainSourceOfIncome'
  | 'currentBarangay'
  | 'currentMunicipality'
  | 'currentAddress'
  | 'fatherFullName'
  | 'motherFullName'
  | 'status'
  | 'createdAt';

export interface CriteriaApplicantRow {
  readonly id: number;
  readonly referenceNumber: string;
  readonly studentId: string;
  readonly lastName: string;
  readonly givenName: string;
  readonly middleName: string;
  readonly extension: string;
  readonly fullName: string;
  readonly sex: string;
  readonly age: string;
  readonly birthdate: string;
  readonly civilStatus: string;
  readonly religion: string;
  readonly mobileNumber: string;
  readonly emailAddress: string;
  readonly college: string;
  readonly collegeAbbr: string;
  readonly course: string;
  readonly courseAbbr: string;
  readonly major: string;
  readonly yearLevel: string;
  readonly yearLevelNum: string;
  readonly studentClassification: string;
  readonly previousGwa: number | null;
  readonly previousGwaDisplay: string;
  readonly academicHonors: string;
  readonly currentBarangay: string;
  readonly currentMunicipality: string;
  readonly currentProvince: string;
  readonly currentRegion: string;
  readonly currentZipCode: string;
  readonly currentAddress: string;
  readonly headFullName: string;
  readonly headRelationship: string;
  readonly totalMembers: number;
  readonly monthlyIncomeBracket: string;
  readonly monthlyIncomeEstimate: number;
  readonly mainSourceOfIncome: string;
  readonly govAssistance: string;
  readonly fatherFullName: string;
  readonly motherFullName: string;
  readonly isPwd: boolean;
  readonly pwdType: string;
  readonly isSoloParent: boolean;
  readonly isIp: boolean;
  readonly ipTribe: string;
  readonly isAthleteArtist: boolean;
  readonly athleteType: string;
  readonly athleteHighestCompetition: string;
  readonly isIndigent: boolean;
  readonly indigentVerificationType: string;
  readonly is4Ps: boolean;
  readonly priorityTags: ReadonlyArray<string>;
  readonly status: string;
  readonly isFlagged: boolean;
  readonly flagReasons: ReadonlyArray<string>;
  readonly isAnnex1Eligible: boolean;
  readonly verifiedDocsCount: number;
  readonly totalDocsCount: number;
  readonly createdAt: string;
}

export interface CriteriaColumnDefinition {
  readonly key: CriteriaColumnKey;
  readonly label: string;
  readonly group: CriteriaColumnGroupId;
  readonly width: number;
  readonly align: 'left' | 'center' | 'right';
  readonly getValue: (row: CriteriaApplicantRow) => string | number;
}

export const CRITERIA_COLUMNS: ReadonlyArray<CriteriaColumnDefinition> = [
  // Identity & Contact
  { key: 'studentId', label: 'Student ID', group: 'identity', width: 16, align: 'center', getValue: (r) => r.studentId || '—' },
  { key: 'referenceNumber', label: 'Reference No.', group: 'identity', width: 18, align: 'center', getValue: (r) => r.referenceNumber },
  { key: 'fullName', label: 'Full Name', group: 'identity', width: 28, align: 'left', getValue: (r) => r.fullName },
  { key: 'lastName', label: 'Last Name', group: 'identity', width: 18, align: 'left', getValue: (r) => r.lastName },
  { key: 'givenName', label: 'Given Name', group: 'identity', width: 20, align: 'left', getValue: (r) => r.givenName },
  { key: 'middleName', label: 'Middle Name', group: 'identity', width: 16, align: 'left', getValue: (r) => r.middleName || '—' },
  { key: 'extension', label: 'Ext.', group: 'identity', width: 8, align: 'center', getValue: (r) => r.extension || '—' },
  { key: 'sex', label: 'Sex', group: 'identity', width: 10, align: 'center', getValue: (r) => r.sex || '—' },
  { key: 'age', label: 'Age', group: 'identity', width: 8, align: 'center', getValue: (r) => r.age || '—' },
  { key: 'birthdate', label: 'Birthdate', group: 'identity', width: 14, align: 'center', getValue: (r) => r.birthdate || '—' },
  { key: 'civilStatus', label: 'Civil Status', group: 'identity', width: 14, align: 'center', getValue: (r) => r.civilStatus || '—' },
  { key: 'religion', label: 'Religion', group: 'identity', width: 18, align: 'left', getValue: (r) => r.religion || '—' },
  { key: 'mobileNumber', label: 'Mobile No.', group: 'identity', width: 16, align: 'center', getValue: (r) => (r.mobileNumber ? `0${r.mobileNumber}` : '—') },
  { key: 'emailAddress', label: 'Email Address', group: 'identity', width: 28, align: 'left', getValue: (r) => r.emailAddress || '—' },

  // Academic
  { key: 'collegeAbbr', label: 'College', group: 'academic', width: 12, align: 'center', getValue: (r) => r.collegeAbbr || r.college },
  { key: 'college', label: 'College (Full)', group: 'academic', width: 34, align: 'left', getValue: (r) => r.college || '—' },
  { key: 'courseAbbr', label: 'Program', group: 'academic', width: 12, align: 'center', getValue: (r) => r.courseAbbr || r.course },
  { key: 'course', label: 'Program / Course (Full)', group: 'academic', width: 38, align: 'left', getValue: (r) => r.course || '—' },
  { key: 'major', label: 'Major', group: 'academic', width: 28, align: 'left', getValue: (r) => r.major || '—' },
  { key: 'yearLevel', label: 'Year Level', group: 'academic', width: 13, align: 'center', getValue: (r) => r.yearLevel || '—' },
  { key: 'studentClassification', label: 'Classification', group: 'academic', width: 18, align: 'center', getValue: (r) => r.studentClassification || '—' },
  { key: 'previousGwa', label: 'Previous GWA', group: 'academic', width: 14, align: 'center', getValue: (r) => r.previousGwaDisplay },
  { key: 'academicHonors', label: 'Academic Honors', group: 'academic', width: 22, align: 'left', getValue: (r) => r.academicHonors || 'None' },

  // Priority Sectors
  { key: 'priorityTags', label: 'Priority Sectors', group: 'priority', width: 26, align: 'left', getValue: (r) => (r.priorityTags.length > 0 ? r.priorityTags.join(', ') : 'None') },
  { key: 'pwdStatus', label: 'PWD Details', group: 'priority', width: 24, align: 'left', getValue: (r) => (r.isPwd ? (r.pwdType ? `Yes (${r.pwdType})` : 'Yes') : 'No') },
  { key: 'soloParentStatus', label: 'Solo Parent', group: 'priority', width: 14, align: 'center', getValue: (r) => (r.isSoloParent ? 'Yes' : 'No') },
  { key: 'ipStatus', label: 'Indigenous Peoples', group: 'priority', width: 22, align: 'left', getValue: (r) => (r.isIp ? (r.ipTribe ? `Yes (${r.ipTribe})` : 'Yes') : 'No') },
  { key: 'indigentStatus', label: 'Indigent Status', group: 'priority', width: 24, align: 'left', getValue: (r) => (r.isIndigent ? (r.indigentVerificationType ? `Yes (${r.indigentVerificationType})` : 'Yes') : 'No') },
  { key: 'athleteArtistStatus', label: 'Sports / Arts', group: 'priority', width: 24, align: 'left', getValue: (r) => (r.isAthleteArtist ? [r.athleteType, r.athleteHighestCompetition].filter(Boolean).join(' · ') || 'Yes' : 'No') },

  // Household & Financial
  { key: 'monthlyIncomeBracket', label: 'Monthly Income', group: 'household', width: 22, align: 'left', getValue: (r) => r.monthlyIncomeBracket || '—' },
  { key: 'totalMembers', label: 'Household Size', group: 'household', width: 15, align: 'center', getValue: (r) => r.totalMembers },
  { key: 'govAssistance', label: 'Gov. Assistance', group: 'household', width: 22, align: 'left', getValue: (r) => r.govAssistance || 'None' },
  { key: 'mainSourceOfIncome', label: 'Income Source', group: 'household', width: 22, align: 'left', getValue: (r) => r.mainSourceOfIncome || '—' },

  // Address, Family & Status
  { key: 'currentBarangay', label: 'Barangay', group: 'address_family', width: 20, align: 'left', getValue: (r) => r.currentBarangay || '—' },
  { key: 'currentMunicipality', label: 'Municipality / City', group: 'address_family', width: 22, align: 'left', getValue: (r) => r.currentMunicipality || '—' },
  { key: 'currentAddress', label: 'Complete Address', group: 'address_family', width: 38, align: 'left', getValue: (r) => r.currentAddress || '—' },
  { key: 'fatherFullName', label: "Father's Name", group: 'address_family', width: 24, align: 'left', getValue: (r) => r.fatherFullName || '—' },
  { key: 'motherFullName', label: "Mother's Name", group: 'address_family', width: 24, align: 'left', getValue: (r) => r.motherFullName || '—' },
  { key: 'status', label: 'Status', group: 'address_family', width: 15, align: 'center', getValue: (r) => r.status },
  { key: 'createdAt', label: 'Date Applied', group: 'address_family', width: 14, align: 'center', getValue: (r) => r.createdAt.slice(0, 10) },
];

export const DEFAULT_EXPORT_COLUMNS: ReadonlyArray<CriteriaColumnKey> = [
  'studentId',
  'fullName',
  'sex',
  'collegeAbbr',
  'courseAbbr',
  'yearLevel',
  'previousGwa',
  'monthlyIncomeBracket',
  'priorityTags',
];

const COLUMN_MAP = new Map<CriteriaColumnKey, CriteriaColumnDefinition>(
  CRITERIA_COLUMNS.map((col) => [col.key, col])
);

export const resolveSelectedColumns = (
  requestedKeys: unknown
): ReadonlyArray<CriteriaColumnDefinition> => {
  if (!Array.isArray(requestedKeys) || requestedKeys.length === 0) {
    return DEFAULT_EXPORT_COLUMNS.map((k) => COLUMN_MAP.get(k)).filter(
      (c): c is CriteriaColumnDefinition => c !== undefined
    );
  }

  const seen = new Set<CriteriaColumnKey>();
  const resolved: CriteriaColumnDefinition[] = [];

  for (const rawKey of requestedKeys) {
    const key = String(rawKey) as CriteriaColumnKey;
    if (seen.has(key)) continue;
    const def = COLUMN_MAP.get(key);
    if (def) {
      seen.add(key);
      resolved.push(def);
    }
  }

  if (resolved.length === 0) {
    return DEFAULT_EXPORT_COLUMNS.map((k) => COLUMN_MAP.get(k)).filter(
      (c): c is CriteriaColumnDefinition => c !== undefined
    );
  }

  return resolved;
};
