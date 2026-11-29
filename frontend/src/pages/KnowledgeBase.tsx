import { useEffect, useState, useRef } from "react";
import {
  Upload, FileText, Trash2, Search, Send, BookOpen,
  CheckCircle, AlertCircle, Clock, Sparkles,
} from "lucide-react";
import { getDocuments, uploadDocument, deleteDocument, queryKnowledge, extractApiError } from "../lib/api";

export default function KnowledgeBase() {
  const [documents, setDocuments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [uploadSuccess, setUploadSuccess] = useState("");

  // RAG Q&A state
  const [question, setQuestion] = useState("");
  const [querying, setQuerying] = useState(false);
  const [answer, setAnswer] = useState<string | null>(null);
  const [sources, setSources] = useState<any[]>([]);
  const [queryError, setQueryError] = useState("");

  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchDocs = () => {
    setLoading(true);
    setLoadError("");
    getDocuments()
      .then((d) => setDocuments(d.documents || []))
      .catch((err) => {
        setDocuments([]);
        setLoadError(extractApiError(err, "Failed to load indexed documents."));
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchDocs();
  }, []);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const ext = file.name.split(".").pop()?.toLowerCase();
    if (!["pdf", "txt", "md"].includes(ext || "")) {
      setUploadError("Unsupported file type. Only PDF, TXT, and MD files are allowed.");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setUploadError("File exceeds the 10 MB size limit.");
      return;
    }

    setUploading(true);
    setUploadError("");
    setUploadSuccess("");

    try {
      const res = await uploadDocument(file);
      setUploadSuccess(`Indexed "${file.name}" (${res.chunks_created || 0} chunks).`);
      fetchDocs();
    } catch (err: any) {
      setUploadError(err?.response?.data?.detail || "Failed to upload and index document.");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleDelete = async (id: string, title: string) => {
    try {
      await deleteDocument(id);
      setUploadSuccess(`Deleted "${title}".`);
      fetchDocs();
    } catch {
      setUploadError("Failed to delete document.");
    }
  };

  const handleQuery = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!question.trim()) return;

    setQuerying(true);
    setQueryError("");
    setAnswer(null);
    setSources([]);

    try {
      const res = await queryKnowledge(question, 5);
      setAnswer(res.answer);
      setSources(res.sources || []);
    } catch (err: any) {
      setQueryError(err?.response?.data?.detail || "Failed to query knowledge base.");
    } finally {
      setQuerying(false);
    }
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-xl font-bold text-[#0f172a]">Knowledge Base</h1>
          <p className="text-[13px] text-[#64748b] mt-0.5">
            Upload company policies (PDF, TXT, MD) for semantic vector indexing and grounded RAG Q&A.
          </p>
        </div>

        <div>
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.txt,.md"
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            className="btn-primary flex items-center gap-2"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
          >
            <Upload size={15} />
            {uploading ? "Indexing..." : "Upload Policy Document"}
          </button>
        </div>
      </div>

      {loadError && (
        <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-[13px] flex items-center justify-between gap-2">
          <span className="flex items-center gap-2"><AlertCircle size={15} /> {loadError}</span>
          <button onClick={fetchDocs} className="btn-secondary py-1 px-2.5 text-[12px]">Retry</button>
        </div>
      )}
      {uploadError && (
        <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-[13px] flex items-center gap-2">
          <AlertCircle size={15} /> {uploadError}
        </div>
      )}
      {uploadSuccess && (
        <div className="mb-4 p-3 rounded-lg bg-green-50 border border-green-200 text-green-700 text-[13px] flex items-center gap-2">
          <CheckCircle size={15} /> {uploadSuccess}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Indexed Documents */}
        <div className="lg:col-span-5 card overflow-hidden flex flex-col">
          <div className="p-4 border-b border-[#e2e8f0] flex items-center justify-between bg-[#f8fafc]">
            <div className="flex items-center gap-2">
              <BookOpen size={16} className="text-[#2563eb]" />
              <h2 className="text-[14px] font-semibold text-[#0f172a]">Indexed Documents</h2>
            </div>
            <span className="text-[12px] text-[#64748b]">{documents.length} files</span>
          </div>

          <div className="divide-y divide-[#f1f5f9] flex-1 overflow-y-auto max-h-[540px]">
            {loading ? (
              <div className="p-10 text-center">
                <div className="animate-spin w-6 h-6 border-2 border-[#2563eb] border-t-transparent rounded-full mx-auto" />
              </div>
            ) : documents.length === 0 ? (
              <div className="p-10 text-center text-[13px] text-[#94a3b8]">
                No documents indexed yet. Upload a PDF, TXT, or MD file to get started.
              </div>
            ) : (
              documents.map((doc) => (
                <div key={doc.id} className="p-4 hover:bg-[#f8fafc] transition-colors flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-md bg-blue-50 text-[#2563eb] flex items-center justify-center flex-shrink-0 mt-0.5">
                      <FileText size={16} />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[13px] font-medium text-[#0f172a] truncate">{doc.title}</div>
                      <div className="text-[11px] text-[#64748b] mt-0.5 flex items-center gap-2">
                        <span>{doc.original_filename}</span>
                        <span>•</span>
                        <span>{doc.chunk_count} chunks</span>
                      </div>
                      <div className="mt-1.5">
                        {doc.status === "indexed" ? (
                          <span className="badge badge-green">Indexed</span>
                        ) : doc.status === "failed" ? (
                          <span className="badge badge-red">Failed</span>
                        ) : (
                          <span className="badge badge-yellow flex items-center gap-1 w-fit">
                            <Clock size={11} /> Processing
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={() => handleDelete(doc.id, doc.title)}
                    className="text-[#94a3b8] hover:text-red-600 p-1 rounded transition-colors"
                    title="Delete document"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Right: Grounded RAG Query Assistant */}
        <div className="lg:col-span-7 card p-5 flex flex-col">
          <div className="flex items-center gap-2 mb-1">
            <Search size={16} className="text-[#2563eb]" />
            <h2 className="text-[14px] font-semibold text-[#0f172a]">Policy RAG Query</h2>
          </div>
          <p className="text-[12px] text-[#64748b] mb-4">
            Ask a question. Answers are strictly grounded in your indexed documents with source citations.
          </p>

          <form onSubmit={handleQuery} className="flex gap-2 mb-5">
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="e.g., What is the refund eligibility window for defective items?"
              className="flex-1 h-10 px-3 rounded-md border border-[#e2e8f0] text-[13px] focus:outline-none focus:border-[#2563eb]"
            />
            <button type="submit" className="btn-primary flex items-center gap-1.5" disabled={querying || !question.trim()}>
              <Send size={14} />
              {querying ? "Searching..." : "Ask"}
            </button>
          </form>

          {queryError && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-[13px] mb-4">
              {queryError}
            </div>
          )}

          {answer ? (
            <div className="space-y-4 flex-1">
              <div className="bg-[#f8fafc] border border-[#e2e8f0] rounded-lg p-4">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-[#2563eb] mb-2">
                  Grounded Answer
                </div>
                <div className="text-[13px] text-[#0f172a] leading-relaxed whitespace-pre-wrap">
                  {answer}
                </div>
              </div>

              {sources.length > 0 && (
                <div>
                  <div className="text-[12px] font-semibold text-[#475569] mb-2">
                    Cited Sources ({sources.length})
                  </div>
                  <div className="space-y-2">
                    {sources.map((src, idx) => (
                      <div key={idx} className="p-3 rounded-md border border-[#e2e8f0] bg-white text-[12px]">
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-semibold text-[#0f172a]">{src.document_title}</span>
                          {src.similarity !== undefined && (
                            <span className="badge badge-blue">
                              {(src.similarity * 100).toFixed(0)}% match
                            </span>
                          )}
                        </div>
                        <p className="text-[#64748b] line-clamp-3">{src.excerpt}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center py-12 text-center border border-dashed border-[#e2e8f0] rounded-lg bg-[#f8fafc]/50">
              <Sparkles size={24} className="text-[#94a3b8] mb-2" />
              <p className="text-[13px] text-[#64748b] max-w-sm">
                Enter a policy or support question above to test semantic vector retrieval and grounded answer generation.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
