# Database

PostgreSQL in production (Supabase free tier via `DATABASE_URL=postgresql+psycopg://...`); SQLite for local dev/tests (same models/migrations — portable types).

Tables: `hospitals, users, departments, patients, patient_qr_tokens, visits, prescription_images, ai_extractions, diagnoses, medications, audit_logs` — UUID PKs, FKs with cascade rules, unique (hospital_id, code) constraints, indexes on hospital/date/status fields.

Migrations (Alembic): `backend/alembic/versions/989eb2659f71_initial_schema.py` — verified: `upgrade head`, `downgrade base`, `upgrade head` on a fresh DB.

Run: `cd backend && alembic upgrade head` (uses `DATABASE_URL` from env/.env).
