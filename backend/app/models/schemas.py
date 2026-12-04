from datetime import datetime
from enum import Enum
from typing import Literal, Optional

from pydantic import BaseModel, Field


class ReportCategory(str, Enum):
    BLOOD_TEST = "Blood Test"
    URINE_TEST = "Urine Test"
    MRI_SCAN = "MRI Scan"
    CT_SCAN = "CT Scan"
    X_RAY = "X-Ray"
    ULTRASOUND = "Ultrasound"
    GENERAL_REPORT = "General Report"


class AnalysisStatus(str, Enum):
    PENDING = "pending"
    ANALYSING = "analysing"
    ANALYSED = "analysed"


class Finding(BaseModel):
    name: str
    value: str
    range: str
    status: Literal["normal", "high", "low", "attention"]


class ReportAnalysis(BaseModel):
    reportType: str
    summary: str
    findings: list[Finding] = Field(default_factory=list)
    normalResults: list[str] = Field(default_factory=list)
    toDiscuss: list[str] = Field(default_factory=list)
    terminology: list[dict[str, str]] = Field(default_factory=list)
    nextSteps: list[str] = Field(default_factory=list)


class StructuredFinding(BaseModel):
    label: str
    value: str
    badge: Optional[str] = None
    badgeTone: Optional[Literal["good", "warn", "bad"]] = None


class StructuredAIResponse(BaseModel):
    summary: str
    findings: list[StructuredFinding] = Field(default_factory=list)
    normalResults: list[str] = Field(default_factory=list)
    toDiscuss: list[str] = Field(default_factory=list)
    terminology: list[dict[str, str]] = Field(default_factory=list)
    nextSteps: list[str] = Field(default_factory=list)


class ReportResponse(BaseModel):
    id: str
    name: str
    size: int
    type: str
    category: ReportCategory
    uploadedAt: datetime
    status: AnalysisStatus
    previewUrl: Optional[str] = None
    analysis: Optional[ReportAnalysis] = None


class AnalysisResultPayload(BaseModel):
    id: Optional[str] = None
    analysis: ReportAnalysis


class ReportSummaryPayload(BaseModel):
    summary: Optional[ReportAnalysis] = None


class ChatHistoryItem(BaseModel):
    role: str
    text: str


class ChatMessageRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=4000)
    context: Optional[str] = None
    reportId: Optional[str] = None
    reportAnalysis: Optional[ReportAnalysis] = None
    history: list[ChatHistoryItem] = Field(default_factory=list)


class AIReplyPayload(BaseModel):
    text: str
    structured: Optional[StructuredAIResponse] = None


class HealthResponse(BaseModel):
    status: str
    app: str
    version: str
