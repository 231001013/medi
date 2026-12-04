from fastapi import APIRouter

from app.models.schemas import AIReplyPayload, ChatMessageRequest
from app.services.chat import generate_reply

router = APIRouter(prefix="/chat", tags=["chat"])


@router.post("/message", response_model=AIReplyPayload)
def send_message(payload: ChatMessageRequest) -> AIReplyPayload:
    """Generate a plain-language reply grounded on the linked report when available."""
    return generate_reply(
        message=payload.message.strip(),
        context=payload.context,
        report_id=payload.reportId,
        report_analysis=payload.reportAnalysis,
    )
