"""In-memory session store — no database, no disk persistence."""

from __future__ import annotations

from threading import Lock
from typing import Optional

from app.models.schemas import ReportResponse


class ReportStore:
    def __init__(self) -> None:
        self._reports: dict[str, ReportResponse] = {}
        self._extracted_text: dict[str, str] = {}
        self._lock = Lock()

    def add(self, report: ReportResponse, extracted_text: str = "") -> ReportResponse:
        with self._lock:
            self._reports[report.id] = report
            if extracted_text:
                self._extracted_text[report.id] = extracted_text
            return report

    def get(self, report_id: str) -> Optional[ReportResponse]:
        with self._lock:
            return self._reports.get(report_id)

    def get_text(self, report_id: str) -> str:
        with self._lock:
            return self._extracted_text.get(report_id, "")

    def list(self) -> list[ReportResponse]:
        with self._lock:
            return sorted(
                self._reports.values(),
                key=lambda r: r.uploadedAt,
                reverse=True,
            )

    def delete(self, report_id: str) -> bool:
        with self._lock:
            self._extracted_text.pop(report_id, None)
            return self._reports.pop(report_id, None) is not None

    def clear(self) -> None:
        with self._lock:
            self._reports.clear()
            self._extracted_text.clear()

    def update(self, report: ReportResponse) -> ReportResponse:
        with self._lock:
            self._reports[report.id] = report
            return report


report_store = ReportStore()
