import { Request, Response } from 'express';
import prisma from '../config/db';
import fs from 'fs';
import path from 'path';
import { createAuditLog } from './auditController';
import { APPLICATION_STATUSES, isApplicationStatus } from '../constants/applicationStatus';
import { cycleWhereFromQuery, getCurrentCycle } from '../services/schoolCycle';
import { screenAgainstMasterlists } from '../services/masterlistMatcher';
import { describeResult, notifyRejected } from '../services/applicantEmails';
import { withInlineImages } from '../services/applicantFiles';

export const submitApplication = async (req: Request, res: Response): Promise<void> => {
  try {
    const rawData = req.body;
    const data: any = {};
    
    // Explicit lists: Only parse JSON arrays/objects or booleans. EVERYTHING ELSE is kept strictly as a String.
    const jsonFields = ['householdMembers'];
    const booleanFields = ['sameAsCurrentAddress', 'noMiddleName', 'certifyTrue', 'certifyAuthentic', 'dataPrivacyConsent'];

    for (const key in rawData) {
      const rawVal = rawData[key];
      if (jsonFields.includes(key)) {
        try {
          data[key] = typeof rawVal === 'string' ? JSON.parse(rawVal) : rawVal;
        } catch {
          data[key] = [];
        }
      } else if (booleanFields.includes(key)) {
        data[key] = rawVal === true || rawVal === 'true' || rawVal === 1 || rawVal === '1';
      } else {
        // Force string and trim (guarantees studentId, zipCode, mobile, age, yearLevel are never coerced to numbers)
        data[key] = rawVal !== undefined && rawVal !== null ? String(rawVal).trim() : '';
      }
    }

    // Generate a collision-safe reference number
    const year = new Date().getFullYear();
    let referenceNumber = '';
    for (let attempt = 0; attempt < 10; attempt++) {
      const randomNum = Math.floor(1000 + Math.random() * 9000);
      const candidate = `APP-${year}-${randomNum}`;
      const existingRef = await prisma.application.findUnique({
        where: { referenceNumber: candidate },
        select: { id: true },
      });
      if (!existingRef) {
        referenceNumber = candidate;
        break;
      }
    }
    if (!referenceNumber) {
      referenceNumber = `APP-${year}-${String(Date.now()).slice(-6)}`;
    }
    
    // Create folder for applicant (only strictly needed for local, but keep to avoid errors if logic changes)
    const applicantUploadDir = path.join(process.cwd(), 'uploads', referenceNumber);
    if (!fs.existsSync(applicantUploadDir)) {
      fs.mkdirSync(applicantUploadDir, { recursive: true });
    }

    const isProduction = process.env.NODE_ENV === 'production';
    const files = req.files as Express.Multer.File[] | undefined;
    const filePaths: Record<string, string> = {};
    
    if (files) {
      for (const f of files) {
        if (isProduction && f.buffer) {
          const { uploadToSupabase } = require('../utils/supabaseStorage');
          const newFileName = `${referenceNumber}/${referenceNumber}_${f.fieldname}${path.extname(f.originalname)}`;
          filePaths[f.fieldname] = await uploadToSupabase(f.buffer, newFileName, f.mimetype); // private bucket path
        } else if (f.path) {
          // Local storage (development)
          const newFileName = `${referenceNumber}_${f.fieldname}${path.extname(f.originalname)}`;
          const newFilePath = path.join(applicantUploadDir, newFileName);
          try {
            fs.renameSync(f.path, newFilePath);
          } catch (err) {
            fs.copyFileSync(f.path, newFilePath);
            try { fs.unlinkSync(f.path); } catch (_) {}
          }
          
          filePaths[f.fieldname] = path.relative(process.cwd(), newFilePath).replace(/\\/g, '/');
        }
      }
    }
    
    if (data.uploadDigitalSignature && data.uploadDigitalSignature.startsWith('data:image')) {
      // Extract base64 and save as image file
      const matches = data.uploadDigitalSignature.match(/^data:([A-Za-z-+\/]+);base64,(.+)$/);
      if (matches && matches.length === 3) {
        const mimeType = matches[1];
        const ext = mimeType.split('/')[1] === 'jpeg' ? '.jpg' : '.png';
        const signatureFileName = `${referenceNumber}_digitalSignature${ext}`;
        
        if (isProduction) {
          const { uploadToSupabase } = require('../utils/supabaseStorage');
          const buffer = Buffer.from(matches[2], 'base64');
          data.uploadDigitalSignature = await uploadToSupabase(buffer, `${referenceNumber}/${signatureFileName}`, mimeType);
        } else {
          const signatureFilePath = path.join(applicantUploadDir, signatureFileName);
          fs.writeFileSync(signatureFilePath, Buffer.from(matches[2], 'base64'));
          data.uploadDigitalSignature = path.relative(process.cwd(), signatureFilePath).replace(/\\/g, '/');
        }
      }
    }
    
    const application = await prisma.application.create({
      data: {
        referenceNumber,
        studentId: String(data.studentId || ''),
        lastName: String(data.lastName || ''),
        givenName: String(data.givenName || ''),
        middleName: data.middleName ? String(data.middleName) : null,
        college: String(data.college || ''),
        course: String(data.course || ''),
        status: 'Pending',
        ...(await getCurrentCycle()), // cycle comes from SystemSetting, never from the client
        
        // Grouping the rest into JSON fields
        personalInfo: {
          noMiddleName: data.noMiddleName,
          extension: data.extension,
          major: data.major,
          yearLevel: data.yearLevel,
          sex: data.sex,
          age: data.age,
          birthdate: data.birthdate,
          civilStatus: data.civilStatus,
          placeOfBirth: data.placeOfBirth,
          religion: data.religion,
          religionOthers: data.religionOthers,
          mobileNumber: data.mobileNumber,
          emailAddress: data.emailAddress,
          studentClassification: data.studentClassification,
          uploadDigitalSignature: data.uploadDigitalSignature || null,
          uploadIdPhoto: filePaths['uploadIdPhoto'] || null // optional 1x1 photo, printed at the top of the form
        },
        addressInfo: {
          current: {
            houseBlock: data.currentHouseBlock,
            street: data.currentStreet,
            barangay: data.currentBarangay,
            municipality: data.currentMunicipality,
            province: data.currentProvince,
            region: data.currentRegion,
            zipCode: data.currentZipCode
          },
          permanent: {
            sameAsCurrent: data.sameAsCurrentAddress,
            houseBlock: data.permanentHouseBlock,
            street: data.permanentStreet,
            barangay: data.permanentBarangay,
            municipality: data.permanentMunicipality,
            province: data.permanentProvince,
            region: data.permanentRegion,
            zipCode: data.permanentZipCode
          }
        },
        householdInfo: {
          headFullName: data.headFullName,
          headRelationship: data.headRelationship,
          headRelationshipOthers: data.headRelationshipOthers,
          totalMembers: data.totalMembers,
          monthlyIncome: data.monthlyIncome,
          mainSourceOfIncome: data.mainSourceOfIncome,
          mainSourceOfIncomeOthers: data.mainSourceOfIncomeOthers,
          govAssistance: data.govAssistance,
          govAssistanceOthers: data.govAssistanceOthers
        },
        parentGuardianInfo: {
          father: {
            familyName: data.fatherFamilyName,
            givenName: data.fatherGivenName,
            middleName: data.fatherMiddleName,
            noMiddleName: data.fatherNoMiddleName,
            extension: data.fatherExtension,
            livingStatus: data.fatherLivingStatus,
            education: data.fatherEducation,
            employmentStatus: data.fatherEmploymentStatus,
            occupationCategory: data.fatherOccupationCategory,
            occupationOthers: data.fatherOccupationOthers,
            specificOccupation: data.fatherSpecificOccupation,
            employer: data.fatherEmployer,
            monthlyIncome: data.fatherMonthlyIncome
          },
          mother: {
            familyName: data.motherFamilyName,
            givenName: data.motherGivenName,
            middleName: data.motherMiddleName,
            noMiddleName: data.motherNoMiddleName,
            livingStatus: data.motherLivingStatus,
            education: data.motherEducation,
            employmentStatus: data.motherEmploymentStatus,
            occupationCategory: data.motherOccupationCategory,
            occupationOthers: data.motherOccupationOthers,
            employer: data.motherEmployer,
            monthlyIncome: data.motherMonthlyIncome
          },
          guardian: {
            fullName: data.guardianFullName,
            relationship: data.guardianRelationship,
            relationshipOthers: data.guardianRelationshipOthers,
            contact: data.guardianContact
          }
        },
        householdMembers: data.householdMembers || [],
        academicInfo: {
          previousGwa: data.previousGwa,
          academicHonors: data.academicHonors,
          uploadGrades: filePaths['uploadGrades'] || null,
          uploadRecommendation: filePaths['uploadRecommendation'] || null,
          uploadGwaProof: filePaths['uploadGwaProof'] || null
        },
        specialCircumstances: {
          isPwd: data.isPwd,
          pwdType: data.pwdType,
          pwdTypeOthers: data.pwdTypeOthers,
          pwdIdNumber: data.pwdIdNumber,
          pwdLgu: data.pwdLgu,
          pwdDateIssued: data.pwdDateIssued,
          pwdExpiration: data.pwdExpiration,
          uploadPwdId: filePaths['uploadPwdId'] || null,
          uploadMedicalCert: filePaths['uploadMedicalCert'] || null,
          
          isSoloParent: data.isSoloParent,
          soloParentIdNumber: data.soloParentIdNumber,
          soloParentLgu: data.soloParentLgu,
          soloParentDateIssued: data.soloParentDateIssued,
          soloParentExpiration: data.soloParentExpiration,
          uploadSoloParentId: filePaths['uploadSoloParentId'] || null,
          
          isIp: data.isIp,
          ipTribe: data.ipTribe,
          ipTribeOthers: data.ipTribeOthers,
          ipNcipNumber: data.ipNcipNumber,
          ipDomain: data.ipDomain,
          uploadNcipCct: filePaths['uploadNcipCct'] || null,
          uploadNcipConfirmation: filePaths['uploadNcipConfirmation'] || null,
          uploadTribalChieftainCert: filePaths['uploadTribalChieftainCert'] || null,
          
          isAthleteArtist: data.isAthleteArtist,
          athleteType: data.athleteType,
          athleteEvent: data.athleteEvent,
          athleteYears: data.athleteYears,
          athleteHighestCompetition: data.athleteHighestCompetition,
          athleteAwards: data.athleteAwards,
          uploadAthleteCert: filePaths['uploadAthleteCert'] || null,
          uploadAthleteAwards: filePaths['uploadAthleteAwards'] || null,
          
          isIndigent: data.isIndigent,
          indigentVerificationType: data.indigentVerificationType,
          uploadIndigentCert: filePaths['uploadIndigentCert'] || null,
          uploadSocialCaseStudy: filePaths['uploadSocialCaseStudy'] || null,
          uploadCertOfIndigency: filePaths['uploadCertOfIndigency'] || null
        },
      }
    });
    // P1-8: screen late applicants too; a screening error is logged and never fails the submission
    await screenAgainstMasterlists(application, req).catch((e) => console.error('Masterlist screening failed:', e));

    res.status(201).json({
      success: true,
      message: 'Application submitted successfully',
      referenceNumber: application.referenceNumber,
      applicationId: application.id,
      application: await withInlineImages(application), // the applicant's own copy, for printing
    });
  } catch (error) {
    console.error('Error submitting application:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to submit application. Please try again.',
      error: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined
    });
  }
};

export const getApplications = async (req: Request, res: Response): Promise<void> => {
  try {
    const applications = await prisma.application.findMany({
      where: await cycleWhereFromQuery(req.query),
      orderBy: { createdAt: 'desc' }
    });
    
    // Map to a cleaner format for frontend
    const formattedApps = applications.map((app: any) => {
      const name = `${app.lastName}, ${app.givenName} ${app.middleName ? app.middleName[0] + '.' : ''}`.trim();
      
      // Determine if priority from special circumstances
      let isPriority = false;
      const priorityGroups: string[] = [];
      
      if (app.specialCircumstances) {
        const sc = typeof app.specialCircumstances === 'string' ? JSON.parse(app.specialCircumstances) : app.specialCircumstances;
        
        if (sc.isPwd === 'Yes' || sc.isPwd === true || sc.isPwd === 'true') priorityGroups.push('pwd');
        if (sc.isSoloParent === 'Yes' || sc.isSoloParent === true || sc.isSoloParent === 'true') priorityGroups.push('solo-parent');
        if (sc.isIp === 'Yes' || sc.isIp === true || sc.isIp === 'true') priorityGroups.push('ip');
        if (sc.isAthleteArtist === 'Yes' || sc.isAthleteArtist === true || sc.isAthleteArtist === 'true') priorityGroups.push('sports-arts');
        if (sc.isIndigent === 'Yes' || sc.isIndigent === true || sc.isIndigent === 'true') priorityGroups.push('indigent');
        
        isPriority = priorityGroups.length > 0;
      }

      return {
        id: app.referenceNumber,
        name,
        college: app.college,
        course: app.course,
        status: app.status,
        date: app.createdAt,
        schoolYear: app.schoolYear, semester: app.semester,
        isPriority,
        priorityGroups
      };
    });

    res.status(200).json({ success: true, applications: formattedApps });
  } catch (error) {
    console.error('Error fetching applications:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch applications' });
  }
};

export const getDashboardStats = async (req: Request, res: Response): Promise<void> => {
  try {
    const total = await prisma.application.count();
    const pending = await prisma.application.count({ 
      where: { status: 'Pending' } 
    });
    const approved = await prisma.application.count({ 
      where: { status: 'Approved' } 
    });
    const rejected = await prisma.application.count({ where: { status: 'Rejected' } });
    const flagged = await prisma.application.count({ where: { status: 'Flagged' } });

    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const recentIntakeCount = await prisma.application.count({
      where: { createdAt: { gte: sevenDaysAgo } }
    });

    // Single query to compute priority, college, and income analytics
    const allApps = await prisma.application.findMany({
      select: { specialCircumstances: true, college: true, householdInfo: true, parentGuardianInfo: true, status: true }
    });

    let pwd = 0, soloParent = 0, ip = 0, athlete = 0, indigent = 0;
    let priorityApplicantsCount = 0;
    const collegeDistribution: Record<string, number> = {};
    const incomeDistribution = {
      below10k: 0,
      from10kTo20k: 0,
      from20kTo40k: 0,
      above40k: 0
    };

    // Helper to robustly classify household monthly income from either form dropdown options or raw numbers
    const classifyIncome = (rawIncome: any): 'below10k' | 'from10kTo20k' | 'from20kTo40k' | 'above40k' | null => {
      if (!rawIncome) return null;
      const str = String(rawIncome).toLowerCase().trim();
      if (!str) return null;

      if (str.includes('no income') || str.includes('less than') || str.includes('< 11') || str.includes('< 10')) {
        return 'below10k';
      }
      if (str.includes('11,000') || str.includes('21,999') || str.includes('11000') || str.includes('21999')) {
        return 'from10kTo20k';
      }
      if (str.includes('22,000') || str.includes('43,999') || str.includes('22000') || str.includes('43999')) {
        return 'from20kTo40k';
      }
      if (str.includes('44,000') || str.includes('76,999') || str.includes('77,000') || str.includes('131,999') || str.includes('132,000') || str.includes('220,000') || str.includes('above')) {
        return 'above40k';
      }

      // Numeric fallback: extract first whole number
      const numbers = str.match(/\d[\d,]*/g);
      if (numbers && numbers.length > 0) {
        const val = parseInt(numbers[0].replace(/,/g, ''), 10);
        if (!isNaN(val)) {
          if (val <= 11000) return 'below10k';
          if (val <= 22000) return 'from10kTo20k';
          if (val <= 44000) return 'from20kTo40k';
          return 'above40k';
        }
      }

      return 'below10k';
    };

    allApps.forEach(app => {
      // 1. Priority groups breakdown
      let hasPriority = false;
      if (app.specialCircumstances) {
        const sc: any = typeof app.specialCircumstances === 'string' ? JSON.parse(app.specialCircumstances) : app.specialCircumstances;
        if (sc.isPwd === 'Yes' || sc.isPwd === 'true' || sc.isPwd === true) { pwd++; hasPriority = true; }
        if (sc.isSoloParent === 'Yes' || sc.isSoloParent === 'true' || sc.isSoloParent === true) { soloParent++; hasPriority = true; }
        if (sc.isIp === 'Yes' || sc.isIp === 'true' || sc.isIp === true) { ip++; hasPriority = true; }
        if (sc.isAthleteArtist === 'Yes' || sc.isAthleteArtist === 'true' || sc.isAthleteArtist === true) { athlete++; hasPriority = true; }
        if (sc.isIndigent === 'Yes' || sc.isIndigent === 'true' || sc.isIndigent === true) { indigent++; hasPriority = true; }
      }
      if (hasPriority) priorityApplicantsCount++;

      // 2. College distribution
      if (app.college) {
        collegeDistribution[app.college] = (collegeDistribution[app.college] || 0) + 1;
      }

      // 3. Monthly household income breakdown
      let rawIncome = null;
      if (app.householdInfo) {
        const hh: any = typeof app.householdInfo === 'string' ? JSON.parse(app.householdInfo) : app.householdInfo;
        rawIncome = hh.monthlyIncome;
      }
      if (!rawIncome && app.parentGuardianInfo) {
        const pg: any = typeof app.parentGuardianInfo === 'string' ? JSON.parse(app.parentGuardianInfo) : app.parentGuardianInfo;
        rawIncome = pg.father?.monthlyIncome || pg.mother?.monthlyIncome;
      }

      const bracket = classifyIncome(rawIncome);
      if (bracket) {
        incomeDistribution[bracket]++;
      }
    });

    const processed = approved + rejected;
    const approvalRate = processed > 0 ? Math.round((approved / processed) * 100) : 0;
    const verificationProgress = total > 0 ? Math.round((processed / total) * 100) : 0;
    const priorityShare = total > 0 ? Math.round((priorityApplicantsCount / total) * 100) : 0;

    res.status(200).json({
      success: true,
      stats: {
        total,
        pending,
        accepted: approved,
        approved,
        rejected,
        flagged,
        recentIntakeCount
      },
      rates: {
        approvalRate,
        verificationProgress,
        priorityShare
      },
      priorityGroups: {
        pwd,
        soloParent,
        ip,
        athlete,
        indigent
      },
      collegeDistribution,
      incomeDistribution
    });
  } catch (error) {
    console.error('Error fetching dashboard stats:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch stats' });
  }
};

export const getApplicationById = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const app = await prisma.application.findUnique({
      where: { referenceNumber: id }
    });

    if (!app) {
      res.status(404).json({ success: false, message: 'Application not found' });
      return;
    }

    let historyLogs: any[] = [];
    
    // Only query history if requested (skips expensive audit log scan for applicant tracking)
    if (req.query.includeHistory !== 'false') {
      historyLogs = await prisma.auditLog.findMany({
        where: { 
          targetAppId: id,
          action: { in: ['APP_APPROVE', 'APP_REJECT', 'APP_FLAG', 'APP_STATUS_UPDATE', 'APP_PENDING', 'MCDA_CONFIRM', 'MCDA_OVERRIDE'] }
        },
        orderBy: { createdAt: 'desc' },
        include: {
          user: { select: { name: true } }
        }
      });
    }

    res.status(200).json({ success: true, application: app, historyLogs });
  } catch (error) {
    console.error('Error fetching application:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch application' });
  }
};

export const updateApplicationStatus = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { status, remarks } = req.body;

    if (!isApplicationStatus(status)) {
      res.status(400).json({
        success: false,
        message: `Invalid status. Allowed values: ${APPLICATION_STATUSES.join(', ')}`,
      });
      return;
    }

    let previousStatus: string | undefined;
    const app = await prisma.$transaction(async (tx) => {
      previousStatus = (await tx.application.findUnique({ where: { referenceNumber: id }, select: { status: true } }))?.status;
      const updated = await tx.application.update({
        where: { referenceNumber: id },
        data: {
          status,
          remarks: remarks || null
        }
      });

      // Automatically resolve active duplicate flags once an officer clears or finalizes the application
      if (status !== 'Flagged') {
        await tx.flaggedApplication.updateMany({
          where: {
            applicationId: updated.id,
            isResolved: false
          },
          data: {
            isResolved: true
          }
        });
      }

      return updated;
    });

    const user = (req as any).user;
    if (user) {
      let action = 'APP_STATUS_UPDATE';
      if (status === 'Approved') action = 'APP_APPROVE';
      else if (status === 'Rejected') action = 'APP_REJECT';
      else if (status === 'Flagged') action = 'APP_FLAG';
      else if (status === 'Pending') action = 'APP_PENDING';

      await createAuditLog(user.userId, user.role, action, id, null, req, undefined, remarks || '');
    }

    res.status(200).json({ success: true, application: app });

    // Email after responding, and only on the change to Rejected, so re-saving a rejection never emails twice
    if (status === 'Rejected' && previousStatus !== 'Rejected') {
      notifyRejected(app, remarks || '')
        .then((result) => createAuditLog(user?.userId ?? null, user?.role ?? null, 'EMAIL_REJECTED', id, null, req, undefined, describeResult(result)))
        .catch(console.error);
    }
  } catch (error) {
    console.error('Error updating application status:', error);
    res.status(500).json({ success: false, message: 'Failed to update application status' });
  }
};

export const verifyDocument = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { documentUrl, isVerified } = req.body;
    
    const app = await prisma.application.findUnique({
      where: { referenceNumber: id }
    });

    if (!app) {
      res.status(404).json({ success: false, message: 'Application not found' });
      return;
    }

    let verifiedDocs: string[] = [];
    if (app.verifiedDocuments) {
      verifiedDocs = typeof app.verifiedDocuments === 'string' ? JSON.parse(app.verifiedDocuments) : app.verifiedDocuments;
    }

    if (isVerified && !verifiedDocs.includes(documentUrl)) {
      verifiedDocs.push(documentUrl);
    } else if (!isVerified) {
      verifiedDocs = verifiedDocs.filter(doc => doc !== documentUrl);
    }
    
    const updatedApp = await prisma.application.update({
      where: { referenceNumber: id },
      data: { 
        verifiedDocuments: verifiedDocs as any
      }
    });

    const user = (req as any).user;
    if (user) {
      const action = isVerified ? 'DOC_VERIFY' : 'DOC_UNVERIFY';
      await createAuditLog(user.userId, user.role, action, id, documentUrl, req);
    }

    res.status(200).json({ success: true, verifiedDocuments: verifiedDocs });
  } catch (error) {
    console.error('Error updating document verification:', error);
    res.status(500).json({ success: false, message: 'Failed to verify document' });
  }
};
