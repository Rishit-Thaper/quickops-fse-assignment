import type { Priority, QueueRequest, Skill } from "@/lib/types";

const PRIORITY_STYLES: Record<Priority, { label: string; className: string }> =
  {
    1: {
      label: "P1 · High",
      className: "border-rose-200 bg-rose-50 text-rose-700",
    },
    2: {
      label: "P2 · Med",
      className: "border-amber-200 bg-amber-50 text-amber-800",
    },
    3: {
      label: "P3 · Low",
      className: "border-slate-200 bg-slate-100 text-slate-700",
    },
  };

export function PriorityBadge({ priority }: { priority: Priority }) {
  const style = PRIORITY_STYLES[priority];
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-md border px-2 py-0.5 text-xs font-medium ${style.className}`}
    >
      {style.label}
    </span>
  );
}

export function SkillBadge({ skill }: { skill: Skill }) {
  return (
    <span className="inline-flex items-center rounded-md border border-slate-200 bg-white px-2 py-0.5 font-mono text-xs text-slate-700">
      {skill}
    </span>
  );
}

export function AssignmentBadge({ request }: { request: QueueRequest }) {
  if (request.assignedAgentId) {
    return (
      <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-800">
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
        <span>
          {request.assignedAgentName ?? request.assignedAgentId}{" "}
          <span className="font-mono text-emerald-700">
            ({request.assignedAgentId})
          </span>
        </span>
      </span>
    );
  }

  if (request.unassignedReason === "no_matching_skill") {
    return (
      <span
        title="No agent has the required skill"
        className="inline-flex items-center whitespace-nowrap rounded-md border border-rose-200 bg-rose-50 px-2 py-0.5 font-mono text-xs font-medium text-rose-700"
      >
        no_matching_skill
      </span>
    );
  }

  if (request.unassignedReason === "no_capacity") {
    return (
      <span
        title="Matching agents do not have enough remaining capacity"
        className="inline-flex items-center whitespace-nowrap rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 font-mono text-xs font-medium text-amber-800"
      >
        no_capacity
      </span>
    );
  }

  return (
    <span className="inline-flex items-center whitespace-nowrap rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs text-slate-600">
      Pending
    </span>
  );
}
