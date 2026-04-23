import { useState, useEffect, useCallback } from 'react';
import api from '../lib/api';
import { Project, Alert } from '../types';
import { RiskBadge, PaymentBadge, StageBadge, SeverityBadge } from '../components/RiskBadge';

function StatCard({ label, value, sub, color }: { label: string; value: number | string; sub?: string; color: string }) {
  return (
    <div className="card p-5">
      <div className={`text-3xl font-bold ${color}`}>{value}</div>
      <div className="text-sm font-medium text-gray-700 mt-1">{label}</div>
      {sub && <div className="text-xs text-gray-400 mt-0.5">{sub}</div>}
    </div>
  );
}

function ProgressBar({ value }: { value: number }) {
  const color = value >= 80 ? 'bg-green-500' : value >= 50 ? 'bg-amber-500' : 'bg-blue-500';
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 h-1.5 bg-gray-200 rounded-full overflow-hidden">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${value}%` }} />
      </div>
      <span className="text-xs text-gray-500 w-7 text-right">{value}%</span>
    </div>
  );
}

export default function DashboardPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [resolvingId, setResolvingId] = useState<string | null>(null);

  const loadProjects = useCallback(async () => {
    try {
      const res = await api.get<Project[]>('/projects');
      setProjects(res.data);
    } catch {
      setError('Failed to load projects');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProjects();
    const interval = setInterval(loadProjects, 30_000);
    return () => clearInterval(interval);
  }, [loadProjects]);

  const resolveAlert = async (projectId: string, alertId: string) => {
    setResolvingId(alertId);
    try {
      await api.patch(`/projects/${projectId}/alerts/${alertId}/resolve`);
      setProjects((prev) =>
        prev.map((p) =>
          p.id === projectId
            ? { ...p, alerts: p.alerts.map((a) => (a.id === alertId ? { ...a, resolved: true } : a)) }
            : p
        )
      );
    } finally {
      setResolvingId(null);
    }
  };

  const allAlerts: (Alert & { projectName: string; projectId: string })[] = projects
    .flatMap((p) => p.alerts.filter((a) => !a.resolved).map((a) => ({ ...a, projectName: p.projectName, projectId: p.id })))
    .sort((a, b) => {
      const sev = { HIGH: 0, MEDIUM: 1, LOW: 2 };
      return sev[a.severity] - sev[b.severity];
    });

  const stats = {
    total: projects.length,
    critical: projects.filter((p) => p.timelineRisk === 'CRITICAL').length,
    atRisk: projects.filter((p) => p.timelineRisk === 'AT_RISK').length,
    activeAlerts: allAlerts.length,
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-700" />
      </div>
    );
  }

  if (error) {
    return <div className="text-red-600 p-4">{error}</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Project Dashboard</h1>
        <p className="text-sm text-gray-500 mt-1">Live view of all active projects</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Total Projects" value={stats.total} color="text-gray-900" />
        <StatCard label="Critical" value={stats.critical} sub="needs immediate action" color="text-red-600" />
        <StatCard label="At Risk" value={stats.atRisk} sub="needs attention" color="text-amber-600" />
        <StatCard label="Active Alerts" value={stats.activeAlerts} color="text-blue-700" />
      </div>

      {/* Alerts */}
      {allAlerts.length > 0 && (
        <div className="card overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
            <h2 className="font-semibold text-gray-900">Active Alerts</h2>
            <span className="badge bg-red-100 text-red-700">{allAlerts.length} unresolved</span>
          </div>
          <div className="divide-y divide-gray-100">
            {allAlerts.map((alert) => (
              <div key={alert.id} className="flex items-start gap-4 px-5 py-3">
                <SeverityBadge severity={alert.severity} />
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium text-gray-900">{alert.projectName}</div>
                  <div className="text-xs text-gray-500">{alert.alertType.replace(/_/g, ' ')} {alert.message ? `— ${alert.message}` : ''}</div>
                </div>
                <button
                  onClick={() => resolveAlert(alert.projectId, alert.id)}
                  disabled={resolvingId === alert.id}
                  className="btn-secondary text-xs px-3 py-1"
                >
                  Resolve
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Project Table */}
      <div className="card overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100">
          <h2 className="font-semibold text-gray-900">All Projects</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 text-left">
                <th className="px-5 py-3 font-medium text-gray-600">Project</th>
                <th className="px-5 py-3 font-medium text-gray-600">Client</th>
                <th className="px-5 py-3 font-medium text-gray-600">Stage</th>
                <th className="px-5 py-3 font-medium text-gray-600 min-w-[160px]">Progress</th>
                <th className="px-5 py-3 font-medium text-gray-600">Risk</th>
                <th className="px-5 py-3 font-medium text-gray-600">Payment</th>
                <th className="px-5 py-3 font-medium text-gray-600">Blockers</th>
                <th className="px-5 py-3 font-medium text-gray-600">Updated</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {projects.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-5 py-12 text-center text-gray-400">
                    No projects yet. Parse a transcript to get started.
                  </td>
                </tr>
              ) : (
                projects.map((project) => (
                  <tr
                    key={project.id}
                    className={`hover:bg-gray-50 transition-colors ${
                      project.timelineRisk === 'CRITICAL'
                        ? 'bg-red-50/40'
                        : project.timelineRisk === 'AT_RISK'
                        ? 'bg-amber-50/40'
                        : ''
                    }`}
                  >
                    <td className="px-5 py-3 font-medium text-gray-900">
                      {project.projectName}
                      {project.alerts.filter((a) => !a.resolved).length > 0 && (
                        <span className="ml-2 badge bg-red-100 text-red-700">
                          {project.alerts.filter((a) => !a.resolved).length}
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3 text-gray-700">{project.client.clientName}</td>
                    <td className="px-5 py-3"><StageBadge stage={project.stage} /></td>
                    <td className="px-5 py-3"><ProgressBar value={project.completionPercent} /></td>
                    <td className="px-5 py-3"><RiskBadge risk={project.timelineRisk} /></td>
                    <td className="px-5 py-3"><PaymentBadge status={project.client.paymentStatus} /></td>
                    <td className="px-5 py-3 text-gray-500 max-w-[200px] truncate">
                      {project.blockers || <span className="text-gray-300">—</span>}
                    </td>
                    <td className="px-5 py-3 text-gray-400 whitespace-nowrap">
                      {new Date(project.lastUpdated).toLocaleDateString('en-GB')}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
