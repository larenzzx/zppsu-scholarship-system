import { resolveCollegeFilters } from '../utils/collegeMapper';
import type { CriteriaApplicantRow } from './criteriaColumns';
import {
  STANDARD_GOV_ASSISTANCES,
  STANDARD_INCOME_SOURCES,
  STANDARD_IP_TRIBES,
  STANDARD_PWD_TYPES,
  STANDARD_RELIGIONS,
  matchesDateRange,
  matchesHonor,
  matchesLocationField,
  matchesPrioritySector,
  matchesRegionField,
  matchesWithOthers,
} from './criteriaMatchers';
import {
  normalizeApplicantRow,
  normalizeYearLevel,
  type RawApplicationRecord,
} from './criteriaNormalizer';

export type { RawApplicationRecord };
export { normalizeApplicantRow, normalizeYearLevel };

export type PrioritySectorKey =
  | 'pwd'
  | 'soloParent'
  | 'ip'
  | 'indigent'
  | 'fourPs'
  | 'athleteArtist';

export type CriteriaSortKey =
  | 'name_asc'
  | 'name_desc'
  | 'college_course'
  | 'year_level'
  | 'gwa_best'
  | 'income_lowest'
  | 'date_newest'
  | 'date_oldest';

export type CriteriaGroupKey = 'none' | 'college' | 'course' | 'yearLevel' | 'sex';

export interface CriteriaFilterPayload {
  readonly colleges?: ReadonlyArray<string>;
  readonly courses?: ReadonlyArray<string>;
  readonly majors?: ReadonlyArray<string>;
  readonly yearLevels?: ReadonlyArray<string>;
  readonly studentClassifications?: ReadonlyArray<string>;
  readonly academicHonors?: ReadonlyArray<string>;
  readonly gwaMin?: number | null;
  readonly gwaMax?: number | null;
  readonly sexes?: ReadonlyArray<string>;
  readonly civilStatuses?: ReadonlyArray<string>;
  readonly religions?: ReadonlyArray<string>;
  readonly religionOther?: string;
  readonly region?: string;
  readonly province?: string;
  readonly municipality?: string;
  readonly barangay?: string;
  readonly zipCode?: string;
  readonly monthlyIncomeBrackets?: ReadonlyArray<string>;
  readonly govAssistances?: ReadonlyArray<string>;
  readonly govAssistanceOther?: string;
  readonly mainIncomeSources?: ReadonlyArray<string>;
  readonly mainIncomeSourceOther?: string;
  readonly householdSizeMin?: number | null;
  readonly householdSizeMax?: number | null;
  readonly prioritySectors?: ReadonlyArray<PrioritySectorKey>;
  readonly priorityMatchMode?: 'any' | 'all';
  readonly pwdTypes?: ReadonlyArray<string>;
  readonly pwdTypeOther?: string;
  readonly ipTribes?: ReadonlyArray<string>;
  readonly ipTribeOther?: string;
  readonly athleteLevels?: ReadonlyArray<string>;
  readonly indigentTypes?: ReadonlyArray<string>;
  readonly statuses?: ReadonlyArray<string>;
  readonly excludeFlagged?: boolean;
  readonly dateRange?: 'all' | 'today' | '7days' | '30days' | 'custom';
  readonly fromDate?: string;
  readonly toDate?: string;
  readonly search?: string;
  /** School cycle; empty means every cycle. */
  readonly schoolYear?: string;
  readonly semester?: string;
  readonly sortBy?: CriteriaSortKey;
}

export interface CriteriaFacets {
  readonly colleges: Record<string, number>;
  readonly courses: Record<string, number>;
  readonly yearLevels: Record<string, number>;
  readonly sexes: Record<string, number>;
  readonly incomeBrackets: Record<string, number>;
  readonly prioritySectors: Record<PrioritySectorKey, number>;
  readonly statuses: Record<string, number>;
}

export interface CriteriaListSummary {
  readonly totalPool: number;
  readonly matchingCount: number;
  readonly annex1EligibleCount: number;
  readonly flaggedInPoolCount: number;
  readonly flaggedExcludedCount: number;
}

const toLowerSet = (values?: ReadonlyArray<string>): Set<string> =>
  new Set((values ?? []).map((v) => v.trim().toLowerCase()).filter(Boolean));

export const computeFacets = (rows: ReadonlyArray<CriteriaApplicantRow>): CriteriaFacets => {
  const colleges: Record<string, number> = {};
  const courses: Record<string, number> = {};
  const yearLevels: Record<string, number> = {};
  const sexes: Record<string, number> = {};
  const incomeBrackets: Record<string, number> = {};
  const statuses: Record<string, number> = {};
  const prioritySectors: Record<PrioritySectorKey, number> = {
    pwd: 0,
    soloParent: 0,
    ip: 0,
    indigent: 0,
    fourPs: 0,
    athleteArtist: 0,
  };

  for (const r of rows) {
    if (r.collegeAbbr) colleges[r.collegeAbbr] = (colleges[r.collegeAbbr] ?? 0) + 1;
    if (r.course) courses[r.course] = (courses[r.course] ?? 0) + 1;
    if (r.yearLevelNum) yearLevels[r.yearLevelNum] = (yearLevels[r.yearLevelNum] ?? 0) + 1;
    if (r.sex) sexes[r.sex] = (sexes[r.sex] ?? 0) + 1;
    if (r.monthlyIncomeBracket) {
      incomeBrackets[r.monthlyIncomeBracket] = (incomeBrackets[r.monthlyIncomeBracket] ?? 0) + 1;
    }
    if (r.status) statuses[r.status] = (statuses[r.status] ?? 0) + 1;
    if (r.isPwd) prioritySectors.pwd += 1;
    if (r.isSoloParent) prioritySectors.soloParent += 1;
    if (r.isIp) prioritySectors.ip += 1;
    if (r.isIndigent) prioritySectors.indigent += 1;
    if (r.is4Ps) prioritySectors.fourPs += 1;
    if (r.isAthleteArtist) prioritySectors.athleteArtist += 1;
  }

  return { colleges, courses, yearLevels, sexes, incomeBrackets, prioritySectors, statuses };
};

export const filterAndSortApplicants = (
  cycleInput: ReadonlyArray<RawApplicationRecord>,
  filters: CriteriaFilterPayload
): {
  readonly rows: CriteriaApplicantRow[];
  readonly summary: CriteriaListSummary;
  readonly facets: CriteriaFacets;
} => {
  // The school cycle narrows the pool itself, so totals and facets describe the chosen term
  const rawApps = cycleInput.filter(
    (a) =>
      (!filters.schoolYear || a.schoolYear === filters.schoolYear) &&
      (!filters.semester || a.semester === filters.semester)
  );
  const allRows = rawApps.map(normalizeApplicantRow);
  const excludeFlagged = filters.excludeFlagged !== false;
  // Count only actual unresolved Masterlist Cross-Reference duplicate holds (matches Step 1)
  const flaggedInPoolCount = rawApps.filter((a) =>
    (a.flags ?? []).some((f) => !f.isResolved)
  ).length;

  const collegeResolution =
    filters.colleges && filters.colleges.length > 0
      ? resolveCollegeFilters(filters.colleges)
      : { isAllSelected: true, matchValues: [] as string[], displayLabels: [] as string[] };
  const collegeMatchSet = toLowerSet(collegeResolution.matchValues);
  const courseSet = toLowerSet(filters.courses);
  const majorSet = toLowerSet(filters.majors);
  const yearSet = new Set(
    (filters.yearLevels ?? []).map((y) => normalizeYearLevel(y).num).filter(Boolean)
  );
  const classSet = toLowerSet(filters.studentClassifications);
  const sexSet = toLowerSet(filters.sexes);
  const civilSet = toLowerSet(filters.civilStatuses);
  const religionSet = toLowerSet(filters.religions);
  const incomeSet = toLowerSet(filters.monthlyIncomeBrackets);
  const govSet = toLowerSet(filters.govAssistances);
  const sourceSet = toLowerSet(filters.mainIncomeSources);
  const pwdTypeSet = toLowerSet(filters.pwdTypes);
  const ipTribeSet = toLowerSet(filters.ipTribes);
  const athleteLevelSet = toLowerSet(filters.athleteLevels);
  const indigentTypeSet = toLowerSet(filters.indigentTypes);
  const statusSet = toLowerSet(filters.statuses);

  const regionNeedle = (filters.region ?? '').trim();
  const provinceNeedle = (filters.province ?? '').trim();
  const municipalityNeedle = (filters.municipality ?? '').trim();
  const barangayNeedle = (filters.barangay ?? '').trim();
  const zipNeedle = (filters.zipCode ?? '').replace(/\D/g, '').trim();
  const searchNeedle = (filters.search ?? '').trim().toLowerCase();
  const prioritySectors = filters.prioritySectors ?? [];
  const priorityMode = filters.priorityMatchMode === 'all' ? 'all' : 'any';

  type FacetDimension =
    | 'colleges'
    | 'courses'
    | 'yearLevels'
    | 'sexes'
    | 'monthlyIncomeBrackets'
    | 'prioritySectors';

  let flaggedExcludedCount = 0;
  const facetPool: CriteriaApplicantRow[] = [];
  for (const row of allRows) {
    if (excludeFlagged && row.isFlagged) {
      flaggedExcludedCount += 1;
      continue;
    }
    if (statusSet.size > 0 && !statusSet.has(row.status.toLowerCase())) continue;
    facetPool.push(row);
  }

  const matchesCriteria = (row: CriteriaApplicantRow, omit?: FacetDimension): boolean => {
    if (
      omit !== 'colleges' &&
      !collegeResolution.isAllSelected &&
      !collegeMatchSet.has(row.college.toLowerCase()) &&
      !collegeMatchSet.has(row.collegeAbbr.toLowerCase())
    ) {
      return false;
    }
    if (
      omit !== 'courses' &&
      courseSet.size > 0 &&
      !courseSet.has(row.course.toLowerCase()) &&
      !courseSet.has(row.courseAbbr.toLowerCase())
    ) {
      return false;
    }
    if (omit !== 'courses' && majorSet.size > 0 && !majorSet.has(row.major.toLowerCase())) {
      return false;
    }
    if (omit !== 'yearLevels' && yearSet.size > 0 && !yearSet.has(row.yearLevelNum)) return false;
    if (classSet.size > 0 && !classSet.has(row.studentClassification.toLowerCase())) return false;
    if (
      filters.academicHonors &&
      filters.academicHonors.length > 0 &&
      !matchesHonor(row.academicHonors, filters.academicHonors)
    ) {
      return false;
    }
    if (typeof filters.gwaMin === 'number' && Number.isFinite(filters.gwaMin)) {
      if (row.previousGwa === null || row.previousGwa < filters.gwaMin) return false;
    }
    if (typeof filters.gwaMax === 'number' && Number.isFinite(filters.gwaMax)) {
      if (row.previousGwa === null || row.previousGwa > filters.gwaMax) return false;
    }
    if (omit !== 'sexes' && sexSet.size > 0 && !sexSet.has(row.sex.toLowerCase())) return false;
    if (civilSet.size > 0 && !civilSet.has(row.civilStatus.toLowerCase())) return false;
    if (
      religionSet.size > 0 &&
      !matchesWithOthers(row.religion, religionSet, STANDARD_RELIGIONS, filters.religionOther)
    ) {
      return false;
    }
    if (regionNeedle && !matchesRegionField(row.currentRegion, regionNeedle)) {
      return false;
    }
    if (provinceNeedle && !matchesLocationField(row.currentProvince, provinceNeedle)) {
      return false;
    }
    if (municipalityNeedle && !matchesLocationField(row.currentMunicipality, municipalityNeedle)) {
      return false;
    }
    if (barangayNeedle && !matchesLocationField(row.currentBarangay, barangayNeedle)) {
      return false;
    }
    if (zipNeedle && !row.currentZipCode.replace(/\D/g, '').startsWith(zipNeedle)) {
      return false;
    }
    if (
      omit !== 'monthlyIncomeBrackets' &&
      incomeSet.size > 0 &&
      !incomeSet.has(row.monthlyIncomeBracket.toLowerCase())
    ) {
      return false;
    }
    if (
      govSet.size > 0 &&
      !matchesWithOthers(
        row.govAssistance,
        govSet,
        STANDARD_GOV_ASSISTANCES,
        filters.govAssistanceOther
      )
    ) {
      return false;
    }
    if (
      sourceSet.size > 0 &&
      !matchesWithOthers(
        row.mainSourceOfIncome,
        sourceSet,
        STANDARD_INCOME_SOURCES,
        filters.mainIncomeSourceOther
      )
    ) {
      return false;
    }
    if (typeof filters.householdSizeMin === 'number' && Number.isFinite(filters.householdSizeMin)) {
      if (row.totalMembers < filters.householdSizeMin) return false;
    }
    if (typeof filters.householdSizeMax === 'number' && Number.isFinite(filters.householdSizeMax)) {
      if (row.totalMembers > filters.householdSizeMax) return false;
    }
    if (omit !== 'prioritySectors') {
      if (prioritySectors.length > 0) {
        const matchedPriority =
          priorityMode === 'all'
            ? prioritySectors.every((s) => matchesPrioritySector(row, s))
            : prioritySectors.some((s) => matchesPrioritySector(row, s));
        if (!matchedPriority) return false;
      }
      if (
        pwdTypeSet.size > 0 &&
        (!row.isPwd ||
          !matchesWithOthers(row.pwdType, pwdTypeSet, STANDARD_PWD_TYPES, filters.pwdTypeOther))
      ) {
        return false;
      }
      if (
        ipTribeSet.size > 0 &&
        (!row.isIp ||
          !matchesWithOthers(row.ipTribe, ipTribeSet, STANDARD_IP_TRIBES, filters.ipTribeOther))
      ) {
        return false;
      }
      if (
        athleteLevelSet.size > 0 &&
        (!row.isAthleteArtist || !athleteLevelSet.has(row.athleteHighestCompetition.toLowerCase()))
      ) {
        return false;
      }
      if (
        indigentTypeSet.size > 0 &&
        (!row.isIndigent || !indigentTypeSet.has(row.indigentVerificationType.toLowerCase()))
      ) {
        return false;
      }
    }
    if (!matchesDateRange(row.createdAt, filters.dateRange, filters.fromDate, filters.toDate)) {
      return false;
    }
    if (searchNeedle) {
      const haystack = [
        row.studentId,
        row.referenceNumber,
        row.fullName,
        row.college,
        row.collegeAbbr,
        row.course,
        row.courseAbbr,
        row.currentBarangay,
        row.currentMunicipality,
        row.emailAddress,
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(searchNeedle)) return false;
    }
    return true;
  };

  const filtered = facetPool.filter((row) => matchesCriteria(row));

  const sortBy = filters.sortBy ?? 'name_asc';
  const sorted = [...filtered].sort((a, b) => {
    switch (sortBy) {
      case 'name_desc':
        return b.fullName.localeCompare(a.fullName);
      case 'college_course':
        return (
          a.collegeAbbr.localeCompare(b.collegeAbbr) ||
          a.courseAbbr.localeCompare(b.courseAbbr) ||
          a.fullName.localeCompare(b.fullName)
        );
      case 'year_level':
        return (
          (a.yearLevelNum || '9').localeCompare(b.yearLevelNum || '9') ||
          a.fullName.localeCompare(b.fullName)
        );
      case 'gwa_best':
        return (a.previousGwa ?? 99) - (b.previousGwa ?? 99) || a.fullName.localeCompare(b.fullName);
      case 'income_lowest':
        return (
          a.monthlyIncomeEstimate - b.monthlyIncomeEstimate ||
          a.fullName.localeCompare(b.fullName)
        );
      case 'date_newest':
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      case 'date_oldest':
        return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      case 'name_asc':
      default:
        return a.fullName.localeCompare(b.fullName);
    }
  });

  const priorityFacetRows = facetPool.filter((r) => matchesCriteria(r, 'prioritySectors'));
  const priorityKeys: ReadonlyArray<PrioritySectorKey> = [
    'pwd',
    'soloParent',
    'ip',
    'indigent',
    'fourPs',
    'athleteArtist',
  ];
  const priorityCounts: Record<PrioritySectorKey, number> = {
    pwd: 0,
    soloParent: 0,
    ip: 0,
    indigent: 0,
    fourPs: 0,
    athleteArtist: 0,
  };
  for (const row of priorityFacetRows) {
    const matchesSelectedAll =
      priorityMode !== 'all' || prioritySectors.every((s) => matchesPrioritySector(row, s));
    if (!matchesSelectedAll) continue;
    for (const key of priorityKeys) {
      if (matchesPrioritySector(row, key)) priorityCounts[key] += 1;
    }
  }

  const facets: CriteriaFacets = {
    colleges: computeFacets(facetPool.filter((r) => matchesCriteria(r, 'colleges'))).colleges,
    courses: computeFacets(facetPool.filter((r) => matchesCriteria(r, 'courses'))).courses,
    yearLevels: computeFacets(facetPool.filter((r) => matchesCriteria(r, 'yearLevels'))).yearLevels,
    sexes: computeFacets(facetPool.filter((r) => matchesCriteria(r, 'sexes'))).sexes,
    incomeBrackets: computeFacets(
      facetPool.filter((r) => matchesCriteria(r, 'monthlyIncomeBrackets'))
    ).incomeBrackets,
    prioritySectors: priorityCounts,
    statuses: computeFacets(facetPool).statuses,
  };

  return {
    rows: sorted,
    summary: {
      totalPool: facetPool.length,
      matchingCount: sorted.length,
      annex1EligibleCount: sorted.filter((r) => r.isAnnex1Eligible).length,
      flaggedInPoolCount,
      flaggedExcludedCount,
    },
    facets,
  };
};
