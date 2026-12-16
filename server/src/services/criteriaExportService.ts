import ExcelJS from 'exceljs';
import type { CriteriaApplicantRow, CriteriaColumnDefinition } from './criteriaColumns';
import type { CriteriaGroupKey } from './criteriaListService';

const MAROON_HEADER_ARGB = 'FF6B1221';
const LIGHT_TINT_ARGB = 'FFFAF8F5';
const BORDER_ARGB = 'FFD9D6D0';
const SUBHEADER_BG_ARGB = 'FFF3EFE8';
const INK_ARGB = 'FF1E222A';
const MUTED_ARGB = 'FF5E6470';

const sanitizeSheetName = (raw: string, usedNames: Set<string>): string => {
  const cleaned = raw
    .replace(/[\\/?*[\]:]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 28);
  const base = cleaned || 'Sheet';
  let candidate = base;
  let counter = 2;
  while (usedNames.has(candidate.toLowerCase())) {
    const suffix = ` (${counter})`;
    candidate = `${base.slice(0, 31 - suffix.length)}${suffix}`;
    counter += 1;
  }
  usedNames.add(candidate.toLowerCase());
  return candidate;
};

const resolveGroupLabel = (row: CriteriaApplicantRow, groupBy: CriteriaGroupKey): string => {
  switch (groupBy) {
    case 'college':
      return row.collegeAbbr || row.college || 'Unassigned College';
    case 'course': {
      const abbr = row.courseAbbr || row.course || 'Unassigned Program';
      // Disambiguate colliding acronyms across colleges (e.g., BSE in CTE vs. BSE in SBA)
      return row.collegeAbbr ? `${abbr} (${row.collegeAbbr})` : abbr;
    }
    case 'yearLevel':
      return row.yearLevel || 'Unspecified Year';
    case 'sex':
      return row.sex || 'Unspecified';
    case 'none':
    default:
      return 'Student List';
  }
};

const writeStudentSheet = (
  workbook: ExcelJS.Workbook,
  sheetName: string,
  title: string,
  criteriaSummary: string,
  rows: ReadonlyArray<CriteriaApplicantRow>,
  columns: ReadonlyArray<CriteriaColumnDefinition>
): void => {
  const sheet = workbook.addWorksheet(sheetName, {
    views: [{ state: 'frozen', ySplit: 5 }],
  });

  const colCount = Math.max(1, columns.length + 1); // +1 for # column
  const lastColLetter = sheet.getColumn(colCount).letter;

  // Row 1: Institutional Title Banner
  sheet.mergeCells(`A1:${lastColLetter}1`);
  const titleCell = sheet.getCell('A1');
  titleCell.value = title;
  titleCell.font = { name: 'Calibri', size: 14, bold: true, color: { argb: 'FFFFFFFF' } };
  titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: MAROON_HEADER_ARGB } };
  titleCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
  sheet.getRow(1).height = 28;

  // Row 2: Applied Criteria Summary
  sheet.mergeCells(`A2:${lastColLetter}2`);
  const criteriaCell = sheet.getCell('A2');
  criteriaCell.value = `Applied Criteria: ${criteriaSummary}`;
  criteriaCell.font = { name: 'Calibri', size: 10, italic: true, color: { argb: INK_ARGB } };
  criteriaCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: SUBHEADER_BG_ARGB } };
  criteriaCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1, wrapText: true };
  sheet.getRow(2).height = 22;

  // Row 3: Generation Metadata
  sheet.mergeCells(`A3:${lastColLetter}3`);
  const metaCell = sheet.getCell('A3');
  const generatedAt = new Date().toLocaleString('en-PH', { dateStyle: 'medium', timeStyle: 'short' });
  metaCell.value = `Generated: ${generatedAt}   |   Total Students: ${rows.length}   |   Columns Included: ${columns.length}`;
  metaCell.font = { name: 'Calibri', size: 9, color: { argb: MUTED_ARGB } };
  metaCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
  sheet.getRow(3).height = 18;

  // Row 4: Blank spacer
  sheet.getRow(4).height = 8;

  // Row 5: Column Headers
  const headerValues = ['#', ...columns.map((c) => c.label)];
  const headerRow = sheet.getRow(5);
  headerRow.values = headerValues;
  headerRow.height = 24;
  headerRow.eachCell((cell, colNumber) => {
    cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: MAROON_HEADER_ARGB } };
    cell.alignment = {
      vertical: 'middle',
      horizontal: colNumber === 1 ? 'center' : (columns[colNumber - 2]?.align ?? 'left'),
      wrapText: true,
    };
    cell.border = {
      top: { style: 'thin', color: { argb: MAROON_HEADER_ARGB } },
      bottom: { style: 'medium', color: { argb: MAROON_HEADER_ARGB } },
      left: { style: 'thin', color: { argb: BORDER_ARGB } },
      right: { style: 'thin', color: { argb: BORDER_ARGB } },
    };
  });

  // Set Column Widths
  sheet.getColumn(1).width = 6;
  columns.forEach((col, idx) => {
    sheet.getColumn(idx + 2).width = col.width;
  });

  // Data Rows (Row 6+)
  rows.forEach((student, idx) => {
    const excelRow = sheet.addRow([idx + 1, ...columns.map((col) => col.getValue(student))]);
    excelRow.height = 20;
    const isEven = idx % 2 === 1;

    excelRow.eachCell({ includeEmpty: true }, (cell, colNumber) => {
      cell.font = { name: 'Calibri', size: 10, color: { argb: INK_ARGB } };
      if (isEven) {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: LIGHT_TINT_ARGB } };
      }
      cell.alignment = {
        vertical: 'middle',
        horizontal: colNumber === 1 ? 'center' : (columns[colNumber - 2]?.align ?? 'left'),
        wrapText: true,
      };
      cell.border = {
        top: { style: 'thin', color: { argb: BORDER_ARGB } },
        bottom: { style: 'thin', color: { argb: BORDER_ARGB } },
        left: { style: 'thin', color: { argb: BORDER_ARGB } },
        right: { style: 'thin', color: { argb: BORDER_ARGB } },
      };
    });
  });

  // Enable Excel AutoFilter on table header row
  sheet.autoFilter = {
    from: { row: 5, column: 1 },
    to: { row: Math.max(5, 5 + rows.length), column: colCount },
  };
};

export const generateCustomListWorkbook = async (params: {
  readonly rows: ReadonlyArray<CriteriaApplicantRow>;
  readonly columns: ReadonlyArray<CriteriaColumnDefinition>;
  readonly groupBy: CriteriaGroupKey;
  readonly criteriaSummary: string;
}): Promise<Buffer> => {
  const { rows, columns, groupBy, criteriaSummary } = params;
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'ZPPSU Scholarship Profiling & Decision Support System';
  workbook.created = new Date();

  const usedNames = new Set<string>();

  if (groupBy === 'none') {
    writeStudentSheet(
      workbook,
      sanitizeSheetName('Student List', usedNames),
      'ZPPSU Scholarship — Custom Applicant List',
      criteriaSummary,
      rows,
      columns
    );
  } else {
    // Group rows in insertion order sorted alphabetically by group key
    const groupedMap = new Map<string, CriteriaApplicantRow[]>();
    for (const row of rows) {
      const label = resolveGroupLabel(row, groupBy);
      const bucket = groupedMap.get(label);
      if (bucket) {
        bucket.push(row);
      } else {
        groupedMap.set(label, [row]);
      }
    }

    const sortedGroups = Array.from(groupedMap.entries()).sort(([a], [b]) => a.localeCompare(b));

    // Overview Summary Sheet first
    const summarySheet = workbook.addWorksheet(sanitizeSheetName('Overview Summary', usedNames));
    summarySheet.mergeCells('A1:C1');
    const sumTitle = summarySheet.getCell('A1');
    sumTitle.value = 'ZPPSU Scholarship — Organized List Overview';
    sumTitle.font = { name: 'Calibri', size: 14, bold: true, color: { argb: 'FFFFFFFF' } };
    sumTitle.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: MAROON_HEADER_ARGB } };
    sumTitle.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
    summarySheet.getRow(1).height = 28;

    summarySheet.mergeCells('A2:C2');
    const sumCriteria = summarySheet.getCell('A2');
    sumCriteria.value = `Applied Criteria: ${criteriaSummary}`;
    sumCriteria.font = { name: 'Calibri', size: 10, italic: true, color: { argb: INK_ARGB } };
    sumCriteria.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: SUBHEADER_BG_ARGB } };
    summarySheet.getRow(2).height = 22;

    const header = summarySheet.getRow(4);
    header.values = ['Group', 'Student Count', 'Approved (Annex 1 Eligible)'];
    header.height = 22;
    header.eachCell((cell) => {
      cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: MAROON_HEADER_ARGB } };
      cell.alignment = { vertical: 'middle', horizontal: 'center' };
    });

    summarySheet.getColumn(1).width = 30;
    summarySheet.getColumn(2).width = 18;
    summarySheet.getColumn(3).width = 26;

    for (const [groupLabel, groupRows] of sortedGroups) {
      const approvedCount = groupRows.filter((r) => r.isAnnex1Eligible).length;
      const r = summarySheet.addRow([groupLabel, groupRows.length, approvedCount]);
      r.getCell(2).alignment = { horizontal: 'center' };
      r.getCell(3).alignment = { horizontal: 'center' };
    }

    const totalRow = summarySheet.addRow([
      'TOTAL',
      rows.length,
      rows.filter((r) => r.isAnnex1Eligible).length,
    ]);
    totalRow.font = { name: 'Calibri', size: 10, bold: true };
    totalRow.getCell(2).alignment = { horizontal: 'center' };
    totalRow.getCell(3).alignment = { horizontal: 'center' };

    for (const [groupLabel, groupRows] of sortedGroups) {
      writeStudentSheet(
        workbook,
        sanitizeSheetName(groupLabel, usedNames),
        `ZPPSU Scholarship List — ${groupLabel}`,
        criteriaSummary,
        groupRows,
        columns
      );
    }
  }

  const rawBuffer = await workbook.xlsx.writeBuffer();
  return Buffer.isBuffer(rawBuffer) ? rawBuffer : Buffer.from(rawBuffer as ArrayBuffer);
};

const escapeCsvField = (value: string | number): string => {
  let s = String(value);
  // Neutralize spreadsheet formula injection (CWE-1236)
  if (/^[=+\-@\t\r]/.test(s)) {
    s = `'${s}`;
  }
  if (/[",\r\n]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
};

export const generateCustomListCsv = (
  rows: ReadonlyArray<CriteriaApplicantRow>,
  columns: ReadonlyArray<CriteriaColumnDefinition>
): Buffer => {
  const headerLine = ['#', ...columns.map((c) => escapeCsvField(c.label))].join(',');
  const dataLines = rows.map((row, idx) =>
    [String(idx + 1), ...columns.map((c) => escapeCsvField(c.getValue(row)))].join(',')
  );
  // Prefix UTF-8 BOM so Microsoft Excel renders Philippine Peso and diacritics cleanly
  return Buffer.from(`\uFEFF${[headerLine, ...dataLines].join('\r\n')}`, 'utf8');
};
