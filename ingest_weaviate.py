"""Ingest PDF documents from data/ into a Weaviate collection using Cohere embeddings."""

import argparse
import os
import time
from pathlib import Path
from typing import Dict, List

import cohere
import weaviate
import yaml
from dotenv import load_dotenv
from weaviate.classes.config import Configure, DataType, Property
from weaviate.classes.init import Auth

from pdf_extractor import extract_pdf_chunks_and_images

load_dotenv()

COHERE_MODEL = "embed-english-v3.0"
COHERE_BATCH_SIZE = 96


def load_settings() -> Dict:
    """Load config.yaml and environment variables for Weaviate and Cohere."""
    with open("config.yaml", "r", encoding="utf-8") as f:
        config = yaml.safe_load(f) or {}

    weaviate_url = os.getenv("WEAVIATE_URL")
    weaviate_api_key = os.getenv("WEAVIATE_API_KEY")
    cohere_api_key = os.getenv("COHERE_API_KEY") or os.getenv("CO_API_KEY")

    if not weaviate_url or not weaviate_api_key:
        raise RuntimeError("Set WEAVIATE_URL and WEAVIATE_API_KEY in .env before running ingestion.")
    if not cohere_api_key:
        raise RuntimeError("Set COHERE_API_KEY or CO_API_KEY in .env before running ingestion.")

    return {
        "weaviate_url": weaviate_url,
        "weaviate_api_key": weaviate_api_key,
        "cohere_api_key": cohere_api_key,
        "collection_name": os.getenv(
            "WEAVIATE_COLLECTION", config.get("weaviate_collection", "RagDocumentsCohere")
        ),
        "chunk_size": int(config.get("parent_chunk_size", 400)),
        "chunk_overlap": int(config.get("parent_overlap", 150)),
        "pdf_paths": config.get("admin_pdf_paths", []),
    }


def connect_weaviate(url: str, api_key: str) -> weaviate.WeaviateClient:
    """Connect to local or cloud Weaviate instance."""
    if url.startswith("http://localhost") or url.startswith("http://127.0.0.1"):
        return weaviate.connect_to_local()
    return weaviate.connect_to_weaviate_cloud(
        cluster_url=url,
        auth_credentials=Auth.api_key(api_key),
    )


def extract_pdf_chunks(pdf_paths: List[str], chunk_size: int, chunk_overlap: int) -> List[Dict]:
    """Extract text chunks and embedded figures page-by-page from each PDF."""
    records: List[Dict] = []
    images_dir = Path("extracted_images")

    for raw_path in pdf_paths:
        path = Path(raw_path)
        if not path.exists():
            print(f"⚠️ Skipping missing file: {path}")
            continue

        file_chunks, file_images = extract_pdf_chunks_and_images(
            pdf_source=path,
            source_name=path.name,
            output_dir=images_dir,
            chunk_size=chunk_size,
            chunk_overlap=chunk_overlap,
        )
        records.extend(file_chunks)
        print(f"📄 {path.name}: {len(file_chunks)} chunks, {len(file_images)} images extracted")

    return records


def embed_batches(cohere_client: cohere.Client, texts: List[str]) -> List[List[float]]:
    """Embed texts in batches with retry handling for rate limits."""
    embeddings: List[List[float]] = []
    total_batches = (len(texts) + COHERE_BATCH_SIZE - 1) // COHERE_BATCH_SIZE

    for idx in range(0, len(texts), COHERE_BATCH_SIZE):
        batch = texts[idx : idx + COHERE_BATCH_SIZE]
        batch_num = idx // COHERE_BATCH_SIZE + 1

        for attempt in range(1, 5):
            try:
                resp = cohere_client.embed(
                    texts=batch,
                    model=COHERE_MODEL,
                    input_type="search_document",
                )
                embeddings.extend(resp.embeddings)
                print(f"🧠 Embedded batch {batch_num}/{total_batches} ({len(batch)} chunks)")
                break
            except Exception as err:
                if attempt == 4:
                    raise
                wait_s = 2 ** attempt
                print(f"⚠️ Cohere embed retry {attempt}/4 after error ({err}); waiting {wait_s}s...")
                time.sleep(wait_s)

    return embeddings


def count_objects(collection) -> int:
    """Count objects in a collection, falling back to gRPC iterator if GraphQL is disabled."""
    try:
        return collection.aggregate.over_all(total_count=True).total_count or 0
    except Exception:
        return sum(1 for _ in collection.iterator(return_properties=[]))


def ensure_collection(client: weaviate.WeaviateClient, name: str, recreate: bool):
    """Create the Weaviate collection, optionally recreating an existing one."""
    exists = client.collections.exists(name)
    if exists and recreate:
        print(f"🗑️ Deleting existing collection '{name}'...")
        client.collections.delete(name)
        exists = False

    if exists:
        collection = client.collections.get(name)
        existing_count = count_objects(collection)
        if existing_count > 0:
            raise RuntimeError(
                f"Collection '{name}' already has {existing_count} objects. "
                "Re-run with --recreate to replace it."
            )
        return collection

    print(f"📦 Creating collection '{name}'...")
    try:
        return client.collections.create(
            name=name,
            vectorizer_config=Configure.Vectorizer.none(),
            properties=[
                Property(name="content", data_type=DataType.TEXT),
                Property(name="source", data_type=DataType.TEXT),
                Property(name="page_num", data_type=DataType.INT),
                Property(name="image_urls", data_type=DataType.TEXT_ARRAY),
            ],
        )
    except Exception as err:
        if "hfresh" not in str(err).lower():
            raise
        print("ℹ️ Weaviate Cloud requires 'hfresh' vector index; creating via schema dict...")
        return client.collections.create_from_dict(
            {
                "class": name,
                "vectorizer": "none",
                "vectorIndexType": "hfresh",
                "vectorIndexConfig": {"distance": "cosine"},
                "properties": [
                    {"name": "content", "dataType": ["text"]},
                    {"name": "source", "dataType": ["text"]},
                    {"name": "page_num", "dataType": ["int"]},
                    {"name": "image_urls", "dataType": ["text[]"]},
                ],
            }
        )


def main():
    parser = argparse.ArgumentParser(description="Ingest PDFs into Weaviate with Cohere embeddings.")
    parser.add_argument(
        "--recreate",
        action="store_true",
        help="Delete and recreate the Weaviate collection before ingesting.",
    )
    args = parser.parse_args()

    settings = load_settings()
    pdf_paths = settings["pdf_paths"] or sorted(str(p) for p in Path("data").glob("*.pdf"))
    if not pdf_paths:
        raise RuntimeError("No PDF files found in config.yaml admin_pdf_paths or data/.")

    records = extract_pdf_chunks(
        pdf_paths=pdf_paths,
        chunk_size=settings["chunk_size"],
        chunk_overlap=settings["chunk_overlap"],
    )
    if not records:
        raise RuntimeError("No text chunks were extracted from the PDFs.")

    client = connect_weaviate(settings["weaviate_url"], settings["weaviate_api_key"])
    try:
        collection = ensure_collection(client, settings["collection_name"], recreate=args.recreate)
        cohere_client = cohere.Client(settings["cohere_api_key"])
        vectors = embed_batches(cohere_client, [r["content"] for r in records])

        with collection.batch.fixed_size(batch_size=100, concurrent_requests=2) as batch:
            for record, vector in zip(records, vectors):
                batch.add_object(properties=record, vector=vector)

        failed = collection.batch.failed_objects
        if failed:
            raise RuntimeError(f"{len(failed)} objects failed to upload. First error: {failed[0].message}")

        total = count_objects(collection)
        print(f"✅ Ingested {len(records)} chunks into '{settings['collection_name']}' (total stored: {total}).")
    finally:
        client.close()


if __name__ == "__main__":
    main()
