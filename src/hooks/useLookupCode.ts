"use client";

import { api } from "~/trpc/react";

export interface UseLookupCodeOptions {
  email: string;
  serviceSlug: string;
  enabled: boolean;
  autoRefresh: boolean;
}

export function useLookupCode({
  email,
  serviceSlug,
  enabled,
  autoRefresh,
}: UseLookupCodeOptions) {
  const query = api.otp.lookupCode.useQuery(
    {
      email,
      serviceSlug,
    },
    {
      enabled: enabled && Boolean(email) && Boolean(serviceSlug),
      staleTime: 0,
      gcTime: 0,
      refetchInterval: (q) => {
        if (!autoRefresh) return false;
        const currentStatus = q.state.data?.status;
        // Stop auto-polling once OTP code or verification link has arrived
        if (currentStatus === "FOUND_CODE" || currentStatus === "FOUND_LINK") {
          return false;
        }
        return 5000;
      },
    }
  );

  return {
    result: query.data ?? null,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    error: query.error?.message ?? null,
    refetchNow: () => query.refetch(),
  };
}
