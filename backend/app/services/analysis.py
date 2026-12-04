"""Build structured report analysis from uploaded document text."""

from __future__ import annotations

from app.models.schemas import Finding, ReportAnalysis, ReportCategory
from app.services.extract import extract_text
from app.services.parse_labs import parse_findings


REPORT_TYPE_BY_CATEGORY: dict[str, str] = {
    ReportCategory.BLOOD_TEST.value: "Blood Test Report",
    ReportCategory.URINE_TEST.value: "Urine Test Report",
    ReportCategory.MRI_SCAN.value: "MRI Scan Report",
    ReportCategory.CT_SCAN.value: "CT Scan Report",
    ReportCategory.X_RAY.value: "X-Ray Report",
    ReportCategory.ULTRASOUND.value: "Ultrasound Report",
    ReportCategory.GENERAL_REPORT.value: "General Medical Report",
}


def analyse_document(
    file_bytes: bytes,
    filename: str,
    category: str | ReportCategory,
    content_type: str = "",
) -> tuple[ReportAnalysis, str]:
    """Analyse uploaded bytes. Returns (analysis, extracted_text)."""
    cat = category.value if isinstance(category, ReportCategory) else category
    extracted = extract_text(file_bytes, filename, content_type)
    parsed = parse_findings(extracted)

    if parsed:
        findings = [
            Finding(name=f.name, value=f.value, range=f.range, status=f.status) for f in parsed
        ]
        normal = [f"{f.name}: {f.value}" for f in findings if f.status == "normal"]
        discuss = []
        for f in findings:
            if f.status == "high":
                discuss.append(f"{f.name} is {f.value} — above the comparison range ({f.range}).")
            elif f.status == "low":
                discuss.append(f"{f.name} is {f.value} — below the comparison range ({f.range}).")
            elif f.status == "attention":
                discuss.append(f"{f.name}: {f.value} — worth mentioning to your doctor.")

        summary = _summary_from_findings(filename, cat, findings, discuss)
        return (
            ReportAnalysis(
                reportType=REPORT_TYPE_BY_CATEGORY.get(cat, "Medical Report"),
                summary=summary,
                findings=findings,
                normalResults=normal
                or ["No values were clearly marked as within range in the extracted text."],
                toDiscuss=discuss
                or ["Nothing clearly outside a reference range was detected in the extracted values."],
                terminology=_terminology_for(findings),
                nextSteps=[
                    "Compare these extracted numbers with the printed values on your report.",
                    "Ask your doctor about any value marked above/below range.",
                    "This is an explanation of text from your document — not a diagnosis or prescription.",
                ],
            ),
            extracted,
        )

    return _fallback_analysis(filename, cat, extracted), extracted


def analyse_category(category: str | ReportCategory, file_name: str = "") -> ReportAnalysis:
    analysis, _ = analyse_document(b"", file_name, category)
    return analysis


def _summary_from_findings(
    filename: str,
    category: str,
    findings: list[Finding],
    discuss: list[str],
) -> str:
    parts = [f"{f.name} {f.value}" for f in findings[:6]]
    listed = "; ".join(parts)
    if discuss:
        return (
            f'I read your uploaded file "{filename}" ({category}) and found these results: {listed}. '
            f"{discuss[0]} "
            "Please confirm against your original report. This is not a diagnosis."
        )
    return (
        f'I read your uploaded file "{filename}" ({category}) and found these results: {listed}. '
        "Based on the comparison ranges used here, the extracted values look broadly typical — "
        "your doctor should still confirm. This is not a diagnosis."
    )


def _terminology_for(findings: list[Finding]) -> list[dict[str, str]]:
    glossary = {
        "Haemoglobin": "A protein in red blood cells that carries oxygen around the body.",
        "White Blood Cell Count": "How many white cells are in your blood; they help fight infection.",
        "Platelets": "Cell fragments that help your blood clot.",
        "RBC": "Red blood cell count — cells that carry oxygen.",
        "Glucose": "Sugar circulating in your blood.",
        "HbA1c": "Average blood sugar over roughly the past 2–3 months.",
        "Creatinine": "A waste product used to help assess kidney filtration.",
        "Cholesterol (total)": "A blood fat measured as part of heart-health screening.",
        "TSH": "A hormone that helps show how the thyroid is being signalled.",
        "Vitamin D": "A nutrient important for bones and many body processes.",
        "SGPT/ALT": "A liver enzyme; higher levels can mean the liver is under stress.",
        "SGOT/AST": "A liver enzyme measured as part of liver function tests.",
        "Impression": "The radiologist's short summary of what the scan shows.",
        "Reference range": "The range of values seen in most healthy people for a test. It can vary between laboratories.",
    }
    terms: list[dict[str, str]] = []
    used: set[str] = set()
    for f in findings:
        if f.name in glossary and f.name not in used:
            terms.append({"term": f.name, "meaning": glossary[f.name]})
            used.add(f.name)
    if "Reference range" not in used:
        terms.append({"term": "Reference range", "meaning": glossary["Reference range"]})
    return terms


def _fallback_analysis(filename: str, category: str, extracted: str) -> ReportAnalysis:
    report_type = REPORT_TYPE_BY_CATEGORY.get(category, "Medical Report")

    if extracted:
        # Show real excerpts so the user still gets a useful structured answer.
        lines = [
            " ".join(line.split())
            for line in extracted.splitlines()
            if len(line.strip()) >= 8
        ]
        useful = [ln for ln in lines if any(ch.isdigit() for ch in ln)][:6] or lines[:6]
        findings = [
            Finding(name=f"Report line {i + 1}", value=ln[:160], range="—", status="attention")
            for i, ln in enumerate(useful)
        ]
        snippet = " | ".join(useful[:3])
        summary = (
            f'I read text from "{filename}" ({category}). '
            f"Here are the clearest lines I could pull out: {snippet}. "
            "I could not fully map them to standard lab labels, so please ask about a specific test "
            "name or confirm with your doctor. This is not a diagnosis."
        )
        return ReportAnalysis(
            reportType=report_type,
            summary=summary,
            findings=findings
            or [
                Finding(
                    name="Document excerpt",
                    value=" ".join(extracted.split())[:180],
                    range="—",
                    status="attention",
                )
            ],
            normalResults=[],
            toDiscuss=[
                "Some lines were extracted, but labels were unclear — review the original report with your doctor."
            ],
            terminology=[
                {
                    "term": "Reference range",
                    "meaning": "The range of values seen in most healthy people for a test. It can vary between laboratories.",
                }
            ],
            nextSteps=[
                'Ask about a specific test, e.g. "What is my haemoglobin?"',
                "Or type a value from the report into chat for a plain-language explanation.",
                "Always confirm interpretation with your doctor.",
            ],
        )

    is_image = filename.lower().endswith((".png", ".jpg", ".jpeg"))
    summary = (
        f'Your file "{filename}" was received as a {category}, but no readable text could be extracted. '
        + (
            "Photo/scanned reports need a text-based PDF for automatic reading. "
            if is_image
            else "This PDF may be scanned (image-only). "
        )
        + "Type key results into chat (example: “Haemoglobin 11.2 g/dL”). This is not a diagnosis."
    )
    return ReportAnalysis(
        reportType=report_type,
        summary=summary,
        findings=[
            Finding(
                name="Document",
                value="Uploaded — text not readable automatically",
                range="—",
                status="attention",
            )
        ],
        normalResults=[],
        toDiscuss=["Automatic reading was limited — review the original report with your doctor."],
        terminology=[
            {
                "term": "Reference range",
                "meaning": "The range of values seen in most healthy people for a test. It can vary between laboratories.",
            }
        ],
        nextSteps=[
            "Upload a text-based PDF if possible.",
            "Or type key results into chat.",
            "Always confirm interpretation with your doctor.",
        ],
    )
