import { Router, Response } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs/promises';
import { prisma } from '../lib/prisma';
import { requireAuth } from '../middleware/auth';
import { parseTranscript } from '../services/claude.service';
import { AuthRequest, ParsedProject, ParsedAlert } from '../types';
import { Stage, TimelineRisk, AlertType, AlertSeverity, PaymentStatus } from '@prisma/client';

const router = Router();
router.use(requireAuth);

const upload = multer({
  dest: 'uploads/',
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = ['.txt', '.pdf'];
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, allowed.includes(ext));
  },
});

function normalizeStage(raw: string): Stage {
  const map: Record<string, Stage> = {
    cdc: Stage.CDC,
    da: Stage.DA,
    construction: Stage.CONSTRUCTION,
    snagging: Stage.SNAGGING,
    handover: Stage.HANDOVER,
  };
  return map[raw.toLowerCase()] ?? Stage.CDC;
}

function normalizeRisk(raw: string): TimelineRisk {
  const map: Record<string, TimelineRisk> = {
    'on-track': TimelineRisk.ON_TRACK,
    'on track': TimelineRisk.ON_TRACK,
    'at-risk': TimelineRisk.AT_RISK,
    'at risk': TimelineRisk.AT_RISK,
    critical: TimelineRisk.CRITICAL,
  };
  return map[raw.toLowerCase()] ?? TimelineRisk.ON_TRACK;
}

function normalizePayment(raw: string): PaymentStatus {
  const map: Record<string, PaymentStatus> = {
    paid: PaymentStatus.PAID,
    'partially paid': PaymentStatus.PARTIALLY_PAID,
    pending: PaymentStatus.PENDING,
    overdue: PaymentStatus.OVERDUE,
  };
  return map[raw.toLowerCase()] ?? PaymentStatus.PENDING;
}

function normalizeAlertType(raw: string): AlertType {
  const map: Record<string, AlertType> = {
    slow_project: AlertType.SLOW_PROJECT,
    unpaid_invoice: AlertType.UNPAID_INVOICE,
    missing_approval: AlertType.MISSING_APPROVAL,
    material_delay: AlertType.MATERIAL_DELAY,
  };
  return map[raw.toUpperCase()] ?? AlertType.SLOW_PROJECT;
}

function normalizeSeverity(raw: string): AlertSeverity {
  const map: Record<string, AlertSeverity> = {
    low: AlertSeverity.LOW,
    medium: AlertSeverity.MEDIUM,
    high: AlertSeverity.HIGH,
  };
  return map[raw.toLowerCase()] ?? AlertSeverity.MEDIUM;
}

async function applyParseResult(projects: ParsedProject[], alerts: ParsedAlert[]) {
  const results: Array<{ project: string; action: string }> = [];

  for (const p of projects) {
    const paymentStatusNorm = normalizePayment(p.paymentStatus);

    const existing = await prisma.project.findFirst({
      where: { projectName: { equals: p.name, mode: 'insensitive' } },
      include: { client: true },
    });

    if (existing) {
      await prisma.project.update({
        where: { id: existing.id },
        data: {
          stage: normalizeStage(p.stage),
          completionPercent: p.completionPercent,
          blockers: p.blockers || null,
          timelineRisk: normalizeRisk(p.forecastRisk),
        },
      });

      await prisma.client.update({
        where: { id: existing.clientId },
        data: { paymentStatus: paymentStatusNorm },
      });

      results.push({ project: p.name, action: 'updated' });
    } else {
      let client = await prisma.client.findFirst({
        where: { clientName: { equals: p.name, mode: 'insensitive' } },
      });

      if (!client) {
        client = await prisma.client.create({
          data: {
            clientName: p.name,
            paymentStatus: paymentStatusNorm,
          },
        });
      }

      await prisma.project.create({
        data: {
          projectName: p.name,
          clientId: client.id,
          stage: normalizeStage(p.stage),
          completionPercent: p.completionPercent,
          blockers: p.blockers || null,
          timelineRisk: normalizeRisk(p.forecastRisk),
        },
      });

      results.push({ project: p.name, action: 'created' });
    }
  }

  for (const a of alerts) {
    const project = await prisma.project.findFirst({
      where: { projectName: { equals: a.projectName, mode: 'insensitive' } },
    });

    if (project) {
      await prisma.alert.create({
        data: {
          projectId: project.id,
          alertType: normalizeAlertType(a.alertType),
          severity: normalizeSeverity(a.severity),
          message: a.message || null,
        },
      });
    }
  }

  return results;
}

router.post('/parse', async (req: AuthRequest, res: Response) => {
  const { text } = req.body;
  if (!text || typeof text !== 'string' || text.trim().length === 0) {
    res.status(400).json({ error: 'Transcript text is required' });
    return;
  }

  try {
    const parsed = await parseTranscript(text.trim());
    const appliedResults = await applyParseResult(parsed.projects, parsed.alerts);

    await prisma.parseSession.create({
      data: {
        transcriptText: text.trim(),
        parsedData: parsed as any,
      },
    });

    res.json({ parsed, applied: appliedResults });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Parse failed';
    res.status(500).json({ error: message });
  }
});

router.post('/parse-file', upload.single('file'), async (req: AuthRequest, res: Response) => {
  if (!req.file) {
    res.status(400).json({ error: 'No file uploaded' });
    return;
  }

  try {
    let text: string;
    const ext = path.extname(req.file.originalname).toLowerCase();

    if (ext === '.pdf') {
      const pdfParse = await import('pdf-parse');
      const buffer = await fs.readFile(req.file.path);
      const data = await pdfParse.default(buffer);
      text = data.text;
    } else {
      text = await fs.readFile(req.file.path, 'utf-8');
    }

    await fs.unlink(req.file.path).catch(() => {});

    if (!text.trim()) {
      res.status(400).json({ error: 'File appears to be empty' });
      return;
    }

    const parsed = await parseTranscript(text.trim());
    const appliedResults = await applyParseResult(parsed.projects, parsed.alerts);

    await prisma.parseSession.create({
      data: {
        transcriptText: text.trim(),
        parsedData: parsed as any,
      },
    });

    res.json({ parsed, applied: appliedResults });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Parse failed';
    res.status(500).json({ error: message });
  }
});

router.get('/history', async (_req: AuthRequest, res: Response) => {
  const sessions = await prisma.parseSession.findMany({
    orderBy: { createdAt: 'desc' },
    take: 20,
    select: { id: true, createdAt: true, parsedData: true },
  });
  res.json(sessions);
});

export default router;
