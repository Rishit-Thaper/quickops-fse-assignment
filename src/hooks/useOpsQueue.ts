"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createRequestApi,
  fetchAgents,
  fetchRequests,
  runAssignmentApi,
} from "@/lib/api";
import type { CreateRequestInput, RequestFilters } from "@/lib/types";

export const opsQueueKeys = {
  agents: ["agents"] as const,
  requests: ["requests"] as const,
  requestsList: (filters: RequestFilters) =>
    ["requests", filters.priority ?? "all", filters.status ?? "all"] as const,
};

export function useAgents() {
  return useQuery({
    queryKey: opsQueueKeys.agents,
    queryFn: fetchAgents,
  });
}

export function useRequests(filters: RequestFilters = {}) {
  return useQuery({
    queryKey: opsQueueKeys.requestsList(filters),
    queryFn: () => fetchRequests(filters),
  });
}

export function useCreateRequest() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: CreateRequestInput) => createRequestApi(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: opsQueueKeys.requests });
      queryClient.invalidateQueries({ queryKey: opsQueueKeys.agents });
    },
  });
}

export function useRunAssignment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: runAssignmentApi,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: opsQueueKeys.requests });
      queryClient.invalidateQueries({ queryKey: opsQueueKeys.agents });
    },
  });
}
