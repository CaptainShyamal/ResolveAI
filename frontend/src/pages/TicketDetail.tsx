import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  ArrowLeft, Brain, Bot, Shield, AlertTriangle,
  CheckCircle, XCircle, Clock, User,
} from "lucide-react";
import { getTicket, analyzeTicket, createAgentRun, updateTicket, extractApiError } from "../lib/api";

const PRIORITY_STYLES: Record<string, string> = {
  critical: "bg-red-50 text-red-700 border-red-200",
  high: "bg-amber-50 text-amber-700 border-amber-200",
  medium: "bg-blue-50 text-blue-700 border-blue-200",
  low: "bg-gray-50 text-gray-600 border-gray-200",
};

export default function TicketDetail() {
  const { ticketId } = useParams();
  const navigate = useNavigate();
  const [ticket, setTicket] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [runningAgent, setRunningAgent] = useState(false);
  const [analysis, setAnalysis] = useState<any>(null);
  const [agentResult, setAgentResult] = useState<any>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!ticketId) return;
    setLoading(true);
    getTicket(ticketId)
      .then((data) => setTicket(data.ticket))
      .catch((err) => setError(extractApiError(err, "Failed to load ticket")))
      .finally(() => setLoading(false));
  }, [ticketId]);

  const handleAnalyze = () => {
    if (!ticketId) return;
    setAnalyzing(true);
    setError("");
    analyzeTicket(ticketId)
      .then((data) => {
        setAnalysis(data.analysis);
        // Refresh ticket
        getTicket(ticketId).then((d) => setTicket(d.ticket));
      })
      .catch((e) => setError(e?.response?.data?.detail || "Analysis failed"))
      .finally(() => setAnalyzing(false));
  };

  const handleRunAgent = () => {
    if (!ticketId) return;
    setRunningAgent(true);
    setError("");
    createAgentRun(ticketId)
      .then((data) => {
        setAgentResult(data.run);
        getTicket(ticketId).then((d) => setTicket(d.ticket));
      })
      .catch((e) => setError(e?.response?.data?.detail || "Agent run failed"))
      .finally(() => setRunningAgent(false));
  };

  const handleStatusChange = (newStatus: string) => {
    if (!ticketId) return;
    updateTicket(ticketId, { status: newStatus })
      .then(() => getTicket(ticketId).then((d) => setTicket(d.ticket)))
      .catch(() => setError("Failed to update status"));
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin w-8 h-8 border-2 border-[#2563eb] border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!ticket) {
    return (
      <div className="card p-8 text-center">
        <p className="text-[#64748b]">Ticket not found</p>
        <button className="btn-primary mt-3" onClick={() => navigate("/inbox")}>Back to Inbox</button>
      </div>
    );
  }

  const t = ticket;
  const reasoningSteps = agentResult?.reasoning_steps
    ? (typeof agentResult.reasoning_steps === "string" ? JSON.parse(agentResult.reasoning_steps) : agentResult.reasoning_steps)
    : [];

  return (
    <div>
      {/* Header */}
      <div className="flex items-center gap-3 mb-5">
        <button onClick={() => navigate("/inbox")} className="text-[#64748b] hover:text-[#0f172a]">
          <ArrowLeft size={18} />
        </button>
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <span className="text-[#2563eb] font-semibold text-[14px]">{t.ticket_number}</span>
            <span className={`badge ${PRIORITY_STYLES[t.priority] || ""}`}>{t.priority}</span>
            <span className={`badge ${t.status === "resolved" || t.status === "closed" ? "badge-green" : "badge-yellow"}`}>
              {t.status?.replace(/_/g, " ")}
            </span>
          </div>
          <h1 className="text-lg font-bold text-[#0f172a] mt-0.5">{t.subject}</h1>
        </div>
        <div className="flex gap-2">
          <button className="btn-secondary flex items-center gap-1.5" onClick={handleAnalyze} disabled={analyzing}>
            <Brain size={15} />
            {analyzing ? "Analyzing..." : "AI Triage"}
          </button>
          <button className="btn-primary flex items-center gap-1.5" onClick={handleRunAgent} disabled={runningAgent}>
            <Bot size={15} />
            {runningAgent ? "Running..." : "Run Agent"}
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-3 mb-4 text-[13px] text-red-700 flex items-center gap-2">
          <AlertTriangle size={15} /> {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Main content */}
        <div className="lg:col-span-2 space-y-4">
          {/* Description */}
          <div className="card p-5">
            <h3 className="text-[14px] font-semibold text-[#0f172a] mb-3">Ticket Description</h3>
            <p className="text-[13px] text-[#334155] leading-relaxed whitespace-pre-wrap">{t.description}</p>
          </div>

          {/* AI Analysis Results */}
          {analysis && (
            <div className="card p-5">
              <h3 className="text-[14px] font-semibold text-[#0f172a] mb-3 flex items-center gap-2">
                <Brain size={16} className="text-[#2563eb]" /> AI Triage Results
              </h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <div className="bg-[#f8fafc] rounded-lg p-3">
                  <div className="text-[11px] text-[#64748b] mb-1">Category</div>
                  <div className="text-[13px] font-semibold text-[#0f172a]">{analysis.category?.replace(/_/g, " ")}</div>
                  <div className="text-[11px] text-[#94a3b8] mt-0.5">
                    {(analysis.category_confidence * 100).toFixed(0)}% confidence · {analysis.category_method}
                  </div>
                </div>
                <div className="bg-[#f8fafc] rounded-lg p-3">
                  <div className="text-[11px] text-[#64748b] mb-1">Sentiment</div>
                  <div className={`text-[13px] font-semibold ${analysis.sentiment === "positive" ? "text-green-600" : analysis.sentiment === "negative" ? "text-red-600" : "text-gray-600"}`}>
                    {analysis.sentiment}
                  </div>
                  <div className="text-[11px] text-[#94a3b8] mt-0.5">
                    {(analysis.sentiment_confidence * 100).toFixed(0)}% · {analysis.sentiment_model?.split("/").pop()}
                  </div>
                </div>
                <div className="bg-[#f8fafc] rounded-lg p-3">
                  <div className="text-[11px] text-[#64748b] mb-1">Priority</div>
                  <div className="text-[13px] font-semibold text-[#0f172a]">{analysis.priority}</div>
                  <div className="text-[11px] text-[#94a3b8] mt-0.5">{analysis.priority_method}</div>
                </div>
                <div className="bg-[#f8fafc] rounded-lg p-3">
                  <div className="text-[11px] text-[#64748b] mb-1">AI Confidence</div>
                  <div className="text-[13px] font-semibold text-[#2563eb]">
                    {(analysis.overall_ai_confidence * 100).toFixed(0)}%
                  </div>
                </div>
              </div>
              {analysis.priority_reasoning && (
                <div className="mt-3 bg-amber-50 border border-amber-100 rounded-lg p-3 text-[12px] text-amber-800">
                  <strong>Priority reasoning:</strong> {analysis.priority_reasoning}
                </div>
              )}
            </div>
          )}

          {/* Agent Run Result */}
          {agentResult && (
            <div className="card p-5">
              <h3 className="text-[14px] font-semibold text-[#0f172a] mb-3 flex items-center gap-2">
                <Bot size={16} className="text-[#2563eb]" /> Agent Workflow Result
              </h3>

              {/* Steps */}
              {reasoningSteps.length > 0 && (
                <div className="space-y-2 mb-4">
                  {reasoningSteps.map((step: any, i: number) => (
                    <div key={i} className="flex items-start gap-2 text-[13px]">
                      {step.status === "completed" ? (
                        <CheckCircle size={15} className="text-green-500 mt-0.5 flex-shrink-0" />
                      ) : step.status === "pending" ? (
                        <Clock size={15} className="text-amber-500 mt-0.5 flex-shrink-0" />
                      ) : (
                        <XCircle size={15} className="text-gray-400 mt-0.5 flex-shrink-0" />
                      )}
                      <div>
                        <span className="font-medium text-[#0f172a]">{step.step?.replace(/_/g, " ")}</span>
                        <p className="text-[#64748b] text-[12px] mt-0.5">{step.detail}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Response Draft */}
              {agentResult.response_draft && (
                <div className="bg-[#f8fafc] rounded-lg p-4 mb-3">
                  <div className="text-[12px] font-medium text-[#64748b] mb-2">Proposed Response Draft</div>
                  <p className="text-[13px] text-[#334155] leading-relaxed whitespace-pre-wrap">
                    {agentResult.response_draft}
                  </p>
                </div>
              )}

              {/* Approval Status */}
              <div className="flex items-center gap-2 mt-3 p-3 bg-amber-50 border border-amber-100 rounded-lg">
                <Shield size={15} className="text-amber-600" />
                <span className="text-[13px] text-amber-800">
                  <strong>Action:</strong> {agentResult.recommended_action?.replace(/_/g, " ")} —
                  Status: <strong>{agentResult.status}</strong>
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          {/* Customer Info */}
          <div className="card p-5">
            <h3 className="text-[14px] font-semibold text-[#0f172a] mb-3">Customer Details</h3>
            <div className="space-y-3 text-[13px]">
              <div className="flex items-center gap-2">
                <User size={14} className="text-[#94a3b8]" />
                <span className="text-[#334155]">{t.customer_name || "—"}</span>
              </div>
              <div>
                <span className="text-[#64748b]">Email: </span>
                <span className="text-[#334155]">{t.customer_email || "—"}</span>
              </div>
              <div>
                <span className="text-[#64748b]">Channel: </span>
                <span className="text-[#334155]">{t.channel || "—"}</span>
              </div>
              <div>
                <span className="text-[#64748b]">Source: </span>
                <span className="text-[#334155]">{t.source || "—"}</span>
              </div>
              <div>
                <span className="text-[#64748b]">Created: </span>
                <span className="text-[#334155]">
                  {t.created_at ? new Date(t.created_at).toLocaleString() : "—"}
                </span>
              </div>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="card p-5">
            <h3 className="text-[14px] font-semibold text-[#0f172a] mb-3">Update Status</h3>
            <div className="grid grid-cols-2 gap-2">
              {["open", "in_progress", "resolved", "closed"].map(s => (
                <button key={s} onClick={() => handleStatusChange(s)}
                  className={`text-[12px] py-2 px-3 rounded-md border transition-colors ${
                    t.status === s ? "bg-[#2563eb] text-white border-[#2563eb]" : "border-[#e2e8f0] text-[#475569] hover:bg-[#f8fafc]"
                  }`}>
                  {s.replace(/_/g, " ")}
                </button>
              ))}
            </div>
          </div>

          {/* AI Classifications */}
          <div className="card p-5">
            <h3 className="text-[14px] font-semibold text-[#0f172a] mb-3">Classifications</h3>
            <div className="space-y-2.5 text-[13px]">
              <div className="flex justify-between">
                <span className="text-[#64748b]">Category</span>
                <span className="badge badge-blue">{t.category?.replace(/_/g, " ")}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#64748b]">Priority</span>
                <span className={`badge ${PRIORITY_STYLES[t.priority] || ""}`}>{t.priority}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#64748b]">Sentiment</span>
                <span className={`badge ${t.sentiment === "positive" ? "badge-green" : t.sentiment === "negative" ? "badge-red" : "badge-gray"}`}>
                  {t.sentiment || "unknown"}
                </span>
              </div>
              {t.ai_confidence && (
                <div className="flex justify-between">
                  <span className="text-[#64748b]">AI Confidence</span>
                  <span className="text-[#0f172a] font-medium">{(t.ai_confidence * 100).toFixed(0)}%</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
