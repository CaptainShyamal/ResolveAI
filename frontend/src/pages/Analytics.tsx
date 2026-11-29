import { useEffect, useState, useCallback } from "react";
import { useOutletContext } from "react-router-dom";
import { AlertTriangle, RefreshCw } from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell, Legend,
} from "recharts";
import {
  getTicketTrends, getCategoryBreakdown,
  getSentimentBreakdown, getModelMetrics, getAnalyticsOverview, extractApiError,
} from "../lib/api";

const COLORS = ["#2563eb", "#0f172a", "#16a34a", "#d97706", "#64748b"];

export default function Analytics() {
  const outletCtx = useOutletContext<{ dateRange?: string } | null>();
  const dateRange = outletCtx?.dateRange || "all";
  const days = dateRange === "7d" ? 7 : dateRange === "30d" ? 30 : undefined;

  const [overview, setOverview] = useState<any>(null);
  const [trends, setTrends] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [sentiments, setSentiments] = useState<any[]>([]);
  const [modelMetrics, setModelMetrics] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadAnalytics = useCallback(() => {
    setLoading(true);
    setError("");
    Promise.all([
      getAnalyticsOverview(days),
      getTicketTrends(days),
      getCategoryBreakdown(days),
      getSentimentBreakdown(days),
      getModelMetrics(),
    ])
      .then(([ov, tr, cat, sen, mm]) => {
        setOverview(ov);
        setTrends(tr?.trends || []);
        setCategories(cat?.categories || []);
        setSentiments(sen?.sentiments || []);
        setModelMetrics(mm);
      })
      .catch((err) => {
        setError(extractApiError(err, "Failed to load analytics data."));
      })
      .finally(() => {
        setLoading(false);
      });
  }, [days]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin w-8 h-8 border-2 border-[#2563eb] border-t-transparent rounded-full" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="card p-8 text-center">
        <AlertTriangle size={28} className="mx-auto mb-3 text-red-500" />
        <p className="text-[#0f172a] font-semibold">{error}</p>
        <button onClick={loadAnalytics} className="btn-secondary mt-4 inline-flex items-center gap-1.5 text-[13px]">
          <RefreshCw size={14} /> Retry
        </button>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-xl font-bold text-[#0f172a]">Analytics</h1>
        <p className="text-[13px] text-[#64748b] mt-0.5">
          Real-time metrics computed directly from stored support tickets and ML evaluation artifacts.
        </p>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="card p-4">
          <div className="text-[12px] text-[#64748b]">Total Tickets</div>
          <div className="text-2xl font-bold text-[#0f172a] mt-1">{overview?.total_tickets ?? 0}</div>
        </div>
        <div className="card p-4">
          <div className="text-[12px] text-[#64748b]">Open Queue</div>
          <div className="text-2xl font-bold text-[#0f172a] mt-1">{overview?.open_tickets ?? 0}</div>
        </div>
        <div className="card p-4">
          <div className="text-[12px] text-[#64748b]">Resolved Tickets</div>
          <div className="text-2xl font-bold text-[#16a34a] mt-1">{overview?.resolved_tickets ?? 0}</div>
        </div>
        <div className="card p-4">
          <div className="text-[12px] text-[#64748b]">Critical Severity</div>
          <div className="text-2xl font-bold text-[#dc2626] mt-1">{overview?.critical_tickets ?? 0}</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mb-6">
        {/* Category Distribution */}
        <div className="card p-5">
          <h3 className="text-[14px] font-semibold text-[#0f172a] mb-4">Tickets by Category</h3>
          {categories.length > 0 ? (
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={categories} layout="vertical" margin={{ left: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis type="number" tick={{ fontSize: 11, fill: "#64748b" }} />
                <YAxis
                  type="category"
                  dataKey="category"
                  width={120}
                  tick={{ fontSize: 11, fill: "#334155" }}
                  tickFormatter={(v) => v.replace(/_/g, " ")}
                />
                <Tooltip contentStyle={{ fontSize: 12, borderRadius: 6, border: "1px solid #e2e8f0" }} />
                <Bar dataKey="count" fill="#2563eb" radius={[0, 4, 4, 0]} barSize={22} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[260px] flex items-center justify-center text-[13px] text-[#94a3b8]">
              No category data available
            </div>
          )}
        </div>

        {/* Sentiment Distribution */}
        <div className="card p-5">
          <h3 className="text-[14px] font-semibold text-[#0f172a] mb-4">Sentiment Breakdown</h3>
          {sentiments.length > 0 ? (
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie
                  data={sentiments}
                  dataKey="count"
                  nameKey="sentiment"
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={90}
                  paddingAngle={3}
                >
                  {sentiments.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Legend formatter={(v: string) => <span className="text-xs capitalize text-[#475569]">{v}</span>} />
                <Tooltip contentStyle={{ fontSize: 12, borderRadius: 6, border: "1px solid #e2e8f0" }} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[260px] flex items-center justify-center text-[13px] text-[#94a3b8]">
              No sentiment data available
            </div>
          )}
        </div>
      </div>

      {/* Ticket Volume Over Time */}
      <div className="card p-5 mb-6">
        <h3 className="text-[14px] font-semibold text-[#0f172a] mb-4">Daily Ticket Volume</h3>
        {trends.length > 0 ? (
          <ResponsiveContainer width="100%" height={260}>
            <LineChart data={trends}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="date" tick={{ fontSize: 11, fill: "#64748b" }} tickFormatter={(v) => v.slice(5)} />
              <YAxis tick={{ fontSize: 11, fill: "#64748b" }} />
              <Tooltip contentStyle={{ fontSize: 12, borderRadius: 6, border: "1px solid #e2e8f0" }} />
              <Line type="monotone" dataKey="count" stroke="#0f172a" strokeWidth={2} dot={{ r: 3 }} />
            </LineChart>
          </ResponsiveContainer>
        ) : (
          <div className="h-[260px] flex items-center justify-center text-[13px] text-[#94a3b8]">
            No trend data available
          </div>
        )}
      </div>

      {/* ML Evaluation Table */}
      {modelMetrics?.metrics && (
        <div className="card p-5">
          <h3 className="text-[14px] font-semibold text-[#0f172a] mb-3">
            Classifier Benchmark ({modelMetrics.model_name})
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {Object.entries(modelMetrics.metrics).map(([k, v]: [string, any]) => (
              <div key={k} className="p-3 bg-[#f8fafc] rounded border border-[#e2e8f0]">
                <div className="text-[11px] text-[#64748b] uppercase">{k.replace(/_/g, " ")}</div>
                <div className="text-lg font-bold text-[#0f172a] mt-0.5">{(v * 100).toFixed(2)}%</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
