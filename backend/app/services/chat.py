"""Chat replies grounded on the linked report analysis / extracted text."""

from __future__ import annotations

import re
from typing import Optional

from app.models.schemas import (
    AIReplyPayload,
    ReportAnalysis,
    StructuredAIResponse,
    StructuredFinding,
)
from app.services.storage import report_store

EMERGENCY_PATTERN = re.compile(
    r"(chest pain|shortness of breath|severe bleeding|unconscious|stroke|suicidal)",
    re.IGNORECASE,
)


def generate_reply(
    message: str,
    context: Optional[str] = None,
    report_id: Optional[str] = None,
    report_analysis: Optional[ReportAnalysis] = None,
) -> AIReplyPayload:
    lower = message.lower().strip()
    analysis = report_analysis or _resolve_report_analysis(report_id)
    extracted = report_store.get_text(report_id) if report_id else ""

    if EMERGENCY_PATTERN.search(lower):
        return AIReplyPayload(
            text="Emergency situation detected. Please seek immediate medical help.",
            structured=StructuredAIResponse(
                summary=(
                    "Your message mentions symptoms that may be serious. "
                    "MediGuide AI is not an emergency service."
                ),
                findings=[],
                normalResults=[],
                toDiscuss=[],
                terminology=[],
                nextSteps=[
                    "Call your local emergency number (such as 911 or 112) right away.",
                    "Go to the nearest emergency department as soon as possible.",
                    "Do not wait for an online reply if symptoms are severe — get hands-on medical help.",
                ],
            ),
        )

    # Linked report: answer from that document first.
    if analysis:
        matched = _match_finding(lower, analysis)
        if matched:
            return _reply_for_finding(matched, analysis)

        if _wants_abnormals(lower):
            return AIReplyPayload(
                text="Here are the values from your report that may need discussion.",
                structured=_analysis_to_structured(
                    analysis,
                    summary_override=(
                        "From your uploaded report, these items were flagged relative to the "
                        "reference ranges used for comparison. This is not a diagnosis."
                        if analysis.toDiscuss
                        else "No clearly out-of-range values were detected in the extracted findings."
                    ),
                    findings_override=[
                        f
                        for f in analysis.findings
                        if f.status in {"high", "low", "attention"}
                    ]
                    or analysis.findings,
                ),
            )

        if _wants_report_summary(lower) or _is_generic_followup(lower):
            return AIReplyPayload(
                text="Here is a plain-language summary based on your uploaded report.",
                structured=_analysis_to_structured(analysis),
            )

        # Search extracted text for a user-mentioned term.
        if extracted:
            hit = _snippet_for_query(lower, extracted)
            if hit:
                return AIReplyPayload(
                    text="I found this in your uploaded document.",
                    structured=StructuredAIResponse(
                        summary=(
                            f'In your uploaded report text I found: "{hit}". '
                            "Please confirm against the original printout with your doctor."
                        ),
                        findings=[StructuredFinding(label="Document excerpt", value=hit[:160])],
                        normalResults=analysis.normalResults,
                        toDiscuss=analysis.toDiscuss,
                        terminology=analysis.terminology,
                        nextSteps=analysis.nextSteps
                        or ["Discuss this excerpt with your doctor for personal medical advice."],
                    ),
                )

        # Default when a report is linked: always return that report's analysis.
        return AIReplyPayload(
            text="Here is what your linked report shows.",
            structured=_analysis_to_structured(analysis),
        )

    # No linked report — keep educational topic replies.
    return _educational_reply(lower, context)


def _resolve_report_analysis(report_id: Optional[str]) -> Optional[ReportAnalysis]:
    if not report_id:
        return None
    report = report_store.get(report_id)
    return report.analysis if report else None


def _match_finding(lower: str, analysis: ReportAnalysis):
    aliases = {
        "haemoglobin": ["haemoglobin", "hemoglobin", "hb", "hgb"],
        "glucose": ["glucose", "sugar", "fbs", "rbs"],
        "platelet": ["platelet", "plt"],
        "wbc": ["wbc", "white blood", "leucocyte", "leukocyte"],
        "creatinine": ["creatinine"],
        "cholesterol": ["cholesterol"],
        "tsh": ["tsh", "thyroid"],
        "vitamin d": ["vitamin d", "vit d"],
        "protein": ["protein"],
        "impression": ["impression", "conclusion", "scan", "mri", "ct", "x-ray", "xray"],
    }
    for finding in analysis.findings:
        name_l = finding.name.lower()
        if name_l in lower or any(tok in lower for tok in name_l.split() if len(tok) > 3):
            return finding
        for keys in aliases.values():
            if any(k in lower for k in keys) and any(k in name_l for k in keys):
                return finding
    return None


def _reply_for_finding(finding, analysis: ReportAnalysis) -> AIReplyPayload:
    badge = None
    tone: Optional[str] = "good"
    if finding.status == "high":
        badge, tone = "Above range", "warn"
    elif finding.status == "low":
        badge, tone = "Below range", "warn"
    elif finding.status == "attention":
        badge, tone = "Note", "warn"

    summary = (
        f"In your uploaded report, {finding.name} is recorded as {finding.value}"
        + (f" (reference range {finding.range})" if finding.range and finding.range != "—" else "")
        + ". This explanation is based on text extracted from your document and is not a diagnosis."
    )
    return AIReplyPayload(
        text=f"From your report: {finding.name} = {finding.value}.",
        structured=StructuredAIResponse(
            summary=summary,
            findings=[
                StructuredFinding(
                    label=finding.name,
                    value=finding.value,
                    badge=badge,
                    badgeTone=tone,  # type: ignore[arg-type]
                )
            ],
            normalResults=[f.name for f in analysis.findings if f.status == "normal"][:5],
            toDiscuss=analysis.toDiscuss,
            terminology=analysis.terminology,
            nextSteps=[
                "Ask your doctor how this value applies to you personally.",
                "Confirm the laboratory's printed reference range on your report.",
            ],
        ),
    )


def _wants_report_summary(lower: str) -> bool:
    triggers = (
        "what does my report",
        "explain my report",
        "explain this report",
        "summary",
        "indicate",
        "tell me about my report",
        "analyse my report",
        "analyze my report",
        "what did you find",
        "show my results",
        "my report",
    )
    return any(t in lower for t in triggers)


def _wants_abnormals(lower: str) -> bool:
    triggers = (
        "outside the normal",
        "abnormal",
        "high values",
        "low values",
        "flagged",
        "to discuss",
        "worry",
        "concern",
    )
    return any(t in lower for t in triggers)


def _is_generic_followup(lower: str) -> bool:
    return lower in {"hi", "hello", "hey", "ok", "yes", "help"} or len(lower) < 4


def _snippet_for_query(lower: str, extracted: str) -> str:
    # Use significant tokens from the question to find a line in the document.
    tokens = [t for t in re.findall(r"[a-zA-Z]{4,}", lower) if t not in {
        "what", "does", "about", "with", "from", "your", "mine", "this", "that",
        "have", "tell", "please", "report", "value", "values", "result", "results",
    }]
    if not tokens:
        return ""
    for line in extracted.splitlines():
        line_l = line.lower()
        if any(tok in line_l for tok in tokens) and any(ch.isdigit() for ch in line):
            return " ".join(line.split())
    return ""


def _analysis_to_structured(
    analysis: ReportAnalysis,
    summary_override: Optional[str] = None,
    findings_override=None,
) -> StructuredAIResponse:
    source = findings_override if findings_override is not None else analysis.findings
    findings: list[StructuredFinding] = []
    for f in source:
        badge = None
        tone: Optional[str] = "good"
        if f.status == "high":
            badge, tone = "Above range", "warn"
        elif f.status == "low":
            badge, tone = "Below range", "warn"
        elif f.status == "attention":
            badge, tone = "Note", "warn"
        findings.append(
            StructuredFinding(
                label=f.name,
                value=f.value,
                badge=badge,
                badgeTone=tone,  # type: ignore[arg-type]
            )
        )
    return StructuredAIResponse(
        summary=summary_override or analysis.summary,
        findings=findings,
        normalResults=analysis.normalResults,
        toDiscuss=analysis.toDiscuss,
        terminology=analysis.terminology,
        nextSteps=analysis.nextSteps,
    )


def _educational_reply(lower: str, context: Optional[str]) -> AIReplyPayload:
    if "haemoglobin" in lower or "hemoglobin" in lower:
        return AIReplyPayload(
            text="Haemoglobin explained simply.",
            structured=StructuredAIResponse(
                summary=(
                    "Haemoglobin is a protein in your red blood cells that carries oxygen throughout "
                    "your body. Upload your report (or share your number) so it can be compared with "
                    "a reference range."
                ),
                findings=[],
                normalResults=[],
                toDiscuss=[],
                terminology=[
                    {
                        "term": "Haemoglobin",
                        "meaning": "A protein in red blood cells that carries oxygen around the body.",
                    }
                ],
                nextSteps=[
                    "Attach your blood report, or type your haemoglobin value (for example 11.2 g/dL)."
                ],
            ),
        )

    context_note = f" Related context: {context}." if context else ""
    return AIReplyPayload(
        text="Upload a report or ask about a specific result.",
        structured=StructuredAIResponse(
            summary=(
                "I can explain values from your uploaded medical report in everyday language. "
                "Attach a PDF report, or ask about a specific test name."
                + context_note
            ),
            findings=[StructuredFinding(label="Tip", value="Attach a report to ground answers in your results")],
            normalResults=[],
            toDiscuss=[],
            terminology=[
                {
                    "term": "Reference range",
                    "meaning": (
                        "The range of values seen in most healthy people for a given test. "
                        "Ranges vary between laboratories."
                    ),
                }
            ],
            nextSteps=[
                "Use the paperclip to upload a PDF report.",
                'Then ask: "What does my report indicate?"',
            ],
        ),
    )
