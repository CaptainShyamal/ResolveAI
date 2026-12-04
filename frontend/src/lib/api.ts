import axios from "axios";

const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000";

const api = axios.create({
  baseURL: API_BASE,
  timeout: 65000,
  headers: { "Content-Type": "application/json" },
});

export function extractApiError(err: any, fallback = "Request failed"): string {
  if (err?.response) {
    const status = err.response.status;
    const detail = err.response.data?.detail || err.response.data?.message || err.message;
    return `HTTP ${status}: ${detail}`;
  }
  if (err?.request) {
    return `Cannot reach backend API at ${API_BASE}. If hosted on Render Free tier, the backend may be waking up (~50s); please retry.`;
  }
  return err?.message || fallback;
}

// ---- Tickets ----
export const getTickets = (params?: Record<string, any>) =>
  api.get("/api/v1/tickets", { params }).then((r) => r.data);

export const getTicket = (id: string) =>
  api.get(`/api/v1/tickets/${id}`).then((r) => r.data);

export const createTicket = (data: any) =>
  api.post("/api/v1/tickets", data).then((r) => r.data);

export const updateTicket = (id: string, data: any) =>
  api.patch(`/api/v1/tickets/${id}`, data).then((r) => r.data);

export const analyzeTicket = (id: string) =>
  api.post(`/api/v1/tickets/${id}/analyze`, undefined, { timeout: 90000 }).then((r) => r.data);

// ---- Knowledge ----
export const getDocuments = () =>
  api.get("/api/v1/knowledge/documents").then((r) => r.data);

export const uploadDocument = (file: File) => {
  const form = new FormData();
  form.append("file", file);
  return api.post("/api/v1/knowledge/documents", form, {
    headers: { "Content-Type": "multipart/form-data" },
    timeout: 120000,
  }).then((r) => r.data);
};

export const deleteDocument = (id: string) =>
  api.delete(`/api/v1/knowledge/documents/${id}`).then((r) => r.data);

export const queryKnowledge = (question: string, top_k = 5) =>
  api.post("/api/v1/knowledge/query", { question, top_k }, { timeout: 90000 }).then((r) => r.data);

// ---- Agent Runs ----
export const getAgentRuns = () =>
  api.get("/api/v1/agent/runs").then((r) => r.data);

export const getAgentRun = (id: string) =>
  api.get(`/api/v1/agent/runs/${id}`).then((r) => r.data);

export const createAgentRun = (ticketId: string) =>
  api.post("/api/v1/agent/runs", { ticket_id: ticketId }, { timeout: 90000 }).then((r) => r.data);

export const approveRun = (id: string, decision: string, note?: string) =>
  api.post(`/api/v1/agent/runs/${id}/approve`, {
    decision,
    reviewer_note: note,
  }).then((r) => r.data);

// ---- Analytics ----
export const getAnalyticsOverview = (days?: number) =>
  api.get("/api/v1/analytics/overview", { params: days ? { days } : undefined }).then((r) => r.data);

export const getTicketTrends = (days?: number) =>
  api.get("/api/v1/analytics/ticket-trends", { params: days ? { days } : undefined }).then((r) => r.data);

export const getCategoryBreakdown = (days?: number) =>
  api.get("/api/v1/analytics/category-breakdown", { params: days ? { days } : undefined }).then((r) => r.data);

export const getSentimentBreakdown = (days?: number) =>
  api.get("/api/v1/analytics/sentiment-breakdown", { params: days ? { days } : undefined }).then((r) => r.data);

export const getModelMetrics = () =>
  api.get("/api/v1/analytics/model-metrics").then((r) => r.data);

// ---- Health ----
export const getHealth = () =>
  api.get("/health").then((r) => r.data);

export default api;
