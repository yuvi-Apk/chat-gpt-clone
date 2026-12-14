"use client";

import { useQuery } from "@tanstack/react-query";

import { ApiClientError, apiFetch } from "@/lib/api-client";
import type { CurrentUser } from "@/lib/auth/current-user";

export const CURRENT_USER_QUERY_KEY = ["current-user"] as const;

// The signed-in user for Client Components; null when signed out.
export function useCurrentUser() {
  return useQuery({
    queryKey: CURRENT_USER_QUERY_KEY,
    queryFn: async (): Promise<CurrentUser | null> => {
      try {
        return await apiFetch<CurrentUser>("/api/auth/me");
      } catch (error) {
        if (error instanceof ApiClientError && error.statusCode === 401) return null;
        throw error;
      }
    },
    staleTime: 5 * 60 * 1000,
  });
}
