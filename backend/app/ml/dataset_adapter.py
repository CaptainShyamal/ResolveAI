"""
ResolveAI Dataset Adapter and Preprocessing Pipeline
Inspects, cleans, and adapts raw customer support ticket data.
"""

import re
import os
import pandas as pd
from typing import Dict, Any, Tuple


# Category mappings from raw Kaggle labels to ResolveAI canonical categories
CATEGORY_MAPPING = {
    "technical issue": "technical_issue",
    "billing inquiry": "billing_payment",
    "refund request": "billing_payment",
    "cancellation request": "subscription",
    "product inquiry": "product_question",
}

PRIORITY_MAPPING = {
    "low": "low",
    "medium": "medium",
    "high": "high",
    "critical": "critical",
}


def clean_ticket_text(description: str, subject: str = "", product: str = "") -> str:
    """Cleans ticket text, replaces placeholder tokens, and normalizes whitespace."""
    if not isinstance(description, str):
        description = ""
    if not isinstance(subject, str):
        subject = ""
    if not isinstance(product, str):
        product = ""

    # Replace template placeholder token {product_purchased}
    text = description.replace("{product_purchased}", product)
    full_text = f"{subject}. {text}".strip()

    # Normalize whitespace
    full_text = re.sub(r"\s+", " ", full_text)
    return full_text.strip()


def load_and_preprocess_dataset(
    raw_path: str = "data/raw/customer_support_tickets.csv",
    output_path: str = "data/processed/tickets_clean.csv",
) -> pd.DataFrame:
    """Loads raw dataset, performs validation, cleaning, and persists processed dataset."""
    if not os.path.exists(raw_path):
        raise FileNotFoundError(f"Raw dataset not found at {raw_path}")

    df = pd.read_csv(raw_path)

    # Clean text
    clean_texts = []
    clean_categories = []
    clean_priorities = []

    for _, row in df.iterrows():
        cleaned = clean_ticket_text(
            description=str(row.get("Ticket Description", "")),
            subject=str(row.get("Ticket Subject", "")),
            product=str(row.get("Product Purchased", "")),
        )
        clean_texts.append(cleaned)

        raw_type = str(row.get("Ticket Type", "")).strip().lower()
        mapped_cat = CATEGORY_MAPPING.get(raw_type, "other")
        clean_categories.append(mapped_cat)

        raw_prio = str(row.get("Ticket Priority", "")).strip().lower()
        mapped_prio = PRIORITY_MAPPING.get(raw_prio, "medium")
        clean_priorities.append(mapped_prio)

    df["clean_text"] = clean_texts
    df["canonical_category"] = clean_categories
    df["canonical_priority"] = clean_priorities

    # Remove any empty text records
    df = df[df["clean_text"].str.len() > 10].reset_index(drop=True)

    os.makedirs(os.path.dirname(output_path), exist_ok=True)
    df.to_csv(output_path, index=False)
    print(f"Dataset preprocessed: {len(df)} clean tickets written to {output_path}")
    return df


if __name__ == "__main__":
    load_and_preprocess_dataset()
