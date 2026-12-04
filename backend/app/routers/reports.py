from datetime import datetime, timezone

from fastapi import APIRouter, File, Form, HTTPException, UploadFile

from app.models.schemas import (
    AnalysisResultPayload,
    AnalysisStatus,
    ReportCategory,
    ReportResponse,
    ReportSummaryPayload,
)
from app.services.analysis import analyse_document
from app.services.storage import report_store
from app.utils.files import make_id, read_upload

router = APIRouter(prefix="/reports", tags=["reports"])


@router.post("/upload", response_model=AnalysisResultPayload)
async def upload_report(
    file: UploadFile = File(...),
    category: ReportCategory = Form(ReportCategory.BLOOD_TEST),
) -> AnalysisResultPayload:
    """Accept a medical report, extract text, and return structured analysis."""
    filename, size, content_type, data = await read_upload(file)
    report_id = make_id()
    analysis, extracted = analyse_document(data, filename, category, content_type)

    report = ReportResponse(
        id=report_id,
        name=filename,
        size=size,
        type=content_type,
        category=category,
        uploadedAt=datetime.now(timezone.utc),
        status=AnalysisStatus.ANALYSED,
        previewUrl=None,
        analysis=analysis,
    )
    report_store.add(report, extracted_text=extracted)
    return AnalysisResultPayload(id=report_id, analysis=analysis)


@router.post("/analyse", response_model=AnalysisResultPayload)
async def analyse_report(
    file: UploadFile = File(...),
    category: ReportCategory = Form(ReportCategory.BLOOD_TEST),
) -> AnalysisResultPayload:
    """Analyse a report file in memory (same pipeline as upload)."""
    filename, size, content_type, data = await read_upload(file)
    report_id = make_id()
    analysis, extracted = analyse_document(data, filename, category, content_type)

    report = ReportResponse(
        id=report_id,
        name=filename,
        size=size,
        type=content_type,
        category=category,
        uploadedAt=datetime.now(timezone.utc),
        status=AnalysisStatus.ANALYSED,
        previewUrl=None,
        analysis=analysis,
    )
    report_store.add(report, extracted_text=extracted)
    return AnalysisResultPayload(id=report_id, analysis=analysis)


@router.get("/summary", response_model=ReportSummaryPayload)
def get_report_summary(report_id: str) -> ReportSummaryPayload:
    report = report_store.get(report_id)
    if not report:
        return ReportSummaryPayload(summary=None)
    return ReportSummaryPayload(summary=report.analysis)


@router.get("", response_model=list[ReportResponse])
def list_reports() -> list[ReportResponse]:
    return report_store.list()


@router.get("/{report_id}", response_model=ReportResponse)
def get_report(report_id: str) -> ReportResponse:
    report = report_store.get(report_id)
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
    return report


@router.delete("/{report_id}")
def delete_report(report_id: str) -> dict[str, bool]:
    deleted = report_store.delete(report_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Report not found")
    return {"ok": True}


@router.delete("")
def clear_reports() -> dict[str, bool]:
    report_store.clear()
    return {"ok": True}
