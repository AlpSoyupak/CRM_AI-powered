import nodemailer from 'nodemailer';
import { config } from '../config';

function createTransport() {
  return nodemailer.createTransport({
    host: config.email.host,
    port: config.email.port,
    secure: config.email.port === 465,
    auth: { user: config.email.user, pass: config.email.pass },
  });
}

export interface ProjectSummary {
  projectName: string;
  clientName: string;
  stage: string;
  completionPercent: number;
  timelineRisk: string;
  paymentStatus: string;
}

export interface AlertSummary {
  projectName: string;
  alertType: string;
  severity: string;
  message?: string | null;
}

function riskColor(risk: string): string {
  if (risk === 'CRITICAL') return '#dc2626';
  if (risk === 'AT_RISK') return '#d97706';
  return '#16a34a';
}

function riskLabel(risk: string): string {
  if (risk === 'ON_TRACK') return 'On Track';
  if (risk === 'AT_RISK') return 'At Risk';
  return risk.replace(/_/g, ' ');
}

function paymentColor(status: string): string {
  if (status === 'OVERDUE') return '#dc2626';
  if (status === 'PENDING' || status === 'PARTIALLY_PAID') return '#d97706';
  return '#16a34a';
}

function paymentLabel(status: string): string {
  return status.replace(/_/g, ' ');
}

export function buildWeeklyReportHtml(
  projects: ProjectSummary[],
  alerts: AlertSummary[],
  generatedAt: Date
): string {
  const projectRows = projects
    .map(
      (p) => `
      <tr>
        <td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;">${p.projectName}</td>
        <td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;">${p.clientName}</td>
        <td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;">${p.stage}</td>
        <td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;text-align:center;">${p.completionPercent}%</td>
        <td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;">
          <span style="background:${riskColor(p.timelineRisk)};color:#fff;padding:2px 8px;border-radius:12px;font-size:12px;">
            ${riskLabel(p.timelineRisk)}
          </span>
        </td>
        <td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;">
          <span style="background:${paymentColor(p.paymentStatus)};color:#fff;padding:2px 8px;border-radius:12px;font-size:12px;">
            ${paymentLabel(p.paymentStatus)}
          </span>
        </td>
      </tr>`
    )
    .join('');

  const alertRows = alerts
    .map(
      (a) => `
      <tr>
        <td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;">${a.projectName}</td>
        <td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;">${a.alertType.replace(/_/g, ' ')}</td>
        <td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;">
          <span style="background:${a.severity === 'HIGH' ? '#dc2626' : a.severity === 'MEDIUM' ? '#d97706' : '#6b7280'};color:#fff;padding:2px 8px;border-radius:12px;font-size:12px;">
            ${a.severity}
          </span>
        </td>
        <td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;">${a.message || ''}</td>
      </tr>`
    )
    .join('');

  return `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><title>Weekly CRM Report</title></head>
<body style="font-family:system-ui,sans-serif;background:#f9fafb;margin:0;padding:24px;">
  <div style="max-width:900px;margin:0 auto;background:#fff;border-radius:8px;overflow:hidden;box-shadow:0 1px 3px rgba(0,0,0,0.1);">
    <div style="background:#1e3a5f;color:#fff;padding:24px 32px;">
      <h1 style="margin:0;font-size:22px;">Weekly Project Report</h1>
      <p style="margin:4px 0 0;opacity:0.8;font-size:14px;">Generated ${generatedAt.toLocaleDateString('en-GB', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
    </div>
    <div style="padding:32px;">
      <h2 style="font-size:16px;color:#111827;margin:0 0 16px;">Project Summary (${projects.length} active)</h2>
      <table style="width:100%;border-collapse:collapse;font-size:14px;">
        <thead>
          <tr style="background:#f3f4f6;">
            <th style="padding:10px 12px;text-align:left;font-weight:600;color:#374151;">Project</th>
            <th style="padding:10px 12px;text-align:left;font-weight:600;color:#374151;">Client</th>
            <th style="padding:10px 12px;text-align:left;font-weight:600;color:#374151;">Stage</th>
            <th style="padding:10px 12px;text-align:center;font-weight:600;color:#374151;">Progress</th>
            <th style="padding:10px 12px;text-align:left;font-weight:600;color:#374151;">Risk</th>
            <th style="padding:10px 12px;text-align:left;font-weight:600;color:#374151;">Payment</th>
          </tr>
        </thead>
        <tbody>${projectRows}</tbody>
      </table>

      ${
        alerts.length > 0
          ? `<h2 style="font-size:16px;color:#111827;margin:32px 0 16px;">Active Alerts (${alerts.length})</h2>
      <table style="width:100%;border-collapse:collapse;font-size:14px;">
        <thead>
          <tr style="background:#fef2f2;">
            <th style="padding:10px 12px;text-align:left;font-weight:600;color:#374151;">Project</th>
            <th style="padding:10px 12px;text-align:left;font-weight:600;color:#374151;">Alert Type</th>
            <th style="padding:10px 12px;text-align:left;font-weight:600;color:#374151;">Severity</th>
            <th style="padding:10px 12px;text-align:left;font-weight:600;color:#374151;">Details</th>
          </tr>
        </thead>
        <tbody>${alertRows}</tbody>
      </table>`
          : '<p style="color:#6b7280;font-size:14px;">No active alerts this week.</p>'
      }

      <p style="margin-top:32px;font-size:12px;color:#9ca3af;border-top:1px solid #e5e7eb;padding-top:16px;">
        This report was automatically generated by the Construction CRM system.
      </p>
    </div>
  </div>
</body>
</html>`;
}

export async function sendWeeklyReport(
  projects: ProjectSummary[],
  alerts: AlertSummary[],
  recipients: string[]
): Promise<void> {
  if (recipients.length === 0) {
    throw new Error('No report recipients configured');
  }

  const generatedAt = new Date();
  const html = buildWeeklyReportHtml(projects, alerts, generatedAt);
  const transport = createTransport();

  await transport.sendMail({
    from: config.email.from,
    to: recipients.join(', '),
    subject: `Weekly Project Report — ${generatedAt.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}`,
    html,
  });
}
