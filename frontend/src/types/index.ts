export type Role = 'ADMIN' | 'TEAM_MEMBER';
export type Stage = 'CDC' | 'DA' | 'CONSTRUCTION' | 'SNAGGING' | 'HANDOVER';
export type TimelineRisk = 'ON_TRACK' | 'AT_RISK' | 'CRITICAL';
export type PaymentStatus = 'PAID' | 'PARTIALLY_PAID' | 'PENDING' | 'OVERDUE';
export type AlertType = 'SLOW_PROJECT' | 'UNPAID_INVOICE' | 'MISSING_APPROVAL' | 'MATERIAL_DELAY';
export type AlertSeverity = 'LOW' | 'MEDIUM' | 'HIGH';

export interface User {
  id: string;
  email: string;
  name: string;
  role: Role;
}

export interface Alert {
  id: string;
  projectId: string;
  alertType: AlertType;
  severity: AlertSeverity;
  message: string | null;
  resolved: boolean;
  createdAt: string;
}

export interface Client {
  id: string;
  clientName: string;
  paymentStatus: PaymentStatus;
  amountPaid: string;
  totalContractValue: string;
  projects?: ProjectStub[];
  createdAt: string;
  updatedAt: string;
}

export interface ProjectStub {
  id: string;
  projectName: string;
  stage: Stage;
  timelineRisk: TimelineRisk;
}

export interface Project {
  id: string;
  projectName: string;
  clientId: string;
  client: Pick<Client, 'id' | 'clientName' | 'paymentStatus' | 'amountPaid' | 'totalContractValue'>;
  stage: Stage;
  completionPercent: number;
  blockers: string | null;
  timelineRisk: TimelineRisk;
  alerts: Alert[];
  createdAt: string;
  lastUpdated: string;
}

export interface ParsedProjectResult {
  name: string;
  stage: string;
  completionPercent: number;
  blockers: string;
  paymentStatus: string;
  forecastRisk: string;
}

export interface ParsedAlertResult {
  projectName: string;
  alertType: string;
  severity: string;
  message?: string;
}

export interface ParseResult {
  parsed: {
    projects: ParsedProjectResult[];
    alerts: ParsedAlertResult[];
  };
  applied: Array<{ project: string; action: string }>;
}
