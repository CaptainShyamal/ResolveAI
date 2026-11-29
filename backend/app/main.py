"""
ResolveAI Backend Application — FastAPI Main Entry Point
"""
import os
import sys
import json
import uuid
import logging
from datetime import datetime, timezone
from typing import Optional, List, Dict, Any

from dotenv import load_dotenv
load_dotenv(os.path.join(os.path.dirname(os.path.dirname(__file__)), ".env"))

from fastapi import FastAPI, HTTPException, UploadFile, File, Form, Query, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field

# --- Supabase client ---
from supabase import create_client

SUPABASE_URL = os.environ.get("SUPABASE_URL", "")
SUPABASE_KEY = os.environ.get("SUPABASE_KEY", "")
supabase = create_client(SUPABASE_URL, SUPABASE_KEY) if SUPABASE_URL and SUPABASE_KEY else None

# --- Groq client ---
GROQ_API_KEY = os.environ.get("GROQ_API_KEY", "")
GROQ_MODEL = os.environ.get("GROQ_MODEL", "openai/gpt-oss-120b")

# --- App init ---
app = FastAPI(title="ResolveAI API", version="1.0.0", docs_url="/docs", redoc_url="/redoc")

APP_ENV = os.environ.get("APP_ENV", "development").lower()
FRONTEND_ORIGIN = os.environ.get("FRONTEND_ORIGIN", "http://localhost:5173")
_configured_origins = [o.strip() for o in FRONTEND_ORIGIN.split(",") if o.strip()]
_dev_origins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:4173",
    "http://127.0.0.1:4173",
    "http://localhost:3000",
    "http://127.0.0.1:3000",
]
ALLOWED_ORIGINS = (
    _configured_origins
    if APP_ENV == "production"
    else list(dict.fromkeys(_configured_origins + _dev_origins))
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

logger = logging.getLogger("resolveai")

# ========================================
# Pydantic Schemas
# ========================================

class TicketCreate(BaseModel):
    subject: str = Field(..., min_length=1, max_length=500)
    description: str = Field(..., min_length=1, max_length=10000)
    customer_name: Optional[str] = None
    customer_email: Optional[str] = None
    category: Optional[str] = "other"
    priority: Optional[str] = "medium"
    status: Optional[str] = "new"
    channel: Optional[str] = "Email"

class TicketUpdate(BaseModel):
    subject: Optional[str] = None
    description: Optional[str] = None
    category: Optional[str] = None
    priority: Optional[str] = None
    status: Optional[str] = None
    assignee_id: Optional[str] = None

class KnowledgeQuery(BaseModel):
    question: str = Field(..., min_length=1, max_length=2000)
    top_k: Optional[int] = 5

class AgentRunCreate(BaseModel):
    ticket_id: str

class ApprovalAction(BaseModel):
    decision: str = Field(..., pattern="^(approved|rejected)$")
    reviewer_note: Optional[str] = None

# ========================================
# Health Endpoint
# ========================================

MODEL_FILE_PATH = os.path.abspath(
    os.path.join(os.path.dirname(__file__), "..", "..", "models", "ticket_classifier.joblib")
)


@app.get("/health")
async def health():
    checks = {
        "status": "healthy",
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "supabase": "connected" if supabase else "not_configured",
        "groq": "configured" if GROQ_API_KEY else "not_configured",
        "ml_model": "loaded" if os.path.exists(MODEL_FILE_PATH) else "not_trained",
    }
    return checks

# ========================================
# Ticket Endpoints
# ========================================

@app.get("/api/v1/tickets")
async def list_tickets(
    search: Optional[str] = None,
    status: Optional[str] = None,
    priority: Optional[str] = None,
    priorities: Optional[str] = None,
    category: Optional[str] = None,
    sort_by: Optional[str] = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
):
    if not supabase:
        raise HTTPException(503, "Database not configured")
    try:
        query = supabase.table("tickets").select("*", count="exact")
        if search:
            query = query.or_(f"subject.ilike.%{search}%,description.ilike.%{search}%,ticket_number.ilike.%{search}%")
        if status:
            query = query.eq("status", status)
        if priority:
            query = query.eq("priority", priority)
        elif priorities:
            prio_list = [p.strip() for p in priorities.split(",") if p.strip()]
            if prio_list:
                query = query.in_("priority", prio_list)
        if category:
            query = query.eq("category", category)

        if sort_by == "priority":
            # Fetch matching rows and sort deterministically by severity then recency
            result = query.order("created_at", desc=True).execute()
            prio_rank = {"critical": 0, "high": 1, "medium": 2, "low": 3}
            all_rows = sorted(
                result.data or [],
                key=lambda r: (prio_rank.get(r.get("priority", "low"), 4)),
            )
            total = len(all_rows)
            offset = (page - 1) * page_size
            paged = all_rows[offset : offset + page_size]
            return {
                "tickets": paged,
                "total": total,
                "page": page,
                "page_size": page_size,
            }

        query = query.order("created_at", desc=True)
        offset = (page - 1) * page_size
        query = query.range(offset, offset + page_size - 1)
        result = query.execute()
        return {
            "tickets": result.data,
            "total": result.count if result.count is not None else len(result.data),
            "page": page,
            "page_size": page_size,
        }
    except Exception as e:
        raise HTTPException(500, f"Database query failed: {str(e)}")


@app.post("/api/v1/tickets")
async def create_ticket(ticket: TicketCreate):
    if not supabase:
        raise HTTPException(503, "Database not configured")
    try:
        ticket_number = f"TKT-{uuid.uuid4().hex[:8].upper()}"
        data = {
            "ticket_number": ticket_number,
            "subject": ticket.subject,
            "description": ticket.description,
            "customer_name": ticket.customer_name,
            "customer_email": ticket.customer_email,
            "category": ticket.category or "other",
            "priority": ticket.priority or "medium",
            "status": ticket.status or "new",
            "channel": ticket.channel or "Email",
            "source": "manual",
        }
        result = supabase.table("tickets").insert(data).execute()
        return {"ticket": result.data[0] if result.data else data}
    except Exception as e:
        raise HTTPException(500, f"Failed to create ticket: {str(e)}")


@app.get("/api/v1/tickets/{ticket_id}")
async def get_ticket(ticket_id: str):
    if not supabase:
        raise HTTPException(503, "Database not configured")
    try:
        result = supabase.table("tickets").select("*").eq("id", ticket_id).execute()
        if not result.data:
            raise HTTPException(404, "Ticket not found")
        return {"ticket": result.data[0]}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(500, str(e))


@app.patch("/api/v1/tickets/{ticket_id}")
async def update_ticket(ticket_id: str, update: TicketUpdate):
    if not supabase:
        raise HTTPException(503, "Database not configured")
    try:
        update_data = {k: v for k, v in update.model_dump().items() if v is not None}
        update_data["updated_at"] = datetime.now(timezone.utc).isoformat()
        result = supabase.table("tickets").update(update_data).eq("id", ticket_id).execute()
        if not result.data:
            raise HTTPException(404, "Ticket not found")
        return {"ticket": result.data[0]}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(500, str(e))


# ========================================
# ML Ticket Analysis
# ========================================

@app.post("/api/v1/tickets/{ticket_id}/analyze")
async def analyze_ticket(ticket_id: str):
    if not supabase:
        raise HTTPException(503, "Database not configured")
    # Get ticket
    result = supabase.table("tickets").select("*").eq("id", ticket_id).execute()
    if not result.data:
        raise HTTPException(404, "Ticket not found")
    ticket = result.data[0]

    # Run triage
    sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
    from app.ml.predictor import triage_ticket
    triage = triage_ticket(
        description=ticket.get("description", ""),
        subject=ticket.get("subject", ""),
        product=ticket.get("product_purchased", ""),
    )

    # Update ticket with predictions
    update_data = {
        "category": triage["category"],
        "priority": triage["priority"],
        "sentiment": triage["sentiment"],
        "ai_confidence": triage["overall_ai_confidence"],
        "model_version": triage.get("model_version", "1.0.0"),
        "updated_at": datetime.now(timezone.utc).isoformat(),
    }
    supabase.table("tickets").update(update_data).eq("id", ticket_id).execute()

    return {"analysis": triage, "ticket_id": ticket_id}


# ========================================
# Knowledge Base Endpoints
# ========================================

@app.get("/api/v1/knowledge/documents")
async def list_documents():
    if not supabase:
        raise HTTPException(503, "Database not configured")
    try:
        result = supabase.table("knowledge_documents").select("*").order("created_at", desc=True).execute()
        return {"documents": result.data}
    except Exception as e:
        raise HTTPException(500, str(e))


@app.post("/api/v1/knowledge/documents")
async def upload_document(file: UploadFile = File(...)):
    if not supabase:
        raise HTTPException(503, "Database not configured")

    ALLOWED_EXT = {".pdf", ".txt", ".md"}
    MAX_SIZE_MB = int(os.environ.get("MAX_UPLOAD_MB", "10"))

    filename = file.filename or "untitled"
    ext = os.path.splitext(filename)[1].lower()
    if ext not in ALLOWED_EXT:
        raise HTTPException(422, f"Unsupported file type '{ext}'. Allowed: {ALLOWED_EXT}")

    content = await file.read()
    if len(content) > MAX_SIZE_MB * 1024 * 1024:
        raise HTTPException(422, f"File too large. Maximum: {MAX_SIZE_MB}MB")

    # Save temporarily
    safe_name = f"{uuid.uuid4().hex}_{filename.replace(os.sep, '_')}"
    temp_dir = os.path.join(os.path.dirname(os.path.dirname(__file__)), "uploads")
    os.makedirs(temp_dir, exist_ok=True)
    temp_path = os.path.join(temp_dir, safe_name)
    with open(temp_path, "wb") as f:
        f.write(content)

    try:
        # Create document record
        doc_data = {
            "title": os.path.splitext(filename)[0],
            "original_filename": filename,
            "mime_type": file.content_type or "application/octet-stream",
            "file_size": len(content),
            "status": "processing",
            "chunk_count": 0,
        }
        doc_result = supabase.table("knowledge_documents").insert(doc_data).execute()
        doc_id = doc_result.data[0]["id"]

        # Extract text and chunk
        from app.rag.chunker import extract_text_from_file, chunk_text
        pages = extract_text_from_file(temp_path, filename)
        chunks = chunk_text(pages)

        if not chunks:
            supabase.table("knowledge_documents").update({"status": "failed", "chunk_count": 0}).eq("id", doc_id).execute()
            return {"document": doc_result.data[0], "message": "No extractable text found."}

        # Generate embeddings and store
        from app.rag.embeddings import generate_embeddings_batch
        texts = [c["content"] for c in chunks]
        embeddings = generate_embeddings_batch(texts)

        for i, (chunk, embedding) in enumerate(zip(chunks, embeddings)):
            chunk_data = {
                "document_id": doc_id,
                "chunk_index": i,
                "content": chunk["content"],
                "embedding": embedding,
                "metadata": json.dumps({"page": chunk.get("page", 1), "char_count": chunk.get("char_count", 0)}),
            }
            supabase.table("document_chunks").insert(chunk_data).execute()

        # Update document status
        supabase.table("knowledge_documents").update(
            {"status": "indexed", "chunk_count": len(chunks)}
        ).eq("id", doc_id).execute()

        return {
            "document": {**doc_result.data[0], "status": "indexed", "chunk_count": len(chunks)},
            "chunks_created": len(chunks),
        }
    except Exception as e:
        logger.error(f"Document ingestion failed: {e}")
        try:
            supabase.table("knowledge_documents").update({"status": "failed"}).eq("id", doc_id).execute()
        except:
            pass
        raise HTTPException(500, f"Document ingestion failed: {str(e)}")
    finally:
        if os.path.exists(temp_path):
            os.remove(temp_path)


@app.delete("/api/v1/knowledge/documents/{document_id}")
async def delete_document(document_id: str):
    if not supabase:
        raise HTTPException(503, "Database not configured")
    try:
        supabase.table("document_chunks").delete().eq("document_id", document_id).execute()
        supabase.table("knowledge_documents").delete().eq("id", document_id).execute()
        return {"deleted": True}
    except Exception as e:
        raise HTTPException(500, str(e))


def _retrieve_similar_chunks(query_text: str, top_k: int = 5, min_sim: float = 0.25) -> List[Dict[str, Any]]:
    """Retrieve semantically similar chunks via pgvector RPC with exact cosine fallback."""
    from app.rag.embeddings import generate_embedding

    query_emb = generate_embedding(query_text)
    result = supabase.rpc(
        "match_document_chunks",
        {"query_embedding": query_emb, "match_count": top_k},
    ).execute()
    chunks = result.data or []

    # Exact cosine fallback if ivfflat index returns 0 rows on small tables (< 100 rows)
    if not chunks:
        all_chunks_res = supabase.table("document_chunks").select(
            "id,document_id,content,metadata,embedding"
        ).execute()
        raw_chunks = all_chunks_res.data or []
        if raw_chunks:
            import numpy as np

            q_vec = np.array(query_emb, dtype=float)
            q_norm = np.linalg.norm(q_vec) or 1.0
            scored = []
            for rc in raw_chunks:
                emb = rc.get("embedding")
                if isinstance(emb, str):
                    emb = json.loads(emb)
                if emb:
                    d_vec = np.array(emb, dtype=float)
                    sim = float(np.dot(q_vec, d_vec) / (q_norm * (np.linalg.norm(d_vec) or 1.0)))
                    if sim >= min_sim:
                        scored.append({
                            "id": rc["id"],
                            "document_id": rc["document_id"],
                            "content": rc["content"],
                            "metadata": rc["metadata"],
                            "similarity": round(sim, 4),
                        })
            scored.sort(key=lambda x: x["similarity"], reverse=True)
            chunks = scored[:top_k]

    return chunks


@app.post("/api/v1/knowledge/query")
async def query_knowledge(query: KnowledgeQuery):
    if not supabase:
        raise HTTPException(503, "Database not configured")
    if not GROQ_API_KEY:
        raise HTTPException(503, "Groq API not configured")

    try:
        chunks = _retrieve_similar_chunks(query.question, top_k=query.top_k or 5)

        if not chunks:
            return {
                "answer": "The knowledge base does not contain sufficient information to answer this question.",
                "sources": [],
                "chunks_retrieved": 0,
            }

        # Get document titles
        doc_ids = list(set(c["document_id"] for c in chunks))
        docs_result = supabase.table("knowledge_documents").select("id,title").in_("id", doc_ids).execute()
        doc_map = {d["id"]: d["title"] for d in (docs_result.data or [])}

        # Build context
        context_parts = []
        sources = []
        for c in chunks:
            doc_title = doc_map.get(c["document_id"], "Unknown Document")
            context_parts.append(f"[Source: {doc_title}]\n{c['content']}")
            sources.append({
                "document_title": doc_title,
                "document_id": c["document_id"],
                "chunk_id": c["id"],
                "excerpt": c["content"][:300],
                "similarity": c.get("similarity", 0),
            })

        context = "\n\n---\n\n".join(context_parts)

        # Generate grounded answer via Groq
        from groq import Groq
        groq_client = Groq(api_key=GROQ_API_KEY)
        completion = groq_client.chat.completions.create(
            model=GROQ_MODEL,
            messages=[
                {
                    "role": "system",
                    "content": (
                        "You are a customer support knowledge assistant. Answer ONLY from the provided context. "
                        "If the context does not contain the answer, say so clearly. "
                        "Cite the source document title for each claim. Never invent policies or facts."
                    ),
                },
                {
                    "role": "user",
                    "content": f"Context:\n{context}\n\nQuestion: {query.question}",
                },
            ],
            temperature=0.2,
            max_tokens=1000,
        )

        answer = completion.choices[0].message.content

        return {
            "answer": answer,
            "sources": sources,
            "chunks_retrieved": len(chunks),
        }
    except Exception as e:
        logger.error(f"Knowledge query failed: {e}")
        raise HTTPException(500, f"Knowledge query failed: {str(e)}")


# ========================================
# Agent Run Endpoints
# ========================================

@app.post("/api/v1/agent/runs")
async def create_agent_run(body: AgentRunCreate):
    if not supabase:
        raise HTTPException(503, "Database not configured")
    if not GROQ_API_KEY:
        raise HTTPException(503, "Groq API not configured for agent workflow")

    # Fetch ticket
    ticket_result = supabase.table("tickets").select("*").eq("id", body.ticket_id).execute()
    if not ticket_result.data:
        raise HTTPException(404, "Ticket not found")
    ticket = ticket_result.data[0]

    try:
        # Step 1: Analyze ticket
        sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
        from app.ml.predictor import triage_ticket
        triage = triage_ticket(
            description=ticket.get("description", ""),
            subject=ticket.get("subject", ""),
        )

        reasoning_steps = [
            {"step": "load_ticket", "status": "completed", "detail": f"Loaded ticket {ticket['ticket_number']}"},
            {"step": "analyze_ticket", "status": "completed", "detail": f"Category: {triage['category']} ({triage['category_confidence']:.0%}), Sentiment: {triage['sentiment']}, Priority: {triage['priority']}"},
        ]

        # Step 2: Retrieve knowledge
        retrieved_sources = []
        try:
            chunks = _retrieve_similar_chunks(ticket.get("description", "")[:500], top_k=3)
            if chunks:
                doc_ids = list(set(c["document_id"] for c in chunks))
                docs = supabase.table("knowledge_documents").select("id,title").in_("id", doc_ids).execute()
                doc_map = {d["id"]: d["title"] for d in (docs.data or [])}
                for c in chunks:
                    retrieved_sources.append({
                        "document_title": doc_map.get(c["document_id"], "Unknown"),
                        "excerpt": c["content"][:200],
                        "similarity": c.get("similarity", 0),
                    })
                reasoning_steps.append({"step": "retrieve_knowledge", "status": "completed", "detail": f"Retrieved {len(chunks)} relevant policy chunks"})
            else:
                reasoning_steps.append({"step": "retrieve_knowledge", "status": "completed", "detail": "No relevant policy documents found"})
        except Exception:
            reasoning_steps.append({"step": "retrieve_knowledge", "status": "skipped", "detail": "Knowledge retrieval unavailable"})

        # Step 3: Mock system check
        reasoning_steps.append({
            "step": "check_mock_system", "status": "completed",
            "detail": f"[DEMO] Mock payment/order lookup for ticket {ticket['ticket_number']}: Status OK, no pending transactions."
        })

        # Step 4: Generate response draft via Groq
        context_text = "\n".join([s.get("excerpt", "") for s in retrieved_sources]) if retrieved_sources else "No policy context available."
        from groq import Groq
        groq_client = Groq(api_key=GROQ_API_KEY)
        completion = groq_client.chat.completions.create(
            model=GROQ_MODEL,
            messages=[
                {
                    "role": "system",
                    "content": (
                        "You are a customer support agent assistant. Draft a professional, empathetic response "
                        "to the customer's issue. Base your response on the provided policy context when available. "
                        "Be concise and actionable. Never promise real refunds or external actions."
                    ),
                },
                {
                    "role": "user",
                    "content": (
                        f"Ticket: {ticket.get('subject', '')}\n"
                        f"Description: {ticket.get('description', '')[:800]}\n"
                        f"Category: {triage['category']}\n"
                        f"Sentiment: {triage['sentiment']}\n"
                        f"Priority: {triage['priority']}\n\n"
                        f"Relevant Policy Context:\n{context_text}\n\n"
                        f"Draft a response and recommend an action."
                    ),
                },
            ],
            temperature=0.3,
            max_tokens=600,
        )
        response_draft = completion.choices[0].message.content
        reasoning_steps.append({"step": "draft_recommendation", "status": "completed", "detail": "Generated response draft and recommended action"})

        # Determine recommended action
        needs_escalation = triage["priority"] in ("critical", "high") and triage["sentiment"] == "negative"
        recommended_action = "escalate_to_supervisor" if needs_escalation else "send_response_and_resolve"
        reasoning_steps.append({
            "step": "request_human_approval", "status": "pending",
            "detail": f"Proposed action: {recommended_action}. Awaiting human review."
        })

        # Create agent run record
        run_data = {
            "ticket_id": body.ticket_id,
            "status": "pending_approval",
            "plan": json.dumps({"triage": triage}),
            "reasoning_steps": json.dumps(reasoning_steps),
            "retrieved_sources": json.dumps(retrieved_sources),
            "response_draft": response_draft,
            "recommended_action": recommended_action,
            "action_details": json.dumps({
                "category": triage["category"],
                "priority": triage["priority"],
                "sentiment": triage["sentiment"],
                "needs_escalation": needs_escalation,
            }),
        }
        run_result = supabase.table("agent_runs").insert(run_data).execute()
        run = run_result.data[0]

        # Create pending approval record
        approval_data = {
            "agent_run_id": run["id"],
            "decision": "pending",
        }
        supabase.table("approvals").insert(approval_data).execute()

        # Update ticket with analysis
        supabase.table("tickets").update({
            "category": triage["category"],
            "priority": triage["priority"],
            "sentiment": triage["sentiment"],
            "ai_confidence": triage["overall_ai_confidence"],
            "updated_at": datetime.now(timezone.utc).isoformat(),
        }).eq("id", body.ticket_id).execute()

        # Audit log
        supabase.table("audit_logs").insert({
            "action": "agent_run_created",
            "entity_type": "agent_run",
            "entity_id": run["id"],
            "details": json.dumps({"ticket_id": body.ticket_id, "recommended_action": recommended_action}),
        }).execute()

        return {"run": run}

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Agent run failed: {e}")
        raise HTTPException(500, f"Agent run failed: {str(e)}")


@app.get("/api/v1/agent/runs")
async def list_agent_runs():
    if not supabase:
        raise HTTPException(503, "Database not configured")
    try:
        result = supabase.table("agent_runs").select("*").order("created_at", desc=True).execute()
        return {"runs": result.data}
    except Exception as e:
        raise HTTPException(500, str(e))


@app.get("/api/v1/agent/runs/{run_id}")
async def get_agent_run(run_id: str):
    if not supabase:
        raise HTTPException(503, "Database not configured")
    try:
        run_result = supabase.table("agent_runs").select("*").eq("id", run_id).execute()
        if not run_result.data:
            raise HTTPException(404, "Agent run not found")
        approval_result = supabase.table("approvals").select("*").eq("agent_run_id", run_id).execute()
        return {"run": run_result.data[0], "approvals": approval_result.data}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(500, str(e))


@app.post("/api/v1/agent/runs/{run_id}/approve")
async def approve_run(run_id: str, body: ApprovalAction):
    if not supabase:
        raise HTTPException(503, "Database not configured")
    try:
        # Get the run
        run_result = supabase.table("agent_runs").select("*").eq("id", run_id).execute()
        if not run_result.data:
            raise HTTPException(404, "Agent run not found")
        run = run_result.data[0]

        if run["status"] not in ("pending_approval",):
            raise HTTPException(400, f"Run is not pending approval (status: {run['status']})")

        now = datetime.now(timezone.utc).isoformat()

        if body.decision == "approved":
            # Apply only allowlisted internal updates
            new_status = "completed"
            action_details = json.loads(run.get("action_details", "{}")) if isinstance(run.get("action_details"), str) else (run.get("action_details") or {})
            ticket_update = {"updated_at": now}
            if action_details.get("category"):
                ticket_update["category"] = action_details["category"]
            if action_details.get("priority"):
                ticket_update["priority"] = action_details["priority"]
            if action_details.get("sentiment"):
                ticket_update["sentiment"] = action_details["sentiment"]
            if run.get("recommended_action") == "send_response_and_resolve":
                ticket_update["status"] = "resolved"
                ticket_update["resolved_at"] = now
            elif run.get("recommended_action") == "escalate_to_supervisor":
                ticket_update["status"] = "in_progress"

            if run.get("ticket_id"):
                supabase.table("tickets").update(ticket_update).eq("id", run["ticket_id"]).execute()

        elif body.decision == "rejected":
            new_status = "rejected"
            # Do NOT apply any ticket changes on rejection

        # Update agent run
        supabase.table("agent_runs").update({
            "status": new_status,
            "completed_at": now,
        }).eq("id", run_id).execute()

        # Update approval record
        supabase.table("approvals").update({
            "decision": body.decision,
            "reviewer_note": body.reviewer_note,
            "decided_at": now,
        }).eq("agent_run_id", run_id).execute()

        # Audit log
        supabase.table("audit_logs").insert({
            "action": f"agent_run_{body.decision}",
            "entity_type": "agent_run",
            "entity_id": run_id,
            "details": json.dumps({"reviewer_note": body.reviewer_note, "decision": body.decision}),
        }).execute()

        return {"status": new_status, "decision": body.decision}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(500, str(e))


# ========================================
# Analytics Endpoints
# ========================================

def _apply_days_filter(query, days: Optional[int]):
    """Apply created_at >= now - days filter when a positive lookback window is requested."""
    if days is not None:
        from datetime import timedelta
        cutoff = (datetime.now(timezone.utc) - timedelta(days=days)).isoformat()
        query = query.gte("created_at", cutoff)
    return query


@app.get("/api/v1/analytics/overview")
async def analytics_overview(days: Optional[int] = Query(None, ge=1, le=3650)):
    if not supabase:
        raise HTTPException(503, "Database not configured")
    try:
        query = _apply_days_filter(
            supabase.table("tickets").select("id,status,priority,sentiment,category,created_at", count="exact"),
            days,
        )
        all_tickets = query.execute()
        tickets = all_tickets.data or []
        total = len(tickets)
        open_count = sum(1 for t in tickets if t.get("status") in ("new", "open", "in_progress", "pending_approval"))
        critical_count = sum(1 for t in tickets if t.get("priority") == "critical")
        resolved_count = sum(1 for t in tickets if t.get("status") in ("resolved", "closed"))

        # Pending approvals
        pending = supabase.table("approvals").select("id", count="exact").eq("decision", "pending").execute()
        pending_count = len(pending.data) if pending.data else 0

        return {
            "total_tickets": total,
            "open_tickets": open_count,
            "critical_tickets": critical_count,
            "resolved_tickets": resolved_count,
            "pending_approvals": pending_count,
        }
    except Exception as e:
        raise HTTPException(500, str(e))


@app.get("/api/v1/analytics/ticket-trends")
async def ticket_trends(days: Optional[int] = Query(None, ge=1, le=3650)):
    if not supabase:
        raise HTTPException(503, "Database not configured")
    try:
        query = _apply_days_filter(
            supabase.table("tickets").select("created_at").order("created_at"),
            days,
        )
        result = query.execute()
        tickets = result.data or []
        # Group by date
        daily = {}
        for t in tickets:
            date = t["created_at"][:10] if t.get("created_at") else "unknown"
            daily[date] = daily.get(date, 0) + 1
        trends = [{"date": k, "count": v} for k, v in sorted(daily.items())]
        return {"trends": trends}
    except Exception as e:
        raise HTTPException(500, str(e))


@app.get("/api/v1/analytics/category-breakdown")
async def category_breakdown(days: Optional[int] = Query(None, ge=1, le=3650)):
    if not supabase:
        raise HTTPException(503, "Database not configured")
    try:
        query = _apply_days_filter(supabase.table("tickets").select("category"), days)
        result = query.execute()
        counts = {}
        for t in (result.data or []):
            cat = t.get("category", "other")
            counts[cat] = counts.get(cat, 0) + 1
        return {"categories": [{"category": k, "count": v} for k, v in sorted(counts.items(), key=lambda x: -x[1])]}
    except Exception as e:
        raise HTTPException(500, str(e))


@app.get("/api/v1/analytics/sentiment-breakdown")
async def sentiment_breakdown(days: Optional[int] = Query(None, ge=1, le=3650)):
    if not supabase:
        raise HTTPException(503, "Database not configured")
    try:
        query = _apply_days_filter(supabase.table("tickets").select("sentiment"), days)
        result = query.execute()
        counts = {}
        for t in (result.data or []):
            s = t.get("sentiment", "unknown")
            counts[s] = counts.get(s, 0) + 1
        return {"sentiments": [{"sentiment": k, "count": v} for k, v in sorted(counts.items(), key=lambda x: -x[1])]}
    except Exception as e:
        raise HTTPException(500, str(e))


@app.get("/api/v1/analytics/model-metrics")
async def model_metrics():
    report_path = os.path.join(os.path.dirname(os.path.dirname(__file__)), "..", "models", "evaluation_report.json")
    if os.path.exists(report_path):
        with open(report_path, "r") as f:
            return json.load(f)
    return {"message": "Model evaluation report not available. Run training pipeline first."}


if __name__ == "__main__":
    import uvicorn
    port = int(os.environ.get("PORT", "8000"))
    uvicorn.run("app.main:app", host="0.0.0.0", port=port, reload=True)
