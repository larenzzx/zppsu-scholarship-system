export type SeedStatus = 'Approved' | 'Pending' | 'Flagged' | 'Rejected';

export interface Seed50Special {
  isPwd?: boolean;
  pwdType?: string;
  isSoloParent?: boolean;
  isIp?: boolean;
  ipTribe?: string;
  isAthleteArtist?: boolean;
  athleteType?: string;
  athleteEvent?: string;
  athleteHighestCompetition?: string;
  isIndigent?: boolean;
  indigentVerificationType?: string;
}

export interface Seed50Record {
  ref: string;
  studentId: string;
  lastName: string;
  givenName: string;
  middleName: string;
  extension?: string;
  sex: 'Male' | 'Female';
  age: number;
  birthdate: string;
  civilStatus: 'Single' | 'Married' | 'Widowed' | 'Separated';
  religion: string;
  barangay: string;
  municipality: string;
  province: string;
  zipCode: string;
  college: string;
  course: string;
  major?: string;
  yearLevel: '1st Year' | '2nd Year' | '3rd Year' | '4th Year';
  classification: 'Regular' | 'Irregular' | 'Transferee' | 'Returnee' | 'Continuing Student';
  gwa: string;
  honors?: string;
  members: number;
  income: string;
  incomeSource: string;
  govAssistance: string;
  special: Seed50Special;
  daysAgo: number;
  status: SeedStatus;
  remarks?: string;
}

const CTE = 'College of Teacher Education';
const CPES = 'College of Physical Education and Sports';
const CME = 'College of Maritime Education';
const CICS = 'College of Information and Computing Sciences';
const CET = 'College of Engineering and Technology';
const CAHSS = 'College of Arts, Humanities, and Social Sciences';
const SBA = 'School of Business Administration';
const PNP = 'Pre-Baccalaureate / Non-Degree Programs';

const ZDS = 'Zamboanga del Sur';
const ZDN = 'Zamboanga del Norte';
const ZSB = 'Zamboanga Sibugay';
const BAS = 'Basilan';

/**
 * 50 realistic fictional ZPPSU scholarship applications (APP-2026-3201 to APP-2026-3250).
 * Status split: 36 Approved, 6 Pending, 4 Flagged, 4 Rejected.
 * Combined with the existing 22 records (rebalanced to 15 Approved, 3 Pending, 2 Flagged, 2 Rejected),
 * total pool = 72 applications: 51 Approved (70.8%) / 21 Pending, Flagged, Rejected (29.2%).
 */
export const SEED_50_RECORDS: ReadonlyArray<Seed50Record> = [
  // --- 1..10 (All Approved, diverse colleges & priority sectors) ---
  {
    ref: 'APP-2026-3201', studentId: '2025-3001', lastName: 'Amsid', givenName: 'Nur-Aina', middleName: 'Hassan',
    sex: 'Female', age: 19, birthdate: '2007-02-11', civilStatus: 'Single', religion: 'Islam',
    barangay: 'Arena Blanco', municipality: 'Zamboanga City', province: ZDS, zipCode: '7000',
    college: CICS, course: 'Bachelor of Science in Information Technology', yearLevel: '2nd Year',
    classification: 'Regular', gwa: '1.42', honors: "Dean's Lister", members: 7,
    income: 'Less than P11,000', incomeSource: 'Fishing', govAssistance: '4Ps',
    special: { isIndigent: true, indigentVerificationType: '4Ps Pantawid Pamilya Beneficiary', isIp: true, ipTribe: 'Sama' },
    daysAgo: 1, status: 'Approved',
  },
  {
    ref: 'APP-2026-3202', studentId: '2024-3002', lastName: 'Lozada', givenName: 'Mark Anthony', middleName: 'Bautista',
    sex: 'Male', age: 21, birthdate: '2005-06-19', civilStatus: 'Single', religion: 'Roman Catholic',
    barangay: 'Tumaga', municipality: 'Zamboanga City', province: ZDS, zipCode: '7000',
    college: CET, course: 'Bachelor of Industrial Technology', major: 'Major in Mechatronics Technology', yearLevel: '3rd Year',
    classification: 'Regular', gwa: '1.65', honors: "Dean's Lister", members: 6,
    income: 'P11,000 - P21,999', incomeSource: 'Daily Wage', govAssistance: 'AKAP',
    special: { isPwd: true, pwdType: 'Orthopedic (Physical) Disability', isIndigent: true, indigentVerificationType: 'Barangay Certificate' },
    daysAgo: 2, status: 'Approved',
  },
  {
    ref: 'APP-2026-3203', studentId: '2026-3003', lastName: 'Dumlao', givenName: 'Jessa Mae', middleName: 'Ramos',
    sex: 'Female', age: 18, birthdate: '2008-04-03', civilStatus: 'Single', religion: 'Born Again Christian',
    barangay: 'San Jose', municipality: 'Ipil', province: ZSB, zipCode: '7001',
    college: CTE, course: 'Bachelor of Secondary Education', major: 'Major in English', yearLevel: '1st Year',
    classification: 'Regular', gwa: '1.25', honors: "President's Lister", members: 8,
    income: 'No Income', incomeSource: 'Farming', govAssistance: '4Ps',
    special: { isIp: true, ipTribe: 'Subanen', isIndigent: true, indigentVerificationType: '4Ps Pantawid Pamilya Beneficiary' },
    daysAgo: 2, status: 'Approved',
  },
  {
    ref: 'APP-2026-3204', studentId: '2023-3004', lastName: 'Solis', givenName: 'Kenneth', middleName: 'Ocampo', extension: 'Jr.',
    sex: 'Male', age: 22, birthdate: '2004-09-28', civilStatus: 'Single', religion: 'Roman Catholic',
    barangay: 'Tetuan', municipality: 'Zamboanga City', province: ZDS, zipCode: '7000',
    college: CME, course: 'Bachelor of Science in Marine Engineering', yearLevel: '4th Year',
    classification: 'Regular', gwa: '1.78', honors: 'With Academic Honors', members: 5,
    income: 'P22,000 - P43,999', incomeSource: 'Private Employment', govAssistance: 'None',
    special: { isAthleteArtist: true, athleteType: 'Varsity Swimming', athleteEvent: '200m Freestyle', athleteHighestCompetition: 'Regional' },
    daysAgo: 3, status: 'Approved',
  },
  {
    ref: 'APP-2026-3205', studentId: '2025-3005', lastName: 'Palacio', givenName: 'Marisol', middleName: 'Guevara',
    sex: 'Female', age: 23, birthdate: '2003-01-17', civilStatus: 'Separated', religion: 'Roman Catholic',
    barangay: 'Guiwan', municipality: 'Zamboanga City', province: ZDS, zipCode: '7000',
    college: SBA, course: 'Bachelor of Science in Hospitality Management', yearLevel: '2nd Year',
    classification: 'Returnee', gwa: '1.92', members: 4,
    income: 'Less than P11,000', incomeSource: 'Small Business', govAssistance: 'Sustainable Livelihood Program',
    special: { isSoloParent: true, isIndigent: true, indigentVerificationType: 'DSWD-Assessed' },
    daysAgo: 3, status: 'Approved',
  },
  {
    ref: 'APP-2026-3206', studentId: '2024-3006', lastName: 'Usman', givenName: 'Faisal', middleName: 'Jadjuli',
    sex: 'Male', age: 20, birthdate: '2006-08-08', civilStatus: 'Single', religion: 'Islam',
    barangay: 'Baliwasan', municipality: 'Zamboanga City', province: ZDS, zipCode: '7000',
    college: CPES, course: 'Bachelor of Physical Education (BPED)', yearLevel: '3rd Year',
    classification: 'Regular', gwa: '1.88', members: 6,
    income: 'Less than P11,000', incomeSource: 'Daily Wage', govAssistance: '4Ps',
    special: { isAthleteArtist: true, athleteType: 'Sepak Takraw', athleteEvent: 'Regu Team', athleteHighestCompetition: 'National', isIp: true, ipTribe: 'Tausug' },
    daysAgo: 4, status: 'Approved',
  },
  {
    ref: 'APP-2026-3207', studentId: '2026-3007', lastName: 'Espino', givenName: 'Claribel', middleName: 'Delos Reyes',
    sex: 'Female', age: 18, birthdate: '2008-05-25', civilStatus: 'Single', religion: 'Iglesia ni Cristo',
    barangay: 'Pasonanca', municipality: 'Zamboanga City', province: ZDS, zipCode: '7000',
    college: CAHSS, course: 'Bachelor in Fine Arts', major: 'Major in Industrial Design', yearLevel: '1st Year',
    classification: 'Regular', gwa: '1.38', honors: "Dean's Lister", members: 5,
    income: 'P11,000 - P21,999', incomeSource: 'Self-Employment', govAssistance: 'None',
    special: { isAthleteArtist: true, athleteType: 'Visual Arts', athleteEvent: 'Charcoal & Sculpture', athleteHighestCompetition: 'Provincial' },
    daysAgo: 4, status: 'Approved',
  },
  {
    ref: 'APP-2026-3208', studentId: '2025-3008', lastName: 'Tagalog', givenName: 'Jonel', middleName: 'Mendoza',
    sex: 'Male', age: 20, birthdate: '2006-11-12', civilStatus: 'Single', religion: 'Roman Catholic',
    barangay: 'Sta. Maria', municipality: 'Zamboanga City', province: ZDS, zipCode: '7000',
    college: PNP, course: '3-Year Diploma of Technology', major: 'Major in Information Technology', yearLevel: '2nd Year',
    classification: 'Regular', gwa: '1.74', members: 7,
    income: 'No Income', incomeSource: 'Daily Wage', govAssistance: '4Ps',
    special: { isIndigent: true, indigentVerificationType: 'Social Welfare Assessment' },
    daysAgo: 5, status: 'Approved',
  },
  {
    ref: 'APP-2026-3209', studentId: '2024-3009', lastName: 'Bañez', givenName: 'Rochelle', middleName: 'Villareal',
    sex: 'Female', age: 21, birthdate: '2005-03-30', civilStatus: 'Single', religion: 'Roman Catholic',
    barangay: 'Putik', municipality: 'Zamboanga City', province: ZDS, zipCode: '7000',
    college: CTE, course: 'Bachelor of Technical-Vocational Teacher Education', major: 'Major in Food and Services Management', yearLevel: '3rd Year',
    classification: 'Regular', gwa: '1.55', honors: "Dean's Lister", members: 6,
    income: 'Less than P11,000', incomeSource: 'Small Business', govAssistance: 'AKAP',
    special: { isPwd: true, pwdType: 'Hearing Disability', isIndigent: true, indigentVerificationType: 'Barangay Certificate' },
    daysAgo: 5, status: 'Approved',
  },
  {
    ref: 'APP-2026-3210', studentId: '2023-3010', lastName: 'Carreon', givenName: 'Daryl', middleName: 'Alvarez',
    sex: 'Male', age: 22, birthdate: '2004-07-04', civilStatus: 'Single', religion: 'Seventh Day Adventist',
    barangay: 'Tugbungan', municipality: 'Zamboanga City', province: ZDS, zipCode: '7000',
    college: CET, course: 'Bachelor of Science in Civil Engineering', yearLevel: '4th Year',
    classification: 'Regular', gwa: '1.48', honors: "Dean's Lister", members: 5,
    income: 'P22,000 - P43,999', incomeSource: 'Government Employment', govAssistance: 'None',
    special: {},
    daysAgo: 6, status: 'Approved',
  },

  // --- 11..20 (All Approved, broad program & circumstance matrix) ---
  {
    ref: 'APP-2026-3211', studentId: '2025-3011', lastName: 'Sahi', givenName: 'Sitti Rahma', middleName: 'Abubakar',
    sex: 'Female', age: 19, birthdate: '2007-09-15', civilStatus: 'Single', religion: 'Islam',
    barangay: 'Aguada', municipality: 'Isabela City', province: BAS, zipCode: '7300',
    college: CICS, course: 'Bachelor of Science in Information Systems', yearLevel: '2nd Year',
    classification: 'Regular', gwa: '1.60', honors: "Dean's Lister", members: 9,
    income: 'No Income', incomeSource: 'Fishing', govAssistance: '4Ps',
    special: { isIp: true, ipTribe: 'Yakan', isIndigent: true, indigentVerificationType: '4Ps Pantawid Pamilya Beneficiary' },
    daysAgo: 6, status: 'Approved',
  },
  {
    ref: 'APP-2026-3212', studentId: '2026-3012', lastName: 'Quijano', givenName: 'Reuben', middleName: 'Pineda',
    sex: 'Male', age: 18, birthdate: '2008-01-22', civilStatus: 'Single', religion: 'Roman Catholic',
    barangay: 'Divisoria', municipality: 'Zamboanga City', province: ZDS, zipCode: '7000',
    college: CET, course: 'Bachelor of Industrial Technology', major: 'Major in Automotive Technology', yearLevel: '1st Year',
    classification: 'Regular', gwa: '2.05', members: 6,
    income: 'Less than P11,000', incomeSource: 'Daily Wage', govAssistance: 'None',
    special: { isIndigent: true, indigentVerificationType: 'Barangay Certificate' },
    daysAgo: 7, status: 'Approved',
  },
  {
    ref: 'APP-2026-3213', studentId: '2024-3013', lastName: 'Navarro', givenName: 'Trixie Ann', middleName: 'Soriano',
    sex: 'Female', age: 21, birthdate: '2005-10-09', civilStatus: 'Single', religion: 'Born Again Christian',
    barangay: 'San Roque', municipality: 'Zamboanga City', province: ZDS, zipCode: '7000',
    college: CAHSS, course: 'Bachelor of Science in Development Communication', yearLevel: '3rd Year',
    classification: 'Regular', gwa: '1.31', honors: "President's Lister", members: 4,
    income: 'P11,000 - P21,999', incomeSource: 'Private Employment', govAssistance: 'None',
    special: { isPwd: true, pwdType: 'Visual Disability' },
    daysAgo: 8, status: 'Approved',
  },
  {
    ref: 'APP-2026-3214', studentId: '2025-3014', lastName: 'Magsayo', givenName: 'Rodel', middleName: 'Cañete',
    sex: 'Male', age: 24, birthdate: '2002-12-03', civilStatus: 'Married', religion: 'Roman Catholic',
    barangay: 'Mercedes', municipality: 'Zamboanga City', province: ZDS, zipCode: '7000',
    college: PNP, course: '2-Year Associate in Industrial Technology', major: 'Major in Electrical Technology', yearLevel: '2nd Year',
    classification: 'Continuing Student', gwa: '2.18', members: 5,
    income: 'Less than P11,000', incomeSource: 'Daily Wage', govAssistance: 'AKAP',
    special: { isIndigent: true, indigentVerificationType: 'DSWD-Assessed' },
    daysAgo: 9, status: 'Approved',
  },
  {
    ref: 'APP-2026-3215', studentId: '2023-3015', lastName: 'Panganiban', givenName: 'Lovely Joy', middleName: 'Tiu',
    sex: 'Female', age: 22, birthdate: '2004-04-18', civilStatus: 'Single', religion: 'Roman Catholic',
    barangay: 'Calarian', municipality: 'Zamboanga City', province: ZDS, zipCode: '7000',
    college: CTE, course: 'Bachelor of Elementary Education', yearLevel: '4th Year',
    classification: 'Regular', gwa: '1.35', honors: "President's Lister", members: 7,
    income: 'Less than P11,000', incomeSource: 'Farming', govAssistance: '4Ps',
    special: { isIndigent: true, indigentVerificationType: '4Ps Pantawid Pamilya Beneficiary', isSoloParent: true },
    daysAgo: 10, status: 'Approved',
  },
  {
    ref: 'APP-2026-3216', studentId: '2026-3016', lastName: 'Hadjiula', givenName: 'Al-Mujahid', middleName: 'Sali',
    sex: 'Male', age: 19, birthdate: '2007-07-29', civilStatus: 'Single', religion: 'Islam',
    barangay: 'Recodo', municipality: 'Zamboanga City', province: ZDS, zipCode: '7000',
    college: CTE, course: 'Bachelor of Technology and Livelihood Education', major: 'Major in Industrial Arts', yearLevel: '1st Year',
    classification: 'Regular', gwa: '1.82', members: 8,
    income: 'No Income', incomeSource: 'Fishing', govAssistance: '4Ps',
    special: { isIp: true, ipTribe: 'Tausug', isIndigent: true, indigentVerificationType: 'Barangay Certificate' },
    daysAgo: 11, status: 'Approved',
  },
  {
    ref: 'APP-2026-3217', studentId: '2024-3017', lastName: 'Valdez', givenName: 'Krystel', middleName: 'Agbayani',
    sex: 'Female', age: 20, birthdate: '2006-02-14', civilStatus: 'Single', religion: 'Aglipayan',
    barangay: 'Boalan', municipality: 'Zamboanga City', province: ZDS, zipCode: '7000',
    college: SBA, course: 'Bachelor of Science in Entrepreneurship', yearLevel: '3rd Year',
    classification: 'Regular', gwa: '1.52', honors: "Dean's Lister", members: 5,
    income: 'P11,000 - P21,999', incomeSource: 'Small Business', govAssistance: 'Sustainable Livelihood Program',
    special: { isIndigent: true, indigentVerificationType: 'Social Welfare Assessment' },
    daysAgo: 12, status: 'Approved',
  },
  {
    ref: 'APP-2026-3218', studentId: '2025-3018', lastName: 'Espanola', givenName: 'Jericho', middleName: 'Fernandez',
    sex: 'Male', age: 20, birthdate: '2006-05-07', civilStatus: 'Single', religion: 'Roman Catholic',
    barangay: 'Sinunuc', municipality: 'Zamboanga City', province: ZDS, zipCode: '7000',
    college: CPES, course: 'Bachelor of Science in Exercise and Sports Sciences', major: 'Major in Fitness and Sports Management', yearLevel: '2nd Year',
    classification: 'Regular', gwa: '1.79', members: 4,
    income: 'P22,000 - P43,999', incomeSource: 'OFW Remittance', govAssistance: 'None',
    special: { isAthleteArtist: true, athleteType: 'Arnis', athleteEvent: 'Anyo Individual', athleteHighestCompetition: 'National' },
    daysAgo: 13, status: 'Approved',
  },
  {
    ref: 'APP-2026-3219', studentId: '2024-3019', lastName: 'Macapagal', givenName: 'Aira Nicole', middleName: 'Dizon',
    sex: 'Female', age: 21, birthdate: '2005-08-21', civilStatus: 'Single', religion: 'Roman Catholic',
    barangay: 'Lunzuran', municipality: 'Zamboanga City', province: ZDS, zipCode: '7000',
    college: CAHSS, course: 'Batsilyer ng Sining sa Filipino', yearLevel: '3rd Year',
    classification: 'Regular', gwa: '1.45', honors: "Dean's Lister", members: 6,
    income: 'Less than P11,000', incomeSource: 'Pension', govAssistance: 'Social Pension',
    special: { isAthleteArtist: true, athleteType: 'Cultural Folk Dance', athleteEvent: 'Zamboanga Hermosa Ensemble', athleteHighestCompetition: 'Regional', isIndigent: true, indigentVerificationType: 'Barangay Certificate' },
    daysAgo: 14, status: 'Approved',
  },
  {
    ref: 'APP-2026-3220', studentId: '2025-3020', lastName: 'Cordero', givenName: 'Vince Gabriel', middleName: 'Morales',
    sex: 'Male', age: 19, birthdate: '2007-03-06', civilStatus: 'Single', religion: 'Roman Catholic',
    barangay: 'Culianan', municipality: 'Zamboanga City', province: ZDS, zipCode: '7000',
    college: CET, course: 'Bachelor of Industrial Technology', major: 'Major in Power Plant Technology', yearLevel: '2nd Year',
    classification: 'Regular', gwa: '1.68', honors: 'With Academic Honors', members: 7,
    income: 'P11,000 - P21,999', incomeSource: 'Farming', govAssistance: 'None',
    special: {},
    daysAgo: 15, status: 'Approved',
  },

  // --- 21..36 (All Approved, completing the 36 Approved out of 50) ---
  {
    ref: 'APP-2026-3221', studentId: '2026-3021', lastName: 'Tubongbanua', givenName: 'Honey Grace', middleName: 'Laput',
    sex: 'Female', age: 18, birthdate: '2008-06-11', civilStatus: 'Single', religion: 'Born Again Christian',
    barangay: 'Poblacion', municipality: 'Kabasalan', province: ZSB, zipCode: '7005',
    college: CTE, course: 'Bachelor of Technology and Livelihood Education', major: 'Major in Home Economics', yearLevel: '1st Year',
    classification: 'Regular', gwa: '1.49', honors: "Dean's Lister", members: 9,
    income: 'No Income', incomeSource: 'Farming', govAssistance: '4Ps',
    special: { isIp: true, ipTribe: 'Subanen', isIndigent: true, indigentVerificationType: '4Ps Pantawid Pamilya Beneficiary' },
    daysAgo: 16, status: 'Approved',
  },
  {
    ref: 'APP-2026-3222', studentId: '2023-3022', lastName: 'Rojas', givenName: 'Emmanuel', middleName: 'Torres',
    sex: 'Male', age: 22, birthdate: '2004-10-27', civilStatus: 'Single', religion: 'Roman Catholic',
    barangay: 'Ayala', municipality: 'Zamboanga City', province: ZDS, zipCode: '7000',
    college: CICS, course: 'Bachelor of Science in Information Technology', yearLevel: '4th Year',
    classification: 'Regular', gwa: '1.22', honors: "President's Lister", members: 5,
    income: 'Less than P11,000', incomeSource: 'Daily Wage', govAssistance: 'AKAP',
    special: { isPwd: true, pwdType: 'Chronic Illness', isIndigent: true, indigentVerificationType: 'DSWD-Assessed' },
    daysAgo: 17, status: 'Approved',
  },
  {
    ref: 'APP-2026-3223', studentId: '2025-3023', lastName: 'Albarracin', givenName: 'Shiela Marie', middleName: 'Ponce',
    sex: 'Female', age: 25, birthdate: '2001-08-02', civilStatus: 'Widowed', religion: 'Roman Catholic',
    barangay: 'Mampang', municipality: 'Zamboanga City', province: ZDS, zipCode: '7000',
    college: CTE, course: 'Bachelor of Technical-Vocational Teacher Education', major: 'Major in Garments, Fashion, and Design', yearLevel: '2nd Year',
    classification: 'Returnee', gwa: '1.76', members: 4,
    income: 'No Income', incomeSource: 'Self-Employment', govAssistance: '4Ps',
    special: { isSoloParent: true, isIndigent: true, indigentVerificationType: '4Ps Pantawid Pamilya Beneficiary' },
    daysAgo: 18, status: 'Approved',
  },
  {
    ref: 'APP-2026-3224', studentId: '2024-3024', lastName: 'Dimalanta', givenName: 'Kyle Patrick', middleName: 'Nolasco',
    sex: 'Male', age: 21, birthdate: '2005-01-19', civilStatus: 'Single', religion: 'Iglesia ni Cristo',
    barangay: 'Tetuan', municipality: 'Zamboanga City', province: ZDS, zipCode: '7000',
    college: CET, course: 'Bachelor of Industrial Technology', major: 'Major in Culinary Technology', yearLevel: '3rd Year',
    classification: 'Regular', gwa: '1.84', members: 6,
    income: 'P11,000 - P21,999', incomeSource: 'Small Business', govAssistance: 'None',
    special: {},
    daysAgo: 19, status: 'Approved',
  },
  {
    ref: 'APP-2026-3225', studentId: '2025-3025', lastName: 'Bara', givenName: 'Mirasol', middleName: 'Jainuddin',
    sex: 'Female', age: 20, birthdate: '2006-09-05', civilStatus: 'Single', religion: 'Islam',
    barangay: 'Talon-Talon', municipality: 'Zamboanga City', province: ZDS, zipCode: '7000',
    college: PNP, course: '3-Year Diploma of Technology', major: 'Major in Hospitality Management Technology', yearLevel: '2nd Year',
    classification: 'Regular', gwa: '1.90', members: 7,
    income: 'Less than P11,000', incomeSource: 'Fishing', govAssistance: '4Ps',
    special: { isIp: true, ipTribe: 'Sama', isIndigent: true, indigentVerificationType: 'Barangay Certificate' },
    daysAgo: 20, status: 'Approved',
  },
  {
    ref: 'APP-2026-3226', studentId: '2024-3026', lastName: 'Buenaventura', givenName: 'Renz', middleName: 'Sarmiento',
    sex: 'Male', age: 21, birthdate: '2005-05-14', civilStatus: 'Single', religion: 'Roman Catholic',
    barangay: 'Santa Barbara', municipality: 'Zamboanga City', province: ZDS, zipCode: '7000',
    college: PNP, course: '3-Year Trade Industrial Technical Education', major: 'Major in Welding & Fabrication Technology', yearLevel: '3rd Year',
    classification: 'Regular', gwa: '1.95', members: 5,
    income: 'Less than P11,000', incomeSource: 'Daily Wage', govAssistance: 'AKAP',
    special: { isIndigent: true, indigentVerificationType: 'DSWD-Assessed' },
    daysAgo: 21, status: 'Approved',
  },
  {
    ref: 'APP-2026-3227', studentId: '2026-3027', lastName: 'Alegre', givenName: 'Danielle', middleName: 'Castillo',
    sex: 'Female', age: 18, birthdate: '2008-03-10', civilStatus: 'Single', religion: 'Roman Catholic',
    barangay: 'San Pedro', municipality: 'Pagadian City', province: ZDS, zipCode: '7016',
    college: CICS, course: 'Bachelor of Science in Information Systems', yearLevel: '1st Year',
    classification: 'Regular', gwa: '1.41', honors: "Dean's Lister", members: 5,
    income: 'P22,000 - P43,999', incomeSource: 'Private Employment', govAssistance: 'None',
    special: { isPwd: true, pwdType: 'Learning Disability' },
    daysAgo: 22, status: 'Approved',
  },
  {
    ref: 'APP-2026-3228', studentId: '2023-3028', lastName: 'Sumpaico', givenName: 'Nasser', middleName: 'Macaraya',
    sex: 'Male', age: 22, birthdate: '2004-06-23', civilStatus: 'Single', religion: 'Islam',
    barangay: 'Canelar', municipality: 'Zamboanga City', province: ZDS, zipCode: '7000',
    college: CET, course: 'Bachelor of Science in Civil Engineering', yearLevel: '4th Year',
    classification: 'Regular', gwa: '1.58', honors: "Dean's Lister", members: 6,
    income: 'P11,000 - P21,999', incomeSource: 'Small Business', govAssistance: 'None',
    special: { isIp: true, ipTribe: 'Maranao' },
    daysAgo: 23, status: 'Approved',
  },
  {
    ref: 'APP-2026-3229', studentId: '2025-3029', lastName: 'Ybañez', givenName: 'Precious Kate', middleName: 'Alforque',
    sex: 'Female', age: 19, birthdate: '2007-11-01', civilStatus: 'Single', religion: 'Roman Catholic',
    barangay: 'Turno', municipality: 'Dipolog City', province: ZDN, zipCode: '7100',
    college: CTE, course: 'Bachelor of Secondary Education', major: 'Major in Mathematics', yearLevel: '2nd Year',
    classification: 'Transferee', gwa: '1.37', honors: "Dean's Lister", members: 4,
    income: 'P11,000 - P21,999', incomeSource: 'Government Employment', govAssistance: 'None',
    special: { isAthleteArtist: true, athleteType: 'Choral Music', athleteEvent: 'University Chorale', athleteHighestCompetition: 'Regional' },
    daysAgo: 24, status: 'Approved',
  },
  {
    ref: 'APP-2026-3230', studentId: '2024-3030', lastName: 'Galvez', givenName: 'Arvin', middleName: 'Legaspi',
    sex: 'Male', age: 21, birthdate: '2005-04-02', civilStatus: 'Single', religion: 'Roman Catholic',
    barangay: 'Zambowood', municipality: 'Zamboanga City', province: ZDS, zipCode: '7000',
    college: CET, course: 'Bachelor of Industrial Technology', major: 'Major in Architectural Drafting Technology', yearLevel: '3rd Year',
    classification: 'Regular', gwa: '1.71', honors: 'With Academic Honors', members: 6,
    income: 'Less than P11,000', incomeSource: 'Daily Wage', govAssistance: '4Ps',
    special: { isIndigent: true, indigentVerificationType: '4Ps Pantawid Pamilya Beneficiary' },
    daysAgo: 25, status: 'Approved',
  },
  {
    ref: 'APP-2026-3231', studentId: '2025-3031', lastName: 'Rellosa', givenName: 'Camille', middleName: 'Escobar',
    sex: 'Female', age: 20, birthdate: '2006-07-16', civilStatus: 'Single', religion: 'Roman Catholic',
    barangay: 'Tumaga', municipality: 'Zamboanga City', province: ZDS, zipCode: '7000',
    college: SBA, course: 'Bachelor of Science in Hospitality Management', yearLevel: '2nd Year',
    classification: 'Regular', gwa: '1.63', honors: "Dean's Lister", members: 5,
    income: 'P44,000 - P76,999', incomeSource: 'OFW Remittance', govAssistance: 'None',
    special: {},
    daysAgo: 26, status: 'Approved',
  },
  {
    ref: 'APP-2026-3232', studentId: '2026-3032', lastName: 'Bantilan', givenName: 'Jayson', middleName: 'Sumalpong',
    sex: 'Male', age: 18, birthdate: '2008-02-28', civilStatus: 'Single', religion: 'Seventh Day Adventist',
    barangay: 'Poblacion', municipality: 'Molave', province: ZDS, zipCode: '7023',
    college: CTE, course: 'Bachelor of Technical-Vocational Teacher Education', major: 'Major in Welding and Fabrication Technology', yearLevel: '1st Year',
    classification: 'Regular', gwa: '1.86', members: 8,
    income: 'No Income', incomeSource: 'Farming', govAssistance: '4Ps',
    special: { isIp: true, ipTribe: 'Subanen', isIndigent: true, indigentVerificationType: '4Ps Pantawid Pamilya Beneficiary' },
    daysAgo: 27, status: 'Approved',
  },
  {
    ref: 'APP-2026-3233', studentId: '2024-3033', lastName: 'Pineda', givenName: 'Lorraine', middleName: 'Santos',
    sex: 'Female', age: 21, birthdate: '2005-12-08', civilStatus: 'Single', religion: 'Roman Catholic',
    barangay: 'Putik', municipality: 'Zamboanga City', province: ZDS, zipCode: '7000',
    college: CPES, course: 'Bachelor of Science in Exercise and Sports Sciences', major: 'Major in Fitness and Sports Coaching', yearLevel: '3rd Year',
    classification: 'Regular', gwa: '1.59', honors: "Dean's Lister", members: 5,
    income: 'Less than P11,000', incomeSource: 'Self-Employment', govAssistance: 'Sustainable Livelihood Program',
    special: { isAthleteArtist: true, athleteType: 'Track and Field', athleteEvent: '400m Hurdles', athleteHighestCompetition: 'Regional', isIndigent: true, indigentVerificationType: 'Barangay Certificate' },
    daysAgo: 28, status: 'Approved',
  },
  {
    ref: 'APP-2026-3234', studentId: '2025-3034', lastName: 'Mandal', givenName: 'Raffy', middleName: 'Limpangog',
    sex: 'Male', age: 20, birthdate: '2006-03-19', civilStatus: 'Single', religion: 'Roman Catholic',
    barangay: 'Poblacion', municipality: 'Siay', province: ZSB, zipCode: '7006',
    college: PNP, course: '2-Year Trade Technical Education', major: 'Major in Architectural Drafting Technology', yearLevel: '2nd Year',
    classification: 'Regular', gwa: '1.89', members: 7,
    income: 'No Income', incomeSource: 'Farming', govAssistance: 'AKAP',
    special: { isPwd: true, pwdType: 'Communication Disability', isIndigent: true, indigentVerificationType: 'Social Welfare Assessment' },
    daysAgo: 32, status: 'Approved',
  },
  {
    ref: 'APP-2026-3235', studentId: '2023-3035', lastName: 'Tañada', givenName: 'Bianca Faye', middleName: 'Cruz',
    sex: 'Female', age: 22, birthdate: '2004-08-14', civilStatus: 'Single', religion: 'Born Again Christian',
    barangay: 'Sta. Maria', municipality: 'Zamboanga City', province: ZDS, zipCode: '7000',
    college: CICS, course: 'Bachelor of Science in Information Technology', yearLevel: '4th Year',
    classification: 'Regular', gwa: '1.28', honors: "President's Lister", members: 4,
    income: 'P11,000 - P21,999', incomeSource: 'Private Employment', govAssistance: 'None',
    special: { isSoloParent: true },
    daysAgo: 35, status: 'Approved',
  },
  {
    ref: 'APP-2026-3236', studentId: '2025-3036', lastName: 'Dacumos', givenName: 'Gerald', middleName: 'Valenzuela',
    sex: 'Male', age: 19, birthdate: '2007-10-20', civilStatus: 'Single', religion: 'Roman Catholic',
    barangay: 'Poblacion', municipality: 'Liloy', province: ZDN, zipCode: '7115',
    college: CET, course: 'Bachelor of Industrial Technology', major: 'Major in Electronics Technology', yearLevel: '2nd Year',
    classification: 'Regular', gwa: '1.66', honors: 'With Academic Honors', members: 6,
    income: 'Less than P11,000', incomeSource: 'Fishing', govAssistance: '4Ps',
    special: { isIndigent: true, indigentVerificationType: '4Ps Pantawid Pamilya Beneficiary' },
    daysAgo: 38, status: 'Approved',
  },

  // --- 37..42 (6 Pending applications for review queue) ---
  {
    ref: 'APP-2026-3237', studentId: '2026-3037', lastName: 'Bacolod', givenName: 'Trisha Mae', middleName: 'Espinosa',
    sex: 'Female', age: 18, birthdate: '2008-01-09', civilStatus: 'Single', religion: 'Roman Catholic',
    barangay: 'Guiwan', municipality: 'Zamboanga City', province: ZDS, zipCode: '7000',
    college: CTE, course: 'Bachelor of Elementary Education', yearLevel: '1st Year',
    classification: 'Regular', gwa: '1.72', members: 6,
    income: 'Less than P11,000', incomeSource: 'Daily Wage', govAssistance: '4Ps',
    special: { isIndigent: true, indigentVerificationType: 'Barangay Certificate' },
    daysAgo: 1, status: 'Pending',
  },
  {
    ref: 'APP-2026-3238', studentId: '2025-3038', lastName: 'Amil', givenName: 'Benhar', middleName: 'Ismael',
    sex: 'Male', age: 20, birthdate: '2006-06-04', civilStatus: 'Single', religion: 'Islam',
    barangay: 'Rio Hondo', municipality: 'Zamboanga City', province: ZDS, zipCode: '7000',
    college: CME, course: 'Bachelor of Science in Marine Engineering', yearLevel: '2nd Year',
    classification: 'Regular', gwa: '1.94', members: 8,
    income: 'No Income', incomeSource: 'Fishing', govAssistance: '4Ps',
    special: { isIp: true, ipTribe: 'Sama', isIndigent: true, indigentVerificationType: '4Ps Pantawid Pamilya Beneficiary' },
    daysAgo: 2, status: 'Pending',
  },
  {
    ref: 'APP-2026-3239', studentId: '2024-3039', lastName: 'Sicat', givenName: 'Mikaela', middleName: 'De Leon',
    sex: 'Female', age: 21, birthdate: '2005-07-31', civilStatus: 'Single', religion: 'Roman Catholic',
    barangay: 'Pasonanca', municipality: 'Zamboanga City', province: ZDS, zipCode: '7000',
    college: CAHSS, course: 'Bachelor of Science in Development Communication', yearLevel: '3rd Year',
    classification: 'Irregular', gwa: '2.15', members: 5,
    income: 'P22,000 - P43,999', incomeSource: 'Self-Employment', govAssistance: 'None',
    special: { isPwd: true, pwdType: 'Psychosocial Disability' },
    daysAgo: 3, status: 'Pending',
  },
  {
    ref: 'APP-2026-3240', studentId: '2025-3040', lastName: 'Quinto', givenName: 'Adrian', middleName: 'Mercado',
    sex: 'Male', age: 20, birthdate: '2006-10-15', civilStatus: 'Single', religion: 'Iglesia ni Cristo',
    barangay: 'Tugbungan', municipality: 'Zamboanga City', province: ZDS, zipCode: '7000',
    college: CICS, course: 'Bachelor of Science in Information Technology', yearLevel: '2nd Year',
    classification: 'Regular', gwa: '1.69', members: 4,
    income: 'P11,000 - P21,999', incomeSource: 'Private Employment', govAssistance: 'None',
    special: {},
    daysAgo: 4, status: 'Pending',
  },
  {
    ref: 'APP-2026-3241', studentId: '2026-3041', lastName: 'Orozco', givenName: 'Charlene', middleName: 'Aguilar',
    sex: 'Female', age: 19, birthdate: '2007-04-26', civilStatus: 'Single', religion: 'Roman Catholic',
    barangay: 'Poblacion', municipality: 'Tungawan', province: ZSB, zipCode: '7018',
    college: SBA, course: 'Bachelor of Science in Entrepreneurship', yearLevel: '1st Year',
    classification: 'Regular', gwa: '1.80', members: 7,
    income: 'Less than P11,000', incomeSource: 'Farming', govAssistance: 'AKAP',
    special: { isIndigent: true, indigentVerificationType: 'Barangay Certificate' },
    daysAgo: 5, status: 'Pending',
  },
  {
    ref: 'APP-2026-3242', studentId: '2024-3042', lastName: 'Manalo', givenName: 'Kristoffer', middleName: 'Padilla',
    sex: 'Male', age: 21, birthdate: '2005-11-18', civilStatus: 'Single', religion: 'Roman Catholic',
    barangay: 'Baliwasan', municipality: 'Zamboanga City', province: ZDS, zipCode: '7000',
    college: PNP, course: '3-Year Diploma of Technology', major: 'Major in Electronics and Communication Technology', yearLevel: '3rd Year',
    classification: 'Regular', gwa: '2.08', members: 5,
    income: 'P11,000 - P21,999', incomeSource: 'Daily Wage', govAssistance: 'None',
    special: { isAthleteArtist: true, athleteType: 'Basketball', athleteEvent: 'Varsity Men', athleteHighestCompetition: 'Municipal' },
    daysAgo: 6, status: 'Pending',
  },

  // --- 43..46 (4 Flagged applications matching real TES Masterlist PDF rows 1, 2, 3, 5) ---
  {
    ref: 'APP-2026-3243', studentId: '2025-3043', lastName: 'Aba-a', givenName: 'Rolyn James', middleName: 'Taguiang',
    sex: 'Male', age: 20, birthdate: '2006-02-07', civilStatus: 'Single', religion: 'Roman Catholic',
    barangay: 'Tetuan', municipality: 'Zamboanga City', province: ZDS, zipCode: '7000',
    college: SBA, course: 'Bachelor of Science in Entrepreneurship', yearLevel: '2nd Year',
    classification: 'Regular', gwa: '1.85', members: 5,
    income: 'Less than P11,000', incomeSource: 'Daily Wage', govAssistance: '4Ps',
    special: { isIndigent: true, indigentVerificationType: '4Ps Pantawid Pamilya Beneficiary' },
    daysAgo: 9, status: 'Flagged',
    remarks: 'Duplicate hold: exact name match detected in uploaded TES Masterlist (AY 2025-2026).',
  },
  {
    ref: 'APP-2026-3244', studentId: '2024-3044', lastName: 'Aballe', givenName: 'Ella Mae', middleName: 'Isic',
    sex: 'Female', age: 21, birthdate: '2005-08-22', civilStatus: 'Single', religion: 'Roman Catholic',
    barangay: 'Talon-Talon', municipality: 'Zamboanga City', province: ZDS, zipCode: '7000',
    college: CET, course: 'Bachelor of Industrial Technology', major: 'Major in Culinary Technology', yearLevel: '3rd Year',
    classification: 'Regular', gwa: '1.70', members: 7,
    income: 'No Income', incomeSource: 'Fishing', govAssistance: '4Ps',
    special: { isIndigent: true, indigentVerificationType: 'Barangay Certificate' },
    daysAgo: 12, status: 'Flagged',
    remarks: 'Duplicate hold: exact name match detected in uploaded TES Masterlist (AY 2025-2026).',
  },
  {
    ref: 'APP-2026-3245', studentId: '2023-3045', lastName: 'Abarico', givenName: 'Rafael', middleName: 'Pelaez', extension: 'III',
    sex: 'Male', age: 22, birthdate: '2004-05-03', civilStatus: 'Single', religion: 'Roman Catholic',
    barangay: 'Calarian', municipality: 'Zamboanga City', province: ZDS, zipCode: '7000',
    college: CET, course: 'Bachelor of Industrial Technology', major: 'Major in Computer Technology', yearLevel: '4th Year',
    classification: 'Regular', gwa: '1.62', members: 4,
    income: 'P22,000 - P43,999', incomeSource: 'Private Employment', govAssistance: 'None',
    special: {},
    daysAgo: 15, status: 'Flagged',
    remarks: 'Duplicate hold: exact name match detected in uploaded TES Masterlist (AY 2025-2026).',
  },
  {
    ref: 'APP-2026-3246', studentId: '2024-3046', lastName: 'Abas', givenName: 'Melojean', middleName: 'Sipada',
    sex: 'Female', age: 21, birthdate: '2005-07-11', civilStatus: 'Single', religion: 'Islam',
    barangay: 'Sta. Maria', municipality: 'Zamboanga City', province: ZDS, zipCode: '7000',
    college: CET, course: 'Bachelor of Science in Civil Engineering', yearLevel: '3rd Year',
    classification: 'Regular', gwa: '1.84', members: 5,
    income: 'P11,000 - P21,999', incomeSource: 'Small Business', govAssistance: 'None',
    special: {},
    daysAgo: 19, status: 'Flagged',
    remarks: 'Duplicate hold: exact name match detected in uploaded TES Masterlist (AY 2025-2026).',
  },

  // --- 47..50 (4 Rejected applications with realistic ineligibility remarks) ---
  {
    ref: 'APP-2026-3247', studentId: '2024-3047', lastName: 'Montemayor', givenName: 'Paolo', middleName: 'Serrano',
    sex: 'Male', age: 21, birthdate: '2005-09-14', civilStatus: 'Single', religion: 'Roman Catholic',
    barangay: 'Tetuan', municipality: 'Zamboanga City', province: ZDS, zipCode: '7000',
    college: SBA, course: 'Bachelor of Science in Hospitality Management', yearLevel: '3rd Year',
    classification: 'Irregular', gwa: '2.95', members: 3,
    income: 'P132,000 - P219,999', incomeSource: 'Government Employment', govAssistance: 'None',
    special: {},
    daysAgo: 21, status: 'Rejected',
    remarks: 'Not eligible: household income exceeds program threshold and GWA below retention cutoff.',
  },
  {
    ref: 'APP-2026-3248', studentId: '2025-3048', lastName: 'Ledesma', givenName: 'Aileen', middleName: 'Cortez',
    sex: 'Female', age: 20, birthdate: '2006-04-29', civilStatus: 'Single', religion: 'Roman Catholic',
    barangay: 'Pasonanca', municipality: 'Zamboanga City', province: ZDS, zipCode: '7000',
    college: CAHSS, course: 'Bachelor in Fine Arts', major: 'Major in Industrial Design', yearLevel: '2nd Year',
    classification: 'Regular', gwa: '2.45', members: 3,
    income: 'P220,000 and Above', incomeSource: 'Private Employment', govAssistance: 'None',
    special: {},
    daysAgo: 24, status: 'Rejected',
    remarks: 'Not eligible: declared household monthly income falls outside financial need guidelines.',
  },
  {
    ref: 'APP-2026-3249', studentId: '2024-3049', lastName: 'Pangilinan', givenName: 'Rico', middleName: 'Magsino',
    sex: 'Male', age: 22, birthdate: '2004-11-06', civilStatus: 'Single', religion: 'Roman Catholic',
    barangay: 'San Roque', municipality: 'Zamboanga City', province: ZDS, zipCode: '7000',
    college: CME, course: 'Bachelor of Science in Marine Engineering', yearLevel: '3rd Year',
    classification: 'Irregular', gwa: '2.88', members: 4,
    income: 'P77,000 - P131,999', incomeSource: 'OFW Remittance', govAssistance: 'None',
    special: {},
    daysAgo: 28, status: 'Rejected',
    remarks: 'Incomplete submission: missing certified grade sheet and proof of household income after follow-up.',
  },
  {
    ref: 'APP-2026-3250', studentId: '2026-3050', lastName: 'Tiongco', givenName: 'Mellissa', middleName: 'Bautista',
    sex: 'Female', age: 19, birthdate: '2007-01-30', civilStatus: 'Single', religion: 'Born Again Christian',
    barangay: 'Divisoria', municipality: 'Zamboanga City', province: ZDS, zipCode: '7000',
    college: CPES, course: 'Bachelor of Physical Education (BPED)', yearLevel: '1st Year',
    classification: 'Transferee', gwa: '2.75', members: 4,
    income: 'P77,000 - P131,999', incomeSource: 'Small Business', govAssistance: 'None',
    special: {},
    daysAgo: 31, status: 'Rejected',
    remarks: 'Not eligible: applicant already holds an external LGU full tuition grant for the current semester.',
  },
];
