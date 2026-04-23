import { TimelineRisk, PaymentStatus, AlertSeverity } from '../types';

const riskClasses: Record<TimelineRisk, string> = {
  ON_TRACK: 'bg-green-100 text-green-800',
  AT_RISK: 'bg-amber-100 text-amber-800',
  CRITICAL: 'bg-red-100 text-red-800',
};

const riskLabels: Record<TimelineRisk, string> = {
  ON_TRACK: 'On Track',
  AT_RISK: 'At Risk',
  CRITICAL: 'Critical',
};

const paymentClasses: Record<PaymentStatus, string> = {
  PAID: 'bg-green-100 text-green-800',
  PARTIALLY_PAID: 'bg-amber-100 text-amber-800',
  PENDING: 'bg-blue-100 text-blue-800',
  OVERDUE: 'bg-red-100 text-red-800',
};

const paymentLabels: Record<PaymentStatus, string> = {
  PAID: 'Paid',
  PARTIALLY_PAID: 'Partial',
  PENDING: 'Pending',
  OVERDUE: 'Overdue',
};

const severityClasses: Record<AlertSeverity, string> = {
  LOW: 'bg-gray-100 text-gray-700',
  MEDIUM: 'bg-amber-100 text-amber-800',
  HIGH: 'bg-red-100 text-red-800',
};

export function RiskBadge({ risk }: { risk: TimelineRisk }) {
  return (
    <span className={`badge ${riskClasses[risk]}`}>
      {riskLabels[risk]}
    </span>
  );
}

export function PaymentBadge({ status }: { status: PaymentStatus }) {
  return (
    <span className={`badge ${paymentClasses[status]}`}>
      {paymentLabels[status]}
    </span>
  );
}

export function SeverityBadge({ severity }: { severity: AlertSeverity }) {
  return (
    <span className={`badge ${severityClasses[severity]}`}>
      {severity}
    </span>
  );
}

export function StageBadge({ stage }: { stage: string }) {
  return (
    <span className="badge bg-indigo-100 text-indigo-800">
      {stage}
    </span>
  );
}
