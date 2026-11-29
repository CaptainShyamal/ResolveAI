"""
ResolveAI Database Seed Script
Seeds the Supabase database with representative demo tickets from the Kaggle dataset.
Clearly labelled as demo data.
"""
import os
import sys
import json
import uuid
import random
from datetime import datetime, timedelta, timezone

from dotenv import load_dotenv
load_dotenv(os.path.join(os.path.dirname(__file__), "..", "backend", ".env"))

from supabase import create_client

SUPABASE_URL = os.environ.get("SUPABASE_URL", "")
SUPABASE_KEY = os.environ.get("SUPABASE_KEY", "")

if not SUPABASE_URL or not SUPABASE_KEY:
    print("ERROR: SUPABASE_URL and SUPABASE_KEY must be set in backend/.env")
    sys.exit(1)

supabase = create_client(SUPABASE_URL, SUPABASE_KEY)

# --- Category mapping ---
CATEGORY_MAP = {
    "Technical issue": "technical_issue",
    "Billing inquiry": "billing_payment",
    "Refund request": "billing_payment",
    "Cancellation request": "subscription",
    "Product inquiry": "product_question",
}

PRIORITIES = ["low", "medium", "high", "critical"]
STATUSES = ["new", "open", "in_progress", "resolved", "closed"]
SENTIMENTS = ["positive", "negative", "neutral"]
CHANNELS = ["Email", "Chat", "Phone", "Social media"]

DEMO_ASSIGNEES = [
    "Sarah Chen", "John Rodriguez", "Emily Park", "Michael Scott", "Lisa Wang",
    "David Kim", "Rachel Adams", "James Liu"
]


def mask_email(email: str) -> str:
    """Masks email for privacy: john@example.com -> j***@example.com"""
    if "@" not in email:
        return "demo@example.com"
    local, domain = email.split("@", 1)
    return f"{local[0]}***@{domain}"


def seed_demo_tickets(count: int = 100):
    """Seeds demo tickets from the Kaggle dataset."""
    import pandas as pd

    csv_path = os.path.join(os.path.dirname(__file__), "..", "data", "processed", "tickets_clean.csv")
    if not os.path.exists(csv_path):
        csv_path = os.path.join(os.path.dirname(__file__), "..", "data", "raw", "customer_support_tickets.csv")

    df = pd.read_csv(csv_path)
    sample = df.sample(n=min(count, len(df)), random_state=42).reset_index(drop=True)

    tickets = []
    base_date = datetime.now(timezone.utc) - timedelta(days=30)

    for i, row in sample.iterrows():
        raw_type = str(row.get("Ticket Type", row.get("canonical_category", "other"))).strip()
        category = CATEGORY_MAP.get(raw_type, row.get("canonical_category", "other"))

        raw_prio = str(row.get("Ticket Priority", row.get("canonical_priority", "medium"))).strip().lower()
        priority = raw_prio if raw_prio in PRIORITIES else "medium"

        clean_text = str(row.get("clean_text", row.get("Ticket Description", "")))
        subject = str(row.get("Ticket Subject", "Support Request"))
        product = str(row.get("Product Purchased", ""))

        # Replace placeholder tokens
        description = clean_text.replace("{product_purchased}", product)
        if len(description) < 10:
            description = f"Customer needs assistance with {product}. {subject}"

        created_at = (base_date + timedelta(hours=random.randint(0, 720))).isoformat()
        status = random.choice(STATUSES)
        sentiment = random.choice(SENTIMENTS)

        ticket = {
            "ticket_number": f"TKT-{(1000 + i):04d}",
            "subject": subject[:200],
            "description": description[:5000],
            "customer_name": str(row.get("Customer Name", f"Customer {i + 1}")),
            "customer_email": mask_email(str(row.get("Customer Email", f"user{i}@example.com"))),
            "product_purchased": product,
            "category": category,
            "priority": priority,
            "sentiment": sentiment,
            "status": status,
            "channel": str(row.get("Ticket Channel", random.choice(CHANNELS))),
            "source": "kaggle_demo_import",
            "created_at": created_at,
            "updated_at": created_at,
        }

        if status in ("resolved", "closed"):
            resolved_at = (datetime.fromisoformat(created_at.replace("Z", "+00:00")) + timedelta(hours=random.randint(1, 72))).isoformat()
            ticket["resolved_at"] = resolved_at

        tickets.append(ticket)

    # Check existing ticket numbers to prevent duplicates and report skipped count
    existing_res = supabase.table("tickets").select("ticket_number").execute()
    existing_nums = {r["ticket_number"] for r in (existing_res.data or [])}
    new_tickets = [t for t in tickets if t["ticket_number"] not in existing_nums]
    skipped = len(tickets) - len(new_tickets)

    if not new_tickets:
        print(f"All {len(tickets)} demo tickets already exist (skipped: {skipped}).")
        return 0

    # Insert in batches of 20
    batch_size = 20
    inserted = 0
    for start in range(0, len(new_tickets), batch_size):
        batch = new_tickets[start:start + batch_size]
        try:
            result = supabase.table("tickets").insert(batch).execute()
            inserted += len(result.data)
            print(f"  Inserted batch {start // batch_size + 1}: {len(result.data)} tickets")
        except Exception as e:
            print(f"  ERROR inserting batch {start // batch_size + 1}: {e}")
            for t in batch:
                try:
                    supabase.table("tickets").insert(t).execute()
                    inserted += 1
                except Exception as inner_e:
                    skipped += 1
                    print(f"    Skipped ticket {t['ticket_number']}: {inner_e}")

    print(f"\nTotal tickets seeded: {inserted} (skipped existing: {skipped})")
    return inserted


def seed_demo_profile():
    """Creates a demo admin profile if it does not already exist."""
    existing = supabase.table("profiles").select("id").eq("email", "admin@resolveai.demo").execute()
    if existing.data:
        print(f"Using existing profile: {existing.data[0]['id']}")
        return existing.data[0]["id"]
    try:
        profile = {
            "full_name": "Demo Admin",
            "email": "admin@resolveai.demo",
            "role": "admin",
        }
        result = supabase.table("profiles").insert(profile).execute()
        print(f"Created demo profile: {result.data[0]['id']}")
        return result.data[0]["id"]
    except Exception as e:
        print(f"Profile creation note: {e}")
        return None


if __name__ == "__main__":
    print("=" * 60)
    print("ResolveAI Database Seeder")
    print("=" * 60)

    print("\n1. Creating demo profile...")
    profile_id = seed_demo_profile()

    print("\n2. Seeding demo tickets...")
    seed_demo_tickets(100)

    print("\nDone! Database seeded with demo data.")
