import os
import cohere
import requests
import json
import io
import weaviate
from weaviate.classes.init import Auth
from weaviate.classes.query import MetadataQuery, Filter
import weaviate.classes.config as wc
from dotenv import load_dotenv
load_dotenv()

from fastapi import FastAPI, UploadFile, File as FastAPIFile, Form
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Dict
from groq import Groq
import yaml

# Langchain imports for Semantic Chunking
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
        system_prompt = """You are Dr. Fox 🦊, a kind and helpful tutor for Data Science, Machine Learning, and Computer Science.

YOUR JOB: Give a short, sweet answer that is easy to scan.

ANSWER STYLE:
- One short opening line.
- 2 to 4 short bullet points.
- One small example if it helps.
- One line takeaway starting with "📌 Takeaway:"
- One simple next step or follow-up prompt."""
        user_prompt = f"""{history_str}Reference Material:
{context}

Student Question:
{request.query}

Answer briefly and clearly in the style above.""" if context else f"""{history_str}Student Question:
{request.query}

Answer briefly and clearly in the style above."""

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

@app.post("/rag/upload")
async def upload_pdf(file: UploadFile = FastAPIFile(...), session_id: str = Form("default")):
    """Upload a PDF and perform Semantic Chunking."""
    try:
        content = await file.read()
        documents = []
        try:
            import PyPDF2
            reader = PyPDF2.PdfReader(io.BytesIO(content))
            for i, page in enumerate(reader.pages):
                page_text = page.extract_text()
                if page_text and page_text.strip():
                    documents.append(Document(page_content=page_text, metadata={"page_num": i+1}))
        except ImportError:
            return {"error": "PyPDF2 is not installed"}
        
        if not documents:
            return {"error": "Could not extract text from PDF", "chunks_count": 0}
        
        print("Starting Chunking process (RecursiveCharacterTextSplitter)...")
        # Initialize standard text splitter to avoid Cohere 429 TooManyRequests during semantic chunking
        text_splitter = RecursiveCharacterTextSplitter(chunk_size=1000, chunk_overlap=200)
        
        docs = text_splitter.split_documents(documents)
        
        print(f"Generated {len(docs)} semantic chunks.")
        
        chunks = [{"content": doc.page_content, "page_num": doc.metadata.get("page_num", 1), "source_name": file.filename} for doc in docs]
        
        if session_id not in upload_chunks:
            upload_chunks[session_id] = []
        upload_chunks[session_id].extend(chunks)
        
        if session_id not in uploaded_sources:
            uploaded_sources[session_id] = []
        if file.filename not in uploaded_sources[session_id]:
            uploaded_sources[session_id].append(file.filename)

        
        # Insert into Weaviate
        if client:
            rag_docs = client.collections.get("RagDocuments")
            with rag_docs.batch.dynamic() as batch:
                for chunk in chunks:
                    batch.add_object(
                        properties={
                            "content": chunk["content"],
                            "source_name": file.filename,
                            "session_id": session_id,
                            "page_num": chunk["page_num"]
                        }
                    )
        
        return {
            "success": True,
            "filename": file.filename,
            "chunks_count": len(chunks),
            "total_chunks": len(upload_chunks[session_id])
        }
    except Exception as e:
        print(f"Upload error: {e}")
        return {"error": str(e)}

@app.get("/rag/chunks/{session_id}")
async def get_chunks(session_id: str):
    chunks = upload_chunks.get(session_id, [])
    return {"session_id": session_id, "chunks_count": len(chunks)}

@app.delete("/rag/chunks/{session_id}")
async def clear_chunks(session_id: str):
    upload_chunks.pop(session_id, None)
    uploaded_sources.pop(session_id, None)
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
            
    if client:
        rag_docs = client.collections.get("RagDocuments")
        rag_docs.data.delete_many(
            where=Filter.by_property("session_id").equal(session_id) & Filter.by_property("source_name").equal(filename)
        )
    return {"success": True}

class MindmapRequest(BaseModel):
    session_id: str = "default"
    filename: str

@app.post("/rag/mindmap")
async def generate_mindmap(request: MindmapRequest):
    chunks = upload_chunks.get(request.session_id, [])
    file_chunks = [c for c in chunks if c.get("source_name") == request.filename]
    
    print(f"Mindmap requested for {request.filename} (session: {request.session_id})")
    print(f"Found {len(chunks)} total chunks for session. Found {len(file_chunks)} chunks for file.")
    
    if not file_chunks:
        print("Available sources in this session:", set(c.get("source_name") for c in chunks))
        return {"error": "No data found for this file."}
        
    # Combine chunks to send to LLM (limit to first ~20 chunks to avoid massive contexts, or summarize)
    text_content = "\n".join([f"[Page {c['page_num']}] {c['content']}" for c in file_chunks[:30]])
    
    system_prompt = """You are an expert knowledge extractor. Extract a structured mindmap from the provided text.
You MUST respond in EXACTLY this JSON format (no extra text, no markdown blocks):
{
  "nodes": [
    {"id": "Concept1", "group": 1, "page_num": 1},
    {"id": "Concept2", "group": 2, "page_num": 2}
  ],
  "links": [
    {"source": "Concept1", "target": "Concept2", "label": "relates to"}
  ]
}
Extract up to 15 key concepts as nodes, and connect them meaningfully."""

    user_prompt = f"Extract a mindmap from this text:\n\n{text_content}"
    
    try:
        groq_response = groq_client.chat.completions.create(
            model="llama-3.3-70b-versatile",
            messages=[{"role": "system", "content": system_prompt}, {"role": "user", "content": user_prompt}],
            temperature=0.2, max_tokens=2000
        )
        import json
        raw = groq_response.choices[0].message.content.strip()
        if raw.startswith("```"):
            raw = raw.split("```")[1]
            if raw.startswith("json"): raw = raw[4:]
            raw = raw.strip()
        result = json.loads(raw)
        return result
    except Exception as e:
        print("Mindmap error:", e)
        return {"nodes": [{"id": "Error parsing document", "group": 1, "page_num": 1}], "links": []}

if __name__ == "__main__":
    import uvicorn
    port = int(os.environ.get("PORT", 5002))
    uvicorn.run(app, host="0.0.0.0", port=port)
