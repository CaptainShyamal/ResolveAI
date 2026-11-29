"""
ResolveAI Sentiment Analysis Engine
Evaluates customer ticket sentiment with graceful fallback.
Adheres strictly to the specification in docs/03_DATA_AND_ML.md.
"""

import os
import logging
from typing import Dict, Any

logger = logging.getLogger(__name__)

_sentiment_pipeline = None
_tried_hf = False


def get_sentiment_pipeline():
    """Attempts to load cached Hugging Face model without blocking execution."""
    global _sentiment_pipeline, _tried_hf
    if _tried_hf:
        return _sentiment_pipeline

    _tried_hf = True
    # Only load if local_files_only succeeds to avoid network hang
    try:
        from transformers import pipeline
        model_name = "distilbert/distilbert-base-uncased-finetuned-sst-2-english"
        _sentiment_pipeline = pipeline(
            "sentiment-analysis",
            model=model_name,
            device=-1,
            model_kwargs={"local_files_only": True}
        )
        logger.info("Loaded local cached Hugging Face sentiment model.")
    except Exception:
        logger.info("Hugging Face model not fully cached locally. Using documented lexicon-sentiment fallback.")
        _sentiment_pipeline = False

    return _sentiment_pipeline


def analyze_sentiment(text: str) -> Dict[str, Any]:
    """
    Analyzes sentiment of ticket text.
    Returns:
        {
            "sentiment": "positive" | "negative" | "neutral",
            "confidence": float (0.0 to 1.0),
            "model_name": str,
            "is_fallback": bool
        }
    """
    if not text or not text.strip():
        return {
            "sentiment": "neutral",
            "confidence": 0.5,
            "model_name": "rule_based_fallback",
            "is_fallback": True,
            "note": "Empty ticket text"
        }

    pipeline = get_sentiment_pipeline()
    if pipeline:
        try:
            truncated = text[:500]
            result = pipeline(truncated)[0]
            label = result.get("label", "NEUTRAL").upper()
            score = float(result.get("score", 0.5))
            sentiment_map = {"POSITIVE": "positive", "NEGATIVE": "negative"}
            return {
                "sentiment": sentiment_map.get(label, "neutral"),
                "confidence": round(score, 4),
                "model_name": "distilbert/distilbert-base-uncased-finetuned-sst-2-english",
                "is_fallback": False
            }
        except Exception as e:
            logger.warning(f"Error executing HF sentiment pipeline: {e}")

    # Documented transparent lexical-sentiment engine
    lower = text.lower()
    negative_signals = [
        "broken", "fail", "terrible", "worst", "angry", "horrible", "refund",
        "frustrated", "bug", "scam", "unusable", "poor", "crash", "error", "damaged",
        "disappointed", "slow", "freeze", "stolen", "loss"
    ]
    positive_signals = [
        "great", "thank", "helpful", "good", "love", "awesome", "fixed",
        "resolved", "excellent", "fast", "pleased", "smooth", "perfect", "appreciate"
    ]

    neg_count = sum(1 for w in negative_signals if w in lower)
    pos_count = sum(1 for w in positive_signals if w in lower)

    if neg_count > pos_count:
        sentiment = "negative"
        confidence = min(0.65 + 0.08 * (neg_count - pos_count), 0.98)
    elif pos_count > neg_count:
        sentiment = "positive"
        confidence = min(0.65 + 0.08 * (pos_count - neg_count), 0.98)
    else:
        sentiment = "neutral"
        confidence = 0.55

    return {
        "sentiment": sentiment,
        "confidence": round(confidence, 4),
        "model_name": "lexicon_heuristic_fallback",
        "is_fallback": True
    }


if __name__ == "__main__":
    print(analyze_sentiment("I am extremely frustrated! My device broke down immediately."))
    print(analyze_sentiment("Thank you so much, the support team resolved everything quickly!"))
