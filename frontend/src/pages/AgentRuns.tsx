import { useEffect, useState } from "react";
import {
  Bot, CheckCircle, XCircle, Clock, Shield,
  ChevronRight, AlertTriangle,
} from "lucide-react";
import { getAgentRuns, getAgentRun, approveRun, extractApiError } from "../lib/api";

const STATUS_BADGE: Record<string, string> = {
  pending_approval: "badge-yellow",
  completed: "badge-green",
  approved: "badge-green",
  rejected: "badge-red",
  running: "badge-blue",
  failed: "badge-red",
};

export default function AgentRuns() {
  const [runs, setRuns] = useState<any[]>([]);
  const [selectedRun, setSelectedRun] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [note, setNote] = useState("");
  const [feedback, setFeedback] = useState<{ type: string; msg: string } | null>(null);
  const [loadError, setLoadError] = useState("");

  const selectRun = (id: string) => {
    getAgentRun(id)
      .then((d) => setSelectedRun(d.run))
      .catch((err) => {
        setFeedback({ type: "error", msg: extractApiError(err, "Failed to load agent run details.") });
      });
  };

  const fetchRuns = () => {
    setLoading(true);
    setLoadError("");
    getAgentRuns()
      .then((d) => {
        const list = d.runs || [];
        setRuns(list);
        if (list.length > 0 && !selectedRun) {
          selectRun(list[0].id);
        }
      })
      .catch((err) => {
        setRuns([]);
        setLoadError(extractApiError(err, "Failed to fetch agent runs."));
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchRuns();
  }, []);

  const handleDecision = async (decision: "approved" | "rejected") => {
    if (!selectedRun) return;
    setActionLoading(true);
    setFeedback(null);

    try {
      await approveRun(selectedRun.id, decision, note);
      setFeedback({
        type: "success",
        msg: decision === "approved"
          ? "Action approved and allowlisted ticket updates applied."
          : "Action rejected. Ticket state was not modified.",
      });
      setNote("");
      fetchRuns();
      selectRun(selectedRun.id);
    } catch (err: any) {
      setFeedback({
        type: "error",
        msg: err?.response?.data?.detail || "Failed to submit decision.",
      });
    } finally {
      setActionLoading(false);
    }
  };

  const parseJson = (val: any, fallback: any) => {
    if (!val) return fallback;
    if (typeof val === "string") {
      try {
        return JSON.parse(val);
      } catch {
        return fallback;
      }
    }
    return val;
  };

  const steps = parseJson(selectedRun?.reasoning_steps, []);
  const sources = parseJson(selectedRun?.retrieved_sources, []);

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-xl font-bold text-[#0f172a]">Agent Runs & Approvals</h1>
        <p className="text-[13px] text-[#64748b] mt-0.5">
          Review LangGraph workflow executions, policy citations, and pending human-in-the-loop approvals.
        </p>
      </div>

      {loadError && (
        <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-[13px] flex items-center justify-between gap-2">
          <span className="flex items-center gap-2"><AlertTriangle size={15} /> {loadError}</span>
          <button onClick={fetchRuns} className="btn-secondary py-1 px-2.5 text-[12px]">Retry</button>
        </div>
      )}

      {feedback && (
        <div className={`mb-4 p-3 rounded-lg border text-[13px] flex items-center gap-2 ${
          feedback.type === "success"
            ? "bg-green-50 border-green-200 text-green-700"
            : "bg-red-50 border-red-200 text-red-700"
        }`}>
          {feedback.type === "success" ? <CheckCircle size={15} /> : <AlertTriangle size={15} />}
          {feedback.msg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Run List */}
        <div className="lg:col-span-5 card overflow-hidden">
          <div className="p-4 border-b border-[#e2e8f0] bg-[#f8fafc] flex items-center justify-between">
            <span className="text-[14px] font-semibold text-[#0f172a]">Execution History</span>
            <span className="text-[12px] text-[#64748b]">{runs.length} runs</span>
          </div>

          <div className="divide-y divide-[#f1f5f9] max-h-[600px] overflow-y-auto">
            {loading ? (
              <div className="p-10 text-center">
                <div className="animate-spin w-6 h-6 border-2 border-[#2563eb] border-t-transparent rounded-full mx-auto" />
              </div>
            ) : runs.length === 0 ? (
              <div className="p-10 text-center text-[13px] text-[#94a3b8]">
                No agent runs yet. Open a ticket in Inbox and click "Run Agent".
              </div>
            ) : (
              runs.map((run) => (
                <div
                  key={run.id}
                  onClick={() => selectRun(run.id)}
                  className={`p-4 cursor-pointer transition-colors flex items-center justify-between ${
                    selectedRun?.id === run.id ? "bg-[#eff6ff]" : "hover:bg-[#f8fafc]"
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <Bot size={14} className="text-[#2563eb]" />
                      <span className="text-[13px] font-medium text-[#0f172a] truncate">
                        {run.recommended_action?.replace(/_/g, " ") || "Agent Run"}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-[11px] text-[#64748b]">
                      <span className={`badge ${STATUS_BADGE[run.status] || "badge-gray"}`}>
                        {run.status?.replace(/_/g, " ")}
                      </span>
                      <span>•</span>
                      <span>{new Date(run.created_at).toLocaleString()}</span>
                    </div>
                  </div>
                  <ChevronRight size={15} className="text-[#94a3b8]" />
                </div>
              ))
            )}
          </div>
        </div>

        {/* Right: Run Detail & Approval Controls */}
        <div className="lg:col-span-7">
          {selectedRun ? (
            <div className="card p-5 space-y-5">
              <div className="flex items-center justify-between border-b border-[#e2e8f0] pb-4">
                <div>
                  <div className="text-[11px] text-[#64748b] uppercase tracking-wider">Run ID: {selectedRun.id.slice(0, 8)}</div>
                  <h2 className="text-[16px] font-bold text-[#0f172a] mt-0.5">
                    {selectedRun.recommended_action?.replace(/_/g, " ") || "Workflow Execution"}
                  </h2>
                </div>
                <span className={`badge ${STATUS_BADGE[selectedRun.status] || "badge-gray"}`}>
                  {selectedRun.status?.replace(/_/g, " ")}
                </span>
              </div>

              {/* Workflow Steps */}
              <div>
                <h3 className="text-[13px] font-semibold text-[#0f172a] mb-3">Workflow Steps</h3>
                <div className="space-y-2.5">
                  {steps.map((s: any, idx: number) => (
                    <div key={idx} className="flex items-start gap-2.5 text-[13px]">
                      {s.status === "completed" ? (
                        <CheckCircle size={15} className="text-green-500 mt-0.5 flex-shrink-0" />
                      ) : s.status === "pending" ? (
                        <Clock size={15} className="text-amber-500 mt-0.5 flex-shrink-0" />
                      ) : (
                        <XCircle size={15} className="text-gray-400 mt-0.5 flex-shrink-0" />
                      )}
                      <div>
                        <span className="font-medium text-[#0f172a] capitalize">{s.step?.replace(/_/g, " ")}</span>
                        <p className="text-[12px] text-[#64748b]">{s.detail}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Retrieved Sources */}
              {sources.length > 0 && (
                <div>
                  <h3 className="text-[13px] font-semibold text-[#0f172a] mb-2">Retrieved Policy Sources</h3>
                  <div className="space-y-2">
                    {sources.map((src: any, i: number) => (
                      <div key={i} className="p-2.5 rounded border border-[#e2e8f0] bg-[#f8fafc] text-[12px]">
                        <div className="font-medium text-[#0f172a]">{src.document_title}</div>
                        <div className="text-[#64748b] mt-0.5">{src.excerpt}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Proposed Response Draft */}
              {selectedRun.response_draft && (
                <div>
                  <h3 className="text-[13px] font-semibold text-[#0f172a] mb-2">Proposed Response Draft</h3>
                  <div className="p-3.5 rounded-lg bg-[#f8fafc] border border-[#e2e8f0] text-[13px] text-[#334155] whitespace-pre-wrap">
                    {selectedRun.response_draft}
                  </div>
                </div>
              )}

              {/* Human Approval Gate */}
              {selectedRun.status === "pending_approval" && (
                <div className="border-t border-[#e2e8f0] pt-4">
                  <div className="flex items-center gap-2 text-[13px] font-semibold text-[#0f172a] mb-2">
                    <Shield size={16} className="text-amber-600" />
                    Human-in-the-Loop Approval Required
                  </div>
                  <p className="text-[12px] text-[#64748b] mb-3">
                    Approving applies only allowlisted internal ticket updates. Rejecting leaves the ticket unchanged.
                  </p>
                  <textarea
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Optional reviewer note..."
                    rows={2}
                    className="w-full px-3 py-2 rounded-md border border-[#e2e8f0] text-[13px] mb-3 focus:outline-none focus:border-[#2563eb]"
                  />
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleDecision("approved")}
                      disabled={actionLoading}
                      className="btn-primary flex items-center gap-1.5"
                    >
                      <CheckCircle size={14} /> Approve & Apply
                    </button>
                    <button
                      onClick={() => handleDecision("rejected")}
                      disabled={actionLoading}
                      className="btn-secondary text-red-600 hover:bg-red-50 flex items-center gap-1.5"
                    >
                      <XCircle size={14} /> Reject Action
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="card p-12 text-center text-[13px] text-[#94a3b8]">
              Select an agent run from the list to inspect workflow steps and approval status.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
