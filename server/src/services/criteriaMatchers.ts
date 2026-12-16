import type { CriteriaApplicantRow } from './criteriaColumns';
import type { CriteriaFilterPayload, PrioritySectorKey } from './criteriaListService';

export const STANDARD_RELIGIONS = new Set([
  'roman catholic',
  'islam',
  'iglesia ni cristo',
  'born again christian',
  'aglipayan',
  'seventh day adventist',
]);

export const STANDARD_GOV_ASSISTANCES = new Set([
  '4ps',
  'sustainable livelihood program',
  'akap',
  'social pension',
  'none',
]);

export const STANDARD_INCOME_SOURCES = new Set([
  'government employment',
  'private employment',
  'self-employment',
  'farming',
  'fishing',
  'small business',
  'daily wage',
  'ofw remittance',
  'pension',
]);

export const STANDARD_PWD_TYPES = new Set([
  'psychosocial disability',
  'chronic illness',
  'learning disability',
  'mental disability',
  'visual disability',
  'orthopedic (physical) disability',
  'communication disability',
  'intellectual disability',
  'hearing disability',
  'rare disease',
  'cancer',
]);

export const STANDARD_IP_TRIBES = new Set([
  'teduray',
  'subanen',
  'sama',
  'yakan',
  'tausug',
  'maranao',
  'maguindanaoan',
  'higaonon',
  'manobo',
  "b'laan",
  "t'boli",
  'tagabo',
  'mandaya',
  'mansaka',
  'ata',
  'banwaon',
  'talaandig',
  'mamanwa',
]);

export const matchesHonor = (
  applicantHonor: string,
  selectedHonors: ReadonlyArray<string>
): boolean => {
  const lower = applicantHonor.toLowerCase();
  return selectedHonors.some((target) => {
    const t = target.toLowerCase();
    if (t === 'none') return lower === '' || lower === 'none';
    if (t.includes('dean')) return lower.includes('dean');
    if (t.includes('president')) return lower.includes('president');
    if (t.includes('academic honors')) return lower.includes('honor') || lower.includes('lister');
    return lower.includes(t);
  });
};

export const matchesPrioritySector = (
  row: CriteriaApplicantRow,
  sector: PrioritySectorKey
): boolean => {
  switch (sector) {
    case 'pwd':
      return row.isPwd;
    case 'soloParent':
      return row.isSoloParent;
    case 'ip':
      return row.isIp;
    case 'indigent':
      return row.isIndigent;
    case 'fourPs':
      return row.is4Ps;
    case 'athleteArtist':
      return row.isAthleteArtist;
  }
};

export const matchesWithOthers = (
  rawValue: string,
  selectedSet: ReadonlySet<string>,
  standardValues: ReadonlySet<string>,
  otherSpecify?: string
): boolean => {
  const lower = rawValue.trim().toLowerCase();
  if (!lower) return false;
  if (selectedSet.has(lower) && lower !== 'others') return true;
  if (selectedSet.has('others') && !standardValues.has(lower)) {
    const specifyNeedle = (otherSpecify ?? '').trim().toLowerCase();
    return specifyNeedle ? lower.includes(specifyNeedle) : true;
  }
  return false;
};

const normalizeLocationToken = (raw: string): string =>
  raw
    .toLowerCase()
    .replace(/^city of\s+/i, '')
    .replace(/\s+city$/i, '')
    .replace(/\s*\(capital\)\s*/gi, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

export const matchesLocationField = (rowValue: string, filterValue: string): boolean => {
  const needle = normalizeLocationToken(filterValue);
  if (!needle) return true;
  const hay = normalizeLocationToken(rowValue);
  if (!hay) return false;
  return hay.includes(needle) || needle.includes(hay);
};

const PH_REGION_GROUPS: ReadonlyArray<ReadonlyArray<string>> = [
  ['region i', 'ilocos region'],
  ['region ii', 'cagayan valley'],
  ['region iii', 'central luzon'],
  ['region iv a', 'calabarzon'],
  ['region iv b', 'mimaropa', 'mimaropa region'],
  ['region v', 'bicol region'],
  ['region vi', 'western visayas'],
  ['region vii', 'central visayas'],
  ['region viii', 'eastern visayas'],
  ['region ix', 'zamboanga peninsula'],
  ['region x', 'northern mindanao'],
  ['region xi', 'davao region'],
  ['region xii', 'soccsksargen'],
  ['region xiii', 'caraga'],
  ['ncr', 'national capital region'],
  ['car', 'cordillera administrative region'],
  ['barmm', 'bangsamoro autonomous region in muslim mindanao'],
];

const hasWholePhrase = (haystack: string, phrase: string): boolean => {
  const escaped = phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(?:^|\\s)${escaped}(?:$|\\s)`).test(haystack);
};

const resolveRegionGroupIndex = (raw: string): number => {
  const normalized = normalizeLocationToken(raw);
  if (!normalized) return -1;
  return PH_REGION_GROUPS.findIndex((aliases) =>
    aliases.some((alias) => normalized === alias || hasWholePhrase(normalized, alias))
  );
};

export const matchesRegionField = (rowRegion: string, filterRegion: string): boolean => {
  if (!filterRegion.trim()) return true;
  if (matchesLocationField(rowRegion, filterRegion)) return true;
  const rowIdx = resolveRegionGroupIndex(rowRegion);
  const filterIdx = resolveRegionGroupIndex(filterRegion);
  return rowIdx !== -1 && rowIdx === filterIdx;
};

const parseLocalDateBoundary = (isoDate: string, endOfDay: boolean): number => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
  if (!match) return Number.NaN;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  return endOfDay
    ? new Date(year, month, day, 23, 59, 59, 999).getTime()
    : new Date(year, month, day, 0, 0, 0, 0).getTime();
};

export const matchesDateRange = (
  createdAtIso: string,
  dateRange: CriteriaFilterPayload['dateRange'] | undefined,
  fromDate: string | undefined,
  toDate: string | undefined
): boolean => {
  if (!dateRange || dateRange === 'all') return true;
  const createdTime = new Date(createdAtIso).getTime();
  if (!Number.isFinite(createdTime)) return true;

  const now = new Date();
  if (dateRange === 'today') {
    return createdTime >= new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  }
  if (dateRange === '7days') {
    return createdTime >= new Date(now.getFullYear(), now.getMonth(), now.getDate() - 7).getTime();
  }
  if (dateRange === '30days') {
    return createdTime >= new Date(now.getFullYear(), now.getMonth(), now.getDate() - 30).getTime();
  }
  if (dateRange === 'custom') {
    if (fromDate) {
      const fromTime = parseLocalDateBoundary(fromDate, false);
      if (Number.isFinite(fromTime) && createdTime < fromTime) return false;
    }
    if (toDate) {
      const toTime = parseLocalDateBoundary(toDate, true);
      if (Number.isFinite(toTime) && createdTime > toTime) return false;
    }
  }
  return true;
};
