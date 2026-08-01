"""FR-13: Upload a draft file (PDF or DOCX) and extract its text."""
from fastapi import APIRouter, UploadFile, File, HTTPException
import io

router = APIRouter(prefix="/api", tags=["upload"])


def _extract_pdf(data: bytes) -> str:
    import pdfplumber
    text_parts = []
    with pdfplumber.open(io.BytesIO(data)) as pdf:
        for page in pdf.pages:
            t = page.extract_text()
            if t:
                text_parts.append(t)
    return "\n\n".join(text_parts)


def _extract_docx(data: bytes) -> str:
    from docx import Document
    doc = Document(io.BytesIO(data))
    return "\n".join(p.text for p in doc.paragraphs if p.text.strip())


@router.post("/upload-draft")
async def upload_draft(file: UploadFile = File(...)):
    filename = (file.filename or "").lower()
    data = await file.read()

    if not data:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")

    try:
        if filename.endswith(".pdf"):
            text = _extract_pdf(data)
        elif filename.endswith(".docx"):
            text = _extract_docx(data)
        elif filename.endswith(".txt"):
            text = data.decode("utf-8", errors="replace")
        else:
            raise HTTPException(
                status_code=415,
                detail="Unsupported file type. Upload a PDF, DOCX, or TXT file.",
            )
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=422, detail=f"Could not extract text: {e}")

    text = text.strip()
    if not text:
        raise HTTPException(status_code=422, detail="No readable text found in the file.")

    return {"text": text, "chars": len(text), "filename": file.filename}
