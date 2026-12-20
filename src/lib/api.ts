import type {
  AgentWithLoad,
  AssignmentResult,
  CreateRequestInput,
  QueueRequest,
  RequestFilters,
} from "@/lib/types";
import type { ValidationErrors } from "@/lib/validation";

export class ApiError extends Error {
  status: number;
  fieldErrors?: ValidationErrors;

  constructor(message: string, status: number, fieldErrors?: ValidationErrors) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

async function parseJsonOrThrow<T>(response: Response): Promise<T> {
  let payload: unknown = null;
  try {
    payload = await response.json();
  } catch {
    if (!response.ok) {
      throw new ApiError(
        `Request failed with status ${response.status}.`,
        response.status
      );
    }
    throw new ApiError("Received an unexpected server response.", 500);
  }

  if (!response.ok) {
    const body = payload as {
      error?: string;
      fieldErrors?: ValidationErrors;
    };
    throw new ApiError(
      body.error ?? `Request failed with status ${response.status}.`,
      response.status,
      body.fieldErrors
    );
  }

  return payload as T;
}

export async function fetchAgents(): Promise<AgentWithLoad[]> {
  const res = await fetch("/api/agents", { cache: "no-store" });
  const data = await parseJsonOrThrow<{ agents: AgentWithLoad[] }>(res);
  return data.agents;
}

export async function fetchRequests(
  filters: RequestFilters = {}
): Promise<QueueRequest[]> {
  const params = new URLSearchParams();
  if (filters.priority && filters.priority !== "all") {
    params.set("priority", String(filters.priority));
  }
  if (filters.status && filters.status !== "all") {
    params.set("status", filters.status);
  }

  const query = params.toString();
  const url = query ? `/api/requests?${query}` : "/api/requests";
  const res = await fetch(url, { cache: "no-store" });
  const data = await parseJsonOrThrow<{ requests: QueueRequest[] }>(res);
  return data.requests;
}

export async function createRequestApi(
  input: CreateRequestInput
): Promise<QueueRequest> {
  const res = await fetch("/api/requests", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  const data = await parseJsonOrThrow<{ request: QueueRequest }>(res);
  return data.request;
}

export async function runAssignmentApi(): Promise<AssignmentResult> {
  const res = await fetch("/api/assign", {
    method: "POST",
  });
  return parseJsonOrThrow<AssignmentResult>(res);
}
