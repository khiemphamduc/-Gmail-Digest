import { TRPCError } from "@trpc/server";
import { z } from "zod";
import {
  connectGmailSchema,
  lookupFormSchema,
  serviceFormSchema,
} from "~/lib/validators";
import { resolveMockLookup } from "~/mocks/mockCodes";
import {
  createTRPCRouter,
  protectedProcedure,
  publicProcedure,
} from "~/server/api/trpc";
import { getMockDb } from "~/server/mockStore";
import { type DashboardStats, type ServiceConfig } from "~/types/otp";

export const otpRouter = createTRPCRouter({
  // Public: Active services for customer lookup dropdown
  publicServices: publicProcedure.query(() => {
    const db = getMockDb();
    return db.services.filter((s) => s.isActive);
  }),

  // Public: Customer OTP / Magic link lookup with auto-refresh support
  lookupCode: publicProcedure
    .input(
      lookupFormSchema.extend({
        resetPoll: z.boolean().optional(),
      })
    )
    .query(({ input }) => {
      const db = getMockDb();
      const service = db.services.find(
        (s) => s.slug === input.serviceSlug && s.isActive
      );

      if (!service) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Dịch vụ này không tồn tại hoặc đang tạm ngưng.",
        });
      }

      const pollKey = `${input.email}:${input.serviceSlug}`;
      const prevAttempt = input.resetPoll
        ? 0
        : (db.pollTracker.get(pollKey) ?? 0);
      const nextAttempt = prevAttempt + 1;
      db.pollTracker.set(pollKey, nextAttempt);

      if (nextAttempt === 1) {
        db.extraLookupsToday += 1;
      }

      return resolveMockLookup({
        email: input.email,
        service,
        accounts: db.accounts,
        pollAttempt: nextAttempt,
      });
    }),

  // Admin: KPI overview + accounts needing immediate attention
  dashboardStats: protectedProcedure.query(() => {
    const db = getMockDb();
    const activeCount = db.accounts.filter((a) => a.status === "ACTIVE").length;
    const tokenExpiredCount = db.accounts.filter(
      (a) => a.status === "TOKEN_EXPIRED"
    ).length;
    const errorCount = db.accounts.filter((a) => a.status === "ERROR").length;
    const baseLookups = db.accounts.reduce(
      (sum, a) => sum + a.todayLookupCount,
      0
    );

    const stats: DashboardStats = {
      totalConnected: db.accounts.length,
      maxCapacity: 100,
      activeCount,
      tokenExpiredCount,
      errorCount,
      todayLookups: baseLookups + db.extraLookupsToday,
    };

    const alertAccounts = db.accounts.filter((a) => a.status !== "ACTIVE");

    return {
      stats,
      alertAccounts,
    };
  }),

  // Admin: All 100 Gmail accounts
  listAccounts: protectedProcedure.query(() => {
    const db = getMockDb();
    return db.accounts;
  }),

  // Admin: Simulated OAuth2 Gmail connection
  connectAccount: protectedProcedure
    .input(connectGmailSchema)
    .mutation(({ input }) => {
      const db = getMockDb();
      const exists = db.accounts.some(
        (a) => a.email.toLowerCase() === input.email.toLowerCase()
      );
      if (exists) {
        throw new TRPCError({
          code: "CONFLICT",
          message: `Hộp thư ${input.email} đã tồn tại trong danh sách kết nối.`,
        });
      }

      const now = new Date().toISOString();
      const newAccount = {
        id: `acc-${Date.now()}`,
        email: input.email.toLowerCase(),
        displayName: input.displayName,
        status: "ACTIVE" as const,
        lastSyncedAt: now,
        errorMessage: null,
        todayLookupCount: 0,
        connectedAt: now,
      };

      db.accounts.unshift(newAccount);
      return newAccount;
    }),

  // Admin: Re-authenticate OAuth2 token for an expired/error account
  reconnectAccount: protectedProcedure
    .input(z.object({ id: z.string() }))
    .mutation(({ input }) => {
      const db = getMockDb();
      const account = db.accounts.find((a) => a.id === input.id);
      if (!account) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Không tìm thấy tài khoản Gmail.",
        });
      }

      account.status = "ACTIVE";
      account.errorMessage = null;
      account.lastSyncedAt = new Date().toISOString();
      return account;
    }),

  // Admin: Remove a Gmail account from pool
  deleteAccount: protectedProcedure
    .input(z.object({ id: z.string() }))
    .mutation(({ input }) => {
      const db = getMockDb();
      db.accounts = db.accounts.filter((a) => a.id !== input.id);
      return { deletedId: input.id };
    }),

  // Admin: List all services (including inactive)
  listServices: protectedProcedure.query(() => {
    const db = getMockDb();
    return db.services;
  }),

  // Admin: Add or update service & regex configuration
  upsertService: protectedProcedure
    .input(serviceFormSchema)
    .mutation(({ input }) => {
      const db = getMockDb();
      const duplicateSlug = db.services.find(
        (s) => s.slug === input.slug && s.id !== input.id
      );
      if (duplicateSlug) {
        throw new TRPCError({
          code: "CONFLICT",
          message: `Slug "${input.slug}" đã được dùng bởi dịch vụ ${duplicateSlug.name}.`,
        });
      }

      const now = new Date().toISOString();

      if (input.id) {
        const idx = db.services.findIndex((s) => s.id === input.id);
        if (idx === -1) {
          throw new TRPCError({
            code: "NOT_FOUND",
            message: "Không tìm thấy dịch vụ để cập nhật.",
          });
        }
        const updated: ServiceConfig = {
          ...db.services[idx]!,
          ...input,
          id: input.id,
          updatedAt: now,
        };
        db.services[idx] = updated;
        return updated;
      }

      const created: ServiceConfig = {
        id: `srv-${Date.now()}`,
        name: input.name,
        slug: input.slug,
        icon: input.icon,
        brandColor: input.brandColor,
        senderFilter: input.senderFilter,
        subjectFilter: input.subjectFilter,
        extractRegex: input.extractRegex,
        extractType: input.extractType,
        ttlMinutes: input.ttlMinutes,
        isActive: input.isActive,
        sampleEmailBody: input.sampleEmailBody,
        updatedAt: now,
      };
      db.services.unshift(created);
      return created;
    }),

  // Admin: Toggle active state of a service
  toggleService: protectedProcedure
    .input(z.object({ id: z.string(), isActive: z.boolean() }))
    .mutation(({ input }) => {
      const db = getMockDb();
      const srv = db.services.find((s) => s.id === input.id);
      if (!srv) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Không tìm thấy dịch vụ.",
        });
      }
      srv.isActive = input.isActive;
      srv.updatedAt = new Date().toISOString();
      return srv;
    }),

  // Admin: Delete service
  deleteService: protectedProcedure
    .input(z.object({ id: z.string() }))
    .mutation(({ input }) => {
      const db = getMockDb();
      db.services = db.services.filter((s) => s.id !== input.id);
      return { deletedId: input.id };
    }),
});
