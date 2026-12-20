"use client";

import {
  AssignmentBadge,
  PriorityBadge,
  SkillBadge,
} from "@/components/StatusBadges";
import type {
  AssignmentStatusFilter,
  Priority,
  QueueRequest,
} from "@/lib/types";

interface QueueListProps {
  requests: QueueRequest[] | undefined;
  isLoading: boolean;
  isFetching: boolean;
  isError: boolean;
  errorMessage?: string;
  priorityFilter: Priority | "all";
  statusFilter: AssignmentStatusFilter;
  onPriorityChange: (value: Priority | "all") => void;
  onStatusChange: (value: AssignmentStatusFilter) => void;
  onResetFilters: () => void;
  onRetry: () => void;
}

const STATUS_OPTIONS: Array<{ value: AssignmentStatusFilter; label: string }> =
  [
    { value: "all", label: "All statuses" },
    { value: "assigned", label: "Assigned" },
    { value: "unassigned", label: "All unassigned" },
    { value: "pending", label: "Pending" },
    { value: "no_matching_skill", label: "no_matching_skill" },
    { value: "no_capacity", label: "no_capacity" },
  ];

function formatTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return iso;
  }
  return (
    new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
      timeZone: "UTC",
    }).format(date) + " UTC"
  );
}

export function QueueList({
  requests,
  isLoading,
  isFetching,
  isError,
  errorMessage,
  priorityFilter,
  statusFilter,
  onPriorityChange,
  onStatusChange,
  onResetFilters,
  onRetry,
}: QueueListProps) {
  const hasFilters = priorityFilter !== "all" || statusFilter !== "all";
  const count = requests?.length ?? 0;

  function renderSubtitle() {
    if (isLoading) {
      return "Loading requests...";
    }
    const base = `Showing ${count} ${count === 1 ? "request" : "requests"}`;
    return isFetching ? `${base} · Refreshing...` : base;
  }

  function renderContent() {
    if (isLoading) {
      return (
        <div className="space-y-3 p-4">
          {[0, 1, 2, 3, 4].map((index) => (
            <div
              key={index}
              className="h-10 animate-pulse rounded-md bg-slate-100"
            />
          ))}
        </div>
      );
    }

    if (isError) {
      return (
        <div className="flex flex-col items-start gap-3 p-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-rose-700">
            {errorMessage ?? "Unable to load requests."}
          </p>
          <button
            type="button"
            onClick={onRetry}
            className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            Try again
          </button>
        </div>
      );
    }

    if (!requests || requests.length === 0) {
      return (
        <div className="px-4 py-10 text-center">
          <p className="text-sm font-medium text-slate-700">
            {hasFilters
              ? "No requests match these filters."
              : "The queue is empty."}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {hasFilters
              ? "Try changing or clearing your filters."
              : "Add a request using the form to get started."}
          </p>
          {hasFilters && (
            <button
              type="button"
              onClick={onResetFilters}
              className="mt-3 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Clear filters
            </button>
          )}
        </div>
      );
    }

    return (
      <>
        {/* Desktop table */}
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-600">
                <th className="py-2.5 pl-4 pr-3">ID</th>
                <th className="px-3 py-2.5">Request</th>
                <th className="px-3 py-2.5">Priority</th>
                <th className="px-3 py-2.5">Skill</th>
                <th className="px-3 py-2.5 text-right">Effort</th>
                <th className="py-2.5 pl-3 pr-4">Assignment</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {requests.map((req) => (
                <tr key={req.id} className="hover:bg-slate-50/70">
                  <td className="whitespace-nowrap py-3 pl-4 pr-3 font-mono text-xs font-medium text-slate-600">
                    {req.id}
                  </td>
                  <td className="px-3 py-3">
                    <div className="font-medium text-slate-900">
                      {req.title}
                    </div>
                    <div className="mt-0.5 text-xs text-slate-500">
                      {formatTimestamp(req.createdAt)}
                    </div>
                  </td>
                  <td className="px-3 py-3">
                    <PriorityBadge priority={req.priority} />
                  </td>
                  <td className="px-3 py-3">
                    <SkillBadge skill={req.skill} />
                  </td>
                  <td className="whitespace-nowrap px-3 py-3 text-right font-mono text-xs text-slate-700">
                    {req.effortPoints} {req.effortPoints === 1 ? "pt" : "pts"}
                  </td>
                  <td className="py-3 pl-3 pr-4">
                    <AssignmentBadge request={req} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Narrow-screen cards */}
        <ul className="divide-y divide-slate-100 md:hidden">
          {requests.map((req) => (
            <li key={req.id} className="space-y-2.5 p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <span className="font-mono text-xs text-slate-500">
                    {req.id}
                  </span>
                  <h3 className="text-sm font-medium text-slate-900">
                    {req.title}
                  </h3>
                </div>
                <PriorityBadge priority={req.priority} />
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
                <SkillBadge skill={req.skill} />
                <span className="font-mono">
                  {req.effortPoints} {req.effortPoints === 1 ? "pt" : "pts"}
                </span>
                <span className="text-slate-400">·</span>
                <span className="text-slate-500">
                  {formatTimestamp(req.createdAt)}
                </span>
              </div>

              <div>
                <AssignmentBadge request={req} />
              </div>
            </li>
          ))}
        </ul>
      </>
    );
  }

  return (
    <section
      aria-labelledby="queue-heading"
      className="rounded-lg border border-slate-200 bg-white"
    >
      <div className="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2
            id="queue-heading"
            className="text-sm font-semibold text-slate-900"
          >
            Queue
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">{renderSubtitle()}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter by priority"
            value={String(priorityFilter)}
            onChange={(e) => {
              const value = e.target.value;
              onPriorityChange(
                value === "all" ? "all" : (Number(value) as Priority)
              );
            }}
            className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
          >
            <option value="all">All priorities</option>
            <option value="1">P1 · High</option>
            <option value="2">P2 · Medium</option>
            <option value="3">P3 · Low</option>
          </select>

          <select
            aria-label="Filter by assignment status"
            value={statusFilter}
            onChange={(e) =>
              onStatusChange(e.target.value as AssignmentStatusFilter)
            }
            className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
          >
            {STATUS_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>

          {hasFilters && (
            <button
              type="button"
              onClick={onResetFilters}
              className="rounded-md px-2 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {renderContent()}
    </section>
  );
}
