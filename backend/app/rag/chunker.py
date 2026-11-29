"""
ResolveAI Document Ingestion & Chunking Service
Parses TXT, Markdown, and PDF documents and generates overlapping chunks with metadata.
"""

import os
import re
from typing import List, Dict, Any


def extract_text_from_file(file_path: str, filename: str) -> List[Dict[str, Any]]:
    """
    Extracts text from supported file types.
    Returns list of page/section dicts: [{'page': int, 'text': str}]
    """
    ext = os.path.splitext(filename)[1].lower()

    if ext in [".txt", ".md"]:
        with open(file_path, "r", encoding="utf-8", errors="ignore") as f:
            content = f.read()
        return [{"page": 1, "text": content}]

    elif ext == ".pdf":
        pages = []
        try:
            import pypdf
            reader = pypdf.PdfReader(file_path)
            for idx, page in enumerate(reader.pages):
                page_text = page.extract_text() or ""
                pages.append({"page": idx + 1, "text": page_text})
        except Exception as e:
            # Fallback if pypdf has issues
            pages.append({"page": 1, "text": f"Error extracting PDF: {e}"})
        return pages

    else:
        raise ValueError(f"Unsupported file format: {ext}. Only PDF, TXT, and MD are supported.")


def chunk_text(
    pages: List[Dict[str, Any]],
    chunk_size: int = 800,
    chunk_overlap: int = 150
) -> List[Dict[str, Any]]:
    """
    Splits document text into overlapping chunks with metadata.
    """
    chunks = []
    chunk_index = 0

    for p in pages:
        page_num = p.get("page", 1)
        raw_text = p.get("text", "")
        # Normalize whitespace
        clean = re.sub(r"\s+", " ", raw_text).strip()
        if len(clean) < 20:
            continue

        start = 0
        while start < len(clean):
            end = min(start + chunk_size, len(clean))
            # Try to break at a sentence or word boundary if possible
            if end < len(clean):
                boundary = clean.rfind(". ", start, end)
                if boundary > start + chunk_size // 2:
                    end = boundary + 1

            chunk_content = clean[start:end].strip()
            if len(chunk_content) >= 20:
                chunks.append({
                    "chunk_index": chunk_index,
                    "page": page_num,
                    "content": chunk_content,
                    "char_count": len(chunk_content)
                })
                chunk_index += 1

            start += chunk_size - chunk_overlap
            if start >= end:
                break

    return chunks
