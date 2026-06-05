import sys
print("Step 1: Importing sentence_transformers...", flush=True)
from sentence_transformers import SentenceTransformer

print("Step 2: Loading MPNet model...", flush=True)
model = SentenceTransformer('sentence-transformers/all-mpnet-base-v2')
print("✅ Model loaded!", flush=True)

print("Step 3: Testing encoding...", flush=True)
vec = model.encode("What is PCA?")
print(f"✅ Vector created! Length: {len(vec)}", flush=True)

print("Step 4: Importing VectorStore...", flush=True)
from storage.vector_store import VectorStore

print("Step 5: Creating VectorStore...", flush=True)
vs = VectorStore()

print("Step 6: Getting collection info...", flush=True)
info = vs.get_collection_info()
print(f"✅ Connected! Points in collection: {info.get('points_count', 0)}", flush=True)

print("\n🎉 ALL TESTS PASSED! Your RAG system is ready!", flush=True)