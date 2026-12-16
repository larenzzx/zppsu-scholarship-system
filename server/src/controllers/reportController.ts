import type { Request, Response } from 'express';
import prisma from '../config/db';
import XlsxPopulate from 'xlsx-populate';
import { createAuditLog } from './auditController';
import { resolveCollegeFilters } from '../utils/collegeMapper';
import { filterAndSortApplicants } from '../services/criteriaListService';
import {
  formatAnnex1Birthdate,
  formatAnnex1ContactNumber,
  formatAnnex1Disability,
  formatAnnex1Sex,
  formatAnnex1StreetBarangay,
  formatAnnex1YearLevel,
  formatAnnex1ZipCode,
  normalizeAnnex1Course,
} from '../services/annex1Formatter';
import { sanitizeCriteriaFilters, summarizeCriteriaForAudit } from './criteriaList.controller';
import path from 'path';

const buildAnnex1WhereClause = (query: Request['query']) => {
  const { dateRange, fromDate, toDate, colleges } = query;
  const whereClause: Record<string, unknown> = {
    status: 'Approved',
  };

  const now = new Date();

  if (dateRange === 'today') {
    now.setHours(0, 0, 0, 0);
    whereClause.createdAt = { gte: now };
  } else if (dateRange === '7days') {
    now.setDate(now.getDate() - 7);
    now.setHours(0, 0, 0, 0);
    whereClause.createdAt = { gte: now };
  } else if (dateRange === '30days') {
    now.setDate(now.getDate() - 30);
    now.setHours(0, 0, 0, 0);
    whereClause.createdAt = { gte: now };
  } else if (dateRange === 'custom' && fromDate && toDate) {
    const from = new Date(fromDate as string);
    const to = new Date(toDate as string);
    to.setHours(23, 59, 59, 999);
    whereClause.createdAt = { gte: from, lte: to };
  }

  const collegeFilter = resolveCollegeFilters(colleges);
  if (!collegeFilter.isAllSelected && collegeFilter.matchValues.length > 0) {
    whereClause.college = { in: collegeFilter.matchValues };
  }

  return {
    whereClause,
    collegeFilter,
    dateRangeLabel: typeof dateRange === 'string' && dateRange ? dateRange : 'all',
  };
};

export const getAnnex1Summary = async (req: Request, res: Response) => {
  try {
    const { whereClause, collegeFilter, dateRangeLabel } = buildAnnex1WhereClause(req.query);

    const [eligibleApps, totalApproved] = await Promise.all([
      prisma.application.findMany({
        where: whereClause,
        select: { college: true },
      }),
      prisma.application.count({
        where: { status: 'Approved' },
      }),
    ]);

    const collegeCounts: Record<string, number> = {};
    for (const app of eligibleApps) {
      if (app.college) {
        collegeCounts[app.college] = (collegeCounts[app.college] || 0) + 1;
      }
    }

    res.status(200).json({
      success: true,
      eligibleCount: eligibleApps.length,
      totalApproved,
      selectedColleges: collegeFilter.displayLabels,
      dateRange: dateRangeLabel,
      collegeCounts,
    });
  } catch (error) {
    console.error('Annex 1 summary error:', error);
    res.status(500).json({ success: false, message: 'Failed to load Annex 1 export summary' });
  }
};

export const generateAnnex1Buffer = async (applications: ReadonlyArray<any>): Promise<Buffer> => {
  const templatePath = path.join(
    __dirname,
    '../../templates/annex1_zamboanga_peninsula_polytechnic_state_university - Copy.xlsm'
  );

  // Use xlsx-populate to safely read and write xlsm files without destroying native macros
  const workbook = await XlsxPopulate.fromFileAsync(templatePath);

  const sheet = workbook.sheet('Annex 1');
  if (!sheet) {
    throw new Error('Template missing Annex 1 sheet');
  }

  let currentRow = 9; // Data entry starts at row 9 according to official CHED/UniFAST spec

  const usedRange = sheet.usedRange();
  const maxUsedRow = usedRange ? usedRange.endCell().rowNumber() : 50;
  const clearUntilRow = Math.max(50, maxUsedRow, 9 + applications.length + 5);
  for (let r = 9; r <= clearUntilRow; r++) {
    for (let c = 1; c <= 22; c++) {
      sheet.row(r).cell(c).value(undefined);
    }
  }

  applications.forEach((app, index) => {
    const personalInfo = (app.personalInfo as any) || {};
    const familyInfo = (app.parentGuardianInfo as any) || {};
    const father = familyInfo.father || {};
    const mother = familyInfo.mother || {};
    const addressInfo = (app.addressInfo as any) || {};
    const currentAddress = addressInfo.current || {};
    const rawPermanentAddress = addressInfo.permanent || {};
    const permanentAddress = rawPermanentAddress.sameAsCurrent ? currentAddress : rawPermanentAddress;

    const sexValue = formatAnnex1Sex(personalInfo.sex);
    const birthdateValue = formatAnnex1Birthdate(
      personalInfo.birthdate || personalInfo.birthDate || personalInfo.dateOfBirth
    );

    const row = sheet.row(currentRow);

    row.cell(1).value(index + 1); // SEQ
    row.cell(2).value(app.studentId || undefined);
    row.cell(3).value(app.lastName ? String(app.lastName).toUpperCase() : undefined);
    row.cell(4).value(app.givenName ? String(app.givenName).toUpperCase() : undefined);
    row.cell(5).value(
      personalInfo.extensionName || personalInfo.extension
        ? String(personalInfo.extensionName || personalInfo.extension).toUpperCase()
        : undefined
    );
    row.cell(6).value(app.middleName ? String(app.middleName).toUpperCase() : undefined);
    row.cell(7).value(sexValue);
    row.cell(8).value(birthdateValue);
    if (birthdateValue instanceof Date) {
      row.cell(8).style('numberFormat', 'yyyy-mm-dd');
    }
    row.cell(9).value(
      app.course ? normalizeAnnex1Course(String(app.course), String(personalInfo.major || '')) : undefined
    );
    row.cell(10).value(formatAnnex1YearLevel(personalInfo.yearLevel || personalInfo.year));

    row.cell(11).value(
      father.familyName || father.lastName
        ? String(father.familyName || father.lastName).toUpperCase()
        : undefined
    );
    row.cell(12).value(father.givenName ? String(father.givenName).toUpperCase() : undefined);
    row.cell(13).value(father.middleName ? String(father.middleName).toUpperCase() : undefined);

    row.cell(14).value(
      mother.familyName || mother.lastName
        ? String(mother.familyName || mother.lastName).toUpperCase()
        : undefined
    );
    row.cell(15).value(mother.givenName ? String(mother.givenName).toUpperCase() : undefined);
    row.cell(16).value(mother.middleName ? String(mother.middleName).toUpperCase() : undefined);

    row.cell(17).value(formatAnnex1StreetBarangay(permanentAddress));
    row.cell(18).value(formatAnnex1ZipCode(permanentAddress.zipCode || currentAddress.zipCode));

    const specialCircs = (app.specialCircumstances as Record<string, unknown>) || {};
    row.cell(19).value(formatAnnex1Disability(personalInfo, specialCircs));

    const contactNumber = formatAnnex1ContactNumber(
      personalInfo.contactNumber || personalInfo.mobileNumber
    );
    row.cell(20).value(contactNumber);
    if (contactNumber !== undefined) {
      row.cell(20).style('numberFormat', '0');
    }
    row.cell(21).value(personalInfo.emailAddress || personalInfo.email || undefined);

    let ip = 'NO';
    if (
      specialCircs.isIp === 'Yes' ||
      specialCircs.isIp === true ||
      specialCircs.ipTribe ||
      personalInfo.indigenousGroup ||
      personalInfo.ipGroup
    ) {
      let rawTribe = specialCircs.ipTribe || personalInfo.indigenousGroup || personalInfo.ipGroup || 'YES';
      if (String(rawTribe).toLowerCase() === 'others' && specialCircs.ipTribeOthers) {
        rawTribe = specialCircs.ipTribeOthers;
      }
      ip = String(rawTribe).toUpperCase();
    }
    row.cell(22).value(ip);

    for (let c = 1; c <= 22; c++) {
      row.cell(c).style({
        horizontalAlignment: 'center',
        verticalAlignment: 'center',
        wrapText: true,
      });
    }

    currentRow++;
  });

  const buffer: unknown = await workbook.outputAsync();
  return Buffer.isBuffer(buffer) ? buffer : Buffer.from(buffer as ArrayBuffer);
};

export const exportTesAnnex1 = async (req: Request, res: Response) => {
  try {
    const { whereClause, collegeFilter, dateRangeLabel } = buildAnnex1WhereClause(req.query);

    const applications = await prisma.application.findMany({
      where: whereClause,
      orderBy: { id: 'asc' },
    });

    const buffer = await generateAnnex1Buffer(applications);

    res.setHeader('Content-Type', 'application/vnd.ms-excel.sheet.macroEnabled.12');
    res.setHeader('Content-Disposition', 'attachment; filename="TES_Annex_1.xlsm"');
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');

    const adminUser = (req as any).user;
    if (adminUser) {
      const collegeSummary = collegeFilter.displayLabels.join(', ');
      await createAuditLog(
        adminUser.userId,
        adminUser.role,
        'DOWNLOAD_REPORT',
        null,
        'TES_Annex_1',
        req,
        undefined,
        `Downloaded CHED/UniFast Annex 1 Report | Colleges: ${collegeSummary} | Range: ${dateRangeLabel} | Eligible Rows: ${applications.length}`
      );
    }

    res.end(buffer);
  } catch (error) {
    console.error('Export error:', error);
    res.status(500).json({ error: 'Failed to generate export' });
  }
};

/**
 * Generates the fixed, macro-enabled CHED/UniFAST Annex 1 (.xlsm) workbook
 * from Decision Support criteria filters / selected row IDs.
 * Strictly includes only Approved (Eligible) applicants and never alters the 22-column template.
 */
export const exportFilteredTesAnnex1 = async (req: Request, res: Response) => {
  try {
    const body = req.body && typeof req.body === 'object' ? (req.body as Record<string, unknown>) : {};
    const filters = sanitizeCriteriaFilters(body.filters);
    const selectedIds = Array.isArray(body.selectedIds)
      ? new Set(body.selectedIds.map((id) => Number(id)).filter((n) => Number.isFinite(n)))
      : null;

    const allApplications = await prisma.application.findMany({
      include: {
        flags: {
          where: { isResolved: false },
          select: { matchReason: true, isResolved: true },
        },
      },
      orderBy: { id: 'asc' },
    });

    const { rows } = filterAndSortApplicants(allApplications, filters);
    const appById = new Map(allApplications.map((app) => [app.id, app]));
    const eligibleApplications = rows
      .filter(
        (r) => r.isAnnex1Eligible && (!selectedIds || selectedIds.size === 0 || selectedIds.has(r.id))
      )
      .map((r) => appById.get(r.id))
      .filter((app): app is (typeof allApplications)[number] => app !== undefined);

    const buffer = await generateAnnex1Buffer(eligibleApplications);

    res.setHeader('Content-Type', 'application/vnd.ms-excel.sheet.macroEnabled.12');
    res.setHeader('Content-Disposition', 'attachment; filename="TES_Annex_1.xlsm"');
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');

    const adminUser = (req as any).user;
    if (adminUser) {
      const criteriaSummary = summarizeCriteriaForAudit(filters);
      await createAuditLog(
        adminUser.userId,
        adminUser.role,
        'DOWNLOAD_REPORT',
        null,
        'TES_Annex_1',
        req,
        undefined,
        `Downloaded CHED/UniFAST Annex 1 (.xlsm) via Decision Support | Eligible Rows: ${eligibleApplications.length} | ${criteriaSummary}`
      );
    }

    res.end(buffer);
  } catch (error) {
    console.error('Filtered Annex 1 export error:', error);
    res.status(500).json({ error: 'Failed to generate filtered Annex 1 report' });
  }
};

