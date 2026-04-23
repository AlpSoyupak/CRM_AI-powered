import { useState } from 'react';
import api from '../lib/api';

interface ReportData {
  projects: Array<{
    projectName: string;
    clientName: string;
    stage: string;
    completionPercent: number;
    timelineRisk: string;
    paymentStatus: string;
  }>;
  alerts: Array<{
    projectName: string;
    alertType: string;
    severity: string;
    message?: string | null;
  }>;
  generatedAt: string;
}

function riskLabel(r: string) {
  return r === 'ON_TRACK' ? 'On Track' : r === 'AT_RISK' ? 'At Risk' : r.replace(/_/g, ' ');
}

function payLabel(s: string) {
  return s.replace(/_/g, ' ');
}

function riskColor(r: string) {
  return r === 'CRITICAL' ? 'text-red-700 bg-red-100' : r === 'AT_RISK' ? 'text-amber-700 bg-amber-100' : 'text-green-700 bg-green-100';
}

function payColor(s: string) {
  return s === 'OVERDUE' ? 'text-red-700 bg-red-100' : s === 'PENDING' || s === 'PARTIALLY_PAID' ? 'text-amber-700 bg-amber-100' : 'text-green-700 bg-green-100';
}

export default function ReportsPage() {
  const [reportData, setReportData] = useState<ReportData | null>(null);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [sending, setSending] = useState(false);
  const [sendResult, setSendResult] = useState<string>('');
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
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error ?? 'Failed to send';
      setError(msg);
    } finally {
      setSending(false);
    }
  };

  const openHtmlPreview = () => {
    const url = '/api/reports/preview';
    const token = localStorage.getItem('crm_token');
    fetch(url, { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => r.text())
      .then((html) => {
        const win = window.open('', '_blank');
        win?.document.write(html);
        win?.document.close();
      });
  };

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Weekly Report</h1>
        <p className="text-sm text-gray-500 mt-1">
          Generate and email a formatted weekly project summary to your team.
        </p>
      </div>

      {/* Action buttons */}
      <div className="card p-6 flex flex-wrap gap-3 items-center">
        <button onClick={loadReport} disabled={loadingPreview} className="btn-secondary">
          {loadingPreview ? 'Loading…' : 'Preview Report Data'}
        </button>
        <button onClick={openHtmlPreview} className="btn-secondary">
          Open HTML Preview
        </button>
        <button onClick={sendReport} disabled={sending} className="btn-primary">
          {sending ? 'Sending…' : 'Send Weekly Report via Email'}
        </button>
      </div>

      {error && (
        <div className="p-4 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">{error}</div>
      )}
      {sendResult && (
        <div className="p-4 rounded-lg bg-green-50 border border-green-200 text-green-700 text-sm">{sendResult}</div>
      )}

      {reportData && (
        <div className="space-y-6">
          {/* Project table */}
          <div className="card overflow-hidden">
            <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
              <h2 className="font-semibold text-gray-900">Project Summary</h2>
              <span className="text-xs text-gray-400">
                Generated {new Date(reportData.generatedAt).toLocaleString('en-GB')}
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-gray-50 text-left">
                    <th className="px-5 py-3 font-medium text-gray-600">Project</th>
                    <th className="px-5 py-3 font-medium text-gray-600">Client</th>
                    <th className="px-5 py-3 font-medium text-gray-600">Stage</th>
                    <th className="px-5 py-3 font-medium text-gray-600 text-center">Progress</th>
                    <th className="px-5 py-3 font-medium text-gray-600">Risk</th>
                    <th className="px-5 py-3 font-medium text-gray-600">Payment</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {reportData.projects.map((p, i) => (
                    <tr key={i} className="hover:bg-gray-50">
                      <td className="px-5 py-3 font-medium text-gray-900">{p.projectName}</td>
                      <td className="px-5 py-3 text-gray-700">{p.clientName}</td>
                      <td className="px-5 py-3">
                        <span className="badge bg-indigo-100 text-indigo-800">{p.stage}</span>
                      </td>
                      <td className="px-5 py-3 text-center text-gray-700">{p.completionPercent}%</td>
                      <td className="px-5 py-3">
                        <span className={`badge ${riskColor(p.timelineRisk)}`}>{riskLabel(p.timelineRisk)}</span>
                      </td>
                      <td className="px-5 py-3">
                        <span className={`badge ${payColor(p.paymentStatus)}`}>{payLabel(p.paymentStatus)}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Alerts */}
          {reportData.alerts.length > 0 ? (
            <div className="card overflow-hidden">
              <div className="px-5 py-4 border-b border-gray-100">
                <h2 className="font-semibold text-gray-900">Active Alerts ({reportData.alerts.length})</h2>
              </div>
              <div className="divide-y divide-gray-100">
                {reportData.alerts.map((a, i) => (
                  <div key={i} className="flex items-start gap-3 px-5 py-3">
                    <span
                      className={`badge mt-0.5 ${
                        a.severity === 'HIGH' ? 'bg-red-100 text-red-800' : a.severity === 'MEDIUM' ? 'bg-amber-100 text-amber-800' : 'bg-gray-100 text-gray-700'
                      }`}
                    >
                      {a.severity}
                    </span>
                    <div>
                      <div className="text-sm font-medium text-gray-900">{a.projectName}</div>
                      <div className="text-xs text-gray-500">{a.alertType.replace(/_/g, ' ')}{a.message ? ` — ${a.message}` : ''}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="card p-5 text-sm text-gray-400">No active alerts this week.</div>
          )}
        </div>
      )}
    </div>
  );
}
