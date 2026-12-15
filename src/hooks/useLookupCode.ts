"use client";

import { api } from "~/trpc/react";

export interface UseLookupCodeOptions {
  email: string;
  serviceSlug: string;
  withinMinutes?: number;
  enabled: boolean;
}

export function useLookupCode({
  email,
  serviceSlug,
  withinMinutes = 10,
  enabled,
}: UseLookupCodeOptions) {
  const query = api.otp.lookupCode.useQuery(
    {
      email,
      serviceSlug,
      withinMinutes,
    },
    {
      enabled: enabled && Boolean(email) && Boolean(serviceSlug),
      staleTime: 0,
      gcTime: 0,
      retry: false,
      refetchInterval: false,
      refetchOnWindowFocus: false,
      refetchOnReconnect: false,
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
