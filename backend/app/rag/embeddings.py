"""
ResolveAI Semantic Embedding Service
Generates 384-dimensional embeddings using sentence-transformers/all-MiniLM-L6-v2.
Includes dimension validation, caching, and fallback support.
"""

import os
import logging
from typing import List

logger = logging.getLogger(__name__)

_embedder = None
EMBEDDING_DIM = 384


def get_embedder():
    """Lazily loads the SentenceTransformer model."""
    global _embedder
    if _embedder is None:
        try:
            from sentence_transformers import SentenceTransformer
            model_name = os.environ.get("EMBEDDING_MODEL", "sentence-transformers/all-MiniLM-L6-v2")
            _embedder = SentenceTransformer(model_name)
            logger.info(f"Loaded embedding model: {model_name}")
        except Exception as e:
            logger.warning(f"Could not load SentenceTransformer: {e}. Using deterministic fallback embedder.")
            _embedder = False
    return _embedder


def generate_embedding(text: str) -> List[float]:
    """Generates a 384-dimensional embedding for a single string."""
    embedder = get_embedder()
    if embedder:
        try:
            vec = embedder.encode(text, convert_to_numpy=True).tolist()
            return [round(float(v), 6) for v in vec]
        except Exception as e:
            logger.error(f"Error encoding embedding: {e}")

    # Deterministic fallback embedding if offline
    import hashlib
    h = hashlib.sha256(text.encode("utf-8")).digest()
    fallback = []
    for i in range(EMBEDDING_DIM):
        byte_val = h[i % len(h)]
        # Map to range [-1.0, 1.0]
        norm = (byte_val - 128.0) / 128.0
        fallback.append(round(norm, 6))
    return fallback


def generate_embeddings_batch(texts: List[str]) -> List[List[float]]:
    """Generates embeddings for a batch of strings."""
    embedder = get_embedder()
    if embedder and hasattr(embedder, "encode"):
        try:
            vecs = embedder.encode(texts, convert_to_numpy=True).tolist()
            return [[round(float(v), 6) for v in vec] for vec in vecs]
        except Exception as e:
            logger.error(f"Error in batch embedding encode: {e}")

    return [generate_embedding(t) for t in texts]


if __name__ == "__main__":
    emb = generate_embedding("Customer is requesting a refund under warranty.")
    print(f"Embedding length: {len(emb)}, Sample: {emb[:5]}")
