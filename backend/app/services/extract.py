"""Extract plain text from uploaded medical report bytes (in-memory only)."""

from __future__ import annotations

from io import BytesIO
from pathlib import Path


def extract_text(file_bytes: bytes, filename: str, content_type: str = "") -> str:
    """Return extracted text, or empty string if nothing readable was found."""
    ext = Path(filename or "").suffix.lower()
    ctype = (content_type or "").lower()

    if ext == ".pdf" or "pdf" in ctype:
        return _extract_pdf(file_bytes)

    # Images need OCR tooling; without it we cannot read pixel text reliably.
    if ext in {".png", ".jpg", ".jpeg"} or ctype.startswith("image/"):
        return ""

    # Unknown binary — try PDF parser as a last resort (some uploads mislabeled).
    pdf_try = _extract_pdf(file_bytes)
    return pdf_try


def _extract_pdf(file_bytes: bytes) -> str:
    try:
        from pypdf import PdfReader
    except ImportError:
        return ""

    try:
        reader = PdfReader(BytesIO(file_bytes))
        parts: list[str] = []
        for page in reader.pages:
            text = page.extract_text() or ""
            if text.strip():
                parts.append(text)
        return "\n".join(parts).strip()
    except Exception:
        return ""
