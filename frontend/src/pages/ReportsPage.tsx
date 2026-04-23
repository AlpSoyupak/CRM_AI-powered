import { useState } from 'react';
import { Eye, Mail, RefreshCw, CheckCircle2 } from 'lucide-react';
import api from '../lib/api';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Alert, AlertDescription } from '../components/ui/alert';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/table';
import { Separator } from '../components/ui/separator';

interface ReportData {
  projects: Array<{
    projectName: string; clientName: string; stage: string;
    completionPercent: number; timelineRisk: string; paymentStatus: string;
  }>;
  alerts: Array<{
    projectName: string; alertType: string; severity: string; message?: string | null;
  }>;
  generatedAt: string;
}

function riskBadgeVariant(r: string): 'danger' | 'warning' | 'success' {
  return r === 'CRITICAL' ? 'danger' : r === 'AT_RISK' ? 'warning' : 'success';
}
function riskLabel(r: string) { return r === 'ON_TRACK' ? 'On Track' : r === 'AT_RISK' ? 'At Risk' : r.replace(/_/g, ' '); }

function payBadgeVariant(s: string): 'success' | 'warning' | 'danger' | 'secondary' {
  return s === 'PAID' ? 'success' : s === 'OVERDUE' ? 'danger' : s === 'PARTIALLY_PAID' ? 'warning' : 'secondary';
}
function payLabel(s: string) { return s.replace(/_/g, ' '); }

export default function ReportsPage() {
  const [reportData, setReportData] = useState<ReportData | null>(null);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [sending, setSending] = useState(false);
  const [sendResult, setSendResult] = useState('');
  const [error, setError] = useState('');

  const loadReport = async () => {
    setLoadingPreview(true);
    setError('');
    setSendResult('');
    try {
      const res = await api.get<ReportData>('/reports/data');
      setReportData(res.data);
    } catch {
      setError('Failed to load report data');
    } finally {
      setLoadingPreview(false);
    }
  };

  const sendReport = async () => {
    setSending(true);
    setError('');
    setSendResult('');
    try {
      const res = await api.post<{ sentTo: string[] }>('/reports/send');
      setSendResult(`Report sent to: ${res.data.sentTo.join(', ')}`);
    } catch (err: unknown) {
      setError((err as { response?: { data?: { error?: string } } })?.response?.data?.error ?? 'Failed to send');
    } finally {
      setSending(false);
    }
  };

  const openHtmlPreview = () => {
    const token = localStorage.getItem('crm_token');
    fetch('/api/reports/preview', { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => r.text())
      .then((html) => { const win = window.open('', '_blank'); win?.document.write(html); win?.document.close(); });
  };

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Weekly Report</h1>
        <p className="text-sm text-muted-foreground mt-1">Generate and email a formatted project summary to your team.</p>
      </div>

      {/* Actions */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Actions</CardTitle>
          <CardDescription>Preview the report or send it directly to your configured recipients.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          <Button variant="outline" onClick={loadReport} disabled={loadingPreview}>
            <RefreshCw className={`w-4 h-4 ${loadingPreview ? 'animate-spin' : ''}`} />
            {loadingPreview ? 'Loading…' : 'Load report data'}
          </Button>
          <Button variant="outline" onClick={openHtmlPreview}>
            <Eye className="w-4 h-4" />
            Open HTML preview
          </Button>
          <Button onClick={sendReport} disabled={sending}>
            <Mail className="w-4 h-4" />
            {sending ? 'Sending…' : 'Send via email'}
          </Button>
        </CardContent>
      </Card>

      {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}

      {sendResult && (
        <Alert className="border-green-200 bg-green-50 text-green-800">
          <CheckCircle2 className="h-4 w-4 text-green-700" />
          <AlertDescription>{sendResult}</AlertDescription>
        </Alert>
      )}

      {reportData && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Report Preview</h2>
            <span className="text-xs text-muted-foreground">
              Generated {new Date(reportData.generatedAt).toLocaleString('en-GB')}
            </span>
          </div>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Project Summary ({reportData.projects.length})</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Project</TableHead>
                    <TableHead>Client</TableHead>
                    <TableHead>Stage</TableHead>
                    <TableHead className="text-center">Progress</TableHead>
                    <TableHead>Risk</TableHead>
                    <TableHead>Payment</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {reportData.projects.map((p, i) => (
                    <TableRow key={i}>
                      <TableCell className="font-medium">{p.projectName}</TableCell>
                      <TableCell className="text-muted-foreground">{p.clientName}</TableCell>
                      <TableCell><Badge variant="info">{p.stage}</Badge></TableCell>
                      <TableCell className="text-center text-muted-foreground">{p.completionPercent}%</TableCell>
                      <TableCell><Badge variant={riskBadgeVariant(p.timelineRisk)}>{riskLabel(p.timelineRisk)}</Badge></TableCell>
                      <TableCell><Badge variant={payBadgeVariant(p.paymentStatus)}>{payLabel(p.paymentStatus)}</Badge></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          {reportData.alerts.length > 0 ? (
            <Card>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base">Active Alerts</CardTitle>
                  <Badge variant="danger">{reportData.alerts.length}</Badge>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                <div className="divide-y">
                  {reportData.alerts.map((a, i) => (
                    <div key={i} className="flex items-start gap-3 px-6 py-3">
                      <Badge variant={a.severity === 'HIGH' ? 'danger' : a.severity === 'MEDIUM' ? 'warning' : 'muted'}>
                        {a.severity}
                      </Badge>
                      <div>
                        <div className="text-sm font-medium">{a.projectName}</div>
                        <div className="text-xs text-muted-foreground">
                          {a.alertType.replace(/_/g, ' ')}{a.message ? ` — ${a.message}` : ''}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          ) : (
            <>
              <Separator />
              <p className="text-sm text-muted-foreground text-center py-4">No active alerts this week.</p>
            </>
          )}
        </div>
      )}
    </div>
  );
}
