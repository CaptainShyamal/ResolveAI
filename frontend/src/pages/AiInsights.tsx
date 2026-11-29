import { useEffect, useState, useCallback } from "react";
import { Brain, TrendingUp, AlertTriangle, CheckCircle, Cpu, RefreshCw } from "lucide-react";
import { getAnalyticsOverview, getModelMetrics, getHealth, extractApiError } from "../lib/api";

export default function AiInsights() {
  const [overview, setOverview] = useState<any>(null);
  const [modelMetrics, setModelMetrics] = useState<any>(null);
  const [health, setHealth] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadData = useCallback(() => {
    setLoading(true);
    setError("");
    Promise.all([
      getAnalyticsOverview(),
      getModelMetrics(),
      getHealth(),
    ])
      .then(([ov, mm, hl]) => {
        setOverview(ov);
        setModelMetrics(mm);
        setHealth(hl);
      })
      .catch((err) => {
        setError(extractApiError(err, "Failed to load AI Insights from backend."));
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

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
        <button onClick={loadData} className="btn-secondary mt-4 inline-flex items-center gap-1.5 text-[13px]">
          <RefreshCw size={14} /> Retry
        </button>
      </div>
    );
  }

  const metrics = modelMetrics?.metrics;
  const isModelLoaded = health?.ml_model === "loaded";
  const isGroqConfigured = health?.groq === "configured";

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-xl font-bold text-[#0f172a]">AI Insights</h1>
        <p className="text-[13px] text-[#64748b] mt-0.5">
          Model availability, held-out evaluation benchmarks, and Groq LLM status.
        </p>
      </div>

      {/* AI Operations Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="card p-5">
          <div className="flex items-center gap-2 mb-2">
            <Brain size={18} className="text-[#2563eb]" />
            <span className="text-[13px] font-medium text-[#64748b]">Model Availability</span>
          </div>
          <div className="flex items-center gap-2">
            {isModelLoaded ? (
              <CheckCircle size={15} className="text-green-600" />
            ) : (
              <AlertTriangle size={15} className="text-amber-500" />
            )}
            <span className="text-[14px] font-semibold text-[#0f172a]">
              {isModelLoaded ? "Loaded" : "Not Loaded"}
            </span>
          </div>
          <p className="text-[11px] text-[#94a3b8] mt-1">
            {isModelLoaded
              ? "Artifact serialized & loaded (see evaluation below)"
              : "TF-IDF + Logistic Regression artifact missing"}
          </p>
        </div>

        <div className="card p-5">
          <div className="flex items-center gap-2 mb-2">
            <TrendingUp size={18} className="text-amber-600" />
            <span className="text-[13px] font-medium text-[#64748b]">Held-Out Accuracy</span>
          </div>
          <div className="text-2xl font-bold text-[#0f172a]">
            {metrics?.accuracy != null ? `${(metrics.accuracy * 100).toFixed(1)}%` : "Not evaluated"}
          </div>
          <p className="text-[11px] text-amber-700 mt-1">
            {metrics?.accuracy != null
              ? "Low separability on synthetic Kaggle data"
              : "Run evaluation pipeline to generate metrics"}
          </p>
        </div>

        <div className="card p-5">
          <div className="flex items-center gap-2 mb-2">
            <Cpu size={18} className="text-[#2563eb]" />
            <span className="text-[13px] font-medium text-[#64748b]">Groq RAG Engine</span>
          </div>
          <div className="flex items-center gap-2">
            {isGroqConfigured ? (
              <CheckCircle size={15} className="text-green-600" />
            ) : (
              <AlertTriangle size={15} className="text-amber-500" />
            )}
            <span className="text-[14px] font-semibold text-[#0f172a]">
              {isGroqConfigured ? "Configured" : "Not configured"}
            </span>
          </div>
          <p className="text-[11px] text-[#94a3b8] mt-1">Backend server-side LLM inference</p>
        </div>

        <div className="card p-5">
          <div className="flex items-center gap-2 mb-2">
            <AlertTriangle size={18} className="text-amber-500" />
            <span className="text-[13px] font-medium text-[#64748b]">Pending Approvals</span>
          </div>
          <div className="text-2xl font-bold text-[#0f172a]">
            {overview?.pending_approvals ?? 0}
          </div>
          <p className="text-[11px] text-[#94a3b8] mt-1">Agent actions awaiting review</p>
        </div>
      </div>

      {/* Model Evaluation Card */}
      {modelMetrics && !modelMetrics.message && (
        <div className="card p-5 mb-6">
          <h3 className="text-[14px] font-semibold text-[#0f172a] mb-4">Model Evaluation Report</h3>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            {[
              { label: "Accuracy", value: metrics?.accuracy },
              { label: "Precision (Macro)", value: metrics?.precision_macro },
              { label: "Recall (Macro)", value: metrics?.recall_macro },
              { label: "F1 Macro", value: metrics?.f1_macro },
              { label: "F1 Weighted", value: metrics?.f1_weighted },
            ].map(({ label, value }) => (
              <div key={label} className="bg-[#f8fafc] rounded-lg p-3 text-center">
                <div className="text-[11px] text-[#64748b] mb-1">{label}</div>
                <div className="text-[18px] font-bold text-[#0f172a]">
                  {value != null ? `${(value * 100).toFixed(1)}%` : "—"}
                </div>
              </div>
            ))}
          </div>

          {/* Baseline comparison */}
          {modelMetrics.baseline_comparison && (
            <div className="mt-4 bg-blue-50 border border-blue-100 rounded-lg p-3 text-[12px] text-blue-800">
              <strong>Baseline Comparison:</strong> {modelMetrics.baseline_comparison.model} achieved{" "}
              {(modelMetrics.baseline_comparison.accuracy * 100).toFixed(1)}% accuracy and{" "}
              {(modelMetrics.baseline_comparison.f1_macro * 100).toFixed(1)}% macro-F1
            </div>
          )}

          {/* Model info */}
          <div className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-3 text-[12px]">
            <div><span className="text-[#64748b]">Model: </span><span className="text-[#0f172a]">{modelMetrics.model_name}</span></div>
            <div><span className="text-[#64748b]">Version: </span><span className="text-[#0f172a]">{modelMetrics.model_version}</span></div>
            <div><span className="text-[#64748b]">Train samples: </span><span className="text-[#0f172a]">{modelMetrics.train_samples}</span></div>
            <div><span className="text-[#64748b]">Test samples: </span><span className="text-[#0f172a]">{modelMetrics.test_samples}</span></div>
          </div>
        </div>
      )}

      {/* Limitations */}
      <div className="card p-5">
        <h3 className="text-[14px] font-semibold text-[#0f172a] mb-3">Model Transparency Notes</h3>
        <div className="space-y-2 text-[13px] text-[#475569]">
          <p>• <strong>Category Classifier:</strong> Trained TF-IDF + Logistic Regression on Kaggle customer support ticket dataset. Performance is limited by synthetic training data quality.</p>
          <p>• <strong>Sentiment Analysis:</strong> Uses pretrained DistilBERT (SST-2 English positive/negative). This is not a comprehensive customer emotion classifier — it distinguishes positive vs negative text tone only.</p>
          <p>• <strong>Priority Engine:</strong> Uses a documented rules-based keyword analysis system, not a trained ML model. Clearly labelled as rules-based.</p>
          <p>• <strong>RAG Answers:</strong> Generated by Groq LLM grounded strictly in retrieved document context. Never invents policies.</p>
          <p>• <strong>Agent Actions:</strong> All proposed actions require explicit human approval before execution. No real refunds, emails, or external side effects.</p>
        </div>
      </div>
    </div>
  );
}
