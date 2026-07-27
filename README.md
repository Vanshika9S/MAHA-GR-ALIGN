# MAHA-GR-Align
### AI-Assisted Maharashtra Government Resolution Drafting & Alignment Tool

An intelligent web application that helps Maharashtra state government departments draft, validate, and align Government Resolutions (GRs) using AI — ensuring MOP compliance, cross-departmental conflict detection, and bilingual terminology consistency.

---

## Features

- **GR Drafting** — AI generates a complete MOP-compliant GR draft from a simple form
- **Template Enforcement** — Validates the draft against the Maharashtra Manual of Office Procedure (MOP) schema
- **Cross-Department Conflict Detection** — Flags semantic conflicts with existing GRs from other departments
- **Reference Tracking** — Extracts and validates cited GR numbers and Acts against a corpus
- **Bilingual Terminology** — Matches English legal terms to their standard Marathi equivalents

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React + TypeScript + Tailwind CSS + Vite |
| Backend | Python + FastAPI + Uvicorn |
| AI | Groq API (LLaMA 3.3 70B) |
| Database | SQLite (via aiosqlite) |

---

## Project Structure

```
MAHA-GR-Align/
├── backend/
│   ├── main.py                  # FastAPI entry point
│   ├── db.py                    # SQLite setup + seeder
│   ├── routers/
│   │   ├── draft.py             # POST /api/draft
│   │   └── align.py             # POST /api/align
│   ├── services/
│   │   ├── claude_client.py     # Groq API wrapper
│   │   ├── template_validator.py
│   │   ├── reference_tracker.py
│   │   ├── conflict_detector.py
│   │   └── glossary_checker.py
│   ├── data/
│   │   ├── seed_grs.json        # 19 synthetic GRs (5 departments)
│   │   ├── mop_schema.json      # MOP section schema
│   │   └── glossary.json        # English-Marathi legal terms
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── App.tsx
│   │   ├── api.ts
│   │   └── components/
│   │       ├── DraftForm.tsx
│   │       ├── DraftOutput.tsx
│   │       └── AlignPanel.tsx
│   └── package.json
└── README.md
```

---

## Setup & Installation

### Prerequisites
- Python 3.10 or higher
- Node.js 18 or higher
- A free Groq API key from [console.groq.com](https://console.groq.com)

---

### Step 1 — Clone / Open the project

Open the project folder in VS Code.

---

### Step 2 — Configure the API Key

Create a file called `.env` inside the `backend/` folder with the following content:

```
GROQ_API_KEY=your_groq_api_key_here
```

Replace `your_groq_api_key_here` with your actual key from [console.groq.com](https://console.groq.com).

---

### Step 3 — Install Backend Dependencies

Open a terminal in VS Code (`Ctrl + `` ` ``) and run:

```powershell
cd backend
pip install fastapi "uvicorn[standard]" anthropic python-dotenv aiosqlite pydantic groq
```

---

### Step 4 — Install Frontend Dependencies

Open a **second terminal** (click the `+` icon in the terminal panel) and run:

```powershell
cd frontend
npm install
```

---

## Running the App

You need **two terminals open at the same time** — one for the backend, one for the frontend.

### Terminal 1 — Start the Backend

```powershell
cd backend
uvicorn main:app --reload --port 8000
```

You should see:
```
Seeded 19 GRs into corpus.
INFO: Application startup complete.
```

### Terminal 2 — Start the Frontend

```powershell
cd frontend
npm run dev
```

You should see:
```
VITE ready in 560ms
➜ Local: http://localhost:5173/
```

---

## Open the App

Go to **[http://localhost:5173](http://localhost:5173)** in your browser.

---

## How to Use

1. **Select a Department** — Finance, Revenue, Agriculture, Public Works, or Health
2. **Fill in the Subject, Purpose, and Key Points** — one key point per line
3. **Click "Generate GR Draft"** — AI drafts a full MOP-compliant GR
4. **Review the Draft** — see the formatted GR with MOP compliance score and validation issues
5. **Click "Run Alignment Checks"** — checks for:
   - Unverified GR/Act references
   - Conflicts with other departments' GRs
   - Bilingual terminology matches

---

## Departments in Synthetic Corpus

| Department | GRs in Corpus |
|---|---|
| Finance | 4 |
| Revenue | 4 |
| Agriculture | 4 |
| Public Works | 3 |
| Health | 4 |

---

## Stopping the Servers

Press `Ctrl + C` in each terminal to stop the backend and frontend servers.
