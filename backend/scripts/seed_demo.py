"""Seed synthetic demo hospital/users. Run from backend/: python scripts/seed_demo.py"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from app.database.session import SessionLocal, engine
from app.database.base import Base
from app.services.seed_service import seed_if_empty, DEMO_USERS
Base.metadata.create_all(bind=engine)
db = SessionLocal()
try:
    created = seed_if_empty(db)
    print("Seeded demo hospital" if created else "Database already seeded")
    for u,_,_,r in DEMO_USERS: print(f"  {u} / (see README) role={r}")
finally: db.close()
