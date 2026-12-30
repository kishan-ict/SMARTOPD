# SMART OPD — AI-Powered OPD Prescription Digitization & Disease Intelligence

Converts doctors' handwritten prescriptions into structured, **human-verified** digital records and generates disease statistics. Receptionist registers the patient → unique Patient ID + QR booklet → doctor writes prescription as usual → staff scan QR, capture prescription photo → free/local AI recognises handwriting → staff verify/correct → dashboards update. **Only verified records enter disease analytics.** Synthetic demo data only — not for real patient data, not clinical-grade AI.

## Features
- Auth (PBKDF2 hashing, JWT, roles: admin / doctor / receptionist / verifier), protected routes
- Patient registration, search, profiles, visit history (every visit has its own Visit ID)
- Secure QR: cryptographically random token, SHA-256 hash stored, print/revoke/replace; QR contains **no** personal/medical data
- QR scanning: camera (ZXing), USB keyboard-wedge scanner, manual token entry
- Prescription capture: camera photo, upload JPG/PNG/PDF (magic-byte validated, ≤10 MB, private storage), scanner→file→upload workflow
- AI pipeline: OpenCV preprocessing → TrOCR (HF, local) or Tesseract → conservative rule extraction with per-field confidence + flagged fields → side-by-side verification UI → audit trail
- Analytics: visits vs unique patients, pending/verified, disease distribution (verified only), department/doctor stats, daily/monthly trends (Recharts)
- Reports: daily/monthly summaries, CSV export, printable views; role-protected Daily OPD Report with verified patient, medicine, disease and investigation summaries, Excel/CSV/print-to-PDF export, date ranges, and explicit quantity verification flags
- Admin: users, departments, hospital settings, audit-log viewer. Hospital-level data isolation throughout.

## Tech stack
React + TypeScript + Vite + Tailwind + React Router + Axios + Lucide + ZXing + qrcode.react + Recharts · Python FastAPI + SQLAlchemy 2 + Pydantic + Alembic + PostgreSQL (Psycopg) · OpenCV + Pillow (+ optional TrOCR/Tesseract). All free/open-source; no paid APIs.

## Folder structure
`frontend/` (src/components/{Layout,Sidebar,Header,QRScanner,QRDisplay,PatientCard,Charts,VerificationPanel}, src/pages/*, src/services/*, src/hooks/useAuth.tsx, src/types), `backend/` (app/{api,core,database,models,schemas,services}, alembic/, tests/, scripts/), `ai-engine/` (pipeline notes), `docs/` (ARCHITECTURE, DATABASE, API + sample_prescription.png).

## Run locally
Prereqs: Python 3.11+, Node 18+, (optional PostgreSQL; SQLite default).

Backend:
```bash
cd backend
pip install -r requirements.txt
cp .env.example .env            # Windows: copy .env.example .env
alembic upgrade head
python scripts/seed_demo.py     # or just start server (DEMO_SEED=true auto-seeds)
uvicorn app.main:app --reload --port 8000
```
Frontend:
```bash
cd frontend
npm install
cp .env.example .env            # VITE_API_URL=http://localhost:8000
npm run dev                     # http://localhost:5173
```

Demo logins (synthetic): `admin/Admin123!`, `doctor1/Doctor123!`, `reception1/Recept123!`, `verifier1/Verify123!`

## Database
Default `sqlite:///./smart_opd.db`. For Supabase Postgres set `DATABASE_URL` (see `backend/.env.example`) then `alembic upgrade head`. Migration verified up/down/up on a fresh DB.

## Testing
```bash
cd backend && python -m pytest tests -q     # 6 tests: auth, QR lifecycle, E2E register→QR→visit→upload→extract→verify→analytics, role checks, daily report, unit
cd frontend && npm run build                # typecheck (tsc -b) + production build
```
Live E2E was also exercised against a running server (see final report).

## AI configuration
`AI_ENGINE=auto|trocr|tesseract|none`, `AI_MODEL_ID=microsoft/trocr-base-handwritten`. Default `auto` tries TrOCR → Tesseract → none. In this workspace neither TrOCR (needs torch, ~2–5 GB — `requirements-ai.txt`) nor the Tesseract binary is installed, so extraction returns `NEEDS_REVIEW` with fields flagged, and staff complete fields in the Verification screen (optionally via the staff-transcript fallback on the Capture page). Handwriting recognition is difficult — accuracy is **not** clinical-grade; unverifiable fields stay flagged and nothing is auto-diagnosed.

## Security notes
PBKDF2-SHA256 (600k iters), JWT expiry, role checks on every sensitive endpoint, hospital scoping, QR token hashing, upload magic-byte + size validation, private storage dir with path-traversal guard, audit logs, rate limiting on login/QR-resolve, CORS from env. Secrets only in env vars; never in frontend code.

## Known limitations
- Local demo uses SQLite; production must use PostgreSQL + a persistent private volume for uploads.
- AI depends on optional local model install (see above); none-engine path is verification-first by design.
- Patient/visit codes use a count-based sequence (fine at demo scale; use DB sequences at scale).
- JWT logout is client-side token discard (stateless); add a denylist for hard revocation.
- In-memory rate limiter is per-process.
