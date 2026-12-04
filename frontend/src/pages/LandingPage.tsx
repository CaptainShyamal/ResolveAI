import { Link, useNavigate } from "react-router-dom";
import {
  Inbox, Brain, BookOpen, Bot, BarChart3, ShieldCheck,
  ArrowRight, CheckCircle, FileText, Lock, Layers,
} from "lucide-react";
import { getSession } from "../lib/auth";

const CAPABILITIES = [
  {
    icon: Inbox,
    title: "Ticket Inbox & Triage",
    description:
      "Search, filter, paginate, and inspect customer support tickets with category, sentiment, priority, and SLA context.",
  },
  {
    icon: Brain,
    title: "ML & Rules Classification",
    description:
      "Combines TF-IDF + Logistic Regression classification, DistilBERT sentiment analysis, and deterministic priority rules.",
  },
  {
    icon: BookOpen,
    title: "Policy Knowledge Base RAG",
    description:
      "Ingests PDF, TXT, and Markdown policies into pgvector (384-dim embeddings) for cited answers with strict grounding.",
  },
  {
    icon: Bot,
    title: "Human-in-the-Loop Agent",
    description:
      "Drafts recommended responses and pauses at an explicit approval gate before applying allowlisted internal ticket updates.",
  },
  {
    icon: BarChart3,
    title: "Operations Analytics",
    description:
      "Tracks live ticket volume, category distribution, sentiment mix, and honest held-out classifier benchmark metrics.",
  },
  {
    icon: ShieldCheck,
    title: "Auditability & Secret Isolation",
    description:
      "Logs agent decisions to PostgreSQL audit tables while keeping Supabase, Groq, and Hugging Face credentials server-side only.",
  },
];

const WORKFLOW_STEPS = [
  {
    step: "01",
    title: "Ingest & Normalize",
    detail: "Tickets arrive via Inbox or database seed and are normalized for consistent triage.",
  },
  {
    step: "02",
    title: "Classify & Prioritize",
    detail: "ML category, DistilBERT sentiment, and explainable keyword priority rules run with confidence scores.",
  },
  {
    step: "03",
    title: "Retrieve Policy Context",
    detail: "Semantic vector search retrieves matching policy chunks and returns similarity scores and citations.",
  },
  {
    step: "04",
    title: "Approve Before Action",
    detail: "Operators review the response draft and approve or reject internal updates with full audit logging.",
  },
];

export default function LandingPage() {
  const navigate = useNavigate();
  const session = getSession();

  return (
    <div className="min-h-screen bg-[#ffffff] text-[#0f172a] flex flex-col">
      {/* Top Navigation */}
      <header className="sticky top-0 z-30 border-b border-[#e2e8f0] bg-white/95 backdrop-blur-xs">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-md bg-[#0f172a] flex items-center justify-center">
              <span className="text-white font-bold text-sm tracking-tight">R</span>
            </div>
            <span className="font-semibold text-[16px] text-[#0f172a] tracking-tight">
              ResolveAI
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-[13.5px] font-medium text-[#475569]">
            <a href="#platform" className="hover:text-[#0f172a] transition-colors">
              Platform
            </a>
            <a href="#workflow" className="hover:text-[#0f172a] transition-colors">
              Workflow
            </a>
            <a href="#governance" className="hover:text-[#0f172a] transition-colors">
              Governance
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            {session ? (
              <button
                onClick={() => navigate("/overview")}
                className="btn-primary text-[13.5px] flex items-center gap-1.5"
              >
                Open Dashboard <ArrowRight size={14} />
              </button>
            ) : (
              <>
                <Link
                  to="/login"
                  className="btn-secondary text-[13.5px] py-2 px-3.5"
                >
                  Sign in
                </Link>
                <button
                  onClick={() => navigate("/login?demo=1")}
                  className="btn-primary text-[13.5px] py-2 px-4 flex items-center gap-1.5"
                >
                  Launch Demo <ArrowRight size={14} />
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="border-b border-[#e2e8f0] bg-[#f8fafc]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-[#e2e8f0] bg-white text-[12px] font-medium text-[#334155]">
              <span className="w-2 h-2 rounded-full bg-[#2563eb]" />
              Enterprise Customer Support Intelligence
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-bold text-[#0f172a] leading-[1.15] tracking-tight">
              Support triage and policy RAG with human-in-the-loop control.
            </h1>

            <p className="text-[15px] text-[#475569] leading-relaxed max-w-xl">
              ResolveAI unifies ticket management, ML-assisted classification, grounded pgvector
              policy retrieval, and auditable agent approval workflows in a clean operational console.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                onClick={() => navigate(session ? "/overview" : "/login")}
                className="btn-primary px-5 py-2.5 text-[14px] flex items-center gap-2"
              >
                {session ? "Go to Dashboard" : "Sign in to Workspace"}
                <ArrowRight size={15} />
              </button>
              {!session && (
                <button
                  onClick={() => navigate("/login?demo=1")}
                  className="btn-secondary px-5 py-2.5 text-[14px]"
                >
                  Sign in as Demo Admin
                </button>
              )}
            </div>

            <div className="pt-2 flex flex-wrap items-center gap-x-6 gap-y-2 text-[12.5px] text-[#64748b]">
              <span className="flex items-center gap-1.5">
                <CheckCircle size={14} className="text-[#16a34a]" />
                Grounded source citations
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle size={14} className="text-[#16a34a]" />
                Explicit approval gate
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle size={14} className="text-[#16a34a]" />
                Server-side credential isolation
              </span>
            </div>
          </div>

          {/* Right: Clean Structured Workspace Preview */}
          <div className="lg:col-span-6">
            <div className="card bg-white border border-[#e2e8f0] shadow-sm overflow-hidden">
              <div className="px-4 py-3 border-b border-[#e2e8f0] bg-[#f8fafc] flex items-center justify-between">
                <div className="flex items-center gap-2 text-[12px] font-semibold text-[#0f172a]">
                  <Layers size={14} className="text-[#2563eb]" />
                  ResolveAI Operations Console
                </div>
                <span className="badge badge-green">Human Approval Active</span>
              </div>

              <div className="p-5 space-y-4">
                {/* Preview KPI row */}
                <div className="grid grid-cols-3 gap-3">
                  <div className="p-3 rounded-md border border-[#e2e8f0] bg-[#f8fafc]">
                    <div className="text-[11px] text-[#64748b]">Ticket Queue</div>
                    <div className="text-[18px] font-bold text-[#0f172a] mt-0.5">Live DB</div>
                  </div>
                  <div className="p-3 rounded-md border border-[#e2e8f0] bg-[#f8fafc]">
                    <div className="text-[11px] text-[#64748b]">RAG Grounding</div>
                    <div className="text-[18px] font-bold text-[#2563eb] mt-0.5">pgvector</div>
                  </div>
                  <div className="p-3 rounded-md border border-[#e2e8f0] bg-[#f8fafc]">
                    <div className="text-[11px] text-[#64748b]">Agent Gate</div>
                    <div className="text-[18px] font-bold text-[#0f172a] mt-0.5">HITL</div>
                  </div>
                </div>

                {/* Preview Agent Draft & Citation */}
                <div className="p-3.5 rounded-md border border-[#e2e8f0] bg-white space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[12px] font-semibold text-[#0f172a]">
                      Agent Triage & Policy Match
                    </span>
                    <span className="badge badge-yellow">pending approval</span>
                  </div>
                  <div className="text-[12px] text-[#475569] leading-relaxed">
                    Retrieved policy citation from{" "}
                    <span className="font-medium text-[#0f172a]">return_and_refund_policy.md</span>{" "}
                    and generated an editable draft response.
                  </div>
                  <div className="flex items-center gap-2 pt-1 text-[11.5px]">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#eff6ff] text-[#1d4ed8] font-medium">
                      <FileText size={11} /> Source Cited
                    </span>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#f1f5f9] text-[#475569] font-medium">
                      <Lock size={11} /> No unapproved mutations
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Capabilities Grid */}
      <section id="platform" className="py-16 bg-white border-b border-[#e2e8f0]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="max-w-2xl mb-10">
            <h2 className="text-[24px] font-bold text-[#0f172a] tracking-tight">
              Built for real support workflows
            </h2>
            <p className="text-[14px] text-[#64748b] mt-1.5">
              Every dashboard metric, policy citation, and workflow decision maps directly to
              verifiable backend endpoints and PostgreSQL records.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {CAPABILITIES.map((item) => (
              <div key={item.title} className="card p-5 bg-white">
                <div className="w-9 h-9 rounded-md border border-[#e2e8f0] bg-[#f8fafc] flex items-center justify-center text-[#2563eb] mb-3.5">
                  <item.icon size={18} />
                </div>
                <h3 className="text-[15px] font-semibold text-[#0f172a] mb-1.5">
                  {item.title}
                </h3>
                <p className="text-[13px] text-[#475569] leading-relaxed">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Workflow Section */}
      <section id="workflow" className="py-16 bg-[#f8fafc] border-b border-[#e2e8f0]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="max-w-2xl mb-10">
            <h2 className="text-[24px] font-bold text-[#0f172a] tracking-tight">
              End-to-end resolution pipeline
            </h2>
            <p className="text-[14px] text-[#64748b] mt-1.5">
              Structured orchestration across FastAPI, Scikit-learn, DistilBERT, MiniLM-L6-v2,
              and Groq LLM inference.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {WORKFLOW_STEPS.map((s) => (
              <div key={s.step} className="card p-5 bg-white">
                <div className="text-[12px] font-bold text-[#2563eb] mb-2">STEP {s.step}</div>
                <h3 className="text-[14.5px] font-semibold text-[#0f172a] mb-1.5">{s.title}</h3>
                <p className="text-[12.5px] text-[#475569] leading-relaxed">{s.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Governance & Transparency */}
      <section id="governance" className="py-14 bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="card p-6 lg:p-8 bg-[#f8fafc] flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
            <div className="max-w-2xl space-y-2">
              <div className="text-[12px] font-semibold uppercase tracking-wider text-[#2563eb]">
                Governance & Transparency
              </div>
              <h2 className="text-[20px] font-bold text-[#0f172a]">
                No fabricated metrics. No silent external actions.
              </h2>
              <p className="text-[13.5px] text-[#475569] leading-relaxed">
                ResolveAI surfaces actual held-out ML evaluation scores alongside rule-based priority
                reasoning, returns explicit uncertainty when policy documents lack context, and
                requires operator sign-off before mutating ticket status.
              </p>
            </div>
            <div className="flex-shrink-0">
              <button
                onClick={() => navigate(session ? "/overview" : "/login")}
                className="btn-primary px-5 py-2.5 text-[14px] flex items-center gap-2"
              >
                Enter Workspace <ArrowRight size={15} />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto border-t border-[#e2e8f0] bg-white py-6">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-wrap items-center justify-between gap-3 text-[12.5px] text-[#64748b]">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-[#0f172a]">ResolveAI</span>
            <span>·</span>
            <span>Enterprise Customer Support Platform</span>
          </div>
          <div className="flex items-center gap-5">
            <Link to="/login" className="hover:text-[#0f172a]">
              Sign in
            </Link>
            <a
              href="https://github.com/CaptainShyamal/ResolveAI"
              target="_blank"
              rel="noreferrer"
              className="hover:text-[#0f172a]"
            >
              GitHub
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
