"""Heuristic parsers that pull lab / report findings out of plain text."""

from __future__ import annotations

import re
from dataclasses import dataclass
from typing import Literal

Status = Literal["normal", "high", "low", "attention"]


@dataclass
class ParsedFinding:
    name: str
    value: str
    range: str
    status: Status


# Canonical name → aliases found on hospital reports
LAB_ALIASES: dict[str, tuple[str, ...]] = {
    "Haemoglobin": ("haemoglobin", "hemoglobin", "haemoglobin (hb)", "hemoglobin (hb)", "hb", "hgb"),
    "White Blood Cell Count": (
        "white blood cell",
        "white blood cells",
        "total leucocyte count",
        "total leukocyte count",
        "total wbc count",
        "tlc",
        "wbc",
        "leucocyte",
        "leukocyte",
    ),
    "Platelets": ("platelet count", "platelets", "platelet", "plt"),
    "RBC": ("red blood cell count", "red blood cells", "rbc count", "rbc"),
    "Haematocrit": ("haematocrit", "hematocrit", "packed cell volume", "hct", "pcv"),
    "MCV": ("mean corpuscular volume", "mcv"),
    "MCH": ("mean corpuscular haemoglobin", "mean corpuscular hemoglobin", "mch"),
    "MCHC": ("mean corpuscular haemoglobin concentration", "mean corpuscular hemoglobin concentration", "mchc"),
    "Glucose": (
        "fasting blood glucose",
        "fasting blood sugar",
        "blood glucose fasting",
        "plasma glucose",
        "blood glucose",
        "blood sugar",
        "glucose fasting",
        "glucose",
        "fbs",
        "rbs",
        "ppbs",
    ),
    "HbA1c": ("glycated haemoglobin", "glycated hemoglobin", "hba1c", "a1c"),
    "Cholesterol (total)": ("total cholesterol", "cholesterol total", "cholesterol"),
    "HDL Cholesterol": ("hdl cholesterol", "hdl-c", "hdl"),
    "LDL Cholesterol": ("ldl cholesterol", "ldl-c", "ldl"),
    "Triglycerides": ("triglycerides", "triglyceride", "tg"),
    "Creatinine": ("serum creatinine", "creatinine", "creat"),
    "Urea": ("blood urea nitrogen", "blood urea", "urea nitrogen", "bun", "urea"),
    "SGOT/AST": ("sgot", "ast", "aspartate aminotransferase"),
    "SGPT/ALT": ("sgpt", "alt", "alanine aminotransferase"),
    "Bilirubin (total)": ("total bilirubin", "bilirubin total", "bilirubin"),
    "TSH": ("thyroid stimulating hormone", "tsh"),
    "Vitamin D": ("25-oh vitamin d", "25 oh vitamin d", "vitamin d3", "vitamin d", "vit d"),
    "Vitamin B12": ("vitamin b12", "vit b12", "b12"),
    "Protein (urine)": ("urine protein", "protein urine", "protein"),
}

DEFAULT_RANGES: dict[str, tuple[float, float, str]] = {
    "Haemoglobin": (12.0, 15.5, "g/dL"),
    "White Blood Cell Count": (4000.0, 11000.0, "/cumm"),
    "Platelets": (150000.0, 450000.0, "/cumm"),
    "RBC": (4.0, 5.5, "mill/cumm"),
    "Haematocrit": (36.0, 46.0, "%"),
    "MCV": (80.0, 100.0, "fL"),
    "MCH": (27.0, 33.0, "pg"),
    "MCHC": (32.0, 36.0, "g/dL"),
    "Glucose": (70.0, 99.0, "mg/dL"),
    "HbA1c": (4.0, 5.6, "%"),
    "Cholesterol (total)": (0.0, 200.0, "mg/dL"),
    "HDL Cholesterol": (40.0, 60.0, "mg/dL"),
    "LDL Cholesterol": (0.0, 100.0, "mg/dL"),
    "Triglycerides": (0.0, 150.0, "mg/dL"),
    "Creatinine": (0.6, 1.3, "mg/dL"),
    "Urea": (15.0, 40.0, "mg/dL"),
    "SGOT/AST": (0.0, 40.0, "U/L"),
    "SGPT/ALT": (0.0, 40.0, "U/L"),
    "Bilirubin (total)": (0.1, 1.2, "mg/dL"),
    "TSH": (0.4, 4.0, "mIU/L"),
    "Vitamin D": (30.0, 100.0, "ng/mL"),
    "Vitamin B12": (200.0, 900.0, "pg/mL"),
}

UNIT_TOKEN = (
    r"(?:g/?dL|mg/?dL|mmol/?L|ng/?mL|pg/?mL|µIU/?mL|uIU/?mL|mIU/?L|U/?L|IU/?L|"
    r"%|fL|pg|mm/?hr|mill/?cumm|/cumm|/µL|/uL|x?10\^?[2369]/?L|×10\^[1269]/?L|lakh/?cumm)"
)

# Generic lab row: name ... value [unit] ... [low-high]
ROW_PATTERN = re.compile(
    rf"(?P<name>[A-Za-z][A-Za-z0-9][A-Za-z0-9\s\(\)/\-\.%]{{1,50}}?)"
    rf"(?:\s*[\(:].{{0,20}}?[\)])?"  # optional short parenthetical
    rf"\s*[:=\-]?\s+"
    rf"(?P<value>\d+(?:\.\d+)?)"
    rf"(?:\s*(?P<unit>{UNIT_TOKEN}))?"
    rf"(?P<tail>.{{0,80}})",
    re.IGNORECASE,
)

RANGE_PATTERN = re.compile(
    r"(?:ref(?:erence)?(?:\s*range)?|normal(?:\s*range)?|range)?\s*[:\-]?\s*"
    r"(?P<low>\d+(?:\.\d+)?)\s*[-–—to]+\s*(?P<high>\d+(?:\.\d+)?)",
    re.IGNORECASE,
)

IMPRESSION_PATTERN = re.compile(
    r"(?:impression|conclusion|opinion)\s*[:\-]\s*(?P<text>.+)",
    re.IGNORECASE,
)

SKIP_NAME_TOKENS = {
    "page", "date", "age", "sex", "male", "female", "mr", "mrs", "dr", "lab",
    "report", "sample", "collected", "printed", "patient", "ref", "phone",
    "address", "email", "www", "http", "reg", "id", "bill", "total pages",
}


def parse_findings(text: str) -> list[ParsedFinding]:
    if not text or not text.strip():
        return []

    normalized = _normalize_text(text)
    findings: list[ParsedFinding] = []
    seen: set[str] = set()

    # 1) Known lab aliases (highest confidence)
    for canonical, aliases in LAB_ALIASES.items():
        alias_group = "|".join(re.escape(a) for a in sorted(aliases, key=len, reverse=True))
        pattern = re.compile(
            rf"(?<![A-Za-z])(?:{alias_group})(?![A-Za-z])"
            rf"(?:\s*\([^)]{{0,20}}\))?"
            rf"\s*[:\-=#]?\s*"
            rf"(?P<value>\d+(?:\.\d+)?)"
            rf"(?:\s*(?P<unit>{UNIT_TOKEN}))?",
            re.IGNORECASE,
        )
        match = pattern.search(normalized)
        if not match or canonical in seen:
            continue
        seen.add(canonical)
        findings.append(_build_finding(canonical, match, normalized))

    # 2) Generic numeric rows from the document
    if len(findings) < 3:
        for match in ROW_PATTERN.finditer(normalized):
            raw_name = re.sub(r"\s+", " ", match.group("name")).strip(" :-")
            if not _looks_like_test_name(raw_name):
                continue
            canonical = _canonicalize_name(raw_name)
            key = canonical.lower()
            if key in {s.lower() for s in seen}:
                continue
            # Avoid capturing random IDs / ages
            value = match.group("value")
            if canonical.lower() in {"age", "years"}:
                continue
            seen.add(canonical)
            findings.append(_build_finding(canonical, match, normalized, raw_tail=match.group("tail")))
            if len(findings) >= 12:
                break

    # 3) Radiology impression
    if not findings:
        for match in IMPRESSION_PATTERN.finditer(normalized):
            snippet = match.group("text").strip()
            if len(snippet) < 8:
                continue
            findings.append(
                ParsedFinding(
                    name="Impression",
                    value=snippet[:200],
                    range="—",
                    status=_impression_status(snippet),
                )
            )
            break

    # 4) Last resort: keep informative numeric lines as findings
    if not findings:
        findings = _lines_as_findings(normalized)

    return findings


def _normalize_text(text: str) -> str:
    text = text.replace("\xa0", " ").replace("\u200b", " ")
    text = text.replace("–", "-").replace("—", "-")
    # Fix jammed words/numbers common in PDF extraction: HEMOGLOBIN13.2g/dL
    text = re.sub(r"([A-Za-z\)])(\d)", r"\1 \2", text)
    text = re.sub(r"(\d)([A-Za-z])", r"\1 \2", text)
    text = re.sub(r"[ \t]+", " ", text)
    # Keep newlines for line-oriented fallback, but collapse 3+ blank lines
    text = re.sub(r"\n{3,}", "\n\n", text)
    return text


def _build_finding(
    name: str,
    match: re.Match[str],
    full_text: str,
    raw_tail: str | None = None,
) -> ParsedFinding:
    raw_value = match.group("value").strip()
    unit = (match.groupdict().get("unit") or "").replace(" ", "")
    unit = _clean_unit(unit)
    display_value = f"{raw_value} {unit}".strip() if _is_number(raw_value) else raw_value

    after = full_text[match.end() : match.end() + 120]
    tail = raw_tail or after
    range_text, low, high = _extract_range(tail, name)
    if low is None and high is None:
        range_text, low, high = _extract_range(after, name)

    status = _status_for(raw_value, low, high, name)
    return ParsedFinding(name=name, value=display_value, range=range_text or "—", status=status)


def _extract_range(window: str, name: str) -> tuple[str, float | None, float | None]:
    m = RANGE_PATTERN.search(window or "")
    if m:
        low = float(m.group("low"))
        high = float(m.group("high"))
        unit = f" {DEFAULT_RANGES[name][2]}" if name in DEFAULT_RANGES else ""
        return f"{low:g} – {high:g}{unit}".strip(), low, high

    if name in DEFAULT_RANGES:
        low, high, unit = DEFAULT_RANGES[name]
        if low == 0:
            return f"< {high:g} {unit}", None, high
        return f"{low:g} – {high:g} {unit}", low, high
    return "", None, None


def _clean_unit(unit: str) -> str:
    if not unit:
        return ""
    replacements = {
        "g/dl": "g/dL",
        "mg/dl": "mg/dL",
        "ng/ml": "ng/mL",
        "pg/ml": "pg/mL",
        "u/l": "U/L",
        "iu/l": "IU/L",
    }
    key = unit.lower()
    return replacements.get(key, unit)


def _canonicalize_name(raw_name: str) -> str:
    lowered = raw_name.lower().strip()
    lowered = re.sub(r"\s+", " ", lowered)
    for canonical, aliases in LAB_ALIASES.items():
        for alias in aliases:
            if lowered == alias or lowered.startswith(alias + " "):
                return canonical
    # Title-case unknown test names
    return re.sub(r"\s+", " ", raw_name).strip().title()


def _looks_like_test_name(name: str) -> bool:
    lowered = name.lower().strip()
    if len(lowered) < 2 or len(lowered) > 50:
        return False
    if any(tok in lowered for tok in SKIP_NAME_TOKENS):
        return False
    if not re.search(r"[A-Za-z]{2,}", name):
        return False
    # Too many digits → likely an ID line
    if sum(ch.isdigit() for ch in name) > 4:
        return False
    return True


def _lines_as_findings(text: str) -> list[ParsedFinding]:
    """Turn informative numeric lines into findings so the UI is never empty."""
    findings: list[ParsedFinding] = []
    for line in text.splitlines():
        line = line.strip()
        if len(line) < 8 or len(line) > 140:
            continue
        if not re.search(r"\d", line):
            continue
        if not re.search(r"[A-Za-z]{3,}", line):
            continue
        if any(tok in line.lower() for tok in ("page ", "www.", "http", "phone", "email")):
            continue
        # Prefer lines that look like results
        m = re.search(
            rf"^(?P<name>.{{3,40}}?)\s+(?P<value>\d+(?:\.\d+)?)(?:\s*(?P<unit>{UNIT_TOKEN}))?",
            line,
            re.IGNORECASE,
        )
        if not m:
            continue
        name = _canonicalize_name(m.group("name"))
        if not _looks_like_test_name(name):
            continue
        raw_value = m.group("value")
        unit = _clean_unit((m.group("unit") or "").replace(" ", ""))
        display = f"{raw_value} {unit}".strip()
        range_text, low, high = _extract_range(line[m.end() :], name)
        findings.append(
            ParsedFinding(
                name=name,
                value=display,
                range=range_text or "—",
                status=_status_for(raw_value, low, high, name),
            )
        )
        if len(findings) >= 8:
            break
    return findings


def _is_number(value: str) -> bool:
    try:
        float(value)
        return True
    except ValueError:
        return False


def _status_for(raw_value: str, low: float | None, high: float | None, name: str) -> Status:
    lower = raw_value.lower()
    if lower in {"trace", "positive"} or lower.startswith("+"):
        return "attention"
    if lower in {"negative", "nil", "absent"}:
        return "normal"
    if not _is_number(raw_value):
        return "attention"

    value = float(raw_value)
    # Indian reports often print WBC/Platelets as 7600 / 2.5 lakh etc.
    if name == "White Blood Cell Count" and value < 100 and high and high > 1000:
        # value likely already in ×10^3/µL style vs /cumm default — compare with 4-11 scale
        low, high = 4.0, 11.0
    if name == "Platelets" and value < 1000 and high and high > 10000:
        low, high = 150.0, 450.0

    if low is not None and value < low:
        return "low"
    if high is not None and value > high:
        return "high"
    return "normal"


def _impression_status(text: str) -> Status:
    lower = text.lower()
    if any(w in lower for w in ("no acute", "normal", "unremarkable", "within normal", "no fracture")):
        return "normal"
    if any(w in lower for w in ("follow-up", "follow up", "nodule", "lesion", "abnormal", "opacity")):
        return "attention"
    return "attention"
