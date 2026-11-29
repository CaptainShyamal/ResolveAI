import { useEffect, useState, useCallback } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import {
  Ticket, AlertTriangle, Clock, ShieldCheck,
  Search, Filter, Cpu, CheckCircle, Bot, FileText, RefreshCw,
} from "lucide-react";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend,
} from "recharts";
import {
  getAnalyticsOverview, getTicketTrends, getSentimentBreakdown,
  getTickets, getModelMetrics, getHealth, getAgentRuns, extractApiError,
} from "../lib/api";

const SENTIMENT_COLORS: Record<string, string> = {
  positive: "#16a34a",
  negative: "#dc2626",
  neutral: "#64748b",
  unknown: "#cbd5e1",
};

const PRIORITY_DOTS: Record<string, string> = {
  critical: "#dc2626",
  high: "#ea580c",
  medium: "#d97706",
  low: "#16a34a",
};

function KpiCard({ title, value, subtitle, icon: Icon, sparkData, sparkColor }: any) {
  return (
    <div className="card p-4 lg:p-5 flex flex-col justify-between bg-white">
      <div className="flex items-center justify-between mb-2">
        <span className="text-[13px] font-medium text-[#475569]">{title}</span>
        <div className="w-7 h-7 rounded-md border border-[#e2e8f0] bg-[#f8fafc] flex items-center justify-center text-[#64748b]">
          <Icon size={14} />
        </div>
      </div>

      <div className="flex items-end justify-between gap-2 mt-1">
        <div>
          <div className="text-[26px] font-bold text-[#0f172a] leading-tight tracking-tight">
            {value !== null && value !== undefined ? value.toLocaleString() : "—"}
          </div>
          {subtitle && (
            <div className="text-[11.5px] text-[#64748b] mt-1">{subtitle}</div>
          )}
        </div>

        {sparkData && sparkData.length > 1 && (
          <div className="w-20 h-10 flex-shrink-0">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={sparkData}>
                <Line
                  type="monotone"
                  dataKey="count"
                  stroke={sparkColor || "#16a34a"}
                  strokeWidth={1.8}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
}

export default function Overview() {
  const navigate = useNavigate();
  const outletCtx = useOutletContext<{ dateRange?: string } | null>();
  const dateRange = outletCtx?.dateRange || "all";
  const days = dateRange === "7d" ? 7 : dateRange === "30d" ? 30 : undefined;

  const [overview, setOverview] = useState<any>(null);
  const [trends, setTrends] = useState<any[]>([]);
  const [sentiments, setSentiments] = useState<any[]>([]);
  const [recentTickets, setRecentTickets] = useState<any[]>([]);
  const [modelMetrics, setModelMetrics] = useState<any>(null);
  const [health, setHealth] = useState<any>(null);
  const [agentRuns, setAgentRuns] = useState<any[]>([]);
  const [tableSearch, setTableSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadDashboard = useCallback(() => {
    setLoading(true);
    setError("");
    Promise.all([
      getAnalyticsOverview(days),
      getTicketTrends(days),
      getSentimentBreakdown(days),
      getTickets({ priorities: "critical,high", sort_by: "priority", page_size: 10 }),
      getModelMetrics(),
      getHealth(),
      getAgentRuns(),
    ])
      .then(([ov, tr, se, tk, mm, hl, ar]) => {
        setOverview(ov);
        setTrends(tr?.trends || []);
        setSentiments(se?.sentiments || []);
        setRecentTickets(tk?.tickets || []);
        setModelMetrics(mm);
        setHealth(hl);
        setAgentRuns(ar?.runs || []);
      })
      .catch((err) => {
        setError(extractApiError(err, "Failed to connect to ResolveAI backend API."));
      })
      .finally(() => {
        setLoading(false);
      });
  }, [days]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin w-7 h-7 border-2 border-[#2563eb] border-t-transparent rounded-full" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="card p-8 text-center">
        <AlertTriangle size={28} className="mx-auto mb-3 text-red-500" />
        <p className="text-[#0f172a] font-semibold">{error}</p>
        <p className="text-[13px] text-[#64748b] mt-1">
          Verify the FastAPI server is running at <code className="bg-[#f1f5f9] px-1.5 py-0.5 rounded">http://localhost:8000</code>.
        </p>
        <button onClick={loadDashboard} className="btn-secondary mt-4 inline-flex items-center gap-1.5 text-[13px]">
          <RefreshCw size={14} /> Retry Connection
        </button>
      </div>
    );
  }

  const ov = overview || {};
  const filteredTickets = recentTickets.filter((t) =>
    !tableSearch.trim() ||
    t.subject?.toLowerCase().includes(tableSearch.toLowerCase()) ||
    t.ticket_number?.toLowerCase().includes(tableSearch.toLowerCase())
  );

  const accuracyPct = modelMetrics?.metrics?.accuracy
    ? `${(modelMetrics.metrics.accuracy * 100).toFixed(1)}%`
    : "Not evaluated";

  return (
    <div className="space-y-5">
      {/* Page Title */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-[22px] font-bold text-[#0f172a] tracking-tight">
            Support overview
          </h1>
          <p className="text-[13px] text-[#64748b] mt-0.5">
            Monitor customer experience and AI-assisted resolution.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => navigate("/inbox")} className="btn-secondary text-[13px]">
            Open Inbox
          </button>
          <button onClick={() => navigate("/agent-runs")} className="btn-primary text-[13px]">
            Review Approvals ({ov.pending_approvals ?? 0})
          </button>
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          title="Total Tickets"
          value={ov.total_tickets ?? 0}
          subtitle="Stored in database"
          icon={Ticket}
          sparkData={trends.slice(-7)}
          sparkColor="#2563eb"
        />
        <KpiCard
          title="Open Tickets"
          value={ov.open_tickets ?? 0}
          subtitle="Active queue"
          icon={Clock}
          sparkData={trends.slice(-7)}
          sparkColor="#16a34a"
        />
        <KpiCard
          title="Critical Tickets"
          value={ov.critical_tickets ?? 0}
          subtitle="High-severity SLA"
          icon={AlertTriangle}
          sparkData={trends.slice(-7)}
          sparkColor="#dc2626"
        />
        <KpiCard
          title="Avg First Response"
          value={ov.avg_first_response_hours != null ? `${ov.avg_first_response_hours}h` : "—"}
          subtitle={ov.avg_first_response_hours != null ? "Measured from timestamps" : "Awaiting response timestamps"}
          icon={ShieldCheck}
        />
      </div>

      {/* Middle Row: Volume Chart + Sentiment Donut + AI Operations Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Ticket Volume Line Chart */}
        <div className="card p-5 lg:col-span-5 bg-white">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="text-[14px] font-semibold text-[#0f172a]">Ticket Volume Trend</h3>
              <p className="text-[11.5px] text-[#64748b]">Daily incoming support volume</p>
            </div>
            <span className="text-[11px] font-medium px-2 py-0.5 rounded border border-[#e2e8f0] text-[#475569] bg-[#f8fafc]">
              Daily
            </span>
          </div>
          {trends.length > 0 ? (
            <ResponsiveContainer width="100%" height={235}>
              <LineChart data={trends}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 11, fill: "#64748b" }}
                  tickFormatter={(v) => v.slice(5)}
                />
                <YAxis tick={{ fontSize: 11, fill: "#64748b" }} />
                <Tooltip
                  contentStyle={{
                    fontSize: 12,
                    border: "1px solid #e2e8f0",
                    borderRadius: 6,
                    boxShadow: "0 2px 8px rgba(0,0,0,0.06)",
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="count"
                  stroke="#0f172a"
                  strokeWidth={2}
                  dot={{ r: 3, fill: "#2563eb" }}
                  activeDot={{ r: 5, fill: "#2563eb" }}
                />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[235px] flex items-center justify-center text-[13px] text-[#94a3b8]">
              No ticket volume history available yet
            </div>
          )}
        </div>

        {/* Customer Sentiment Donut Chart */}
        <div className="card p-5 lg:col-span-3 bg-white">
          <h3 className="text-[14px] font-semibold text-[#0f172a] mb-1">Customer Sentiment</h3>
          <p className="text-[11.5px] text-[#64748b] mb-3">DistilBERT SST-2 distribution</p>
          {sentiments.length > 0 ? (
            <ResponsiveContainer width="100%" height={235}>
              <PieChart>
                <Pie
                  data={sentiments}
                  dataKey="count"
                  nameKey="sentiment"
                  cx="50%"
                  cy="45%"
                  innerRadius={48}
                  outerRadius={76}
                  paddingAngle={3}
                  stroke="none"
                >
                  {sentiments.map((s: any) => (
                    <Cell
                      key={s.sentiment}
                      fill={SENTIMENT_COLORS[s.sentiment] || "#cbd5e1"}
                    />
                  ))}
                </Pie>
                <Legend
                  iconType="circle"
                  iconSize={8}
                  formatter={(v: string) => (
                    <span className="text-[11.5px] text-[#475569] capitalize">{v}</span>
                  )}
                />
                <Tooltip
                  formatter={(v: any) => [v, "Tickets"]}
                  contentStyle={{ fontSize: 12, borderRadius: 6, border: "1px solid #e2e8f0" }}
                />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[235px] flex items-center justify-center text-[13px] text-[#94a3b8]">
              No sentiment data
            </div>
          )}
        </div>

        {/* AI Operations Status Panel */}
        <div className="card p-5 lg:col-span-4 bg-white flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-[14px] font-semibold text-[#0f172a]">AI Operations Status</h3>
              <Cpu size={15} className="text-[#2563eb]" />
            </div>

            <div className="space-y-2.5">
              <div className="p-2.5 rounded-md border border-[#e2e8f0] bg-[#f8fafc] flex items-center justify-between">
                <div className="flex items-center gap-2 text-[12.5px] text-[#334155]">
                  <CheckCircle size={14} className={health?.ml_model === "loaded" ? "text-green-600" : "text-amber-500"} />
                  <span>Category Classifier</span>
                </div>
                <span className="text-[12px] font-semibold text-[#0f172a]">{accuracyPct}</span>
              </div>

              <div className="p-2.5 rounded-md border border-[#e2e8f0] bg-[#f8fafc] flex items-center justify-between">
                <div className="flex items-center gap-2 text-[12.5px] text-[#334155]">
                  <FileText size={14} className="text-[#2563eb]" />
                  <span>Groq RAG Engine</span>
                </div>
                <span className={`badge ${health?.groq === "configured" ? "badge-green" : "badge-yellow"}`}>
                  {health?.groq === "configured" ? "Ready" : "Not configured"}
                </span>
              </div>

              <div className="p-2.5 rounded-md border border-[#e2e8f0] bg-[#f8fafc] flex items-center justify-between">
                <div className="flex items-center gap-2 text-[12.5px] text-[#334155]">
                  <Bot size={14} className="text-amber-600" />
                  <span>Pending Approvals</span>
                </div>
                <span className="text-[13px] font-bold text-[#0f172a]">
                  {ov.pending_approvals ?? 0}
                </span>
              </div>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-[#e2e8f0]">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#94a3b8] mb-2">
              Recent Agent Activity
            </div>
            {agentRuns.length > 0 ? (
              <div className="space-y-1.5">
                {agentRuns.slice(0, 2).map((r: any) => (
                  <div
                    key={r.id}
                    onClick={() => navigate("/agent-runs")}
                    className="flex items-center justify-between text-[12px] text-[#475569] hover:text-[#0f172a] cursor-pointer"
                  >
                    <span className="truncate">{r.recommended_action?.replace(/_/g, " ") || "Workflow run"}</span>
                    <span className="badge badge-gray ml-2">{r.status}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-[12px] text-[#94a3b8]">No agent executions recorded yet.</p>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Priority Queue Table */}
      <div className="card bg-white overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 p-4 border-b border-[#e2e8f0]">
          <div className="flex items-center gap-2">
            <h3 className="text-[14px] font-semibold text-[#0f172a]">Priority Queue</h3>
            <span className="text-[12px] text-[#64748b]">({filteredTickets.length})</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="relative">
              <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#94a3b8]" />
              <input
                type="text"
                value={tableSearch}
                onChange={(e) => setTableSearch(e.target.value)}
                placeholder="Filter queue..."
                className="h-8 pl-8 pr-3 rounded-md border border-[#e2e8f0] text-[12.5px] focus:outline-none focus:border-[#2563eb]"
              />
            </div>
            <button
              onClick={() => navigate("/inbox")}
              className="btn-secondary py-1.5 px-3 text-[12px] flex items-center gap-1"
            >
              <Filter size={12} /> All Tickets
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-[#e2e8f0] bg-[#f8fafc] text-[11.5px] text-[#64748b] uppercase tracking-wider">
                <th className="px-4 py-2.5 font-medium">Ticket ID</th>
                <th className="px-4 py-2.5 font-medium">Subject</th>
                <th className="px-4 py-2.5 font-medium">Category</th>
                <th className="px-4 py-2.5 font-medium">Priority</th>
                <th className="px-4 py-2.5 font-medium">Assignee</th>
                <th className="px-4 py-2.5 font-medium">Last Updated</th>
              </tr>
            </thead>
            <tbody>
              {filteredTickets.length > 0 ? (
                filteredTickets.map((t: any) => (
                  <tr
                    key={t.id}
                    onClick={() => navigate(`/inbox/${t.id}`)}
                    className="border-b border-[#f1f5f9] hover:bg-[#f8fafc] cursor-pointer transition-colors"
                  >
                    <td className="px-4 py-3 text-[13px] text-[#2563eb] font-medium whitespace-nowrap">
                      {t.ticket_number}
                    </td>
                    <td className="px-4 py-3 text-[13px] text-[#0f172a] max-w-[280px] truncate">
                      {t.subject}
                    </td>
                    <td className="px-4 py-3">
                      <span className="badge badge-blue">{t.category?.replace(/_/g, " ")}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center gap-1.5 text-[12.5px] font-medium capitalize text-[#334155]">
                        <span
                          className="w-2 h-2 rounded-full"
                          style={{ background: PRIORITY_DOTS[t.priority] || "#64748b" }}
                        />
                        {t.priority}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-[12.5px] text-[#475569]">
                      {t.assignee_id ? t.assignee_id.slice(0, 8) : "Unassigned"}
                    </td>
                    <td className="px-4 py-3 text-[12px] text-[#64748b] whitespace-nowrap">
                      {t.updated_at ? new Date(t.updated_at).toLocaleDateString() : "—"}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-[13px] text-[#94a3b8]">
                    No tickets found in database. Run the SQL migration & seed script to populate tickets.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
