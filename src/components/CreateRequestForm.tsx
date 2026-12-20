"use client";

import { useState, type FormEvent } from "react";
import { useCreateRequest } from "@/hooks/useOpsQueue";
import { ApiError } from "@/lib/api";
import { PRIORITIES, SKILLS, type Priority, type Skill } from "@/lib/types";
import {
  EFFORT_MAX,
  EFFORT_MIN,
  TITLE_MAX_LENGTH,
  TITLE_MIN_LENGTH,
  validateCreateRequest,
  type ValidationErrors,
} from "@/lib/validation";

const PRIORITY_LABELS: Record<Priority, string> = {
  1: "1 — High",
  2: "2 — Medium",
  3: "3 — Low",
};

export function CreateRequestForm() {
  const [title, setTitle] = useState("");
  const [priority, setPriority] = useState<string>("2");
  const [skill, setSkill] = useState<Skill>("api");
  const [effortPoints, setEffortPoints] = useState<string>("2");
  const [fieldErrors, setFieldErrors] = useState<ValidationErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [createdMessage, setCreatedMessage] = useState<string | null>(null);

  const createMutation = useCreateRequest();

  function clearFieldError(field: keyof ValidationErrors) {
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    setCreatedMessage(null);

    const validation = validateCreateRequest({
      title,
      priority,
      skill,
      effortPoints,
    });

    if (!validation.ok) {
      setFieldErrors(validation.errors);
      return;
    }

    setFieldErrors({});
    createMutation.mutate(validation.data, {
      onSuccess: (created) => {
        setTitle("");
        setPriority("2");
        setSkill("api");
        setEffortPoints("2");
        setCreatedMessage(
          `Added ${created.id} (“${created.title}”) to the queue.`
        );
      },
      onError: (err) => {
        if (err instanceof ApiError) {
          if (err.fieldErrors) {
            setFieldErrors(err.fieldErrors);
          }
          setFormError(err.message);
          return;
        }
        setFormError("Something went wrong while creating the request.");
      },
    });
  }

  return (
    <section
      aria-labelledby="create-request-heading"
      className="rounded-lg border border-slate-200 bg-white p-4 sm:p-5"
    >
      <h2
        id="create-request-heading"
        className="text-sm font-semibold text-slate-900"
      >
        New request
      </h2>
      <p className="mt-1 text-xs text-slate-500">
        ID and timestamp are assigned by the server when saved.
      </p>

      <form onSubmit={handleSubmit} noValidate className="mt-4 space-y-4">
        <div>
          <label
            htmlFor="req-title"
            className="block text-xs font-medium text-slate-700"
          >
            Title
          </label>
          <input
            id="req-title"
            type="text"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              clearFieldError("title");
            }}
            disabled={createMutation.isPending}
            placeholder="e.g. Fix webhook retry timeout"
            aria-invalid={Boolean(fieldErrors.title)}
            aria-describedby={fieldErrors.title ? "req-title-error" : undefined}
            className="mt-1 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900 disabled:bg-slate-50"
          />
          <div className="mt-1 flex items-start justify-between gap-2">
            {fieldErrors.title ? (
              <p id="req-title-error" className="text-xs text-rose-600">
                {fieldErrors.title}
              </p>
            ) : (
              <span className="text-xs text-slate-400">
                {TITLE_MIN_LENGTH}–{TITLE_MAX_LENGTH} characters
              </span>
            )}
            <span className="shrink-0 font-mono text-[11px] text-slate-400">
              {title.trim().length}/{TITLE_MAX_LENGTH}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:grid-cols-1">
          <div>
            <label
              htmlFor="req-priority"
              className="block text-xs font-medium text-slate-700"
            >
              Priority
            </label>
            <select
              id="req-priority"
              value={priority}
              onChange={(e) => {
                setPriority(e.target.value);
                clearFieldError("priority");
              }}
              disabled={createMutation.isPending}
              aria-invalid={Boolean(fieldErrors.priority)}
              className="mt-1 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900 disabled:bg-slate-50"
            >
              {PRIORITIES.map((level) => (
                <option key={level} value={String(level)}>
                  {PRIORITY_LABELS[level]}
                </option>
              ))}
            </select>
            {fieldErrors.priority && (
              <p className="mt-1 text-xs text-rose-600">
                {fieldErrors.priority}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="req-skill"
              className="block text-xs font-medium text-slate-700"
            >
              Skill
            </label>
            <select
              id="req-skill"
              value={skill}
              onChange={(e) => {
                setSkill(e.target.value as Skill);
                clearFieldError("skill");
              }}
              disabled={createMutation.isPending}
              aria-invalid={Boolean(fieldErrors.skill)}
              className="mt-1 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900 disabled:bg-slate-50"
            >
              {SKILLS.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
            {fieldErrors.skill && (
              <p className="mt-1 text-xs text-rose-600">{fieldErrors.skill}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="req-effort"
              className="block text-xs font-medium text-slate-700"
            >
              Effort (pts)
            </label>
            <input
              id="req-effort"
              type="number"
              inputMode="numeric"
              min={EFFORT_MIN}
              max={EFFORT_MAX}
              step={1}
              value={effortPoints}
              onChange={(e) => {
                setEffortPoints(e.target.value);
                clearFieldError("effortPoints");
              }}
              disabled={createMutation.isPending}
              aria-invalid={Boolean(fieldErrors.effortPoints)}
              className="mt-1 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900 disabled:bg-slate-50"
            />
            {fieldErrors.effortPoints ? (
              <p className="mt-1 text-xs text-rose-600">
                {fieldErrors.effortPoints}
              </p>
            ) : (
              <p className="mt-1 text-xs text-slate-400">
                {EFFORT_MIN}–{EFFORT_MAX} points
              </p>
            )}
          </div>
        </div>

        {formError && (
          <div
            role="alert"
            className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700"
          >
            {formError}
          </div>
        )}

        {createdMessage && (
          <div
            role="status"
            className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800"
          >
            {createdMessage}
          </div>
        )}

        <button
          type="submit"
          disabled={createMutation.isPending}
          className="w-full rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {createMutation.isPending ? "Adding..." : "Add request"}
        </button>
      </form>
    </section>
  );
}
