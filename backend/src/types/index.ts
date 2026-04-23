import { Request } from 'express';

export interface AuthPayload {
  userId: string;
  email: string;
  role: string;
}

export interface AuthRequest extends Request {
  user?: AuthPayload;
}

export interface ParsedProject {
  name: string;
  stage: string;
  completionPercent: number;
  blockers: string;
  paymentStatus: string;
  forecastRisk: string;
}

export interface ParsedAlert {
  projectName: string;
  alertType: string;
  severity: string;
  message?: string;
}

export interface ClaudeParseResult {
  projects: ParsedProject[];
  alerts: ParsedAlert[];
}
