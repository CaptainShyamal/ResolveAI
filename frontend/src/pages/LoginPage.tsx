import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  ArrowLeft, CheckCircle, AlertCircle, Eye, EyeOff,
  Lock, Server, Shield,
} from "lucide-react";
import { getHealth } from "../lib/api";
import {
  DEMO_PROFILES, getSession, saveSession, type OperatorRole,
} from "../lib/auth";

export default function LoginPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const nextPath = searchParams.get("next") || "/overview";
  const isDemoShortcut = searchParams.get("demo") === "1";

  const [name, setName] = useState("Demo Admin");
  const [email, setEmail] = useState("admin@resolveai.demo");
  const [password, setPassword] = useState("resolveai-demo");
  const [role, setRole] = useState<OperatorRole>("admin");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [healthStatus, setHealthStatus] = useState<"checking" | "online" | "offline">("checking");

  useEffect(() => {
    const existing = getSession();
    if (existing && isDemoShortcut) {
      navigate(nextPath, { replace: true });
    }
  }, [isDemoShortcut, navigate, nextPath]);

  useEffect(() => {
    getHealth()
      .then((res) => {
        if (res?.status === "healthy") {
          setHealthStatus("online");
        } else {
          setHealthStatus("offline");
        }
      })
      .catch(() => setHealthStatus("offline"));
  }, []);

  const applyPreset = (preset: (typeof DEMO_PROFILES)[number]) => {
    setName(preset.name);
    setEmail(preset.email);
    setRole(preset.role);
    setPassword("resolveai-demo");
    setError("");
  };

  const completeSignIn = (opName: string, opEmail: string, opRole: OperatorRole) => {
    setSubmitting(true);
    saveSession({
      name: opName.trim(),
      email: opEmail.trim().toLowerCase(),
      role: opRole,
      signedInAt: new Date().toISOString(),
    });
    navigate(nextPath, { replace: true });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!name.trim()) {
      setError("Display name is required.");
      return;
    }
    if (!email.trim() || !email.includes("@")) {
      setError("Please enter a valid work email address.");
      return;
    }
    if (password.trim().length < 4) {
      setError("Access password must be at least 4 characters.");
      return;
    }
    completeSignIn(name, email, role);
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] flex flex-col justify-between">
      {/* Minimal Top Bar */}
      <div className="max-w-5xl w-full mx-auto px-4 sm:px-6 pt-6 flex items-center justify-between">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#475569] hover:text-[#0f172a]"
        >
          <ArrowLeft size={15} /> Back to ResolveAI
        </Link>

        <div className="inline-flex items-center gap-1.5 text-[12px] px-2.5 py-1 rounded-full border border-[#e2e8f0] bg-white">
          <Server size={12} className="text-[#64748b]" />
          {healthStatus === "checking" && (
            <span className="text-[#64748b]">Checking API status...</span>
          )}
          {healthStatus === "online" && (
            <span className="text-[#15803d] font-medium flex items-center gap-1">
              <CheckCircle size={12} /> Backend Connected
            </span>
          )}
          {healthStatus === "offline" && (
            <span className="text-[#a16207] font-medium flex items-center gap-1">
              <AlertCircle size={12} /> Backend sleeping or unreachable
            </span>
          )}
        </div>
      </div>

      {/* Main Centered Login Card */}
      <div className="max-w-md w-full mx-auto px-4 py-10">
        <div className="card bg-white p-6 sm:p-8 shadow-xs">
          <div className="flex items-center gap-2.5 mb-5">
            <div className="w-8 h-8 rounded-md bg-[#0f172a] flex items-center justify-center">
              <span className="text-white font-bold text-sm tracking-tight">R</span>
            </div>
            <div>
              <h1 className="text-[18px] font-bold text-[#0f172a] leading-tight">
                Sign in to ResolveAI
              </h1>
              <p className="text-[12px] text-[#64748b]">
                Demo Operator Workspace Authentication
              </p>
            </div>
          </div>

          {/* Quick Role Presets */}
          <div className="mb-5">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#64748b] mb-2">
              Quick Demo Profiles
            </div>
            <div className="grid grid-cols-3 gap-2">
              {DEMO_PROFILES.map((p) => (
                <button
                  key={p.role}
                  type="button"
                  onClick={() => applyPreset(p)}
                  className={`py-1.5 px-2 rounded-md border text-[12px] font-medium transition-colors ${
                    email === p.email && role === p.role
                      ? "bg-[#eff6ff] border-[#2563eb] text-[#1d4ed8]"
                      : "bg-white border-[#e2e8f0] text-[#475569] hover:bg-[#f8fafc]"
                  }`}
                >
                  {p.label.replace("Demo ", "").replace("Support ", "")}
                </button>
              ))}
            </div>
          </div>

          {error && (
            <div className="mb-4 p-3 rounded-md bg-red-50 border border-red-200 text-red-700 text-[12.5px] flex items-center gap-2">
              <AlertCircle size={14} className="flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-[12.5px] font-medium text-[#334155] mb-1">
                Operator Name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Demo Admin"
                className="w-full h-9 px-3 rounded-md border border-[#e2e8f0] text-[13px] focus:outline-none focus:border-[#2563eb]"
              />
            </div>

            <div>
              <label className="block text-[12.5px] font-medium text-[#334155] mb-1">
                Work Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@resolveai.demo"
                className="w-full h-9 px-3 rounded-md border border-[#e2e8f0] text-[13px] focus:outline-none focus:border-[#2563eb]"
              />
            </div>

            <div>
              <label className="block text-[12.5px] font-medium text-[#334155] mb-1">
                Workspace Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter demo password"
                  className="w-full h-9 pl-3 pr-9 rounded-md border border-[#e2e8f0] text-[13px] focus:outline-none focus:border-[#2563eb]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#94a3b8] hover:text-[#475569]"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-[12.5px] font-medium text-[#334155] mb-1">
                Operator Role
              </label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as OperatorRole)}
                className="w-full h-9 px-3 rounded-md border border-[#e2e8f0] text-[13px] text-[#334155] bg-white focus:outline-none focus:border-[#2563eb]"
              >
                <option value="admin">Admin (Full Access)</option>
                <option value="agent">Support Agent</option>
                <option value="analyst">Analyst (Read-Only)</option>
              </select>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="btn-primary w-full py-2.5 text-[13.5px] flex items-center justify-center gap-2"
            >
              <Lock size={14} />
              {submitting ? "Signing in..." : "Sign in to Dashboard"}
            </button>

            <button
              type="button"
              onClick={() => completeSignIn("Demo Admin", "admin@resolveai.demo", "admin")}
              className="btn-secondary w-full py-2 text-[13px]"
            >
              Quick Continue as Demo Admin
            </button>
          </form>

          <div className="mt-5 pt-4 border-t border-[#e2e8f0] flex items-start gap-2 text-[11.5px] text-[#64748b]">
            <Shield size={14} className="text-[#2563eb] flex-shrink-0 mt-0.5" />
            <span>
              Demo Mode sign-in establishes an operator workspace session. All API keys and
              Supabase credentials remain strictly server-side on FastAPI.
            </span>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="text-center pb-6 text-[12px] text-[#94a3b8]">
        ResolveAI Enterprise Customer Support Console
      </div>
    </div>
  );
}
