import { INITIAL_MOCK_ACCOUNTS } from "~/mocks/mockAccounts";
import { INITIAL_MOCK_SERVICES } from "~/mocks/mockServices";
import { type GmailAccount, type ServiceConfig } from "~/types/otp";

interface MockDatabase {
  services: ServiceConfig[];
  accounts: GmailAccount[];
  pollTracker: Map<string, number>;
  extraLookupsToday: number;
}

const globalForMock = globalThis as unknown as {
  otpHubMockDb?: MockDatabase;
};

export function getMockDb(): MockDatabase {
  if (!globalForMock.otpHubMockDb) {
    globalForMock.otpHubMockDb = {
      services: structuredClone(INITIAL_MOCK_SERVICES),
      accounts: structuredClone(INITIAL_MOCK_ACCOUNTS),
      pollTracker: new Map<string, number>(),
      extraLookupsToday: 0,
    };
  }
  return globalForMock.otpHubMockDb;
}
