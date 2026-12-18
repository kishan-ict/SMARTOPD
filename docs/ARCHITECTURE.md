# Architecture

```
React SPA (Vite, Cloudflare Pages)
  └─ HTTPS/JSON + JWT ──► FastAPI backend (Docker on a free host / HF Spaces)
                            ├─ SQLAlchemy 2.x ──► PostgreSQL (Supabase free tier; SQLite locally)
                            ├─ Private file storage (STORAGE_DIR volume)
                            └─ AI pipeline: OpenCV → TrOCR/Tesseract (local) → rule parser → human verification
```

- **Hospital isolation:** every row carries `hospital_id`; every query is scoped to the JWT user's hospital. Cross-hospital access returns 404.
- **QR:** only `sha256(random_token)` is stored. QR payload = `SMARTOPD1:<token_urlsafe(32)>`. No medical/personal data in QR.
- **Verification gate:** AI output lands as PENDING/NEEDS_REVIEW in `ai_extractions`. Diagnoses/medications tables are written only on verifier approval (`is_verified=True`). Analytics filter on `is_verified`.
- **Audit:** login, patient/visit/QR events, uploads, extraction runs, verifications (with before/after), rejections, admin changes → `audit_logs`.
- **Rate limiting:** in-memory per-IP limiter on `/api/auth/login` and `/api/qr/resolve` (20/min). Swap for Redis/gateway limiting at scale.
