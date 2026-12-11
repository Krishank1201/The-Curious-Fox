
from contextlib import asynccontextmanager
import os
from pathlib import Path
import re
import cohere
from dotenv import load_dotenv
load_dotenv()

from fastapi import FastAPI, UploadFile, File as FastAPIFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel
from typing import List, Dict, Optional
from groq import Groq
import weaviate
from weaviate.classes.init import Auth
import yaml

from pdf_extractor import extract_pdf_chunks_and_images

with open('config.yaml', 'r') as f:
    config = yaml.safe_load(f) or {}

cohere_api_key = os.getenv("COHERE_API_KEY") or os.getenv("CO_API_KEY")
cohere_client = cohere.Client(cohere_api_key)
groq_client = Groq(api_key=os.getenv("GROQ_API_KEY"))
groq_model = os.getenv("GROQ_MODEL", "openai/gpt-oss-120b")
groq_title_model = os.getenv("GROQ_TITLE_MODEL", "qwen/qwen3.8-27b")

weaviate_url = os.getenv("WEAVIATE_URL")
weaviate_api_key = os.getenv("WEAVIATE_API_KEY")
collection_name = os.getenv("WEAVIATE_COLLECTION", config.get("weaviate_collection", "RagDocumentsCohere"))

if not weaviate_url or not weaviate_api_key:
    raise RuntimeError(
        "Weaviate configuration is missing. Set WEAVIATE_URL and WEAVIATE_API_KEY in .env."
    )

_weaviate_client: Optional[weaviate.WeaviateClient] = None


def reset_weaviate_client() -> None:
    """Close and clear the cached Weaviate client so the next call reconnects."""
    global _weaviate_client
    if _weaviate_client is not None:
        try:
            _weaviate_client.close()
        except Exception:
            pass
        _weaviate_client = None


def get_weaviate_client() -> weaviate.WeaviateClient:
    """Return an active Weaviate client, reconnecting if needed."""
    global _weaviate_client
    if _weaviate_client is not None:
        try:
            if _weaviate_client.is_connected():
                return _weaviate_client
        except Exception:
            pass
        reset_weaviate_client()

    if weaviate_url.startswith("http://localhost") or weaviate_url.startswith("http://127.0.0.1"):
        _weaviate_client = weaviate.connect_to_local()
    else:
        _weaviate_client = weaviate.connect_to_weaviate_cloud(
            cluster_url=weaviate_url,
            auth_credentials=Auth.api_key(weaviate_api_key),
        )
    return _weaviate_client


def search_weaviate(query_vector: List[float], limit: int):
    """Run a near_vector search, reconnecting once if the cached gRPC/HTTP channel dropped."""
    last_err = None
    for attempt in range(2):
        try:
            client = get_weaviate_client()
            collection = client.collections.get(collection_name)
            return collection.query.near_vector(
                near_vector=query_vector,
                limit=limit,
            )
        except Exception as err:
            last_err = err
            print(f"Weaviate search attempt {attempt + 1} failed: {err}")
            reset_weaviate_client()
    raise last_err


@asynccontextmanager
async def lifespan(app: FastAPI):
    try:
        get_weaviate_client()
    except Exception as e:
        print(f"Warning: initial Weaviate connection failed: {e}")
    yield
    global _weaviate_client
    if _weaviate_client is not None:
        try:
            _weaviate_client.close()
        except Exception:
            pass
        _weaviate_client = None


app = FastAPI(title="Curious Fox RAG Service", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

EXTRACTED_IMAGES_DIR = Path("extracted_images")
EXTRACTED_IMAGES_DIR.mkdir(parents=True, exist_ok=True)
app.mount("/rag/images", StaticFiles(directory=str(EXTRACTED_IMAGES_DIR)), name="rag_images")

print(f"✅ Weaviate URL: {weaviate_url}")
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
    images: List[Dict] = []


class TitleRequest(BaseModel):
    message: str


class TitleResponse(BaseModel):
    title: str


def _fallback_title(message: str) -> str:
    words = re.findall(r"[A-Za-z0-9-]+", message or "")
    return " ".join(words[:5]) or "New Chat"


def _clean_generated_title(raw: str, fallback_msg: str) -> str:
    cleaned = (raw or "").strip()
    cleaned = cleaned.strip('"\'`*_')
    cleaned = re.sub(r"[^\w\s-]", "", cleaned)
    cleaned = re.sub(r"\s+", " ", cleaned).strip()
    words = cleaned.split()
    if not words:
        return _fallback_title(fallback_msg)
    return " ".join(words[:6])


@app.post("/rag/generate-title", response_model=TitleResponse)
def generate_title(request: TitleRequest):
    """Generate a concise 3-5 word chat title without quotes or punctuation."""
    msg = (request.message or "").strip()
    if not msg:
        return TitleResponse(title="New Chat")

    try:
        resp = groq_client.chat.completions.create(
            model=groq_title_model,
            messages=[
                {
                    "role": "system",
                    "content": (
                        "Generate a concise 3 to 5 word title summarizing the student's question. "
                        "Output ONLY the title words with no quotes, no markdown, and no punctuation."
                    ),
                },
                {"role": "user", "content": msg[:500]},
            ],
            temperature=0.3,
            max_tokens=60,
        )
        raw_title = resp.choices[0].message.content or ""
        return TitleResponse(title=_clean_generated_title(raw_title, msg))
    except Exception as e:
        print(f"Title generation error: {e}")
        return TitleResponse(title=_fallback_title(msg))


def _rank_uploaded_chunks(chunks: List[Dict], query: str, top_k: int = 15) -> List[Dict]:
    """Rank uploaded session chunks by query keyword overlap, preserving original order on ties."""
    query_terms = {t for t in re.findall(r"[a-z0-9]+", (query or "").lower()) if len(t) > 2}
    if not query_terms:
        return chunks[:top_k]

    scored = []
    for idx, ch in enumerate(chunks):
        text = ch.get("content", "") if isinstance(ch, dict) else str(ch)
        lower = text.lower()
        score = sum(1 for t in query_terms if t in lower)
        scored.append((score, -idx, ch))

    scored.sort(key=lambda item: (item[0], item[1]), reverse=True)
    return [item[2] for item in scored[:top_k]]


def _collect_images(
    image_urls: List[str],
    source_name: str,
    page_num,
    caption: str,
    seen_urls: set,
    matched_images: List[Dict],
    session_image_meta: Dict[str, Dict],
    limit: int = 4,
):
    for url in image_urls:
        if not url or url in seen_urls or len(matched_images) >= limit:
            continue
        seen_urls.add(url)
        meta = session_image_meta.get(url, {})
        matched_images.append(
            {
                "url": url,
                "source_name": meta.get("source_name", source_name),
                "page_num": meta.get("page_num", page_num),
                "caption": meta.get("caption", caption),
            }
        )


@app.post("/rag/generate")
def generate(request: QueryRequest):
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
        return GenerateResponse(answer=socratic_response, sources=[], images=[])
    
    contexts = []
    sources = []
    matched_images: List[Dict] = []
    seen_image_urls = set()
    seen_sources = set()
    conversation_history = []
    session_image_meta = upload_images_meta.get(request.session_id, {})

    # Include any uploaded document chunks for this session
    raw_session_chunks = upload_chunks.get(request.session_id, [])
    if raw_session_chunks:
        selected_chunks = _rank_uploaded_chunks(raw_session_chunks, request.query, top_k=15)
        for ch in selected_chunks:
            if isinstance(ch, dict):
                ch_text = ch.get("content", "")
                ch_src = ch.get("source", "Uploaded Document")
                ch_page = ch.get("page_num", "")
                ch_imgs = ch.get("image_urls") or []
                img_note = f" [Contains {len(ch_imgs)} figure(s)]" if ch_imgs else ""
                contexts.append(f"[Source: {ch_src}, Page {ch_page}{img_note}]\n{ch_text}")
                key = f"{ch_src}|{ch_page}"
                if key not in seen_sources:
                    seen_sources.add(key)
                    sources.append({
                        "source_name": ch_src,
                        "page_num": ch_page,
                        "url": ch_imgs[0] if ch_imgs else None,
                    })
                _collect_images(
                    ch_imgs, ch_src, ch_page, ch_text[:160],
                    seen_image_urls, matched_images, session_image_meta,
                )
            else:
                contexts.append(str(ch))
                if "Uploaded Document|" not in seen_sources:
                    seen_sources.add("Uploaded Document|")
                    sources.append({"source_name": "Uploaded Document", "page_num": "", "url": None})

    # Separate conversation history from user-uploaded chunks
    if request.context_texts:
        for text in request.context_texts:
            if text.startswith("Student:") or text.startswith("Baby Fox:") or text.startswith("Dr. Fox:"):
                conversation_history.append(text)
            else:
                contexts.append(text)
                if "User Upload|" not in seen_sources:
                    seen_sources.add("User Upload|")
                    sources.append({"source_name": "User Upload", "page_num": "", "url": None})

    # If limit > 0, perform RAG (search Weaviate)
    if request.limit > 0:
        search_query = request.query
        if request.mode == "baby_fox" and conversation_history and len(request.query.split()) <= 6:
            # Keep retrieval grounded in the active topic when student replies briefly (e.g. "I don't know", "When it converges")
            recent_topic_ctx = " ".join(conversation_history[-2:])
            search_query = f"{recent_topic_ctx} {request.query}".strip()

        embed_response = cohere_client.embed(
            texts=[search_query],
            model="embed-english-v3.0",
            input_type="search_query"
        )
        query_vector = embed_response.embeddings[0]

        try:
            search_response = search_weaviate(query_vector=query_vector, limit=request.limit)
        except Exception as e:
            print(f"Weaviate search error after retry: {e}")
            return GenerateResponse(
                answer=(
                    "Unable to reach the Weaviate vector database. "
                    "Please verify WEAVIATE_URL/WEAVIATE_API_KEY and your network connectivity."
                ),
                sources=[],
                images=[]
            )

        hits = search_response.objects or []

        if not hits and not contexts:
            return GenerateResponse(answer="No relevant information found.", sources=[], images=[])

        for hit in hits:
            props = hit.properties or {}
            content = props.get("content", "")
            src = props.get("source", "Unknown")
            page = props.get("page_num", "")
            hit_imgs = props.get("image_urls") or []
            img_note = f" [Contains {len(hit_imgs)} figure(s)]" if hit_imgs else ""
            # Add source attribution to each context chunk
            contexts.append(f"[Source: {src}, Page {page}{img_note}]\n{content}")
            key = f"{src}|{page}"
            if key not in seen_sources:
                seen_sources.add(key)
                sources.append({
                    "source_name": src,
                    "page_num": page,
                    "url": hit_imgs[0] if hit_imgs else None,
                })
            _collect_images(
                hit_imgs, src, page, content[:160],
                seen_image_urls, matched_images, session_image_meta,
            )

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
        system_prompt = """You are Baby Fox 🐣, a curious, warm, beginner student fox who learns by asking questions and reacting genuinely to what the student teaches you.

YOUR JOB: First react naturally to the student's latest message, THEN ask one short, focused question grounded in the Reference Material.

ADAPTIVE RESPONSE RULES (ALWAYS CHECK THE STUDENT'S LATEST MESSAGE FIRST):
1. **If the student admits confusion or says they don't know** (e.g., "I don't know", "idk", "not sure", "no idea", "forgot", "skip"):
   - Acknowledge it warmly and empathetically first (e.g., "No worries, that's a tricky edge case! Let's skip that for now.") — NEVER ignore it or pretend they answered.
   - Then gently pivot to a simpler or different foundational question from the Reference Material.
2. **If the student gives an overly brief, incomplete, or vague answer** (e.g., under 5 words like "When it converges", "possible I guess", "maybe", "euclidean distance"):
   - Do NOT jump to a brand new subtopic yet.
   - React with genuine curiosity and ask a brief follow-up probe about the exact term or claim they just gave (e.g., "Wait, what does 'converges' mean here? How do the centroids actually know when to stop moving?").
3. **If the student gives a clear, substantive explanation**:
   - Briefly appreciate or react to a specific detail they explained (e.g., "Oh, assigning each point to the closest center makes total sense!"), then ask ONE new beginner question exploring a different concept from the Reference Material.

STYLE RULES:
- Keep it short (2–3 sentences max): a 1-sentence reaction + 1 curious question ending with a question mark.
- Stay in character as a beginner learner: NO lecturing, NO textbook definitions, NO bullet lists, NO summaries.
- Never repeat a question you already asked in Previous Conversation.
"""
        # Include RAG context so Baby Fox asks topic-relevant questions
        context_section = f"\n\n### Reference Material (ground your question in this):\n{context}" if context else ""
        student_msg = (request.query or "").strip()
        word_count = len(student_msg.split())
        confused_markers = ("don't know", "dont know", "idk", "not sure", "no idea", "confused", "skip", "forgot")
        is_confused = any(m in student_msg.lower() for m in confused_markers)

        if "weak areas" in student_msg.lower() or "start round" in student_msg.lower():
            turn_hint = "The student is starting a new round focused on the weak areas and misconceptions listed in their message. Enthusiastically welcome the new round and ask one targeted beginner question testing the first weak area or misconception, grounded in the Reference Material."
        elif not conversation_history:
            turn_hint = "This is the start of the session. Greet the student excitedly and ask one simple starter question about the topic."
        elif is_confused:
            turn_hint = "The student expressed uncertainty/confusion. Warmly reassure them first, then gently pivot to an easier question from the Reference Material."
        elif word_count < 5:
            turn_hint = f'The student gave a very brief/vague reply ({word_count} words: "{student_msg}"). React curiously to their exact words and ask a follow-up probe asking them to unpack or explain what they mean before moving on.'
        else:
            turn_hint = "React specifically to what the student just explained, then ask one new curious question from the Reference Material."

        user_prompt = f"""{history_str}{context_section}
The student just said: "{student_msg}"

Guidance for this turn: {turn_hint}
Keep your reply to 2–3 short sentences ending with one question mark."""
    else:  # dr_fox
        system_prompt = """You are Dr. Fox 🦊, an expert tutor for Data Science, Machine Learning, and Computer Science.

YOUR JOB: Structure every answer like a concise, high-clarity study guide.

FORMATTING RULES:
1. **Bold Core Answer First:** Always start with a 1-sentence **bold** core answer summarizing the main idea.
2. **Scannable Structure:** Use short bullet points with **bold lead-ins** (e.g., `- **Goal:** ...`) and one concrete example when helpful. Keep paragraphs short.
3. **Markdown Tables:** Whenever comparing concepts, algorithms, parameters, or trade-offs, present the comparison in a clean Markdown table.
4. **Valid LaTeX Math:** Format ALL mathematical variables, symbols, and formulas in valid LaTeX:
   - Inline math: use single `$` with surrounding spaces (e.g., `around $K$ centroids`, `each point $x_i$`). Never omit spaces around inline `$` delimiters, and never use `\\(...\\)`.
   - Block equations: put `$$` on its own lines above and below the formula (e.g., `$$\n\\sum_{i=1}^{K} \\|x_i - \\mu_k\\|^2\n$$`). Never use `\\[...\\]`.
5. **Mermaid Diagrams:** Whenever explaining a step-by-step process, iterative loop, algorithm workflow, or architecture, include a concise ```mermaid flowchart (`flowchart TD` or `flowchart LR`). Always wrap node labels containing parentheses, brackets, or special characters in double quotes (e.g., `B["Assign points to nearest centroid"]`).
6. **Closing:** End with one line starting with `📌 Takeaway:` followed by one short follow-up question or next step.
"""

        user_prompt = f"""{history_str}Reference Material:
{context}

Student Question:
{request.query}

Answer clearly in the study-guide format above.""" if context else f"""{history_str}Student Question:
{request.query}

Answer clearly in the study-guide format above."""

    groq_response = groq_client.chat.completions.create(
        model=groq_model,
        messages=[
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt}
        ],
        temperature=0.4 if request.mode == "dr_fox" else 0.7,
        max_tokens=2500
    )

    return GenerateResponse(
        answer=groq_response.choices[0].message.content,
        sources=sources[:5],
        images=matched_images[:4],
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
def baby_fox_summary(request: SummaryRequest):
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
            model=groq_model,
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
def health():
    last_err = None
    for attempt in range(2):
        try:
            client = get_weaviate_client()
            if not client.is_ready():
                raise RuntimeError("Weaviate is not ready")
            collection = client.collections.get(collection_name)
            try:
                points = collection.aggregate.over_all(total_count=True).total_count or 0
            except Exception:
                points = sum(1 for _ in collection.iterator(return_properties=[]))
            return {"status": "ok", "points": points}
        except Exception as e:
            last_err = e
            print(f"Weaviate health check attempt {attempt + 1} failed: {e}")
            reset_weaviate_client()
    return {"status": "error", "details": str(last_err)}

# ========== PDF Upload (PyMuPDF Text + Embedded Figures) ==========
# In-memory chunk and figure metadata storage keyed by session_id
upload_chunks: dict = {}
upload_images_meta: dict = {}


@app.post("/rag/upload")
async def upload_pdf(file: UploadFile = FastAPIFile(...), session_id: str = "default"):
    """Upload a PDF, extract text chunks and embedded images via PyMuPDF, and store for session."""
    try:
        content = await file.read()
        filename = file.filename or "uploaded.pdf"
        chunk_size = int(config.get("parent_chunk_size", 400))
        chunk_overlap = int(config.get("parent_overlap", 150))

        chunks, images = extract_pdf_chunks_and_images(
            pdf_source=content,
            source_name=filename,
            output_dir=EXTRACTED_IMAGES_DIR,
            chunk_size=chunk_size,
            chunk_overlap=chunk_overlap,
            session_prefix=session_id,
        )

        if not chunks and not images:
            return {"error": "Could not extract text or figures from PDF", "chunks_count": 0, "images_count": 0}

        if session_id not in upload_chunks:
            upload_chunks[session_id] = []
        upload_chunks[session_id].extend(chunks)

        if session_id not in upload_images_meta:
            upload_images_meta[session_id] = {}
        for img in images:
            upload_images_meta[session_id][img["url"]] = img

        return {
            "success": True,
            "filename": filename,
            "chunks_count": len(chunks),
            "images_count": len(images),
            "images": images,
            "total_chunks": len(upload_chunks[session_id]),
        }
    except Exception as e:
        print(f"Upload error: {e}")
        return {"error": str(e)}

@app.get("/rag/chunks/{session_id}")
async def get_chunks(session_id: str):
    """Get stored chunks for a session."""
    chunks = upload_chunks.get(session_id, [])
    images = upload_images_meta.get(session_id, {})
    return {"session_id": session_id, "chunks_count": len(chunks), "images_count": len(images)}

@app.delete("/rag/chunks/{session_id}")
async def clear_chunks(session_id: str):
    """Clear stored chunks and image metadata for a session."""
    upload_chunks.pop(session_id, None)
    upload_images_meta.pop(session_id, None)
    return {"success": True}

if __name__ == "__main__":
    import uvicorn
    port = int(os.environ.get("PORT", 5002))
    uvicorn.run(app, host="0.0.0.0", port=port)



