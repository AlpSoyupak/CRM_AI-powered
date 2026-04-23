import { Router, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { requireAuth } from '../middleware/auth';
import { AuthRequest } from '../types';

const router = Router();
router.use(requireAuth);

const ClientSchema = z.object({
  clientName: z.string().min(1),
  paymentStatus: z.enum(['PAID', 'PARTIALLY_PAID', 'PENDING', 'OVERDUE']).optional(),
  amountPaid: z.number().min(0).optional(),
  totalContractValue: z.number().min(0).optional(),
});

router.get('/', async (_req: AuthRequest, res: Response) => {
  const clients = await prisma.client.findMany({
    include: {
      projects: {
        select: { id: true, projectName: true, stage: true, timelineRisk: true },
      },
    },
    orderBy: { clientName: 'asc' },
  });
  res.json(clients);
});

router.get('/:id', async (req: AuthRequest, res: Response) => {
  const id = String(req.params.id);
  const client = await prisma.client.findUnique({
    where: { id },
    include: { projects: true },
  });
  if (!client) {
    res.status(404).json({ error: 'Client not found' });
    return;
  }
  res.json(client);
});

router.post('/', async (req: AuthRequest, res: Response) => {
  const parsed = ClientSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid input', details: parsed.error.flatten() });
    return;
  }
  const client = await prisma.client.create({ data: parsed.data as any });
  res.status(201).json(client);
});

router.put('/:id', async (req: AuthRequest, res: Response) => {
  const id = String(req.params.id);
  const parsed = ClientSchema.partial().safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid input', details: parsed.error.flatten() });
    return;
  }
  try {
    const client = await prisma.client.update({
      where: { id },
      data: parsed.data as any,
    });
    res.json(client);
  } catch {
    res.status(404).json({ error: 'Client not found' });
  }
});

router.delete('/:id', async (req: AuthRequest, res: Response) => {
  const id = String(req.params.id);
  try {
    await prisma.client.delete({ where: { id } });
    res.status(204).send();
  } catch {
    res.status(404).json({ error: 'Client not found' });
  }
});

export default router;
