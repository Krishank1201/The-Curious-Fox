
import os
import cohere
import requests
from dotenv import load_dotenv
load_dotenv()

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Dict
from groq import Groq
import yaml

app = FastAPI(title="Curious Fox RAG Service")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

with open('config.yaml', 'r') as f:
    config = yaml.safe_load(f)

cohere_client = cohere.Client(os.getenv("COHERE_API_KEY"))
groq_client = Groq(api_key=os.getenv("GROQ_API_KEY"))

qdrant_host = config.get('qdrant_host')
qdrant_api_key = config.get('qdrant_api_key')
collection_name = config.get('qdrant_collection', 'rag_documents_cohere')
qdrant_url = f"https://{qdrant_host}:6333"

print(f"✅ Qdrant REST API: {qdrant_url}")
print(f"✅ Collection: {collection_name}")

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

    # Include any uploaded document chunks for this session
    session_chunks = upload_chunks.get(request.session_id, [])
    if session_chunks:
        contexts.extend(session_chunks[:10])  # limit to top 10 chunks
        sources.append({"source_name": "Uploaded Document", "page_num": "", "url": None})

    # Separate conversation history from user-uploaded chunks
    # We'll use a simple heuristic: any context_text starting with "Student:" or "Baby Fox:" is history
    if request.context_texts:
        for text in request.context_texts:
            if text.startswith("Student:") or text.startswith("Baby Fox:"):
                conversation_history.append(text)
            else:
                contexts.append(text)
                sources.append({"source_name": "User Upload", "page_num": "", "url": None})

    # If limit > 0, perform RAG (search Qdrant)
    if request.limit > 0:
        embed_response = cohere_client.embed(
            texts=[request.query],
            model="embed-english-v3.0",
            input_type="search_query"
        )
        query_vector = embed_response.embeddings[0]
        
        headers = {"Content-Type": "application/json", "api-key": qdrant_api_key}
        search_payload = {"vector": query_vector, "limit": request.limit, "with_payload": True}
        search_url = f"{qdrant_url}/collections/{collection_name}/points/search"
        response = requests.post(search_url, json=search_payload, headers=headers)
        
        if response.status_code != 200:
            return GenerateResponse(answer="Search failed. Please try again.", sources=[])
        
        search_result = response.json().get("result", [])
        
        if not search_result:
            return GenerateResponse(answer="No relevant information found.", sources=[])
        
        seen = set()
        for hit in search_result:
            payload = hit.get("payload", {})
            contexts.append(payload.get("content", ""))
            src = payload.get("metadata", {}).get("source", "Unknown")
            page = payload.get("metadata", {}).get("page_num", "")
            key = f"{src}|{page}"
            if key not in seen:
                seen.add(key)
                sources.append({"source_name": src, "page_num": page, "url": None})

    context = "\n\n---\n\n".join(contexts[:5]) if contexts else ""

    # Build conversation history string
    history_str = ""
    if conversation_history:
        history_str = "Previous conversation:\n" + "\n".join(conversation_history[-4:]) + "\n\n"

    # Generate answer based on mode
    if request.mode == "baby_fox":
        system_prompt = """
You are Baby Fox, a curious 5‑year‑old who is learning from a student.
You have already asked some questions and received answers.
Your job is to ask a **new, different** naive question that has NOT been asked before.
Do NOT repeat any previous question.
Do NOT ask about the same concept again.
Do NOT give explanations, summaries, steps, or bullet points.
Always ask a short question ending with a question mark.

Examples of good follow-ups after learning about one concept:
- "How does that work in a different situation?"
- "What happens if we change something?"
- "Why is that important?"
"""
        user_prompt = f"""{history_str}
The student just said: "{request.query}"

Based on the conversation so far, ask a **new** naive question that explores a different aspect of the topic.
Do not repeat any previous question.
Keep it very short (1-2 sentences)."""
    else:  # dr_fox
        system_prompt = """
You are Dr. Fox. Answer using ONLY the provided context. Follow this strict markdown structure:

- Start with a **bold summary line** that captures the core answer.
- Use ### headings for major sections (e.g., ### Summary, ### Steps, ### Notes).
- Use bullet points (- or *) for lists of items.
- Use numbered steps (1., 2., 3.) for sequential instructions.
- End with a '--' separator on its own line, followed by optional notes (if any).
- Finally, add a ### Sources section listing the cited sources (from context).

Do not deviate from this structure. Do not add extra commentary.
"""
        user_prompt = f"Context:\n{context}\n\nQuestion: {request.query}" if context else f"Question: {request.query}"

    groq_response = groq_client.chat.completions.create(
        model="llama-3.3-70b-versatile",
        messages=[
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt}
        ],
        temperature=0.3 if request.mode == "dr_fox" else 0.7,
        max_tokens=1200
    )

    return GenerateResponse(
        answer=groq_response.choices[0].message.content,
        sources=sources[:5]
    )

@app.get("/rag/health")
async def health():
    headers = {"api-key": qdrant_api_key}
    info_url = f"{qdrant_url}/collections/{collection_name}"
    response = requests.get(info_url, headers=headers)
    if response.status_code == 200:
        points = response.json().get("result", {}).get("points_count", 0)
        return {"status": "ok", "points": points}
    return {"status": "error"}

# ========== PDF Upload (Direct Mode) ==========
from fastapi import UploadFile, File as FastAPIFile
import io

# In-memory chunk storage keyed by session_id
upload_chunks: dict = {}

def chunk_text(text: str, max_len: int = 400) -> list:
    """Split text into chunks of approximately max_len characters."""
    import re
    sentences = re.split(r'(?<=[.!?])\s+', text.replace('\r\n', ' '))
    chunks = []
    current = ''
    for s in sentences:
        if len((current + ' ' + s).strip()) > max_len:
            if current.strip():
                chunks.append(current.strip())
            if len(s) > max_len:
                for i in range(0, len(s), max_len):
                    chunks.append(s[i:i+max_len].strip())
                current = ''
            else:
                current = s
        else:
            current = (current + ' ' + s).strip()
    if current.strip():
        chunks.append(current.strip())
    return chunks

@app.post("/rag/upload")
async def upload_pdf(file: UploadFile = FastAPIFile(...), session_id: str = "default"):
    """Upload a PDF and store extracted text chunks in memory."""
    try:
        content = await file.read()
        
        # Try PyPDF2 first, fallback to pdfminer
        text = ""
        try:
            import PyPDF2
            reader = PyPDF2.PdfReader(io.BytesIO(content))
            for page in reader.pages:
                page_text = page.extract_text()
                if page_text:
                    text += page_text + "\n"
        except ImportError:
            try:
                from pdfminer.high_level import extract_text as pdfminer_extract
                text = pdfminer_extract(io.BytesIO(content))
            except ImportError:
                return {"error": "No PDF parser available. Install PyPDF2: pip install PyPDF2"}
        
        if not text.strip():
            return {"error": "Could not extract text from PDF", "chunks_count": 0}
        
        chunks = chunk_text(text, 400)
        
        # Store chunks for this session
        if session_id not in upload_chunks:
            upload_chunks[session_id] = []
        upload_chunks[session_id].extend(chunks)
        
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
    """Get stored chunks for a session."""
    chunks = upload_chunks.get(session_id, [])
    return {"session_id": session_id, "chunks_count": len(chunks)}

@app.delete("/rag/chunks/{session_id}")
async def clear_chunks(session_id: str):
    """Clear stored chunks for a session."""
    upload_chunks.pop(session_id, None)
    return {"success": True}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)



