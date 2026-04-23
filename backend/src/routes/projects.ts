import { Router, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { requireAuth } from '../middleware/auth';
import { AuthRequest } from '../types';

const router = Router();
router.use(requireAuth);

const ProjectSchema = z.object({
  projectName: z.string().min(1),
  clientId: z.string().uuid(),
  stage: z.enum(['CDC', 'DA', 'CONSTRUCTION', 'SNAGGING', 'HANDOVER']).optional(),
  completionPercent: z.number().int().min(0).max(100).optional(),
  blockers: z.string().optional().nullable(),
  timelineRisk: z.enum(['ON_TRACK', 'AT_RISK', 'CRITICAL']).optional(),
});

router.get('/', async (_req: AuthRequest, res: Response) => {
  const projects = await prisma.project.findMany({
    include: {
      client: { select: { id: true, clientName: true, paymentStatus: true, amountPaid: true, totalContractValue: true } },
      alerts: { where: { resolved: false }, orderBy: { createdAt: 'desc' } },
    },
    orderBy: { lastUpdated: 'desc' },
  });
  res.json(projects);
});

router.get('/:id', async (req: AuthRequest, res: Response) => {
  const id = String(req.params.id);
  const project = await prisma.project.findUnique({
    where: { id },
    include: {
      client: true,
      alerts: { orderBy: { createdAt: 'desc' } },
    },
  });
  if (!project) {
    res.status(404).json({ error: 'Project not found' });
    return;
  }
  res.json(project);
});

router.post('/', async (req: AuthRequest, res: Response) => {
  const parsed = ProjectSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid input', details: parsed.error.flatten() });
    return;
  }
  const project = await prisma.project.create({
    data: parsed.data as any,
    include: { client: true },
  });
  res.status(201).json(project);
});

router.put('/:id', async (req: AuthRequest, res: Response) => {
  const id = String(req.params.id);
  const parsed = ProjectSchema.partial().safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid input', details: parsed.error.flatten() });
    return;
  }
  try {
    const project = await prisma.project.update({
      where: { id },
      data: parsed.data as any,
      include: { client: true, alerts: { where: { resolved: false } } },
    });
    res.json(project);
  } catch {
    res.status(404).json({ error: 'Project not found' });
  }
});

router.delete('/:id', async (req: AuthRequest, res: Response) => {
  const id = String(req.params.id);
  try {
    await prisma.project.delete({ where: { id } });
    res.status(204).send();
  } catch {
    res.status(404).json({ error: 'Project not found' });
  }
});

router.patch('/:id/alerts/:alertId/resolve', async (req: AuthRequest, res: Response) => {
  const alertId = String(req.params.alertId);
  try {
    const alert = await prisma.alert.update({
      where: { id: alertId },
      data: { resolved: true },
    });
    res.json(alert);
  } catch {
    res.status(404).json({ error: 'Alert not found' });
  }
});

export default router;
