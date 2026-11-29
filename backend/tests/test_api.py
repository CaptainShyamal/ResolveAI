"""
ResolveAI Backend Unit & Integration Tests
"""
import os
import sys
import pytest
from fastapi.testclient import TestClient

# Ensure backend is on path
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

from app.main import app
from app.ml.predictor import triage_ticket, predict_category
from app.ml.sentiment import analyze_sentiment
from app.ml.priority_engine import determine_priority

client = TestClient(app)


def test_health_endpoint():
    resp = client.get("/health")
    assert resp.status_code == 200
    data = resp.json()
    assert data["status"] == "healthy"
    assert "ml_model" in data
    assert "groq" in data
    assert "supabase" in data


def test_model_metrics_endpoint():
    resp = client.get("/api/v1/analytics/model-metrics")
    assert resp.status_code == 200
    data = resp.json()
    assert "metrics" in data or "message" in data


def test_ml_prediction_valid_and_edge_cases():
    # Empty text
    empty_res = predict_category("")
    assert empty_res["category"] == "other"
    assert empty_res["method"] == "fallback_short_text"

    # Normal text
    res = triage_ticket(
        description="My credit card was charged twice for my monthly subscription and I need a refund ASAP.",
        subject="Double billing charge",
    )
    assert res["category"] in ["billing_payment", "subscription", "technical_issue", "product_question", "other"]
    assert 0.0 <= res["category_confidence"] <= 1.0
    assert res["sentiment"] in ["positive", "negative", "neutral"]
    assert res["priority"] in ["low", "medium", "high", "critical"]

    # Very long text
    long_text = "billing error " * 500
    long_res = triage_ticket(description=long_text, subject="Long ticket")
    assert long_res["category"] is not None
    assert long_res["sentiment"] in ["positive", "negative", "neutral"]


def test_sentiment_analysis():
    pos = analyze_sentiment("Thank you so much, great and fast support!")
    assert pos["sentiment"] == "positive"
    assert pos["confidence"] > 0.5

    neg = analyze_sentiment("Terrible experience, the device is broken and crashed immediately.")
    assert neg["sentiment"] == "negative"
    assert neg["confidence"] > 0.5

    empty = analyze_sentiment("   ")
    assert empty["sentiment"] == "neutral"


def test_priority_rules_engine():
    crit = determine_priority("Security breach detected! Unauthorized access on production.")
    assert crit["priority"] == "critical"
    assert crit["method"] == "rules_based_engine"

    low = determine_priority("Just a quick question about how to use the export feature.")
    assert low["priority"] == "low"


def test_ticket_validation_rejects_empty():
    resp = client.post("/api/v1/tickets", json={"subject": "", "description": ""})
    assert resp.status_code == 422


def test_approval_validation_rejects_invalid_decision():
    resp = client.post(
        "/api/v1/agent/runs/00000000-0000-0000-0000-000000000000/approve",
        json={"decision": "maybe"},
    )
    assert resp.status_code == 422


def test_upload_rejects_unsupported_extension():
    resp = client.post(
        "/api/v1/knowledge/documents",
        files={"file": ("malware.exe", b"binary", "application/octet-stream")},
    )
    # 422 if supabase configured, 503 if not configured
    assert resp.status_code in (422, 503)
