export type ExtractType = "CODE" | "LINK";

export type GmailAccountStatus = "PENDING" | "ACTIVE" | "TOKEN_EXPIRED" | "ERROR";

export type LookupStatus =
  | "WAITING"
  | "FOUND_CODE"
  | "FOUND_LINK"
  | "NOT_FOUND"
  | "EXPIRED";

export interface ServiceConfig {
  id: string;
  name: string;
  slug: string;
  icon: string;
  brandColor: string;
  senderFilter: string;
  subjectFilter: string;
  extractRegex: string;
  extractType: ExtractType;
  ttlMinutes: number;
  isActive: boolean;
  sampleEmailBody?: string;
  updatedAt: string;
}

export interface GmailAccount {
  id: string;
  email: string;
  displayName: string;
  status: GmailAccountStatus;
  lastSyncedAt: string;
  errorMessage: string | null;
  todayLookupCount: number;
  connectedAt: string;
}

export interface LookupResult {
  status: LookupStatus;
  email: string;
  serviceSlug: string;
  serviceName: string;
  extractType: ExtractType;
  value: string | null;
  subject: string | null;
  sender: string | null;
  snippet: string | null;
  receivedAt: string | null;
  expiresAt: string | null;
  ttlSecondsTotal: number;
  message: string;
}

export interface DashboardStats {
  totalConnected: number;
  maxCapacity: number;
  activeCount: number;
  tokenExpiredCount: number;
  errorCount: number;
  todayLookups: number;
}
