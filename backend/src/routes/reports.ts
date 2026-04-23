import { Router, Response } from 'express';
import { prisma } from '../lib/prisma';
import { requireAuth } from '../middleware/auth';
import { sendWeeklyReport, buildWeeklyReportHtml, ProjectSummary, AlertSummary } from '../services/email.service';
import { config } from '../config';
import { AuthRequest } from '../types';

const router = Router();
router.use(requireAuth);

async function getReportData() {
  const projects = await prisma.project.findMany({
    include: {
      client: true,
      alerts: { where: { resolved: false }, orderBy: { createdAt: 'desc' } },
    },
    orderBy: { lastUpdated: 'desc' },
  });

  const projectSummaries: ProjectSummary[] = projects.map((p) => ({
    projectName: p.projectName,
    clientName: p.client.clientName,
    stage: p.stage,
    completionPercent: p.completionPercent,
    timelineRisk: p.timelineRisk,
    paymentStatus: p.client.paymentStatus,
  }));

  const alertSummaries: AlertSummary[] = projects.flatMap((p) =>
    p.alerts.map((a) => ({
      projectName: p.projectName,
      alertType: a.alertType,
      severity: a.severity,
      message: a.message,
    }))
  );

  return { projectSummaries, alertSummaries };
}

router.get('/preview', async (_req: AuthRequest, res: Response) => {
  const { projectSummaries, alertSummaries } = await getReportData();
  const html = buildWeeklyReportHtml(projectSummaries, alertSummaries, new Date());
  res.setHeader('Content-Type', 'text/html');
  res.send(html);
});

router.get('/data', async (_req: AuthRequest, res: Response) => {
  const { projectSummaries, alertSummaries } = await getReportData();
  res.json({ projects: projectSummaries, alerts: alertSummaries, generatedAt: new Date() });
});

router.post('/send', async (_req: AuthRequest, res: Response) => {
  if (config.reportRecipients.length === 0) {
    res.status(400).json({ error: 'No REPORT_RECIPIENTS configured' });
    return;
  }

  try {
    const { projectSummaries, alertSummaries } = await getReportData();
    await sendWeeklyReport(projectSummaries, alertSummaries, config.reportRecipients);
    res.json({ success: true, sentTo: config.reportRecipients });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to send report';
    res.status(500).json({ error: message });
  }
});

export default router;
