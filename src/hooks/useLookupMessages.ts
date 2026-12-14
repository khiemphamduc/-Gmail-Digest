"use client";

import { api } from "~/trpc/react";
import { type UseLookupCodeOptions } from "~/hooks/useLookupCode";

export function useLookupMessages({ email, serviceSlug, withinMinutes = 10, enabled, autoRefresh }: UseLookupCodeOptions) {
  return api.otp.lookupMessages.useQuery(
    { email, serviceSlug, withinMinutes },
    {
      enabled: enabled && Boolean(email) && Boolean(serviceSlug),
      staleTime: 0,
      gcTime: 0,
      retry: false,
      refetchInterval: (query) =>
        autoRefresh && !query.state.error && query.state.data?.status === "OK" ? 5000 : false,
    }
  );
}
