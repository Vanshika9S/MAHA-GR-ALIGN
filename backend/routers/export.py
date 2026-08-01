import io
import json
from fastapi import APIRouter
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from docx import Document
from docx.shared import Pt, Inches, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from db import get_db

router = APIRouter(prefix="/api", tags=["export"])


class ExportRequest(BaseModel):
    draft: dict
    subject: str


@router.post("/export/docx")
async def export_docx(req: ExportRequest):
    draft = req.draft
    header = draft.get("header", {})

    doc = Document()

    # Page margins
    for section in doc.sections:
        section.top_margin = Inches(1)
        section.bottom_margin = Inches(1)
        section.left_margin = Inches(1.25)
        section.right_margin = Inches(1.25)

    def add_heading(text: str, level: int = 1):
        p = doc.add_paragraph()
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER if level == 1 else WD_ALIGN_PARAGRAPH.LEFT
        run = p.add_run(text)
        run.bold = True
        run.font.size = Pt(14 if level == 1 else 11)
        if level == 1:
            run.font.color.rgb = RGBColor(0, 0, 0)
        return p

    def add_body(text: str, bold_prefix: str = ""):
        p = doc.add_paragraph()
        p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
        if bold_prefix:
            r = p.add_run(bold_prefix)
            r.bold = True
            r.font.size = Pt(11)
        r2 = p.add_run(text)
        r2.font.size = Pt(11)
        return p

    # Title
    add_heading("GOVERNMENT OF MAHARASHTRA")
    add_heading(header.get("department", "").upper(), level=2)
    doc.add_paragraph()

    # GR metadata
    meta = doc.add_paragraph()
    meta.add_run(f"GR No.: {header.get('gr_number', '')}").bold = True
    meta.add_run(f"    Date: {header.get('date', '')}")
    meta.add_run(f"\nSubject: {header.get('subject', req.subject)}")

    doc.add_paragraph()

    # Preamble
    if draft.get("preamble"):
        add_body(draft["preamble"], bold_prefix="PREAMBLE\n")
        doc.add_paragraph()

    # References
    refs = draft.get("references", [])
    if refs:
        p = doc.add_paragraph()
        p.add_run("REFERENCES").bold = True
        for i, ref in enumerate(refs, 1):
            doc.add_paragraph(f"{i}. {ref}", style="List Number")
        doc.add_paragraph()

    # Resolution text
    if draft.get("resolution_text"):
        add_body(draft["resolution_text"], bold_prefix="GOVERNMENT RESOLUTION\n")
        doc.add_paragraph()

    # Financial implications
    fin = draft.get("financial_implications", {})
    if fin and fin.get("estimated_annual_cost") not in (None, "Not applicable", ""):
        p = doc.add_paragraph()
        p.add_run("FINANCIAL IMPLICATIONS").bold = True
        doc.add_paragraph(f"Budget Head: {fin.get('budget_head', '')}")
        doc.add_paragraph(f"Estimated Annual Cost: {fin.get('estimated_annual_cost', '')}")
        doc.add_paragraph(f"Source: {fin.get('source', '')}")
        doc.add_paragraph()

    # Distribution list
    dist = draft.get("distribution_list", [])
    if dist:
        p = doc.add_paragraph()
        p.add_run("DISTRIBUTION").bold = True
        for i, d in enumerate(dist, 1):
            doc.add_paragraph(f"{i}. {d}", style="List Number")
        doc.add_paragraph()

    # Signature block
    sig = draft.get("signature_block", {})
    if sig:
        doc.add_paragraph()
        p = doc.add_paragraph()
        p.alignment = WD_ALIGN_PARAGRAPH.RIGHT
        p.add_run(sig.get("signatory_name", "")).bold = True
        p2 = doc.add_paragraph()
        p2.alignment = WD_ALIGN_PARAGRAPH.RIGHT
        p2.add_run(sig.get("designation", ""))
        p3 = doc.add_paragraph()
        p3.alignment = WD_ALIGN_PARAGRAPH.RIGHT
        p3.add_run(sig.get("department", ""))

    buf = io.BytesIO()
    doc.save(buf)
    buf.seek(0)

    filename = f"GR_{header.get('gr_number', 'draft').replace('/', '-')}.docx"
    return StreamingResponse(
        buf,
        media_type="application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


class HumanEditRequest(BaseModel):
    department: str
    subject: str
    draft_text: str
    validation_score: int = 0
    validation_valid: bool = False


@router.post("/audit/human-edit")
async def save_human_edit(req: HumanEditRequest):
    """Save a human-edited snapshot to the audit trail (FR-15)."""
    db = await get_db()
    try:
        await db.execute(
            "INSERT INTO drafts (department, subject, draft_json, validation_json) VALUES (?, ?, ?, ?)",
            (
                req.department,
                req.subject,
                json.dumps({"resolution_text": req.draft_text, "_source": "human_edit"}),
                json.dumps({"score": req.validation_score, "valid": req.validation_valid}),
            ),
        )
        await db.commit()
    finally:
        await db.close()
    return {"saved": True}


@router.get("/audit")
async def get_audit_trail(limit: int = 20):
    """Return the last N drafts as an audit trail (FR-15)."""
    db = await get_db()
    try:
        cursor = await db.execute(
            "SELECT id, department, subject, created_at, draft_json, validation_json FROM drafts ORDER BY id DESC LIMIT ?",
            (limit,),
        )
        rows = await cursor.fetchall()
    finally:
        await db.close()

    entries = []
    for row in rows:
        val = {}
        try:
            val = json.loads(row[5]) if row[5] else {}
        except Exception:
            pass
        draft_data = {}
        try:
            draft_data = json.loads(row[4]) if row[4] else {}
        except Exception:
            pass
        source = "human_edit" if draft_data.get("_source") == "human_edit" else "ai_generated"
        entries.append({
            "id": row[0],
            "department": row[1],
            "subject": row[2],
            "created_at": row[3],
            "compliance_score": val.get("score", 0),
            "compliant": val.get("valid", False),
            "source": source,
        })
    return {"entries": entries, "total": len(entries)}
