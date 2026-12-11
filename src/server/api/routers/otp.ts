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
import {
  callBackend,
  getBackendBaseUrl,
  isBackendEnabled,
} from "~/server/beClient";
import { getMockDb } from "~/server/mockStore";
import {
  type DashboardStats,
  type GmailAccount,
  type LookupResult,
  type ServiceConfig,
} from "~/types/otp";

export const otpRouter = createTRPCRouter({
  // Public: Active services for customer lookup dropdown
  publicServices: publicProcedure.query(async () => {
    if (isBackendEnabled()) {
      return callBackend<ServiceConfig[]>("/api/public/services");
    }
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
    .query(async ({ input }) => {
      if (isBackendEnabled()) {
        const params = new URLSearchParams({
          email: input.email,
          serviceSlug: input.serviceSlug,
        });
        return callBackend<LookupResult>(`/api/public/lookup?${params}`);
      }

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
  dashboardStats: protectedProcedure.query(async () => {
    if (isBackendEnabled()) {
      return callBackend<{
        stats: DashboardStats;
        alertAccounts: GmailAccount[];
      }>("/api/admin/dashboard");
    }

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
  listAccounts: protectedProcedure.query(async () => {
    if (isBackendEnabled()) {
      return callBackend<GmailAccount[]>("/api/admin/accounts");
    }
    const db = getMockDb();
    return db.accounts;
  }),

  // Admin: Connect Gmail account
  connectAccount: protectedProcedure
    .input(connectGmailSchema)
    .mutation(async ({ input }) => {
      if (isBackendEnabled()) {
        return callBackend<GmailAccount>("/api/admin/accounts", {
          method: "POST",
          body: JSON.stringify(input),
        });
      }

      const db = getMockDb();
      const existing = db.accounts.find(
        (a) => a.email.toLowerCase() === input.email.toLowerCase()
      );
      if (existing) {
        if (existing.status === "ACTIVE") {
          throw new TRPCError({
            code: "CONFLICT",
            message: `Hộp thư ${input.email} đã được kết nối trong hệ thống.`,
          });
        }
        if (input.displayName?.trim()) {
          existing.displayName = input.displayName.trim();
        }
        return existing;
      }

      const now = new Date().toISOString();
      const newAccount = {
        id: `acc-${Date.now()}`,
        email: input.email.toLowerCase(),
        displayName:
          input.displayName?.trim() ||
          input.email.split("@")[0] ||
          "Gmail",
        status: "PENDING" as const,
        lastSyncedAt: now,
        errorMessage: "Chưa xác thực Google OAuth2",
        todayLookupCount: 0,
        connectedAt: now,
      };

      db.accounts.unshift(newAccount);
      return newAccount;
    }),

  // Admin: Re-authenticate OAuth2 token for an expired/error account
  reconnectAccount: protectedProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ input }) => {
      if (isBackendEnabled()) {
        return callBackend<GmailAccount>(
          `/api/admin/accounts/${input.id}/reconnect`,
          { method: "POST" }
        );
      }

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
    .mutation(async ({ input }) => {
      if (isBackendEnabled()) {
        return callBackend<{ deletedId: string }>(
          `/api/admin/accounts/${input.id}`,
          { method: "DELETE" }
        );
      }

      const db = getMockDb();
      db.accounts = db.accounts.filter((a) => a.id !== input.id);
      return { deletedId: input.id };
    }),

  // Admin: List all services (including inactive)
  listServices: protectedProcedure.query(async () => {
    if (isBackendEnabled()) {
      return callBackend<ServiceConfig[]>("/api/admin/services");
    }
    const db = getMockDb();
    return db.services;
  }),

  // Admin: Add or update service & regex configuration
  upsertService: protectedProcedure
    .input(serviceFormSchema)
    .mutation(async ({ input }) => {
      if (isBackendEnabled()) {
        return callBackend<ServiceConfig>("/api/admin/services", {
          method: "POST",
          body: JSON.stringify(input),
        });
      }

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
    .mutation(async ({ input }) => {
      if (isBackendEnabled()) {
        return callBackend<ServiceConfig>(
          `/api/admin/services/${input.id}/toggle`,
          {
            method: "PATCH",
            body: JSON.stringify({ isActive: input.isActive }),
          }
        );
      }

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
    .mutation(async ({ input }) => {
      if (isBackendEnabled()) {
        return callBackend<{ deletedId: string }>(
          `/api/admin/services/${input.id}`,
          { method: "DELETE" }
        );
      }

      const db = getMockDb();
      db.services = db.services.filter((s) => s.id !== input.id);
      return { deletedId: input.id };
    }),

  // Admin: Test Backend & PostgreSQL health endpoint
  checkBackendHealth: protectedProcedure
    .input(
      z
        .object({
          backendUrl: z.string().url("URL Backend không hợp lệ").optional(),
        })
        .optional()
    )
    .mutation(async ({ input }) => {
      const testedUrl = getBackendBaseUrl(input?.backendUrl);
      const startedAt = Date.now();
      const feMode = isBackendEnabled() ? ("BACKEND" as const) : ("MOCK" as const);
      const configuredBackendUrl =
        process.env.BACKEND_API_URL?.trim() ?? null;

      try {
        const res = await fetch(`${testedUrl}/health`, {
          cache: "no-store",
          signal: AbortSignal.timeout(5000),
        });
        const latencyMs = Date.now() - startedAt;
        const data = (await res.json()) as {
          status?: string;
          database?: string;
          timestamp?: string;
          message?: string;
        };

        return {
          ok: res.ok && data.status === "ok",
          feMode,
          configuredBackendUrl,
          testedUrl,
          database: data.database ?? (res.ok ? "connected" : "disconnected"),
          latencyMs,
          timestamp: data.timestamp ?? null,
          error: res.ok ? null : (data.message ?? `HTTP ${res.status}`),
        };
      } catch (err) {
        return {
          ok: false,
          feMode,
          configuredBackendUrl,
          testedUrl,
          database: "disconnected",
          latencyMs: Date.now() - startedAt,
          timestamp: null,
          error:
            err instanceof Error
              ? err.message
              : "Không kết nối được tới Backend",
        };
      }
    }),

  // Admin: Generate Google OAuth2 Consent URL from Backend
  getGmailOAuthUrl: protectedProcedure
    .input(
      z
        .object({
          email: z.string().trim().email("Email không hợp lệ").optional(),
          displayName: z.string().trim().max(50).optional(),
          backendUrl: z.string().url("URL Backend không hợp lệ").optional(),
        })
        .optional()
    )
    .mutation(async ({ input }) => {
      const targetUrl = getBackendBaseUrl(input?.backendUrl);
      const params = new URLSearchParams({ mode: "json" });
      if (input?.email) {
        params.set("email", input.email);
      }
      if (input?.displayName) {
        params.set("displayName", input.displayName);
      }

      const directParams = new URLSearchParams();
      if (input?.email) {
        directParams.set("email", input.email);
      }
      if (input?.displayName) {
        directParams.set("displayName", input.displayName);
      }
      const directConnectUrl = directParams.toString()
        ? `${targetUrl}/api/gmail/connect?${directParams.toString()}`
        : `${targetUrl}/api/gmail/connect`;

      try {
        const res = await fetch(
          `${targetUrl}/api/gmail/connect?${params.toString()}`,
          {
            cache: "no-store",
            signal: AbortSignal.timeout(5000),
          }
        );

        const body = (await res.json()) as {
          url?: string;
          message?: string;
          error?: string;
        };

        if (!res.ok || !body.url) {
          throw new TRPCError({
            code: "BAD_REQUEST",
            message:
              body.message ??
              body.error ??
              `Backend trả về lỗi HTTP ${res.status}`,
          });
        }

        return {
          authUrl: body.url,
          directConnectUrl,
        };
      } catch (err) {
        if (err instanceof TRPCError) throw err;
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message:
            err instanceof Error
              ? `Không gọi được ${targetUrl}/api/gmail/connect: ${err.message}`
              : "Không gọi được Backend API",
        });
      }
    }),

  // Admin: Test /api/public/lookup directly against Backend
  testBackendLookup: protectedProcedure
    .input(
      z.object({
        email: z.string().trim().email("Email kiểm thử không hợp lệ"),
        serviceSlug: z.string().trim().min(1, "Vui lòng chọn dịch vụ"),
        backendUrl: z.string().url("URL Backend không hợp lệ").optional(),
      })
    )
    .mutation(async ({ input }) => {
      const targetUrl = getBackendBaseUrl(input.backendUrl);
      const params = new URLSearchParams({
        email: input.email,
        serviceSlug: input.serviceSlug,
      });

      const startedAt = Date.now();
      try {
        const res = await fetch(
          `${targetUrl}/api/public/lookup?${params.toString()}`,
          {
            cache: "no-store",
            signal: AbortSignal.timeout(5000),
          }
        );
        const latencyMs = Date.now() - startedAt;
        const payload = (await res.json()) as unknown;

        return {
          statusCode: res.status,
          latencyMs,
          payload,
        };
      } catch (err) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message:
            err instanceof Error
              ? `Không gọi được ${targetUrl}/api/public/lookup: ${err.message}`
              : "Lỗi kết nối Backend",
        });
      }
    }),
});
