import { useState, useEffect, useCallback } from 'react';
import { AlertTriangle, CheckCircle2, Activity, FolderOpen } from 'lucide-react';
import api from '../lib/api';
import { Project, Alert } from '../types';
import { RiskBadge, PaymentBadge, StageBadge, SeverityBadge } from '../components/RiskBadge';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Progress } from '../components/ui/progress';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/table';
import { Badge } from '../components/ui/badge';
import { cn } from '../lib/utils';

function StatCard({ label, value, icon: Icon, color }: {
  label: string; value: number | string;
  icon: React.ElementType; color: string;
}) {
  return (
    <Card>
      <CardContent className="p-5 flex items-center gap-4">
        <div className={cn('p-2.5 rounded-lg', color)}>
          <Icon className="w-5 h-5" />
        </div>
        <div>
          <div className="text-2xl font-bold">{value}</div>
          <div className="text-sm text-muted-foreground">{label}</div>
        </div>
      </CardContent>
    </Card>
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
    .sort((a, b) => ({ HIGH: 0, MEDIUM: 1, LOW: 2 }[a.severity] - { HIGH: 0, MEDIUM: 1, LOW: 2 }[b.severity]));

  const stats = {
    total: projects.length,
    critical: projects.filter((p) => p.timelineRisk === 'CRITICAL').length,
    onTrack: projects.filter((p) => p.timelineRisk === 'ON_TRACK').length,
    alerts: allAlerts.length,
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    );
  }

  if (error) return <div className="text-destructive p-4">{error}</div>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Project Dashboard</h1>
        <p className="text-sm text-muted-foreground mt-1">Live view · refreshes every 30 seconds</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Total Projects"  value={stats.total}    icon={FolderOpen}     color="bg-blue-50 text-blue-700" />
        <StatCard label="Critical"        value={stats.critical} icon={AlertTriangle}  color="bg-red-50 text-red-700" />
        <StatCard label="On Track"        value={stats.onTrack}  icon={CheckCircle2}   color="bg-green-50 text-green-700" />
        <StatCard label="Active Alerts"   value={stats.alerts}   icon={Activity}       color="bg-amber-50 text-amber-700" />
      </div>

      {/* Alerts panel */}
      {allAlerts.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base">Active Alerts</CardTitle>
              <Badge variant="danger">{allAlerts.length} unresolved</Badge>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <div className="divide-y">
              {allAlerts.map((alert) => (
                <div key={alert.id} className="flex items-center gap-3 px-6 py-3">
                  <SeverityBadge severity={alert.severity} />
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium">{alert.projectName}</div>
                    <div className="text-xs text-muted-foreground">
                      {alert.alertType.replace(/_/g, ' ')}
                      {alert.message ? ` — ${alert.message}` : ''}
                    </div>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => resolveAlert(alert.projectId, alert.id)}
                    disabled={resolvingId === alert.id}
                  >
                    Resolve
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Project table */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">All Projects</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Project</TableHead>
                <TableHead>Client</TableHead>
                <TableHead>Stage</TableHead>
                <TableHead className="min-w-[160px]">Progress</TableHead>
                <TableHead>Risk</TableHead>
                <TableHead>Payment</TableHead>
                <TableHead>Blockers</TableHead>
                <TableHead>Updated</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {projects.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="h-32 text-center text-muted-foreground">
                    No projects yet. Parse a transcript to get started.
                  </TableCell>
                </TableRow>
              ) : (
                projects.map((project) => {
                  const unresolvedCount = project.alerts.filter((a) => !a.resolved).length;
                  return (
                    <TableRow
                      key={project.id}
                      className={cn(
                        project.timelineRisk === 'CRITICAL' && 'bg-red-50/60',
                        project.timelineRisk === 'AT_RISK'  && 'bg-amber-50/40'
                      )}
                    >
                      <TableCell className="font-medium">
                        <div className="flex items-center gap-2">
                          {project.projectName}
                          {unresolvedCount > 0 && <Badge variant="danger">{unresolvedCount}</Badge>}
                        </div>
                      </TableCell>
                      <TableCell className="text-muted-foreground">{project.client.clientName}</TableCell>
                      <TableCell><StageBadge stage={project.stage} /></TableCell>
                      <TableCell>
                        <div className="space-y-1">
                          <Progress value={project.completionPercent} className="h-1.5" />
                          <span className="text-xs text-muted-foreground">{project.completionPercent}%</span>
                        </div>
                      </TableCell>
                      <TableCell><RiskBadge risk={project.timelineRisk} /></TableCell>
                      <TableCell><PaymentBadge status={project.client.paymentStatus} /></TableCell>
                      <TableCell className="text-muted-foreground max-w-[200px] truncate text-xs">
                        {project.blockers || '—'}
                      </TableCell>
                      <TableCell className="text-muted-foreground whitespace-nowrap text-xs">
                        {new Date(project.lastUpdated).toLocaleDateString('en-GB')}
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
