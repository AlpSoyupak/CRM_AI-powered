import { Badge } from './ui/badge';
import { TimelineRisk, PaymentStatus, AlertSeverity } from '../types';

export function RiskBadge({ risk }: { risk: TimelineRisk }) {
  const map: Record<TimelineRisk, { variant: 'success' | 'warning' | 'danger'; label: string }> = {
    ON_TRACK: { variant: 'success', label: 'On Track' },
    AT_RISK:  { variant: 'warning', label: 'At Risk' },
    CRITICAL: { variant: 'danger',  label: 'Critical' },
  };
  const { variant, label } = map[risk];
  return <Badge variant={variant}>{label}</Badge>;
}

export function PaymentBadge({ status }: { status: PaymentStatus }) {
  const map: Record<PaymentStatus, { variant: 'success' | 'warning' | 'danger' | 'secondary'; label: string }> = {
    PAID:           { variant: 'success',   label: 'Paid' },
    PARTIALLY_PAID: { variant: 'warning',   label: 'Partial' },
    PENDING:        { variant: 'secondary', label: 'Pending' },
    OVERDUE:        { variant: 'danger',    label: 'Overdue' },
  };
  const { variant, label } = map[status];
  return <Badge variant={variant}>{label}</Badge>;
}

export function SeverityBadge({ severity }: { severity: AlertSeverity }) {
  const map: Record<AlertSeverity, { variant: 'danger' | 'warning' | 'muted' }> = {
    HIGH:   { variant: 'danger' },
    MEDIUM: { variant: 'warning' },
    LOW:    { variant: 'muted' },
  };
  return <Badge variant={map[severity].variant}>{severity}</Badge>;
}

export function StageBadge({ stage }: { stage: string }) {
  return <Badge variant="info">{stage}</Badge>;
}
