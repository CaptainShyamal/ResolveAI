import { useEffect, useState, useCallback } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Search, Plus, ChevronLeft, ChevronRight, AlertCircle, RefreshCw } from "lucide-react";
import { getTickets, createTicket, extractApiError } from "../lib/api";

const PRIORITY_COLORS: Record<string, string> = {
  critical: "badge-red", high: "badge-yellow", medium: "badge-blue", low: "badge-gray",
};
const STATUS_COLORS: Record<string, string> = {
  new: "badge-blue", open: "badge-yellow", in_progress: "badge-yellow",
  pending_approval: "badge-yellow", resolved: "badge-green", closed: "badge-green",
};
const SENTIMENT_COLORS: Record<string, string> = {
  positive: "badge-green", negative: "badge-red", neutral: "badge-gray", unknown: "badge-gray",
};

export default function Inbox() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const urlSearch = searchParams.get("search") || "";
  const [tickets, setTickets] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(15);
  const [search, setSearch] = useState(urlSearch);
  const [statusFilter, setStatusFilter] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showCreate, setShowCreate] = useState(false);

  useEffect(() => {
    setSearch(urlSearch);
    setPage(1);
  }, [urlSearch]);

  const fetchTickets = useCallback(() => {
    setLoading(true);
    setError("");
    const params: any = { page, page_size: pageSize };
    if (search) params.search = search;
    if (statusFilter) params.status = statusFilter;
    if (priorityFilter) params.priority = priorityFilter;
    if (categoryFilter) params.category = categoryFilter;
    getTickets(params)
      .then((data) => {
        setTickets(data.tickets || []);
        setTotal(data.total || 0);
      })
      .catch((err) => {
        setTickets([]);
        setTotal(0);
        setError(extractApiError(err, "Failed to load tickets."));
      })
      .finally(() => setLoading(false));
  }, [page, pageSize, search, statusFilter, priorityFilter, categoryFilter]);

  useEffect(() => { fetchTickets(); }, [fetchTickets]);

  const totalPages = Math.ceil(total / pageSize);

  return (
    <div>
      <div className="flex items-center justify-between mb-5">
        <div>
          <h1 className="text-xl font-bold text-[#0f172a]">Ticket Inbox</h1>
          <p className="text-[13px] text-[#64748b] mt-0.5">{total} total tickets</p>
        </div>
        <button className="btn-primary flex items-center gap-1.5" onClick={() => setShowCreate(true)}>
          <Plus size={15} /> New Ticket
        </button>
      </div>

      {/* Filters */}
      <div className="card p-4 mb-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#94a3b8]" />
          <input
            type="text" placeholder="Search tickets..." value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="w-full h-9 pl-9 pr-3 rounded-md border border-[#e2e8f0] text-[13px] focus:outline-none focus:border-[#2563eb]"
          />
        </div>
        <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
          className="h-9 px-3 rounded-md border border-[#e2e8f0] text-[13px] text-[#475569] focus:outline-none">
          <option value="">All Status</option>
          {["new","open","in_progress","pending_approval","resolved","closed"].map(s => (
            <option key={s} value={s}>{s.replace(/_/g," ")}</option>
          ))}
        </select>
        <select value={priorityFilter} onChange={(e) => { setPriorityFilter(e.target.value); setPage(1); }}
          className="h-9 px-3 rounded-md border border-[#e2e8f0] text-[13px] text-[#475569] focus:outline-none">
          <option value="">All Priority</option>
          {["low","medium","high","critical"].map(p => <option key={p} value={p}>{p}</option>)}
        </select>
        <select value={categoryFilter} onChange={(e) => { setCategoryFilter(e.target.value); setPage(1); }}
          className="h-9 px-3 rounded-md border border-[#e2e8f0] text-[13px] text-[#475569] focus:outline-none">
          <option value="">All Category</option>
          {["billing_payment","technical_issue","subscription","product_question","other"].map(c => (
            <option key={c} value={c}>{c.replace(/_/g," ")}</option>
          ))}
        </select>
      </div>

      {/* Error Banner */}
      {error && (
        <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-[13px] flex items-center justify-between gap-2">
          <span className="flex items-center gap-2"><AlertCircle size={15} /> {error}</span>
          <button onClick={fetchTickets} className="btn-secondary py-1 px-2.5 text-[12px] flex items-center gap-1">
            <RefreshCw size={12} /> Retry
          </button>
        </div>
      )}

      {/* Table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-[#e2e8f0] text-[12px] text-[#64748b] uppercase tracking-wider bg-[#f8fafc]">
                <th className="px-4 py-3 font-medium">Ticket</th>
                <th className="px-4 py-3 font-medium">Subject</th>
                <th className="px-4 py-3 font-medium">Category</th>
                <th className="px-4 py-3 font-medium">Priority</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Sentiment</th>
                <th className="px-4 py-3 font-medium">Created</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={7} className="px-4 py-12 text-center">
                  <div className="animate-spin w-6 h-6 border-2 border-[#2563eb] border-t-transparent rounded-full mx-auto" />
                </td></tr>
              ) : tickets.length === 0 ? (
                <tr><td colSpan={7} className="px-4 py-12 text-center text-[13px] text-[#94a3b8]">
                  No tickets found
                </td></tr>
              ) : (
                tickets.map((t) => (
                  <tr key={t.id} className="border-b border-[#f1f5f9] hover:bg-[#f8fafc] cursor-pointer transition-colors"
                    onClick={() => navigate(`/inbox/${t.id}`)}>
                    <td className="px-4 py-3 text-[13px] text-[#2563eb] font-medium whitespace-nowrap">{t.ticket_number}</td>
                    <td className="px-4 py-3 text-[13px] text-[#0f172a] max-w-[280px] truncate">{t.subject}</td>
                    <td className="px-4 py-3"><span className="badge badge-blue">{t.category?.replace(/_/g," ")}</span></td>
                    <td className="px-4 py-3"><span className={`badge ${PRIORITY_COLORS[t.priority] || "badge-gray"}`}>{t.priority}</span></td>
                    <td className="px-4 py-3"><span className={`badge ${STATUS_COLORS[t.status] || "badge-gray"}`}>{t.status?.replace(/_/g," ")}</span></td>
                    <td className="px-4 py-3"><span className={`badge ${SENTIMENT_COLORS[t.sentiment] || "badge-gray"}`}>{t.sentiment || "unknown"}</span></td>
                    <td className="px-4 py-3 text-[12px] text-[#64748b] whitespace-nowrap">{t.created_at ? new Date(t.created_at).toLocaleDateString() : "—"}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-[#e2e8f0]">
            <span className="text-[12px] text-[#64748b]">
              Page {page} of {totalPages} ({total} tickets)
            </span>
            <div className="flex gap-1.5">
              <button className="btn-secondary py-1.5 px-2.5" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>
                <ChevronLeft size={14} />
              </button>
              <button className="btn-secondary py-1.5 px-2.5" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Create Ticket Modal */}
      {showCreate && <CreateTicketModal onClose={() => setShowCreate(false)} onCreated={fetchTickets} />}
    </div>
  );
}

function CreateTicketModal({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("other");
  const [priority, setPriority] = useState("medium");
  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = () => {
    if (!subject.trim() || !description.trim()) {
      setError("Subject and description are required"); return;
    }
    setSaving(true);
    createTicket({ subject, description, category, priority, customer_name: customerName, customer_email: customerEmail })
      .then(() => { onCreated(); onClose(); })
      .catch((e) => setError(e?.response?.data?.detail || "Failed to create ticket"))
      .finally(() => setSaving(false));
  };

  return (
    <div className="fixed inset-0 bg-black/30 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded-lg shadow-xl w-full max-w-lg" onClick={e => e.stopPropagation()}>
        <div className="p-5 border-b border-[#e2e8f0]">
          <h2 className="text-[16px] font-semibold text-[#0f172a]">Create New Ticket</h2>
        </div>
        <div className="p-5 space-y-4">
          {error && <div className="text-[13px] text-red-600 bg-red-50 px-3 py-2 rounded">{error}</div>}
          <div>
            <label className="block text-[13px] font-medium text-[#334155] mb-1">Subject *</label>
            <input type="text" value={subject} onChange={e => setSubject(e.target.value)}
              className="w-full h-9 px-3 rounded-md border border-[#e2e8f0] text-[13px] focus:outline-none focus:border-[#2563eb]" />
          </div>
          <div>
            <label className="block text-[13px] font-medium text-[#334155] mb-1">Description *</label>
            <textarea value={description} onChange={e => setDescription(e.target.value)} rows={4}
              className="w-full px-3 py-2 rounded-md border border-[#e2e8f0] text-[13px] focus:outline-none focus:border-[#2563eb] resize-none" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[13px] font-medium text-[#334155] mb-1">Customer Name</label>
              <input type="text" value={customerName} onChange={e => setCustomerName(e.target.value)}
                className="w-full h-9 px-3 rounded-md border border-[#e2e8f0] text-[13px] focus:outline-none focus:border-[#2563eb]" />
            </div>
            <div>
              <label className="block text-[13px] font-medium text-[#334155] mb-1">Customer Email</label>
              <input type="email" value={customerEmail} onChange={e => setCustomerEmail(e.target.value)}
                className="w-full h-9 px-3 rounded-md border border-[#e2e8f0] text-[13px] focus:outline-none focus:border-[#2563eb]" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[13px] font-medium text-[#334155] mb-1">Category</label>
              <select value={category} onChange={e => setCategory(e.target.value)}
                className="w-full h-9 px-3 rounded-md border border-[#e2e8f0] text-[13px] focus:outline-none">
                {["other","billing_payment","technical_issue","subscription","product_question"].map(c => (
                  <option key={c} value={c}>{c.replace(/_/g," ")}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[13px] font-medium text-[#334155] mb-1">Priority</label>
              <select value={priority} onChange={e => setPriority(e.target.value)}
                className="w-full h-9 px-3 rounded-md border border-[#e2e8f0] text-[13px] focus:outline-none">
                {["low","medium","high","critical"].map(p => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
          </div>
        </div>
        <div className="p-5 border-t border-[#e2e8f0] flex justify-end gap-2">
          <button className="btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn-primary" onClick={handleSubmit} disabled={saving}>
            {saving ? "Creating..." : "Create Ticket"}
          </button>
        </div>
      </div>
    </div>
  );
}
