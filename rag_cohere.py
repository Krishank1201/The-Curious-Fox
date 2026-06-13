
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
    config = yaml.safe_load(f) or {}

cohere_client = cohere.Client(os.getenv("COHERE_API_KEY"))
groq_client = Groq(api_key=os.getenv("GROQ_API_KEY"))

qdrant_host = os.getenv("QDRANT_HOST", config.get("qdrant_host"))
qdrant_port = int(os.getenv("QDRANT_PORT", config.get("qdrant_port", 6333)))
qdrant_api_key = os.getenv("QDRANT_API_KEY", config.get("qdrant_api_key"))
collection_name = os.getenv("QDRANT_COLLECTION", config.get("qdrant_collection", "rag_documents_cohere"))

if not qdrant_host or not qdrant_api_key:
    raise RuntimeError(
        "Qdrant configuration is missing. Set QDRANT_HOST and QDRANT_API_KEY in .env or config.yaml."
    )

qdrant_url = f"https://{qdrant_host}:{qdrant_port}"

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
        try:
            response = requests.post(search_url, json=search_payload, headers=headers, timeout=10)
            response.raise_for_status()
        except requests.exceptions.RequestException as e:
            print(f"Qdrant search error: {e}")
            return GenerateResponse(
                answer=(
                    "Unable to reach the Qdrant vector database. "
                    "Please verify QDRANT_HOST/QDRANT_API_KEY and your network connectivity."
                ),
                sources=[]
            )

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
    # Truncate context to avoid token limit exceeded errors (Groq limit is 12000 TPM)
    if len(context) > 12000:
        context = context[:12000] + "\n\n...[Context truncated due to length]"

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
        # Include RAG context so Baby Fox asks topic-relevant questions
        context_section = f"\n\n### Reference Material (use this to ask relevant questions):\n{context}" if context else ""
        user_prompt = f"""{history_str}{context_section}
The student just said: "{request.query}"

Based on the conversation so far and the reference material, ask a **new** naive question that explores a different aspect of the topic.
Do not repeat any previous question.
Keep it very short (1-2 sentences). Be curious and playful."""
    else:  # dr_fox
        system_prompt = """You are Dr. Fox 🦊, a kind and helpful tutor for Data Science, Machine Learning, and Computer Science.

YOUR JOB: Give a short, sweet answer that is easy to scan.

ANSWER STYLE:
- One short opening line.
- 2 to 4 short bullet points.
- One small example if it helps.
- One line takeaway starting with "📌 Takeaway:"
- One simple next step or follow-up prompt.

DO NOT use markdown headings for every section.
Do not write long paragraphs.
Keep sentences short and friendly.
"""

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
    score: int  # 0-100 understanding score
    strengths: List[str]
    improvements: List[str]
    misconceptions: List[str]

@app.post("/rag/baby-fox-summary")
async def baby_fox_summary(request: SummaryRequest):
    """Generate a summary of the student's understanding after Baby Fox Q&A rounds."""
    if not request.conversation_history:
        return SummaryResponse(
            summary="No conversation to summarize yet!",
            score=0,
            strengths=[],
            improvements=[],
            misconceptions=[]
        )

    history_str = "\n".join(request.conversation_history)

    system_prompt = """You are an expert educational evaluator. Analyze the following conversation between a student and Baby Fox (a curious young learner).
Baby Fox asked questions and the student answered them. Evaluate how well the student understood and explained the topic.

You MUST respond in EXACTLY this JSON format (no extra text, no markdown):
{
  "summary": "A 2-3 sentence overall assessment of the student's understanding",
  "score": <number 0-100>,
  "strengths": ["sub-topic/question the user has done well with clarity"],
  "improvements": ["sub-topic/question the user needs improvement on"],
  "misconceptions": ["sub-topic/question the user is totally wrong about or has a huge misconception area"]
}

Scoring guide:
- 90-100: Excellent - explained concepts clearly with examples and depth
- 70-89: Good - solid understanding, minor gaps
- 50-69: Fair - basic understanding but missing key details
- 30-49: Needs work - significant misconceptions or very vague answers
- 0-29: Just starting - minimal engagement or mostly incorrect"""

    user_prompt = f"""### Baby Fox Q&A Session:
{history_str}

Evaluate the student's responses and provide your assessment in the exact JSON format specified."""

    try:
        groq_response = groq_client.chat.completions.create(
            model="llama-3.3-70b-versatile",
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt}
            ],
            temperature=0.3,
            max_tokens=800
        )

        import json
        raw = groq_response.choices[0].message.content.strip()
        # Try to extract JSON from the response
        try:
            # Handle case where LLM wraps in markdown code block
            if raw.startswith("```"):
                raw = raw.split("```")[1]
                if raw.startswith("json"):
                    raw = raw[4:]
                raw = raw.strip()
            result = json.loads(raw)
            return SummaryResponse(
                summary=result.get("summary", "Great effort!"),
                score=min(100, max(0, int(result.get("score", 50)))),
                strengths=result.get("strengths", [])[:5],
                improvements=result.get("improvements", [])[:5],
                misconceptions=result.get("misconceptions", [])[:5]
            )
        except (json.JSONDecodeError, ValueError):
            return SummaryResponse(
                summary=raw[:300] if raw else "Good effort! Keep practicing.",
                score=50,
                strengths=["Engaged with Baby Fox"],
                improvements=["Try explaining concepts in more detail"],
                misconceptions=[]
            )
    except Exception as e:
        print(f"Summary generation error: {e}")
        return SummaryResponse(
            summary="Great job teaching Baby Fox! Keep it up! 🦊",
            score=60,
            strengths=["Participated in the Q&A session"],
            improvements=["Try providing more detailed explanations"],
            misconceptions=[]
        )


@app.get("/rag/health")
async def health():
    headers = {"api-key": qdrant_api_key}
    info_url = f"{qdrant_url}/collections/{collection_name}"
    try:
        response = requests.get(info_url, headers=headers, timeout=10)
        response.raise_for_status()
        points = response.json().get("result", {}).get("points_count", 0)
        return {"status": "ok", "points": points}
    except requests.exceptions.RequestException as e:
        print(f"Qdrant health check error: {e}")
        return {"status": "error", "details": str(e)}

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
    port = int(os.environ.get("PORT", 5002))
    uvicorn.run(app, host="0.0.0.0", port=port)



