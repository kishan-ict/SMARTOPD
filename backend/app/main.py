import time
from collections import defaultdict
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from .core.config import settings
from .database.session import SessionLocal, engine
from .database.base import Base
from .api import auth, patients, visits, analytics, admin
from .services.seed_service import seed_if_empty

app = FastAPI(title="SMART OPD", description="AI-Powered OPD Prescription Digitization and Disease Intelligence System (synthetic demo data only).", version="1.0.0")
app.add_middleware(CORSMiddleware, allow_origins=settings.cors_list, allow_credentials=True, allow_methods=["*"], allow_headers=["*"])

# Simple in-memory rate limiter for sensitive endpoints (no external service needed)
_hits: dict[str, list[float]] = defaultdict(list)
@app.middleware("http")
async def rate_limit(request: Request, call_next):
    if request.url.path in ("/api/auth/login", "/api/qr/resolve"):
        key = request.client.host if request.client else "?"
        now = time.time(); bucket = [t for t in _hits[key] if now - t < 60]
        if len(bucket) >= 20:
            return JSONResponse({"detail": "Too many requests, slow down"}, status_code=429)
        bucket.append(now); _hits[key] = bucket
    return await call_next(request)

@app.on_event("startup")
def startup():
    Base.metadata.create_all(bind=engine)  # dev convenience; Alembic is the migration source of truth
    if settings.demo_seed:
        db = SessionLocal()
        try: seed_if_empty(db)
        finally: db.close()

@app.get("/api/health")
def health(): return {"status": "ok", "service": "SMART OPD", "ai_engine": settings.ai_engine}

app.include_router(auth.router); app.include_router(patients.router)
app.include_router(visits.router); app.include_router(analytics.router); app.include_router(admin.router)
