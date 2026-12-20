"use client";

import { useState } from "react";
import { AgentCapacityStrip } from "@/components/AgentCapacityStrip";
import { CreateRequestForm } from "@/components/CreateRequestForm";
import { QueueList } from "@/components/QueueList";
import { useAgents, useRequests, useRunAssignment } from "@/hooks/useOpsQueue";
import type {
  AssignmentResult,
  AssignmentStatusFilter,
  Priority,
} from "@/lib/types";

export function OpsQueueDashboard() {
  const [priorityFilter, setPriorityFilter] = useState<Priority | "all">("all");
  const [statusFilter, setStatusFilter] =
    useState<AssignmentStatusFilter>("all");
  const [assignResult, setAssignResult] = useState<AssignmentResult | null>(
    null
  );
  const [assignError, setAssignError] = useState<string | null>(null);

  const agentsQuery = useAgents();
  const requestsQuery = useRequests({
    priority: priorityFilter,
    status: statusFilter,
  });
  const assignMutation = useRunAssignment();

  function handleRunAssignment() {
    setAssignError(null);
    assignMutation.mutate(undefined, {
      onSuccess: (result) => {
        setAssignResult(result);
      },
      onError: (err) => {
        setAssignResult(null);
        setAssignError(
          err instanceof Error
            ? err.message
            : "Unable to run assignment right now."
        );
      },
    });
  }

  function handleResetFilters() {
    setPriorityFilter("all");
    setStatusFilter("all");
  }

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
      <header className="flex flex-col gap-3 border-b border-slate-200 pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">
            Ops Queue
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Triage incoming requests and assign work based on agent skill and
            remaining capacity.
          </p>
        </div>

        <button
          type="button"
          onClick={handleRunAssignment}
          disabled={assignMutation.isPending}
          className="inline-flex shrink-0 items-center justify-center rounded-md bg-emerald-700 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-emerald-800 focus:outline-none focus:ring-2 focus:ring-emerald-700 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {assignMutation.isPending ? "Assigning..." : "Run assignment"}
        </button>
      </header>

      {assignError && (
        <div
          role="alert"
          className="flex items-start justify-between gap-3 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          <span>{assignError}</span>
          <button
            type="button"
            onClick={() => setAssignError(null)}
            className="text-xs font-medium text-rose-700 underline underline-offset-2"
          >
            Dismiss
          </button>
        </div>
      )}

      {assignResult && (
        <div
          role="status"
          className="flex flex-col gap-2 rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="space-y-1">
            <p className="font-medium">
              {assignResult.newlyAssignedCount === 0
                ? "No new requests were assigned."
                : `Assigned ${assignResult.newlyAssignedCount} ${
                    assignResult.newlyAssignedCount === 1
                      ? "request"
                      : "requests"
                  }.`}
            </p>
            <p className="text-xs text-slate-600">
              {assignResult.unassignedIds.length === 0 ? (
                "All requests are now assigned."
              ) : (
                <>
                  Still unassigned:{" "}
                  <span className="font-mono text-slate-900">
                    {assignResult.unassignedIds.join(", ")}
                  </span>
                </>
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setAssignResult(null)}
            className="self-start text-xs font-medium text-slate-500 hover:text-slate-800 sm:self-center"
          >
            Dismiss
          </button>
        </div>
      )}

      <AgentCapacityStrip
        agents={agentsQuery.data}
        isLoading={agentsQuery.isLoading}
        isError={agentsQuery.isError}
        errorMessage={agentsQuery.error?.message}
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
        <div className="order-2 lg:order-1">
          <QueueList
            requests={requestsQuery.data}
            isLoading={requestsQuery.isLoading}
            isFetching={requestsQuery.isFetching}
            isError={requestsQuery.isError}
            errorMessage={requestsQuery.error?.message}
            priorityFilter={priorityFilter}
            statusFilter={statusFilter}
            onPriorityChange={setPriorityFilter}
            onStatusChange={setStatusFilter}
            onResetFilters={handleResetFilters}
            onRetry={() => requestsQuery.refetch()}
          />
        </div>

        <aside className="order-1 lg:sticky lg:top-6 lg:order-2">
          <CreateRequestForm />
        </aside>
      </div>
    </main>
  );
}
