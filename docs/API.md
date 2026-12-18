# API Reference

Base URL: `VITE_API_URL` (e.g. http://localhost:8000). All sensitive endpoints need `Authorization: Bearer <JWT>` from `POST /api/auth/login`. Interactive OpenAPI: `GET /docs`.

| Method | Path | Roles |
|---|---|---|
| POST | /api/auth/login · /logout · GET /me | any |
| POST/GET/PATCH | /api/patients, /api/patients/{id} | read:any, write:admin/receptionist |
| POST | /api/patients/{id}/qr (token shown once) · /qr/revoke · POST /api/qr/resolve | admin/receptionist (+resolve:any authed) |
| POST/GET | /api/visits, /api/visits/{id}, /api/patients/{id}/visits | admin/receptionist/doctor create |
| POST/GET | /api/visits/{id}/prescription (+ /{image_id}/image download) | upload: authed clinical roles |
| POST | /api/visits/{id}/extract (optional `manual_text` staff-transcript fallback) · GET /api/visits/{id}/extraction | admin/doctor/verifier |
| POST | /api/extractions/{id}/verify · /reject | admin/doctor/verifier |
| GET | /api/analytics/daily · /diseases · /trends · /departments | any authed |
| GET | /api/reports/daily · /monthly?year=&month=&format=json\|csv | any authed |
| GET/POST/PATCH | /api/admin/users · /departments · /audit-logs · /settings | admin (departments/settings read: any) |

Extraction statuses: `PENDING → VERIFIED | REJECTED`, or `NEEDS_REVIEW` when OCR empty/uncertain fields flagged.
