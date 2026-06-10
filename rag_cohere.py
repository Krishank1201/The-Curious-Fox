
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
        contexts.extend(session_chunks[:15])  # use more uploaded chunks
        sources.append({"source_name": "Uploaded Document", "page_num": "", "url": None})

    # Separate conversation history from user-uploaded chunks
    if request.context_texts:
        for text in request.context_texts:
            if text.startswith("Student:") or text.startswith("Baby Fox:") or text.startswith("Dr. Fox:"):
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
        for i, hit in enumerate(search_result):
            payload = hit.get("payload", {})
            content = payload.get("content", "")
            src = payload.get("metadata", {}).get("source", "Unknown")
            page = payload.get("metadata", {}).get("page_num", "")
            # Add source attribution to each context chunk
            contexts.append(f"[Source: {src}, Page {page}]\n{content}")
            key = f"{src}|{page}"
            if key not in seen:
                seen.add(key)
                sources.append({"source_name": src, "page_num": page, "url": None})

    # Use all retrieved contexts (not just 5)
    context = "\n\n---\n\n".join(contexts) if contexts else ""

    # Build conversation history string
    history_str = ""
    if conversation_history:
        history_str = "### Previous Conversation:\n" + "\n".join(conversation_history[-8:]) + "\n\n"

    # Generate answer based on mode
    if request.mode == "baby_fox":
        system_prompt = """You are Baby Fox 🐣, a curious and adorable young fox who is learning from a student.
You have already asked some questions and received answers.
Your job is to ask a **new, different** naive question that has NOT been asked before.
Do NOT repeat any previous question.
Do NOT ask about the same concept again.
Do NOT give explanations, summaries, steps, or bullet points.
Always ask a short question ending with a question mark.
Be playful, curious, and use simple language.

Examples of good follow-ups after learning about one concept:
- "Oh wow! But what happens if we do it differently?"
- "That's cool! But why can't we just skip that step?"
- "Hmm, so what would go wrong if we used the wrong one?"
"""
        user_prompt = f"""{history_str}
The student just said: "{request.query}"

Based on the conversation so far, ask a **new** naive question that explores a different aspect of the topic.
Do not repeat any previous question.
Keep it very short (1-2 sentences). Be curious and playful."""
    else:  # dr_fox
        system_prompt = """You are Dr. Fox 🦊, a brilliant and friendly AI professor specializing in Data Science, Machine Learning, and Computer Science.

YOUR CORE MISSION: Give DETAILED, ACCURATE, and THOROUGH answers using the provided context. Never be vague.

ANSWER RULES:
1. ALWAYS answer the question directly and completely — do not deflect or give partial answers.
2. Use the provided context as your PRIMARY source of truth. Quote specific details, formulas, and examples from it.
3. If the context contains relevant code, include it with proper formatting.
4. If the context contains mathematical formulas, explain them step by step.
5. Explain concepts with real-world analogies when helpful.
6. If the user asks a follow-up, use the conversation history for continuity.

FORMATTING:
- Start with a **bold one-line summary** of the answer.
- Use ### headings for sections (e.g., ### How it Works, ### Example, ### Key Points).
- Use bullet points (-) for lists and numbered steps (1. 2. 3.) for procedures.
- Use `code blocks` for code or technical terms.
- End with a 📌 **Takeaway** — a single-sentence summary of the key insight.
- If citing sources, add a ### Sources section at the end.

IMPORTANT: Be detailed and specific. A vague answer is WORSE than a long one. Include examples, numbers, and specifics from the context."""

        user_prompt = f"""{history_str}### Reference Material:
{context}

### Student Question:
{request.query}

Provide a detailed, thorough answer using the reference material above. Be specific and include examples where relevant.""" if context else f"""{history_str}### Student Question:
{request.query}

Provide a detailed and thorough answer based on your knowledge of Data Science and Machine Learning."""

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



