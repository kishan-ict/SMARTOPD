from sqlalchemy import create_engine, event
from sqlalchemy.orm import sessionmaker
from ..core.config import settings

url = settings.database_url
connect_args = {"check_same_thread": False} if url.startswith("sqlite") else {}
engine = create_engine(url, pool_pre_ping=True, connect_args=connect_args)

@event.listens_for(engine, "connect")
def _fk_pragma(dbapi_conn, _):
    if url.startswith("sqlite"):
        try:
            dbapi_conn.execute("PRAGMA foreign_keys=ON")
        except Exception: pass

SessionLocal = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)

def get_db():
    db = SessionLocal()
    try: yield db
    finally: db.close()
