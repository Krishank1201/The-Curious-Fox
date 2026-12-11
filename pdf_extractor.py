"""Shared PyMuPDF PDF text and embedded figure extraction utilities."""

import re
from pathlib import Path
from typing import Dict, List, Optional, Tuple, Union

import pymupdf
from langchain_text_splitters import RecursiveCharacterTextSplitter

MIN_IMAGE_WIDTH = 80
MIN_IMAGE_HEIGHT = 80
MIN_IMAGE_BYTES = 512

CAPTION_RE = re.compile(
    r"^(?:fig(?:ure)?|diagram|chart|graph|table)\s*\d*[:.\-]?\s*.+",
    re.IGNORECASE,
)


def _safe_stem(name: str) -> str:
    stem = Path(name).stem
    cleaned = re.sub(r"[^A-Za-z0-9_-]+", "_", stem).strip("_")
    return cleaned or "document"


def _find_caption_or_context(page_text: str) -> str:
    lines = [ln.strip() for ln in page_text.splitlines() if ln.strip()]
    for line in lines:
        if CAPTION_RE.match(line):
            return line[:220]
    joined = " ".join(lines)
    return joined[:180] + ("..." if len(joined) > 180 else "")


def extract_pdf_chunks_and_images(
    pdf_source: Union[Path, str, bytes],
    source_name: str,
    output_dir: Union[Path, str],
    chunk_size: int = 400,
    chunk_overlap: int = 150,
    session_prefix: str = "",
) -> Tuple[List[Dict], List[Dict]]:
    """
    Extract page-level text chunks and embedded raster figures using PyMuPDF.

    Returns:
        (chunks, extracted_images)
        - Each chunk dict contains: content, source, page_num, image_urls
        - Each image dict contains: url, source_name, page_num, caption
    """
    out_path = Path(output_dir)
    out_path.mkdir(parents=True, exist_ok=True)

    splitter = RecursiveCharacterTextSplitter(
        chunk_size=chunk_size,
        chunk_overlap=chunk_overlap,
        separators=["\n\n", "\n", ". ", " ", ""],
    )

    doc = (
        pymupdf.open(stream=pdf_source, filetype="pdf")
        if isinstance(pdf_source, (bytes, bytearray))
        else pymupdf.open(pdf_source)
    )

    prefix_parts = [_safe_stem(session_prefix)] if session_prefix else []
    prefix_parts.append(_safe_stem(source_name))
    file_prefix = "_".join(prefix_parts)

    chunks: List[Dict] = []
    extracted_images: List[Dict] = []

    try:
        for page_num, page in enumerate(doc, start=1):
            page_text = (page.get_text("text") or "").strip()
            caption = _find_caption_or_context(page_text)

            page_image_urls: List[str] = []
            seen_xrefs = set()
            img_idx = 0

            for img_info in page.get_images(full=True):
                xref = img_info[0]
                if xref in seen_xrefs:
                    continue
                seen_xrefs.add(xref)

                try:
                    base_img = doc.extract_image(xref)
                except Exception:
                    continue

                if not base_img:
                    continue

                width = int(base_img.get("width", 0) or 0)
                height = int(base_img.get("height", 0) or 0)
                img_bytes: Optional[bytes] = base_img.get("image")
                ext = (base_img.get("ext") or "png").lower()
                if ext == "jpeg":
                    ext = "jpg"

                if (
                    not img_bytes
                    or width < MIN_IMAGE_WIDTH
                    or height < MIN_IMAGE_HEIGHT
                    or len(img_bytes) < MIN_IMAGE_BYTES
                ):
                    continue

                img_idx += 1
                filename = f"{file_prefix}_p{page_num}_img{img_idx}.{ext}"
                (out_path / filename).write_bytes(img_bytes)

                image_url = f"/rag/images/{filename}"
                page_image_urls.append(image_url)
                extracted_images.append(
                    {
                        "url": image_url,
                        "source_name": source_name,
                        "page_num": page_num,
                        "caption": caption or f"Figure from {source_name} (page {page_num})",
                    }
                )

            if page_text:
                for piece in splitter.split_text(page_text):
                    cleaned = piece.strip()
                    if not cleaned:
                        continue
                    chunks.append(
                        {
                            "content": cleaned,
                            "source": source_name,
                            "page_num": page_num,
                            "image_urls": page_image_urls,
                        }
                    )
            elif page_image_urls:
                chunks.append(
                    {
                        "content": f"[Figure from {source_name}, Page {page_num}] {caption}".strip(),
                        "source": source_name,
                        "page_num": page_num,
                        "image_urls": page_image_urls,
                    }
                )
    finally:
        doc.close()

    return chunks, extracted_images
