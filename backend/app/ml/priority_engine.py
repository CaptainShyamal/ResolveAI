"""
ResolveAI Explainable Priority Engine
Computes recommended priority and human-readable explanation using deterministic rules,
urgency keyword analysis, and sentiment modifier.
"""

from typing import Dict, Any, List


URGENCY_KEYWORDS_CRITICAL = [
    "security breach", "data leak", "hacked", "stolen", "vulnerability",
    "production down", "outage", "system down", "emergency", "fatal error",
    "legal action", "lawsuit", "unauthorized access"
]

URGENCY_KEYWORDS_HIGH = [
    "urgent", "critical", "immediately", "asap", "cannot login", "blocked",
    "billing error", "overcharged", "card charged twice", "payment failed",
    "delivery failed", "broken device", "smoke", "fire", "deadline"
]

URGENCY_KEYWORDS_LOW = [
    "inquiry", "question", "feedback", "suggestion", "how to", "curious",
    "information", "guide", "minor", "cosmetic", "typo"
]


def determine_priority(text: str, sentiment: str = "neutral") -> Dict[str, Any]:
    """
    Computes priority recommendation based on documented rules and linguistic features.
    Returns:
        {
            "priority": "low" | "medium" | "high" | "critical",
            "reasoning": str,
            "matched_keywords": List[str],
            "method": "rules_based_engine"
        }
    """
    if not text:
        return {
            "priority": "medium",
            "reasoning": "Default priority assigned due to empty ticket text.",
            "matched_keywords": [],
            "method": "rules_based_engine"
        }

    lower_text = text.lower()
    matched_crit = [kw for kw in URGENCY_KEYWORDS_CRITICAL if kw in lower_text]
    matched_high = [kw for kw in URGENCY_KEYWORDS_HIGH if kw in lower_text]
    matched_low = [kw for kw in URGENCY_KEYWORDS_LOW if kw in lower_text]

    if matched_crit:
        priority = "critical"
        reasoning = f"Flagged as CRITICAL due to critical severity terms: {', '.join(matched_crit)}."
        matched = matched_crit
    elif matched_high:
        priority = "high"
        reasoning = f"Flagged as HIGH priority due to urgency markers: {', '.join(matched_high)}."
        matched = matched_high
    elif matched_low and not matched_high:
        priority = "low"
        reasoning = f"Categorized as LOW priority due to informational indicators: {', '.join(matched_low)}."
        matched = matched_low
    else:
        # Default priority is medium; upgrade to high if customer sentiment is severely negative
        if sentiment == "negative":
            priority = "high"
            reasoning = "Assigned HIGH priority due to negative customer sentiment requiring accelerated handling."
            matched = ["negative_sentiment_escalation"]
        else:
            priority = "medium"
            reasoning = "Standard priority based on general operational triage."
            matched = []

    return {
        "priority": priority,
        "reasoning": reasoning,
        "matched_keywords": matched,
        "method": "rules_based_engine"
    }


if __name__ == "__main__":
    print(determine_priority("System outage! Our entire production server is down."))
    print(determine_priority("Just a quick question about product features."))
    print(determine_priority("I am very upset, the invoice was charged twice.", sentiment="negative"))
