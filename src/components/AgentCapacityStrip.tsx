import { SkillBadge } from "@/components/StatusBadges";
import type { AgentWithLoad } from "@/lib/types";

interface AgentCapacityStripProps {
  agents: AgentWithLoad[] | undefined;
  isLoading: boolean;
  isError: boolean;
  errorMessage?: string;
}

export function AgentCapacityStrip({
  agents,
  isLoading,
  isError,
  errorMessage,
}: AgentCapacityStripProps) {
  if (isLoading) {
    return (
      <section
        aria-label="Agent capacity"
        className="grid gap-3 sm:grid-cols-3"
      >
        {[0, 1, 2].map((index) => (
          <div
            key={index}
            className="h-28 animate-pulse rounded-lg border border-slate-200 bg-white p-4"
          >
            <div className="h-4 w-28 rounded bg-slate-200" />
            <div className="mt-3 h-3 w-36 rounded bg-slate-100" />
            <div className="mt-5 h-2 w-full rounded bg-slate-100" />
          </div>
        ))}
      </section>
    );
  }

  if (isError) {
    return (
      <div
        role="alert"
        className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
      >
        {errorMessage ?? "Unable to load agent capacity."}
      </div>
    );
  }

  if (!agents || agents.length === 0) {
    return null;
  }

  return (
    <section aria-label="Agent capacity" className="grid gap-3 sm:grid-cols-3">
      {agents.map((agent) => {
        const usedPercent =
          agent.capacityPoints > 0
            ? Math.min(
                100,
                Math.round((agent.assignedPoints / agent.capacityPoints) * 100)
              )
            : 0;
        const isFull = agent.remainingPoints === 0;

        return (
          <div
            key={agent.id}
            className="rounded-lg border border-slate-200 bg-white p-4"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  {agent.name}
                </h2>
                <p className="font-mono text-xs text-slate-500">{agent.id}</p>
              </div>
              <span
                className={`text-xs font-medium ${
                  isFull ? "text-amber-700" : "text-slate-600"
                }`}
              >
                {agent.remainingPoints} left
              </span>
            </div>

            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {agent.skills.map((skill) => (
                <SkillBadge key={skill} skill={skill} />
              ))}
            </div>

            <div className="mt-3">
              <div className="mb-1 flex items-center justify-between text-xs text-slate-500">
                <span>
                  {agent.assignedPoints} / {agent.capacityPoints} pts used
                </span>
                <span>
                  {agent.assignedCount}{" "}
                  {agent.assignedCount === 1 ? "task" : "tasks"}
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className={`h-full rounded-full transition-all ${
                    isFull ? "bg-amber-500" : "bg-slate-800"
                  }`}
                  style={{ width: `${usedPercent}%` }}
                />
              </div>
            </div>
          </div>
        );
      })}
    </section>
  );
}
