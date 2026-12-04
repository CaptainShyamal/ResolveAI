import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  CheckCircle, AlertCircle, Shield, Server,
  Database, Cpu, RefreshCw, User, LogOut,
} from "lucide-react";
import { getHealth, extractApiError } from "../lib/api";
import { clearSession, getSession, saveSession, type OperatorRole } from "../lib/auth";

export default function Settings() {
  const navigate = useNavigate();
  const session = getSession();
  const [health, setHealth] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [profileName, setProfileName] = useState(session?.name || "Demo Admin");
  const [profileRole, setProfileRole] = useState<OperatorRole>(session?.role || "admin");
  const [savedMsg, setSavedMsg] = useState("");

  const fetchHealth = () => {
    setLoading(true);
    setError("");
    getHealth()
      .then((d) => setHealth(d))
      .catch((err) => setError(extractApiError(err, "Backend API is unreachable.")))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchHealth();
  }, []);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    saveSession({
      name: profileName.trim() || "Demo Admin",
      email: session?.email || "admin@resolveai.demo",
      role: profileRole,
      signedInAt: session?.signedInAt || new Date().toISOString(),
    });
    setSavedMsg("Workspace operator preferences saved.");
    setTimeout(() => setSavedMsg(""), 3000);
  };

  const handleSignOut = () => {
    clearSession();
    navigate("/login", { replace: true });
  };

  return (
    <div className="max-w-4xl">
      <div className="mb-6">
        <h1 className="text-xl font-bold text-[#0f172a]">Settings</h1>
        <p className="text-[13px] text-[#64748b] mt-0.5">
          Manage user preferences, system health diagnostics, and integration status.
        </p>
      </div>

      <div className="space-y-5">
        {/* Profile Section */}
        <div className="card p-5">
          <div className="flex items-center gap-2 mb-4">
            <User size={16} className="text-[#2563eb]" />
            <h2 className="text-[14px] font-semibold text-[#0f172a]">Operator Profile (Demo Mode)</h2>
          </div>

          <form onSubmit={handleSaveProfile} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[12px] font-medium text-[#475569] mb-1">Display Name</label>
              <input
                type="text"
                value={profileName}
                onChange={(e) => setProfileName(e.target.value)}
                className="w-full h-9 px-3 rounded-md border border-[#e2e8f0] text-[13px] focus:outline-none focus:border-[#2563eb]"
              />
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[#475569] mb-1">Active Role</label>
              <select
                value={profileRole}
                onChange={(e) => setProfileRole(e.target.value as OperatorRole)}
                className="w-full h-9 px-3 rounded-md border border-[#e2e8f0] text-[13px] focus:outline-none"
              >
                <option value="admin">Admin (Full Access)</option>
                <option value="agent">Support Agent</option>
                <option value="analyst">Analyst (Read-Only)</option>
              </select>
            </div>
            <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-3 pt-2">
              <span className="text-[12px] text-green-600">{savedMsg}</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="btn-secondary text-red-600 hover:bg-red-50 flex items-center gap-1.5"
                >
                  <LogOut size={14} /> Sign out
                </button>
                <button type="submit" className="btn-primary">Save Preferences</button>
              </div>
            </div>
          </form>
        </div>

        {/* System Health & Integrations */}
        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Server size={16} className="text-[#2563eb]" />
              <h2 className="text-[14px] font-semibold text-[#0f172a]">System Health & Configuration Status</h2>
            </div>
            <button onClick={fetchHealth} className="btn-secondary py-1.5 px-3 flex items-center gap-1.5 text-[12px]">
              <RefreshCw size={13} className={loading ? "animate-spin" : ""} /> Refresh
            </button>
          </div>

          {error ? (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-[13px] flex items-center gap-2">
              <AlertCircle size={15} /> {error}
            </div>
          ) : health ? (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="p-4 rounded-lg border border-[#e2e8f0] bg-[#f8fafc]">
                <div className="flex items-center gap-2 text-[12px] text-[#64748b] mb-1">
                  <Database size={14} /> Supabase PostgreSQL
                </div>
                <div className="flex items-center gap-1.5 text-[14px] font-semibold text-[#0f172a]">
                  {health.supabase === "connected" ? (
                    <><CheckCircle size={15} className="text-green-600" /> Connected</>
                  ) : (
                    <><AlertCircle size={15} className="text-amber-600" /> {health.supabase}</>
                  )}
                </div>
              </div>

              <div className="p-4 rounded-lg border border-[#e2e8f0] bg-[#f8fafc]">
                <div className="flex items-center gap-2 text-[12px] text-[#64748b] mb-1">
                  <Cpu size={14} /> Groq LLM Inference
                </div>
                <div className="flex items-center gap-1.5 text-[14px] font-semibold text-[#0f172a]">
                  {health.groq === "configured" ? (
                    <><CheckCircle size={15} className="text-green-600" /> Configured</>
                  ) : (
                    <><AlertCircle size={15} className="text-amber-600" /> Not Configured</>
                  )}
                </div>
              </div>

              <div className="p-4 rounded-lg border border-[#e2e8f0] bg-[#f8fafc]">
                <div className="flex items-center gap-2 text-[12px] text-[#64748b] mb-1">
                  <Shield size={14} /> ML Category Model
                </div>
                <div className="flex items-center gap-1.5 text-[14px] font-semibold text-[#0f172a]">
                  {health.ml_model === "loaded" ? (
                    <><CheckCircle size={15} className="text-green-600" /> Loaded</>
                  ) : (
                    <><AlertCircle size={15} className="text-amber-600" /> {health.ml_model}</>
                  )}
                </div>
              </div>
            </div>
          ) : null}
        </div>

        {/* Security & Governance Notice */}
        <div className="card p-5">
          <div className="flex items-center gap-2 mb-2">
            <Shield size={16} className="text-[#0f172a]" />
            <h2 className="text-[14px] font-semibold text-[#0f172a]">Security & Governance Controls</h2>
          </div>
          <ul className="text-[13px] text-[#475569] space-y-1.5 list-disc pl-5">
            <li>All API keys (Groq, Supabase Service Key, HF Token) are strictly isolated to the FastAPI backend environment.</li>
            <li>Agent workflows operate in read-only / mock-tool mode for external actions and require explicit human approval before internal ticket mutations.</li>
            <li>Uploaded Knowledge Base files are validated for extension (PDF, TXT, MD), size (max 10 MB), and sanitized filenames.</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
