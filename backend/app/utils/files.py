import time
import uuid
from pathlib import Path

from fastapi import HTTPException, UploadFile

from app.config import get_settings

ACCEPTED_EXTENSIONS = {".pdf", ".png", ".jpg", ".jpeg"}
ACCEPTED_CONTENT_TYPES = {
    "application/pdf",
    "image/png",
    "image/jpg",
    "image/jpeg",
}


def make_id() -> str:
    return uuid.uuid4().hex[:12] + format(int(time.time() * 1000), "x")[-8:]


def _extension(filename: str) -> str:
    return Path(filename).suffix.lower()


def validate_upload(file: UploadFile) -> None:
    name = file.filename or "upload"
    ext = _extension(name)

    if ext not in ACCEPTED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail=f'"{name}" is not supported. Please upload a PDF, PNG, JPG or JPEG file.',
        )

    content_type = (file.content_type or "").lower()
    if content_type and content_type not in ACCEPTED_CONTENT_TYPES:
        if content_type not in {"application/octet-stream", ""}:
            raise HTTPException(
                status_code=400,
                detail=f'"{name}" has an unsupported content type ({content_type}).',
            )


async def read_upload(file: UploadFile) -> tuple[str, int, str, bytes]:
    """Validate and read an upload into memory.

    Returns (filename, size_bytes, content_type, file_bytes).
    """
    settings = get_settings()
    validate_upload(file)

    data = await file.read()
    size = len(data)

    if size > settings.max_file_size_bytes:
        raise HTTPException(
            status_code=400,
            detail=(
                f'"{file.filename}" is larger than '
                f"{settings.max_file_size_mb} MB. Please upload a smaller file."
            ),
        )

    if size == 0:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")

    filename = file.filename or "upload"
    content_type = file.content_type or _extension(filename).lstrip(".").upper() or "FILE"
    return filename, size, content_type, data
