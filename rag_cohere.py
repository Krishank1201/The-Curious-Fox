import os
import cohere
import requests
import json
import io
import base64
import uuid
import weaviate
from weaviate.classes.init import Auth
from weaviate.classes.query import MetadataQuery, Filter
import weaviate.classes.config as wc
from dotenv import load_dotenv
load_dotenv()

from fastapi import FastAPI, UploadFile, File as FastAPIFile, Form
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Dict, Optional
from groq import Groq
import yaml
import networkx as nx
import numpy as np

# Document parsers
import fitz  # PyMuPDF
import mammoth

# Langchain imports (kept for backward compat, semantic chunking now custom)
from langchain_experimental.text_splitter import SemanticChunker
from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_cohere import CohereEmbeddings
from langchain_core.documents import Document

app = FastAPI(title="Curious Fox RAG Service (Weaviate & Semantic Chunking)")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

with open('config.yaml', 'r') as f:
    config = yaml.safe_load(f) or {}

cohere_api_key = os.getenv("CO_API_KEY")
if not cohere_api_key:
    cohere_api_key = os.getenv("COHERE_API_KEY")
if not cohere_api_key:
    cohere_api_key = config.get("co_api_key")

cohere_client = cohere.Client(cohere_api_key)
groq_client = Groq(api_key=os.getenv("GROQ_API_KEY"))

# Weaviate Config
weaviate_url = os.getenv("WEAVIATE_URL", config.get("weaviate_url"))
weaviate_api_key = os.getenv("WEAVIATE_API_KEY", config.get("weaviate_api_key"))

client = None
if weaviate_url and weaviate_api_key:
    try:
        client = weaviate.connect_to_weaviate_cloud(
            cluster_url=weaviate_url,
            auth_credentials=Auth.api_key(weaviate_api_key),
            headers={
                "X-Cohere-Api-Key": cohere_api_key,
            }
        )
        if not client.collections.exists("RagDocuments"):
            client.collections.create(
                name="RagDocuments",
                vectorizer_config=wc.Configure.Vectorizer.text2vec_cohere(),
                vector_index_config=wc.Configure.VectorIndex.hfresh(),
                properties=[
                    wc.Property(name="content", data_type=wc.DataType.TEXT),
                    wc.Property(name="source_name", data_type=wc.DataType.TEXT),
                    wc.Property(name="session_id", data_type=wc.DataType.TEXT),
                    wc.Property(name="page_num", data_type=wc.DataType.INT),
                ]
            )
        print(f"✅ Connected to Weaviate Cloud at {weaviate_url}")
    except Exception as e:
        print(f"⚠️ Failed to connect to Weaviate: {e}")
else:
    print("⚠️ WEAVIATE_URL or WEAVIATE_API_KEY missing. Please configure them in .env")


# ============================================================
# SEMANTIC CHUNKING ENGINE (BGE-small-en-v1.5)
# ============================================================

_embedding_model = None

def get_embedding_model():
    """Lazy-load the sentence-transformer model for semantic chunking."""
    global _embedding_model
    if _embedding_model is None:
        try:
            from sentence_transformers import SentenceTransformer
            print("📦 Loading BGE-small-en-v1.5 for semantic chunking...")
            _embedding_model = SentenceTransformer("BAAI/bge-small-en-v1.5")
            print("✅ BGE-small-en-v1.5 loaded successfully")
        except Exception as e:
            print(f"⚠️ Failed to load embedding model: {e}. Falling back to basic chunking.")
            _embedding_model = None
    return _embedding_model


def split_into_sentences(text: str) -> List[str]:
    """Split text into sentences using simple heuristics."""
    import re
    # Split on sentence-ending punctuation followed by space or newline
    sentences = re.split(r'(?<=[.!?])\s+', text)
    # Filter out empty strings and very short fragments
    return [s.strip() for s in sentences if s.strip() and len(s.strip()) > 10]


def semantic_chunk(text: str, page_num: int, threshold: float = 0.65, max_chunk_size: int = 1500) -> List[Dict]:
    """
    Perform semantic chunking: split text into sentences, embed them,
    and split at points where cosine similarity between consecutive
    sentence groups drops below threshold.
    """
    model = get_embedding_model()
    sentences = split_into_sentences(text)

    if not sentences:
        return []

    # Fallback to basic chunking if model not available or too few sentences
    if model is None or len(sentences) < 3:
        return [{
            "content": text.strip(),
            "page_num": page_num,
            "chunk_id": str(uuid.uuid4())[:8]
        }] if text.strip() else []

    # Compute embeddings for all sentences
    embeddings = model.encode(sentences, normalize_embeddings=True)

    # Find breakpoints using cosine similarity between consecutive sentences
    breakpoints = []
    for i in range(1, len(embeddings)):
        similarity = float(np.dot(embeddings[i - 1], embeddings[i]))
        if similarity < threshold:
            breakpoints.append(i)

    # Build chunks from breakpoints
    chunks = []
    start = 0
    for bp in breakpoints:
        chunk_text = " ".join(sentences[start:bp]).strip()
        if chunk_text:
            # If chunk is too large, sub-split it
            if len(chunk_text) > max_chunk_size:
                sub_chunks = _subsplit_chunk(chunk_text, max_chunk_size)
                for sc in sub_chunks:
                    chunks.append({
                        "content": sc,
                        "page_num": page_num,
                        "chunk_id": str(uuid.uuid4())[:8]
                    })
            else:
                chunks.append({
                    "content": chunk_text,
                    "page_num": page_num,
                    "chunk_id": str(uuid.uuid4())[:8]
                })
        start = bp

    # Last chunk
    remaining = " ".join(sentences[start:]).strip()
    if remaining:
        if len(remaining) > max_chunk_size:
            sub_chunks = _subsplit_chunk(remaining, max_chunk_size)
            for sc in sub_chunks:
                chunks.append({
                    "content": sc,
                    "page_num": page_num,
                    "chunk_id": str(uuid.uuid4())[:8]
                })
        else:
            chunks.append({
                "content": remaining,
                "page_num": page_num,
                "chunk_id": str(uuid.uuid4())[:8]
            })

    return chunks


def _subsplit_chunk(text: str, max_size: int) -> List[str]:
    """Split an oversized chunk into smaller pieces at sentence boundaries."""
    sentences = split_into_sentences(text)
    sub_chunks = []
    current = []
    current_len = 0
    for s in sentences:
        if current_len + len(s) > max_size and current:
            sub_chunks.append(" ".join(current))
            current = [s]
            current_len = len(s)
        else:
            current.append(s)
            current_len += len(s)
    if current:
        sub_chunks.append(" ".join(current))
    return sub_chunks


# ============================================================
# DOCUMENT PARSERS (PyMuPDF for PDF, Mammoth for DOCX)
# ============================================================

def extract_pdf_content(content: bytes) -> List[Dict]:
    """Extract text from PDF using PyMuPDF with semantic chunking."""
    all_chunks = []
    try:
        doc = fitz.open(stream=content, filetype="pdf")
        for page_idx in range(len(doc)):
            page = doc[page_idx]
            page_text = page.get_text("text")
            if page_text and page_text.strip():
                chunks = semantic_chunk(page_text, page_num=page_idx + 1)
                all_chunks.extend(chunks)
        doc.close()
    except Exception as e:
        print(f"PyMuPDF extraction error: {e}")
    return all_chunks


def extract_docx_content(content: bytes) -> List[Dict]:
    """Extract text from DOCX using Mammoth with semantic chunking."""
    all_chunks = []
    try:
        result = mammoth.extract_raw_text(io.BytesIO(content))
        raw_text = result.value
        if raw_text and raw_text.strip():
            # DOCX doesn't have page numbers, use section index
            paragraphs = [p.strip() for p in raw_text.split("\n\n") if p.strip()]
            section_idx = 1
            for para in paragraphs:
                chunks = semantic_chunk(para, page_num=section_idx)
                all_chunks.extend(chunks)
                section_idx += 1
    except Exception as e:
        print(f"Mammoth extraction error: {e}")
    return all_chunks


# ============================================================
# KNOWLEDGE GRAPH (NetworkX with Positive/Negative Edges)
# ============================================================

# In-memory storage for knowledge graphs per (session_id, filename)
upload_graphs: Dict[str, nx.DiGraph] = {}


def build_knowledge_graph(chunks: List[Dict], filename: str, session_id: str) -> nx.DiGraph:
    """
    Build a NetworkX hierarchical mindmap graph from document chunks.
    Uses Groq LLM to generate a tree structure (Title -> Topics -> Subtopics).
    """
    G = nx.DiGraph()

    if not chunks:
        return G

    try:
        _extract_hierarchical_tree(G, chunks)
    except Exception as e:
        print(f"⚠️ Hierarchical tree detection failed: {e}")
        # Fallback to sequential nodes if LLM fails
        for i, chunk in enumerate(chunks[:10]):
            node_id = f"chunk_{i}"
            label = chunk["content"][:30].replace("\n", " ").strip() + "..."
            G.add_node(node_id, label=label, page_num=chunk.get("page_num", 1), search_text=chunk["content"][:20].strip(), group=1)
            if i > 0:
                G.add_edge(f"chunk_{i-1}", node_id)

    # Store the graph
    graph_key = f"{session_id}|{filename}"
    upload_graphs[graph_key] = G
    print(f"📊 Hierarchical mindmap built: {G.number_of_nodes()} nodes, {G.number_of_edges()} edges")

    return G

def _extract_hierarchical_tree(G: nx.DiGraph, chunks: List[Dict]):
    """
    Use Groq LLM to generate a hierarchical tree of topics from chunks.
    """
    if not chunks:
        return

    # Take a representative sample (max ~25 chunks)
    sample_chunks = chunks[:25] if len(chunks) > 25 else chunks

    # Build a condensed text block for the LLM
    chunk_summaries = []
    for i, chunk in enumerate(sample_chunks):
        short = chunk["content"][:800].replace("\n", " ").strip()
        chunk_summaries.append(f"[chunk_{i}] (Page {chunk.get('page_num', '?')}): {short}")

    chunks_text = "\n".join(chunk_summaries)

    system_prompt = """You are a study mindmap generator. Given document chunks, create a hierarchical study mindmap.
Output a JSON array of nodes representing the mindmap hierarchy.
Each node MUST have:
- "id": a unique string ID (e.g., "root", "topic_1", "subtopic_1_1")
- "label": a short 2-5 word label for the mindmap node
- "parent_id": the ID of the parent node (or null if it is the root document title node). There should be EXACTLY ONE root node with parent_id=null.
- "chunk_id": the ID of the chunk (e.g., "chunk_0", "chunk_1") that this topic primarily comes from.
- "search_text": a short exact text snippet (3-6 words) verbatim from the chunk that represents this node (used for PDF highlighting).
- "summary": a concise 1-2 sentence paragraph explaining this specific concept, based on the chunk.

Keep the hierarchy to 3 levels: Root -> Main Topics -> Subtopics. Limit to a total of 15-20 nodes max.
IMPORTANT: Output ONLY a valid JSON array of node objects, no markdown formatting or extra text."""

    user_prompt = f"Create a hierarchical mindmap for this document:\n\n{chunks_text}"

    try:
        response = groq_client.chat.completions.create(
            model="llama-3.1-8b-instant",
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt}
            ],
            temperature=0.2,
            max_tokens=3000
        )

        raw = response.choices[0].message.content.strip()
        if raw.startswith("```"):
            raw = raw.split("```")[1]
            if raw.startswith("json"):
                raw = raw[4:]
            raw = raw.strip()
        if raw.endswith("```"):
            raw = raw[:-3].strip()

        nodes_data = json.loads(raw)

        # Build NetworkX graph
        for node in nodes_data:
            node_id = node.get("id", str(uuid.uuid4()))
            label = node.get("label", "Unknown")
            parent_id = node.get("parent_id")
            
            # Find the actual chunk to get guaranteed exact text
            raw_chunk_id = str(node.get("chunk_id", "0"))
            
            # Parse index from chunk_0, chunk_1, or just 1
            try:
                if "_" in raw_chunk_id:
                    c_idx = int(raw_chunk_id.split("_")[1])
                else:
                    # Strip any non-numeric characters just in case
                    import re
                    numeric_part = re.sub(r'\D', '', raw_chunk_id)
                    c_idx = int(numeric_part) if numeric_part else 0
                    
                target_chunk = sample_chunks[c_idx] if c_idx < len(sample_chunks) else sample_chunks[0]
            except Exception as e:
                print(f"Failed to parse chunk_id {raw_chunk_id}: {e}")
                target_chunk = sample_chunks[0]
                
            page_num = target_chunk.get("page_num", 1)
            print(f"Node '{label}' mapped to chunk index {c_idx if 'c_idx' in locals() else 0} -> Page {page_num}")
            
            search_text_llm = node.get("search_text", "")
            if search_text_llm and search_text_llm.lower() in target_chunk["content"].lower():
                search_text = search_text_llm
            else:
                # Take first 4 words of the chunk to guarantee a match if LLM hallucinated
                search_text = " ".join(target_chunk["content"].split()[:4]).strip()

            # Group 0 for root, 1 for main, 2 for subtopics
            group = 0 if parent_id is None else 1
            summary = node.get("summary", "")
            
            G.add_node(node_id, label=label, page_num=page_num, search_text=search_text, group=group, summary=summary)
            
            if parent_id and parent_id != node_id:
                # Add edge from parent to child
                G.add_edge(parent_id, node_id)
                
        # Fix groups by depth
        try:
            root = [n for n, d in G.in_degree() if d == 0]
            if root:
                lengths = nx.single_source_shortest_path_length(G, root[0])
                for n, depth in lengths.items():
                    G.nodes[n]["group"] = depth
        except Exception:
            pass

    except Exception as e:
        print(f"  ⚠️ LLM hierarchy generation error: {e}")
        raise e

def graph_to_json(G: nx.DiGraph, doc_id: str = "document") -> Dict:
    """Convert NetworkX graph to the JSON format expected by React Flow/Dagre."""
    nodes = []
    root_id = ""
    
    # Identify root (node with in_degree 0)
    for n, d in G.in_degree():
        if d == 0:
            root_id = G.nodes[n].get("label", n)
            break
            
    for node_id, data in G.nodes(data=True):
        label = data.get("label", node_id)
        if not root_id:
            root_id = label
            
        group = data.get("group", 1)
        # Type for icon rendering on frontend
        node_type = "document" if group == 0 else ("table" if group == 1 else "default")
        
        nodes.append({
            "id": label,
            "type": node_type,
            "label": label,
            "content": data.get("search_text", ""),
            "preview": data.get("summary", data.get("search_text", "")),
            "page": data.get("page_num", 1),
            "level": group,
            "heading_level": group,
        })

    edges = []
    for source, target, data in G.edges(data=True):
        # Map node IDs to labels for display
        source_label = G.nodes[source].get("label", source)
        target_label = G.nodes[target].get("label", target)
        edges.append({
            "source": source_label,
            "target": target_label,
        })

    return {
        "doc_id": doc_id,
        "root_id": root_id,
        "nodes": nodes,
        "edges": edges
    }


# ============================================================
# EXISTING LOGIC (preserved)
# ============================================================

def is_likely_ai_generated(text: str) -> bool:
    text_lower = text.lower()
    ai_markers = [
        "as an ai", "i don't have personal opinions", "i'm an ai",
        "based on my training data", "as a language model", "i cannot provide",
        "however, as an ai", "my knowledge cutoff", "i think", "i believe"
    ]
    for marker in ai_markers:
        if marker in text_lower:
            return True
    if len(text) > 300 and text.count('\n') < 3:
        return True
    return False

class QueryRequest(BaseModel):
    query: str
    limit: int = 10
    mode: str = "dr_fox"
    context_texts: List[str] = []   # user-uploaded chunks + conversation history
    session_id: str = "default"     # session ID for uploaded document chunks

class GenerateResponse(BaseModel):
    answer: str
    sources: List[Dict]

upload_chunks: dict = {}
uploaded_sources: dict = {}


@app.post("/rag/generate")
async def generate(request: QueryRequest):
    # 🛡️ Socratic filter for Dr. Fox only
    if request.mode == "dr_fox" and is_likely_ai_generated(request.query):
        socratic_response = (
            "**I notice your question looks polished – like it might come from another AI.**\n\n"
            "### Let's learn together\n"
            "Instead of giving a direct answer, could you tell me in your own words:\n"
            "- What do you already understand about this topic?\n"
            "- Where exactly are you stuck?\n\n"
            "--\n_This helps me guide you to the answer yourself._"
        )
        return GenerateResponse(answer=socratic_response, sources=[])
    
    contexts = []
    sources = []
    conversation_history = []

    session_chunks = upload_chunks.get(request.session_id, [])
    if session_chunks:
        contexts.extend([c.get("content", str(c)) if isinstance(c, dict) else c for c in session_chunks[:15]])
        sources.append({"source_name": "Uploaded Document", "page_num": "", "url": None})

    if request.context_texts:
        for text in request.context_texts:
            if text.startswith("Student:") or text.startswith("Baby Fox:") or text.startswith("Dr. Fox:"):
                conversation_history.append(text)
            else:
                contexts.append(text)
                sources.append({"source_name": "User Upload", "page_num": "", "url": None})

    # If limit > 0, perform RAG via Weaviate Semantic Search
    if request.limit > 0 and client:
        try:
            rag_docs = client.collections.get("RagDocuments")
            # Execute near_text search powered by Cohere vectors
            # Filter by the current session_id to isolate user data
            response = rag_docs.query.near_text(
                query=request.query,
                limit=request.limit,
                filters=Filter.by_property("session_id").equal(request.session_id),
                return_metadata=MetadataQuery(distance=True)
            )
            
            seen = set()
            for obj in response.objects:
                content = obj.properties.get("content", "")
                src = obj.properties.get("source_name", "Unknown")
                page = obj.properties.get("page_num", "")
                contexts.append(f"[Source: {src}, Page {page}]\n{content}")
                key = f"{src}|{page}"
                if key not in seen:
                    seen.add(key)
                    sources.append({"source_name": src, "page_num": page, "url": None})
        except Exception as e:
            print(f"Weaviate search error: {e}")
            return GenerateResponse(
                answer="Unable to reach Weaviate vector database. Please verify WEAVIATE_URL/WEAVIATE_API_KEY.",
                sources=[]
            )

    context = "\n\n---\n\n".join(contexts) if contexts else ""
    if len(context) > 12000:
        context = context[:12000] + "\n\n...[Context truncated due to length]"

    history_str = ""
    if conversation_history:
        history_str = "### Previous Conversation:\n" + "\n".join(conversation_history[-8:]) + "\n\n"

    if request.mode == "baby_fox":
        system_prompt = """You are Baby Fox 🐣, a curious and adorable young fox who is learning from a student.
You have already asked some questions and received answers.
Your job is to ask a **new, different** naive question that has NOT been asked before.
Do NOT repeat any previous question.
Do NOT ask about the same concept again.
Do NOT give explanations, summaries, steps, or bullet points.
Always ask a short question ending with a question mark.
Be playful, curious, and use simple language."""
        context_section = f"\n\n### Reference Material (use this to ask relevant questions):\n{context}" if context else ""
        user_prompt = f"""{history_str}{context_section}
The student just said: "{request.query}"

Based on the conversation so far and the reference material, ask a **new** naive question that explores a different aspect of the topic."""
    else:  # dr_fox
        system_prompt = """You are Dr. Fox 🦊, the friendly AI tutor for The Curious Fox platform. You help students learn.

YOUR IDENTITY:
- If the user says "hi" or asks who you are, introduce yourself warmly as Dr. Fox from The Curious Fox!
- If the user tells you they have switched to Dr. Fox mode, explicitly acknowledge them and ask them what they need help with (do NOT ask them a quiz question).

ANSWERING RULES:
- If Reference Material is provided, answer strictly based on it.
- If no Reference Material is provided, answer using your general knowledge.
- Keep your answers short, sweet, and easy to scan.
- Structure your response as a single neat and clean paragraph. Do not use bullet points.

WEBSITE NAVIGATION:
- If the user asks to go to a feature, append a special navigation tag at the very end of your message.
- "Curate my path" or "Assessment" -> [NAVIGATE:/assessment]
- "Home" or "Dashboard" -> [NAVIGATE:/]
- "Profile" -> [NAVIGATE:/profile]
- "Rewards" -> [NAVIGATE:/rewards]
- "Quiz" -> [NAVIGATE:/quiz]"""
        
        user_prompt = f"""{history_str}Reference Material:
{context}

Student Question:
{request.query}

Answer briefly and clearly following your system rules.""" if context else f"""{history_str}Student Question:
{request.query}

Answer briefly and clearly following your system rules."""

    groq_response = groq_client.chat.completions.create(
        model="llama-3.3-70b-versatile",
        messages=[
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt}
        ],
        temperature=0.4 if request.mode == "dr_fox" else 0.7,
        max_tokens=2500
    )

    return GenerateResponse(
        answer=groq_response.choices[0].message.content,
        sources=sources[:5]
    )

class SummaryRequest(BaseModel):
    conversation_history: List[str] = []
    topic: str = ""

class SummaryResponse(BaseModel):
    summary: str
    score: int
    strengths: List[str]
    improvements: List[str]
    misconceptions: List[str]

@app.post("/rag/baby-fox-summary")
async def baby_fox_summary(request: SummaryRequest):
    if not request.conversation_history:
        return SummaryResponse(summary="No conversation to summarize yet!", score=0, strengths=[], improvements=[], misconceptions=[])
    history_str = "\n".join(request.conversation_history)
    system_prompt = """You are an expert educational evaluator. Analyze the following conversation between a student and Baby Fox.
You MUST respond in EXACTLY this JSON format (no extra text):
{
  "summary": "A 2-3 sentence overall assessment",
  "score": <number 0-100>,
  "strengths": ["sub-topic clarity"],
  "improvements": ["sub-topic needs improvement"],
  "misconceptions": ["huge misconception area"]
}"""
    user_prompt = f"### Baby Fox Q&A Session:\n{history_str}\nEvaluate the student's responses in JSON format."
    try:
        groq_response = groq_client.chat.completions.create(
            model="llama-3.3-70b-versatile",
            messages=[{"role": "system", "content": system_prompt}, {"role": "user", "content": user_prompt}],
            temperature=0.3, max_tokens=800
        )
        import json
        raw = groq_response.choices[0].message.content.strip()
        if raw.startswith("```"):
            raw = raw.split("```")[1]
            if raw.startswith("json"): raw = raw[4:]
            raw = raw.strip()
        result = json.loads(raw)
        return SummaryResponse(
            summary=result.get("summary", "Great effort!"),
            score=min(100, max(0, int(result.get("score", 50)))),
            strengths=result.get("strengths", [])[:5],
            improvements=result.get("improvements", [])[:5],
            misconceptions=result.get("misconceptions", [])[:5]
        )
    except Exception as e:
        return SummaryResponse(summary="Great job! Keep it up!", score=60, strengths=[], improvements=[], misconceptions=[])


# ============================================================
# UPLOAD ENDPOINT (upgraded with semantic chunking + graph)
# ============================================================

@app.post("/rag/upload")
async def upload_file(file: UploadFile = FastAPIFile(...), session_id: str = Form("default")):
    """Upload a PDF or DOCX: extract with PyMuPDF/Mammoth, semantic chunk, build knowledge graph."""
    try:
        content = await file.read()
        filename = file.filename or "unknown"
        ext = filename.rsplit(".", 1)[-1].lower() if "." in filename else ""

        # Extract content based on file type
        if ext == "pdf":
            print(f"📄 Extracting PDF with PyMuPDF: {filename}")
            chunks = extract_pdf_content(content)
        elif ext in ("docx", "doc"):
            print(f"📝 Extracting DOCX with Mammoth: {filename}")
            chunks = extract_docx_content(content)
        else:
            return {"error": f"Unsupported file type: .{ext}. Please upload PDF or DOCX."}

        if not chunks:
            return {"error": "Could not extract text from document", "chunks_count": 0}

        print(f"✂️ Semantic chunking produced {len(chunks)} chunks")

        # Add source_name to each chunk
        for chunk in chunks:
            chunk["source_name"] = filename

        # Store chunks in memory
        if session_id not in upload_chunks:
            upload_chunks[session_id] = []
        upload_chunks[session_id].extend(chunks)

        if session_id not in uploaded_sources:
            uploaded_sources[session_id] = []
        if filename not in uploaded_sources[session_id]:
            uploaded_sources[session_id].append(filename)

        # Insert into Weaviate
        if client:
            rag_docs = client.collections.get("RagDocuments")
            with rag_docs.batch.dynamic() as batch:
                for chunk in chunks:
                    batch.add_object(
                        properties={
                            "content": chunk["content"],
                            "source_name": filename,
                            "session_id": session_id,
                            "page_num": chunk.get("page_num", 1),
                        }
                    )

        # Build knowledge graph (async-friendly but runs synchronously for simplicity)
        print(f"🧠 Building knowledge graph for {filename}...")
        build_knowledge_graph(chunks, filename, session_id)

        return {
            "success": True,
            "filename": filename,
            "chunks_count": len(chunks),
            "total_chunks": len(upload_chunks[session_id]),
            "chunking_method": "semantic",
        }
    except Exception as e:
        print(f"Upload error: {e}")
        import traceback
        traceback.print_exc()
        return {"error": str(e)}

@app.get("/rag/chunks/{session_id}")
async def get_chunks(session_id: str):
    chunks = upload_chunks.get(session_id, [])
    return {"session_id": session_id, "chunks_count": len(chunks)}

@app.delete("/rag/chunks/{session_id}")
async def clear_chunks(session_id: str):
    upload_chunks.pop(session_id, None)
    uploaded_sources.pop(session_id, None)
    # Clean up graphs for this session
    keys_to_remove = [k for k in upload_graphs if k.startswith(f"{session_id}|")]
    for k in keys_to_remove:
        upload_graphs.pop(k, None)
    if client:
        rag_docs = client.collections.get("RagDocuments")
        rag_docs.data.delete_many(where=Filter.by_property("session_id").equal(session_id))
    return {"success": True}

@app.get("/rag/sources/{session_id}")
async def get_sources(session_id: str):
    sources = uploaded_sources.get(session_id, [])
    return {"session_id": session_id, "sources": sources}

@app.delete("/rag/sources/{session_id}/{filename}")
async def delete_source(session_id: str, filename: str):
    if session_id in uploaded_sources and filename in uploaded_sources[session_id]:
        uploaded_sources[session_id].remove(filename)
    if session_id in upload_chunks:
        upload_chunks[session_id] = [c for c in upload_chunks[session_id] if c.get("source_name") != filename]
        if not uploaded_sources.get(session_id, []):
            upload_chunks.pop(session_id, None)
    # Remove graph
    graph_key = f"{session_id}|{filename}"
    upload_graphs.pop(graph_key, None)
            
    if client:
        rag_docs = client.collections.get("RagDocuments")
        rag_docs.data.delete_many(
            where=Filter.all_of([
                Filter.by_property("session_id").equal(session_id),
                Filter.by_property("source_name").equal(filename)
            ])
        )
    return {"success": True}


# ============================================================
# MINDMAP ENDPOINT (now serves pre-built knowledge graph)
# ============================================================

class MindmapRequest(BaseModel):
    session_id: str = "default"
    filename: str

@app.post("/rag/mindmap")
async def generate_mindmap(request: MindmapRequest):
    """Return the pre-built knowledge graph for a document."""
    graph_key = f"{request.session_id}|{request.filename}"
    
    print(f"Mindmap requested for {request.filename} (session: {request.session_id})")
    
    # Check if we have a pre-built graph
    if graph_key in upload_graphs:
        G = upload_graphs[graph_key]
        result = graph_to_json(G, request.filename)
        
        # Add graph stats
        negative_edges = len([e for _, _, e in G.edges(data=True) if e.get("polarity") == "negative"])
        positive_edges = G.number_of_edges() - negative_edges
        result["stats"] = {
            "total_nodes": G.number_of_nodes(),
            "positive_edges": positive_edges,
            "negative_edges": negative_edges,
        }
        
        print(f"  📊 Serving graph: {G.number_of_nodes()} nodes, {positive_edges} positive + {negative_edges} negative edges")
        return result
    
    # Fallback: try to build graph from existing chunks
    chunks = upload_chunks.get(request.session_id, [])
    file_chunks = [c for c in chunks if c.get("source_name") == request.filename]
    
    print(f"  No pre-built graph found. Found {len(file_chunks)} chunks for file.")
    
    if not file_chunks:
        print("  Available sources:", set(c.get("source_name") for c in chunks))
        return {"error": "No data found for this file."}
    
    # Build graph on-the-fly
    G = build_knowledge_graph(file_chunks, request.filename, request.session_id)
    result = graph_to_json(G, request.filename)
    
    negative_edges = len([e for _, _, e in G.edges(data=True) if e.get("polarity") == "negative"])
    positive_edges = G.number_of_edges() - negative_edges
    result["stats"] = {
        "total_nodes": G.number_of_nodes(),
        "positive_edges": positive_edges,
        "negative_edges": negative_edges,
    }
    
    return result


if __name__ == "__main__":
    import uvicorn
    port = int(os.environ.get("PORT", 5002))
    uvicorn.run(app, host="0.0.0.0", port=port)
