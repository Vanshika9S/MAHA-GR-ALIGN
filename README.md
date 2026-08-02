<div align="center">

# 🏛️ MAHA-GR-Align

### AI-Assisted Maharashtra Government Resolution Drafting & Alignment Tool

**Making Government Resolution drafting faster, smarter, and compliant — end to end.**

[![Python](https://img.shields.io/badge/Python-3.10+-3776AB?style=for-the-badge&logo=python&logoColor=white)](https://www.python.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.111-009688?style=for-the-badge&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![React](https://img.shields.io/badge/React-18.3-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.5-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-5.3-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vitejs.dev/)
[![Groq](https://img.shields.io/badge/Groq-LLaMA_3.3_70B-F55036?style=for-the-badge&logoColor=white)](https://groq.com/)
[![License](https://img.shields.io/badge/License-MIT-yellow?style=for-the-badge)](#-license)

</div>

<br/>

<div align="center">
<em>MAHA-GR-Align is an intelligent web platform that helps Maharashtra state government departments draft, validate, and align Government Resolutions (GRs) using AI — enforcing Manual of Office Procedure (MOP) compliance, catching cross-departmental conflicts, verifying legal references, and standardizing English–Marathi legal terminology, all before a draft ever reaches a human reviewer.</em>
</div>

---


## 💡 Why This Exists

Every Government Resolution issued by the Government of Maharashtra must follow the **Manual of Office Procedure (MOP)**, stay consistent with previously published GRs, Acts, and Circulars, and preserve exact **English–Marathi** legal meaning. Doing this by hand is slow, inconsistent across departments, and hard to audit.

**MAHA-GR-Align** turns that manual, error-prone process into a guided, AI-assisted pipeline: an officer fills a short structured form, an LLM drafts a complete MOP-compliant resolution, and a chain of deterministic validators — not just the model's own judgment — checks structure, references, conflicts, and terminology before the draft is ever exported.

---

## ✨ Key Features

<table>
<tr>
<td width="50%" valign="top">

### 📝 AI-Powered GR Drafting
Generates a complete, structurally correct draft resolution from subject, purpose, and key points — following the standard MOP template every time.

### ✅ MOP Template Enforcement
Validates every draft's sections and formatting against a machine-readable **MOP schema**, and scores compliance instead of leaving it to eyeballing.

### ⚖️ Cross-Department Conflict Detection
Flags semantic conflicts with GRs already issued by *other* departments — the check no single officer can run by hand across the full corpus.

### 🔗 Reference & Citation Tracking
Extracts every cited GR number and Act from a draft and verifies it against the indexed corpus, so dangling or fabricated citations get caught early.

</td>
<td width="50%" valign="top">

### 🌐 Bilingual Terminology (English ↔ Marathi)
Matches legal terms against a maintained 50-term English–Marathi glossary so the same concept isn't translated three different ways across documents.

### 🔍 Precedent Suggestions (TF-IDF Retrieval)
A TF-IDF vector index pre-filters the corpus for the most similar past GRs before anything reaches the LLM — faster, cheaper, and more relevant precedents.

### 📤 Draft Upload & Free-Text Validation
Upload an existing `.pdf` / `.docx` / plain-text draft and run it through the same structural and MOP checks, without starting from a blank form.

### 📄 Export & Audit Trail
Export a finalized draft to an official-format `.docx`, and every human edit made after generation is logged for auditability.

</td>
</tr>
</table>

---

## 🏗️ System Architecture

The platform follows a clean, layered design — each layer has exactly one job, and every request flows through the same four stages:

| # | Layer | Responsibility |
|:-:|---|---|
| 🟦 **1** | **Frontend** — React · TypeScript · Tailwind · Vite | Structured input form, draft review, and alignment panel UI |
| 🟩 **2** | **API** — FastAPI · Uvicorn | Orchestrates drafting, validation, translation, precedents, export, and upload |
| 🟨 **3** | **Intelligence** — Groq (LLaMA 3.3 70B) + TF-IDF Index | Generates drafts and retrieves the most relevant precedent GRs before generation |
| 🟥 **4** | **Persistence** — SQLite via `aiosqlite` | Stores the real GR corpus, saved drafts, and the full human-edit audit log |

**Request flow:** `UI form` → `FastAPI router` → `TF-IDF precedent retrieval` → `Groq LLM draft generation` → `MOP / reference / conflict / glossary validators` → `SQLite persistence` → `back to UI for review`

> 🔒 **Note on data residency:** the current build calls Groq's cloud API for hackathon-speed iteration. Every LLM call is isolated behind a single `services/claude_client.py` interface (`complete()`), so swapping in a self-hosted, on-premise Indic LLM (e.g. Airavata, Sarvam-1) for production / State Data Centre deployment only requires changing that one file.

---

## 🧰 Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | React 18 · TypeScript · Tailwind CSS · Vite |
| **Backend** | Python · FastAPI · Uvicorn |
| **AI / LLM** | Groq API — LLaMA 3.3 70B |
| **Retrieval** | scikit-learn TF-IDF vector index |
| **Database** | SQLite via `aiosqlite` |
| **Document Handling** | `python-docx` (export) · `pdfplumber` (PDF parsing) · `beautifulsoup4` |
| **Dev Tools** | Git · GitHub · VS Code |

---

## 📂 Project Structure

```
MAHA-GR-ALIGN/
├── backend/
│   ├── main.py                      # FastAPI entry point + router registration
│   ├── db.py                        # SQLite setup, schema, corpus seeding
│   ├── seed.py                      # Corpus seeding script
│   ├── routers/
│   │   ├── draft.py                 # POST /api/draft
│   │   ├── align.py                 # GET /api/glossary · POST /api/align
│   │   ├── validate.py              # POST /api/validate-text
│   │   ├── translate.py             # POST /api/translate
│   │   ├── precedents.py            # POST /api/precedents
│   │   ├── export.py                # POST /api/export/docx · audit endpoints
│   │   └── upload.py                # POST /api/upload-draft
│   ├── services/
│   │   ├── claude_client.py         # Groq API wrapper (single LLM chokepoint)
│   │   ├── template_validator.py    # MOP schema / structure validation
│   │   ├── reference_tracker.py     # GR / Act citation extraction + verification
│   │   ├── conflict_detector.py     # Cross-department conflict detection
│   │   ├── glossary_checker.py      # English–Marathi terminology matching
│   │   ├── precedent_suggester.py   # Precedent ranking on top of the vector index
│   │   ├── text_draft_validator.py  # Validation for uploaded free-text drafts
│   │   └── vector_index.py          # TF-IDF corpus index for retrieval
│   ├── data/
│   │   ├── real_corpus.json         # 96 real GRs across 5 departments
│   │   ├── mop_schema.json          # MOP section + formatting schema
│   │   └── glossary.json            # 50 English–Marathi legal terms
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── App.tsx
│   │   ├── api.ts                   # Typed API client
│   │   ├── main.tsx
│   │   └── components/
│   │       ├── HomePage.tsx
│   │       ├── DraftForm.tsx
│   │       ├── DraftWorkspace.tsx
│   │       ├── DraftOutput.tsx
│   │       ├── AlignPanel.tsx
│   │       └── RightPanel.tsx
│   ├── package.json
│   └── vite.config.ts
└── README.md
```

---

## 🔌 API Reference

All endpoints are served under the FastAPI app and proxied through Vite at `/api` during development.

| Method | Endpoint | Purpose |
|---|---|---|
| `POST` | `/api/draft` | Generate a complete MOP-compliant GR draft from form input |
| `GET` | `/api/glossary` | Fetch the English–Marathi legal glossary |
| `POST` | `/api/align` | Run reference, conflict, and glossary alignment checks on a draft |
| `POST` | `/api/validate-text` | Validate a raw / uploaded free-text draft against MOP structure |
| `POST` | `/api/translate` | Translate or standardize terminology between English and Marathi |
| `POST` | `/api/precedents` | Retrieve the most similar precedent GRs for a subject |
| `POST` | `/api/export/docx` | Export a finalized draft to official `.docx` format |
| `POST` | `/api/audit/human-edit` | Log a human edit made to an AI-generated draft |
| `GET` | `/api/audit` | Retrieve the audit trail |
| `POST` | `/api/upload-draft` | Upload an existing `.pdf` / `.docx` / text draft for validation |
| `GET` | `/health` | Health check |

Interactive Swagger docs are available at **`http://localhost:8000/docs`** once the backend is running.

---

## 📚 Real GR Corpus

The alignment and precedent-retrieval engine is grounded in a corpus of **96 real Government Resolutions**, sourced from the public [`orgpedia/mahGRs`](https://github.com/orgpedia) dataset — not synthetic placeholder data.

| Department | GRs in Corpus |
|---|---:|
| Finance | 36 |
| Revenue | 24 |
| Agriculture | 12 |
| Public Works | 12 |
| Health | 12 |
| **Total** | **96** |

---

## 🚀 Getting Started

### Prerequisites

- **Python** 3.10 or higher
- **Node.js** 18 or higher
- A free **Groq API key** from [console.groq.com](https://console.groq.com)

### 1 · Open the Project

Clone or open the project folder in VS Code.

### 2 · Configure the API Key

Create a `.env` file inside `backend/`:

```env
GROQ_API_KEY=your_groq_api_key_here
```

### 3 · Install Backend Dependencies

```bash
cd backend
pip install -r requirements.txt
```

### 4 · Install Frontend Dependencies

```bash
cd frontend
npm install
```

---

## ▶️ Running the App

You need **two terminals running at the same time** — one for the backend, one for the frontend.

**Terminal 1 — Backend**

```bash
cd backend
uvicorn main:app --reload --port 8000
```

Expected output:

```
Seeded corpus into database.
Vector index: built TF-IDF index over 96 GRs.
INFO:     Application startup complete.
```

**Terminal 2 — Frontend**

```bash
cd frontend
npm run dev
```

Expected output:

```
VITE ready in 560ms
➜  Local:   http://localhost:5173/
```

Then open **[http://localhost:5173](http://localhost:5173)** in your browser.

To stop either server, press `Ctrl + C` in its terminal.

---

## 🖱️ How to Use

1. **Select a department** — Finance, Revenue, Agriculture, Public Works, or Health
2. **Enter the subject, purpose, and key points** — one key point per line
3. **Generate GR Draft** — the AI produces a full MOP-compliant draft
4. **Review the draft** — check the MOP compliance score and any flagged structural issues
5. **Run Alignment Checks** — surfaces:
   - Unverified GR / Act references
   - Conflicts with other departments' GRs
   - Bilingual terminology mismatches
6. **Export** the finalized draft to `.docx`, or upload an existing draft to validate it the same way

---

## 🗺️ Roadmap

- [ ] Integration with official Maharashtra Government portals
- [ ] OCR support for scanned, non-digital GRs
- [ ] Voice-based GR drafting
- [ ] Support for scheduled languages beyond English–Marathi
- [ ] Real-time collaborative multi-reviewer editing
- [ ] Analytics dashboard for drafting volume and turnaround time
- [ ] Digital signatures on the final approval step
- [ ] Automated, rule-based approval routing

## ⚠️ Known Limitations

- LLM output can occasionally be **plausible but legally unsupported** — every draft still requires human sign-off.
- Conflict and citation checks are only as complete as the **currently indexed corpus**.
- Draft generation depends on the **external Groq API**, tying latency and availability to a third-party service.
- Only **one officer edits a draft at a time**; concurrent collaborative editing isn't supported yet.

---

## 🤝 Contributing

Issues and pull requests are welcome. If you're proposing a significant change, please open an issue first to discuss what you'd like to change.

## 📄 License

Distributed under the MIT License. See `LICENSE` for details.

---

<div align="center">

## 👥 Team

**MAHA-GR-Align** was designed and built by:

**Kavish Desai** · **Tirth Gujarati** · **Mokshi Shah** · **Vanshika Shah**

<br/>

*Made with ❤️ for smarter, faster, and more compliant governance.*

</div>
