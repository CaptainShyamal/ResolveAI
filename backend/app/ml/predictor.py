"""
ResolveAI Unified Ticket Triage Predictor
Orchestrates category classification, sentiment analysis, and priority recommendation.
"""

import os
import joblib
import logging
from typing import Dict, Any, Optional

try:
    from app.ml.sentiment import analyze_sentiment
    from app.ml.priority_engine import determine_priority
    from app.ml.dataset_adapter import clean_ticket_text
except ImportError:
    from backend.app.ml.sentiment import analyze_sentiment
    from backend.app.ml.priority_engine import determine_priority
    from backend.app.ml.dataset_adapter import clean_ticket_text

logger = logging.getLogger(__name__)

_category_model = None


_DEFAULT_MODEL_PATH = os.path.abspath(
    os.path.join(os.path.dirname(__file__), "..", "..", "..", "models", "ticket_classifier.joblib")
)


def get_category_model(model_path: str = _DEFAULT_MODEL_PATH):
    """Loads the trained category classifier pipeline."""
    global _category_model
    if _category_model is None:
        if os.path.exists(model_path):
            try:
                _category_model = joblib.load(model_path)
                logger.info(f"Loaded category model from {model_path}")
            except Exception as e:
                logger.error(f"Failed to load category model from {model_path}: {e}")
                _category_model = False
        else:
            logger.warning(f"Category model not found at {model_path}. Triage will use rule fallback.")
            _category_model = False
    return _category_model


def predict_category(text: str) -> Dict[str, Any]:
    """Predicts ticket category and returns probability confidence."""
    if not text or len(text.strip()) < 5:
        return {
            "category": "other",
            "confidence": 0.5,
            "model_version": "1.0.0",
            "method": "fallback_short_text"
        }

    model = get_category_model()
    if model:
        try:
            pred_class = model.predict([text])[0]
            confidence = 0.5
            if hasattr(model, "predict_proba"):
                probs = model.predict_proba([text])[0]
                confidence = float(max(probs))

            return {
                "category": str(pred_class),
                "confidence": round(confidence, 4),
                "model_version": "1.0.0-logistic-regression",
                "method": "trained_model"
            }
        except Exception as e:
            logger.error(f"Error during category prediction: {e}")

    # Fallback keyword rules if model is not loaded
    lower = text.lower()
    if any(k in lower for k in ["bill", "payment", "charge", "invoice", "refund"]):
        cat = "billing_payment"
    elif any(k in lower for k in ["error", "bug", "crash", "install", "technical", "setup"]):
        cat = "technical_issue"
    elif any(k in lower for k in ["cancel", "subscription", "plan", "renewal"]):
        cat = "subscription"
    elif any(k in lower for k in ["feature", "product", "specs", "how does"]):
        cat = "product_question"
    else:
        cat = "other"

    return {
        "category": cat,
        "confidence": 0.6,
        "model_version": "1.0.0-keyword-fallback",
        "method": "rule_based_fallback"
    }


def triage_ticket(
    description: str,
    subject: str = "",
    product: str = ""
) -> Dict[str, Any]:
    """
    Executes full AI triage:
    1. Text cleaning & normalization
    2. Category classification + confidence
    3. Sentiment analysis + confidence
    4. Explainable priority recommendation
    """
    cleaned = clean_ticket_text(description, subject, product)

    # 1. Category
    cat_res = predict_category(cleaned)

    # 2. Sentiment
    sent_res = analyze_sentiment(cleaned)

    # 3. Priority
    prio_res = determine_priority(cleaned, sentiment=sent_res.get("sentiment", "neutral"))

    return {
        "category": cat_res["category"],
        "category_confidence": cat_res["confidence"],
        "category_method": cat_res["method"],
        "sentiment": sent_res["sentiment"],
        "sentiment_confidence": sent_res["confidence"],
        "sentiment_model": sent_res["model_name"],
        "priority": prio_res["priority"],
        "priority_reasoning": prio_res["reasoning"],
        "priority_method": prio_res["method"],
        "model_version": cat_res.get("model_version", "1.0.0"),
        "overall_ai_confidence": round((cat_res["confidence"] + sent_res["confidence"]) / 2, 4)
    }


if __name__ == "__main__":
    test_text = "I need an immediate refund. My payment was charged twice and the product is broken!"
    res = triage_ticket(description=test_text, subject="Billing Issue", product="Camera")
    print(res)
