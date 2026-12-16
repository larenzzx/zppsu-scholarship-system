import { Request, Response } from 'express';
import { Prisma } from '@prisma/client';
import { z } from 'zod';
import prisma from '../config/db';
import { createAuditLog } from './auditController';
import { sanitizeCriteriaFilters } from './criteriaList.controller';
import { ALL_PRIORITY_SECTORS, DEFAULT_SAW_WEIGHTS } from '../services/sawRanking';

const weight = z.number().min(0, 'Weights cannot be negative').max(1, 'A weight cannot exceed 1 (100%)');

const weightsSchema = z
  .object({ gwa: weight, income: weight, sector: weight, household: weight })
  .refine((w) => Math.abs(w.gwa + w.income + w.sector + w.household - 1) <= 0.001, {
    message: 'Weights must add up to 1 (100%)',
  });

const optionalText = (max: number) => z.string().trim().max(max).nullable().optional();

const programSchema = z.object({
  name: z.string().trim().min(2, 'Program name is required').max(150),
  sponsor: optionalText(150),
  description: optionalText(1000),
  slots: z.number().int('Slots must be a whole number').min(1, 'Slots must be at least 1').nullable().optional(),
  criteria: z.record(z.string(), z.unknown()).optional(),
  weights: weightsSchema.optional(),
  targetSectors: z.array(z.enum(ALL_PRIORITY_SECTORS as [string, ...string[]])).optional(),
  isActive: z.boolean().optional(),
});

const updateSchema = programSchema.partial();

const validationError = (res: Response, error: z.ZodError) =>
  res.status(400).json({
    success: false,
    message: error.issues.map((i) => i.message).join('; '),
    errors: error.issues.map((i) => ({ field: i.path.join('.'), message: i.message })),
  });

// Stored criteria use the same sanitizer as the criteria builder; search text and the school
// cycle are not program defaults (the same program runs every term).
const cleanCriteria = (criteria: Record<string, unknown>) =>
  ({ ...sanitizeCriteriaFilters(criteria), search: '', schoolYear: '', semester: '' }) as unknown as Prisma.InputJsonValue;

const isUniqueViolation = (error: unknown) =>
  error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002';

const withDefaults = <T extends { weights: Prisma.JsonValue | null }>(program: T) => ({
  ...program,
  weights: program.weights ?? DEFAULT_SAW_WEIGHTS,
});

export const listPrograms = async (req: Request, res: Response) => {
  try {
    const active = req.query.active;
    const programs = await prisma.scholarshipProgram.findMany({
      where: active === 'true' ? { isActive: true } : active === 'false' ? { isActive: false } : undefined,
      orderBy: [{ isActive: 'desc' }, { name: 'asc' }],
      include: { _count: { select: { lists: true } } },
    });
    res.json({ success: true, programs: programs.map(withDefaults) });
  } catch (error) {
    console.error('List scholarship programs error:', error);
    res.status(500).json({ success: false, message: 'Failed to load scholarship programs' });
  }
};

export const createProgram = async (req: Request, res: Response) => {
  const parsed = programSchema.safeParse(req.body);
  if (!parsed.success) return validationError(res, parsed.error);
  const { criteria, weights, targetSectors, ...rest } = parsed.data;

  try {
    const program = await prisma.scholarshipProgram.create({
      data: {
        ...rest,
        criteria: cleanCriteria(criteria ?? {}),
        weights: weights ?? DEFAULT_SAW_WEIGHTS,
        targetSectors: targetSectors ?? [],
      },
    });
    if (req.user) {
      await createAuditLog(req.user.userId, req.user.role, 'PROGRAM_CREATE', null, program.name, req, undefined,
        `Created scholarship program "${program.name}" | Slots: ${program.slots ?? 'not set'}`);
    }
    res.status(201).json({ success: true, program: withDefaults(program) });
  } catch (error) {
    if (isUniqueViolation(error)) {
      return res.status(409).json({ success: false, message: 'A scholarship program with this name already exists' });
    }
    console.error('Create scholarship program error:', error);
    res.status(500).json({ success: false, message: 'Failed to create scholarship program' });
  }
};

export const updateProgram = async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) {
    return res.status(400).json({ success: false, message: 'Invalid program id' });
  }
  const parsed = updateSchema.safeParse(req.body);
  if (!parsed.success) return validationError(res, parsed.error);
  const { criteria, ...rest } = parsed.data;

  try {
    const existing = await prisma.scholarshipProgram.findUnique({ where: { id } });
    if (!existing) return res.status(404).json({ success: false, message: 'Scholarship program not found' });

    const program = await prisma.scholarshipProgram.update({
      where: { id },
      data: { ...rest, ...(criteria ? { criteria: cleanCriteria(criteria) } : {}) },
    });
    if (req.user) {
      await createAuditLog(req.user.userId, req.user.role, 'PROGRAM_UPDATE', null, program.name, req, undefined,
        `Updated scholarship program "${program.name}" | Fields: ${Object.keys(parsed.data).join(', ') || 'none'}`);
    }
    res.json({ success: true, program: withDefaults(program) });
  } catch (error) {
    if (isUniqueViolation(error)) {
      return res.status(409).json({ success: false, message: 'A scholarship program with this name already exists' });
    }
    console.error('Update scholarship program error:', error);
    res.status(500).json({ success: false, message: 'Failed to update scholarship program' });
  }
};
