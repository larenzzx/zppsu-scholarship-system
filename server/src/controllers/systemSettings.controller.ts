import { Request, Response } from 'express';
import { z } from 'zod';
import prisma from '../config/db';
import { createAuditLog } from './auditController';
import { getCurrentCycle, isValidSchoolYear, semesterLabel, SEMESTERS } from '../services/schoolCycle';

export const getSystemSettings = async (_req: Request, res: Response) => {
  try {
    const cycle = await getCurrentCycle();
    res.json({ success: true, currentSchoolYear: cycle.schoolYear, currentSemester: cycle.semester, semesters: SEMESTERS });
  } catch (error) {
    console.error('Get system settings error:', error);
    res.status(500).json({ success: false, message: 'Failed to load system settings' });
  }
};

const cycleSchema = z.object({
  currentSchoolYear: z.string({ error: 'School year is required.' }).trim().refine(isValidSchoolYear, 'School year must look like 2026-2027.'),
  currentSemester: z.enum(SEMESTERS, { error: 'Semester must be 1st, 2nd or Summer.' }),
});

/** PUT /api/system/settings (admin): the term new submissions are filed under and admin lists default to. */
export const updateSystemSettings = async (req: Request, res: Response) => {
  const parsed = cycleSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ success: false, message: parsed.error.issues[0]?.message ?? 'Invalid settings.' });
    return;
  }
  const { currentSchoolYear, currentSemester } = parsed.data;
  try {
    const before = await getCurrentCycle();
    await prisma.$transaction(
      [['currentSchoolYear', currentSchoolYear], ['currentSemester', currentSemester]].map(([key, value]) =>
        prisma.systemSetting.upsert({ where: { key }, update: { value }, create: { key, value } })
      )
    );
    const describe = (y: string, s: string) => `SY ${y}, ${semesterLabel(s)}`;
    if (req.user) {
      await createAuditLog(req.user.userId, req.user.role, 'CYCLE_UPDATE', null, null, req, undefined,
        `${describe(before.schoolYear, before.semester)} -> ${describe(currentSchoolYear, currentSemester)}`);
    }
    res.json({ success: true, currentSchoolYear, currentSemester, semesters: SEMESTERS });
  } catch (error) {
    console.error('Update system settings error:', error);
    res.status(500).json({ success: false, message: 'Failed to save system settings' });
  }
};
