import type {
  CriteriaBlockId,
  CriteriaColumnGroupId,
  CriteriaColumnKey,
  CriteriaColumnMeta,
  CriteriaFilterPayload,
  CriteriaGroupKey,
  CriteriaSortKey,
  PrioritySectorKey,
  SavedCriteriaView,
} from '../types/criteriaList'

export const DEFAULT_CRITERIA_FILTERS: CriteriaFilterPayload = {
  colleges: [],
  courses: [],
  majors: [],
  yearLevels: [],
  studentClassifications: [],
  academicHonors: [],
  gwaMin: null,
  gwaMax: null,
  sexes: [],
  civilStatuses: [],
  religions: [],
  religionOther: '',
  region: '',
  province: '',
  municipality: '',
  barangay: '',
  zipCode: '',
  monthlyIncomeBrackets: [],
  govAssistances: [],
  govAssistanceOther: '',
  mainIncomeSources: [],
  mainIncomeSourceOther: '',
  householdSizeMin: null,
  householdSizeMax: null,
  prioritySectors: [],
  priorityMatchMode: 'any',
  pwdTypes: [],
  pwdTypeOther: '',
  ipTribes: [],
  ipTribeOther: '',
  athleteLevels: [],
  indigentTypes: [],
  statuses: ['Approved'],
  excludeFlagged: true,
  dateRange: 'all',
  fromDate: '',
  toDate: '',
  search: '',
  sortBy: 'name_asc',
}

export const YEAR_LEVEL_OPTIONS: ReadonlyArray<{ readonly value: string; readonly label: string }> = [
  { value: '1', label: '1st Year' },
  { value: '2', label: '2nd Year' },
  { value: '3', label: '3rd Year' },
  { value: '4', label: '4th Year' },
]

export const SEX_OPTIONS: ReadonlyArray<string> = ['Female', 'Male']

export const INCOME_BRACKET_OPTIONS: ReadonlyArray<{ readonly value: string; readonly short: string }> = [
  { value: 'No Income', short: 'No Income' },
  { value: 'Less than P11,000', short: '< ₱11,000' },
  { value: 'P11,000 - P21,999', short: '₱11k–21.9k' },
  { value: 'P22,000 - P43,999', short: '₱22k–43.9k' },
  { value: 'P44,000 - P76,999', short: '₱44k–76.9k' },
  { value: 'P77,000 - P131,999', short: '₱77k–131.9k' },
  { value: 'P132,000 - P219,999', short: '₱132k–219.9k' },
  { value: 'P220,000 and Above', short: '₱220k+' },
]

export const PRIORITY_SECTOR_OPTIONS: ReadonlyArray<{
  readonly key: PrioritySectorKey
  readonly label: string
}> = [
  { key: 'pwd', label: 'PWD' },
  { key: 'soloParent', label: 'Solo Parent' },
  { key: 'ip', label: 'Indigenous Peoples (IP)' },
  { key: 'indigent', label: 'Indigent' },
  { key: 'fourPs', label: '4Ps Beneficiary' },
  { key: 'athleteArtist', label: 'Sports / Dance / Music' },
]

export const PWD_TYPE_OPTIONS: ReadonlyArray<string> = [
  'Psychosocial Disability',
  'Chronic Illness',
  'Learning Disability',
  'Mental Disability',
  'Visual Disability',
  'Orthopedic (Physical) Disability',
  'Communication Disability',
  'Intellectual Disability',
  'Hearing Disability',
  'Rare Disease',
  'Cancer',
  'Others',
]

export const IP_TRIBE_OPTIONS: ReadonlyArray<string> = [
  'Subanen',
  'Sama',
  'Yakan',
  'Tausug',
  'Teduray',
  'Maranao',
  'Maguindanaoan',
  'Higaonon',
  'Manobo',
  "B'laan",
  "T'boli",
  'Tagabo',
  'Mandaya',
  'Mansaka',
  'Ata',
  'Banwaon',
  'Talaandig',
  'Mamanwa',
  'Others',
]

export const ATHLETE_LEVEL_OPTIONS: ReadonlyArray<string> = [
  'Municipal',
  'Provincial',
  'Regional',
  'National',
  'International',
]

export const INDIGENT_TYPE_OPTIONS: ReadonlyArray<string> = [
  'Barangay Certificate',
  'DSWD-Assessed',
  'Social Welfare Assessment',
  '4Ps Pantawid Pamilya Beneficiary',
]

export const GOV_ASSISTANCE_OPTIONS: ReadonlyArray<string> = [
  '4Ps',
  'Sustainable Livelihood Program',
  'AKAP',
  'Social Pension',
  'None',
  'Others',
]

export const INCOME_SOURCE_OPTIONS: ReadonlyArray<string> = [
  'Government Employment',
  'Private Employment',
  'Self-Employment',
  'Farming',
  'Fishing',
  'Small Business',
  'Daily Wage',
  'OFW Remittance',
  'Pension',
  'Others',
]

export const STUDENT_CLASSIFICATION_OPTIONS: ReadonlyArray<string> = [
  'Regular',
  'Irregular',
  'Transferee',
  'Returnee',
  'Continuing Student',
]

export const ACADEMIC_HONORS_OPTIONS: ReadonlyArray<string> = [
  "Dean's Lister",
  "President's Lister",
  'With Academic Honors',
  'None',
]

export const CIVIL_STATUS_OPTIONS: ReadonlyArray<string> = [
  'Single',
  'Married',
  'Widowed',
  'Separated',
]

export const RELIGION_OPTIONS: ReadonlyArray<string> = [
  'Roman Catholic',
  'Islam',
  'Iglesia ni Cristo',
  'Born Again Christian',
  'Aglipayan',
  'Seventh Day Adventist',
  'Others',
]

export const STATUS_OPTIONS: ReadonlyArray<{ readonly value: string; readonly label: string }> = [
  { value: 'Approved', label: 'Eligible' },
  { value: 'Pending', label: 'Pending Review' },
  { value: 'Flagged', label: 'Flagged' },
  { value: 'Rejected', label: 'Rejected' },
]

export const SORT_OPTIONS: ReadonlyArray<{ readonly value: CriteriaSortKey; readonly label: string }> = [
  { value: 'name_asc', label: 'Name (A → Z)' },
  { value: 'name_desc', label: 'Name (Z → A)' },
  { value: 'college_course', label: 'College & Program' },
  { value: 'year_level', label: 'Year Level (1st → 4th)' },
  { value: 'gwa_best', label: 'Academic Standing (Best GWA)' },
  { value: 'income_lowest', label: 'Household Income (Lowest First)' },
  { value: 'date_newest', label: 'Date Applied (Newest)' },
  { value: 'date_oldest', label: 'Date Applied (Oldest)' },
]

export const GROUP_OPTIONS: ReadonlyArray<{
  readonly value: CriteriaGroupKey
  readonly label: string
  readonly hint: string
}> = [
  { value: 'none', label: 'Single Sheet', hint: 'One clean list tab in Excel' },
  { value: 'college', label: 'Split Tabs by College', hint: 'Overview + one tab per college (e.g. CICS, CTE)' },
  { value: 'course', label: 'Split Tabs by Program', hint: 'Overview + one tab per course (e.g. BSIT, BSIS)' },
  { value: 'yearLevel', label: 'Split Tabs by Year Level', hint: 'Overview + tabs for 1st, 2nd, 3rd, 4th Year' },
  { value: 'sex', label: 'Split Tabs by Sex', hint: 'Overview + separate Female and Male tabs' },
]

export const CRITERIA_BLOCK_OPTIONS: ReadonlyArray<{
  readonly id: CriteriaBlockId
  readonly label: string
  readonly hint: string
  readonly defaultVisible: boolean
}> = [
  { id: 'academic_core', label: 'College, Program & Year', hint: 'Colleges, cascading courses, 1st–4th year', defaultVisible: true },
  { id: 'priority_sectors', label: 'Priority Sectors', hint: 'PWD, Solo Parent, IP, Indigent, 4Ps, Sports/Arts', defaultVisible: true },
  { id: 'sex', label: 'Sex (Female / Male)', hint: 'Filter approved scholars by sex', defaultVisible: true },
  { id: 'monthly_income', label: 'Monthly Household Income', hint: '8 official household income brackets', defaultVisible: true },
  { id: 'academic_deep', label: 'GWA, Honors & Classification', hint: 'GWA range, Dean/President Lister, Major, Regular/Irregular', defaultVisible: false },
  { id: 'household_deep', label: '4Ps, Income Source & Size', hint: 'Government assistance, income source, household members', defaultVisible: false },
  { id: 'personal_location', label: 'Civil Status, Religion & Address', hint: 'Civil status, religion, municipality & barangay', defaultVisible: false },
  { id: 'date_range', label: 'Submission Date Range', hint: 'Today, 7 days, 30 days, or custom dates', defaultVisible: false },
]

export const DEFAULT_VISIBLE_BLOCKS: ReadonlyArray<CriteriaBlockId> = CRITERIA_BLOCK_OPTIONS.filter(
  (b) => b.defaultVisible
).map((b) => b.id)

export const CRITERIA_COLUMN_GROUPS: ReadonlyArray<{
  readonly id: CriteriaColumnGroupId
  readonly label: string
}> = [
  { id: 'identity', label: 'Identity & Contact' },
  { id: 'academic', label: 'Academic Profile' },
  { id: 'priority', label: 'Priority Sectors' },
  { id: 'household', label: 'Household & Financial' },
  { id: 'address_family', label: 'Address, Family & Status' },
]

export const CRITERIA_COLUMNS: ReadonlyArray<CriteriaColumnMeta> = [
  { key: 'studentId', label: 'Student ID', group: 'identity', align: 'center', mono: true },
  { key: 'referenceNumber', label: 'Reference No.', group: 'identity', align: 'center', mono: true },
  { key: 'fullName', label: 'Full Name', group: 'identity' },
  { key: 'lastName', label: 'Last Name', group: 'identity' },
  { key: 'givenName', label: 'Given Name', group: 'identity' },
  { key: 'middleName', label: 'Middle Name', group: 'identity' },
  { key: 'extension', label: 'Extension', group: 'identity', align: 'center' },
  { key: 'sex', label: 'Sex', group: 'identity', align: 'center' },
  { key: 'age', label: 'Age', group: 'identity', align: 'center', mono: true },
  { key: 'birthdate', label: 'Birthdate', group: 'identity', align: 'center', mono: true },
  { key: 'civilStatus', label: 'Civil Status', group: 'identity' },
  { key: 'religion', label: 'Religion', group: 'identity' },
  { key: 'mobileNumber', label: 'Mobile No.', group: 'identity', mono: true },
  { key: 'emailAddress', label: 'Email Address', group: 'identity' },

  { key: 'collegeAbbr', label: 'College', group: 'academic', align: 'center', mono: true },
  { key: 'college', label: 'College (Full)', group: 'academic' },
  { key: 'courseAbbr', label: 'Program', group: 'academic', align: 'center', mono: true },
  { key: 'course', label: 'Program / Course (Full)', group: 'academic' },
  { key: 'major', label: 'Major', group: 'academic' },
  { key: 'yearLevel', label: 'Year Level', group: 'academic', align: 'center' },
  { key: 'studentClassification', label: 'Classification', group: 'academic' },
  { key: 'previousGwa', label: 'Previous GWA', group: 'academic', align: 'center', mono: true },
  { key: 'academicHonors', label: 'Academic Honors', group: 'academic' },

  { key: 'priorityTags', label: 'Priority Sectors', group: 'priority' },
  { key: 'pwdStatus', label: 'PWD Details', group: 'priority' },
  { key: 'soloParentStatus', label: 'Solo Parent', group: 'priority', align: 'center' },
  { key: 'ipStatus', label: 'Indigenous Peoples', group: 'priority' },
  { key: 'indigentStatus', label: 'Indigent Status', group: 'priority' },
  { key: 'athleteArtistStatus', label: 'Sports / Arts', group: 'priority' },

  { key: 'monthlyIncomeBracket', label: 'Monthly Income', group: 'household' },
  { key: 'totalMembers', label: 'Household Size', group: 'household', align: 'center', mono: true },
  { key: 'govAssistance', label: 'Gov. Assistance', group: 'household' },
  { key: 'mainSourceOfIncome', label: 'Income Source', group: 'household' },

  { key: 'currentBarangay', label: 'Barangay', group: 'address_family' },
  { key: 'currentMunicipality', label: 'Municipality / City', group: 'address_family' },
  { key: 'currentAddress', label: 'Complete Address', group: 'address_family' },
  { key: 'fatherFullName', label: "Father's Name", group: 'address_family' },
  { key: 'motherFullName', label: "Mother's Name", group: 'address_family' },
  { key: 'status', label: 'Status', group: 'address_family', align: 'center' },
  { key: 'createdAt', label: 'Date Applied', group: 'address_family', align: 'center', mono: true },
]

export const DEFAULT_SELECTED_COLUMNS: ReadonlyArray<CriteriaColumnKey> = [
  'studentId',
  'fullName',
  'sex',
  'collegeAbbr',
  'courseAbbr',
  'yearLevel',
  'previousGwa',
  'monthlyIncomeBracket',
  'priorityTags',
]

export const COLUMN_BUNDLES: ReadonlyArray<{
  readonly id: string
  readonly label: string
  readonly columns: ReadonlyArray<CriteriaColumnKey>
}> = [
  {
    id: 'basic_roster',
    label: 'Basic Roster',
    columns: ['studentId', 'fullName', 'sex', 'collegeAbbr', 'courseAbbr', 'yearLevel'],
  },
  {
    id: 'priority_directory',
    label: 'Priority Directory',
    columns: [
      'studentId',
      'fullName',
      'sex',
      'collegeAbbr',
      'courseAbbr',
      'yearLevel',
      'priorityTags',
      'pwdStatus',
      'soloParentStatus',
      'ipStatus',
      'indigentStatus',
      'mobileNumber',
    ],
  },
  {
    id: 'academic_need',
    label: 'Academic & Income',
    columns: [
      'studentId',
      'fullName',
      'collegeAbbr',
      'courseAbbr',
      'yearLevel',
      'previousGwa',
      'academicHonors',
      'monthlyIncomeBracket',
      'totalMembers',
      'govAssistance',
    ],
  },
  {
    id: 'contact_sheet',
    label: 'Contact & Address',
    columns: [
      'studentId',
      'fullName',
      'collegeAbbr',
      'courseAbbr',
      'yearLevel',
      'mobileNumber',
      'emailAddress',
      'currentBarangay',
      'currentMunicipality',
    ],
  },
]

export const BUILT_IN_QUICK_VIEWS: ReadonlyArray<SavedCriteriaView> = [
  {
    id: 'all-approved',
    name: 'All Eligible Applicants',
    description: 'Every eligible & duplicate-cleared applicant ready for download',
    filters: { ...DEFAULT_CRITERIA_FILTERS },
    isBuiltIn: true,
  },
  {
    id: 'priority-sectors',
    name: 'Priority Sectors',
    description: 'Eligible PWD, Solo Parent, IP, Indigent, or 4Ps applicants',
    filters: {
      ...DEFAULT_CRITERIA_FILTERS,
      prioritySectors: ['pwd', 'soloParent', 'ip', 'indigent', 'fourPs'],
      priorityMatchMode: 'any',
    },
    isBuiltIn: true,
  },
  {
    id: 'low-income',
    name: 'Low-Income Households',
    description: 'No Income or Less than ₱11,000 monthly household income',
    filters: {
      ...DEFAULT_CRITERIA_FILTERS,
      monthlyIncomeBrackets: ['No Income', 'Less than P11,000'],
      sortBy: 'income_lowest',
    },
    isBuiltIn: true,
  },
  {
    id: 'underclassmen',
    name: '1st & 2nd Year',
    description: 'Approved 1st Year and 2nd Year scholars',
    filters: {
      ...DEFAULT_CRITERIA_FILTERS,
      yearLevels: ['1', '2'],
      sortBy: 'year_level',
    },
    isBuiltIn: true,
  },
]
