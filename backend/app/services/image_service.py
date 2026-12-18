import hashlib, uuid
from pathlib import Path
from ..core.config import settings

ALLOWED = {".jpg",".jpeg",".png",".pdf"}
MAX_BYTES = settings.max_upload_mb * 1024 * 1024

def validate_upload(filename: str, data: bytes) -> str:
    ext = Path(filename or "").suffix.lower()
    if ext not in ALLOWED: raise ValueError("Only JPG, JPEG, PNG or PDF files are allowed")
    if not data: raise ValueError("Empty file")
    if len(data) > MAX_BYTES: raise ValueError(f"File exceeds {settings.max_upload_mb} MB limit")
    # magic-byte check (do not trust extension/content-type alone)
    if ext in (".jpg",".jpeg") and not data.startswith(b"\xff\xd8\xff"): raise ValueError("Invalid JPEG content")
    if ext == ".png" and not data.startswith(b"\x89PNG\r\n\x1a\n"): raise ValueError("Invalid PNG content")
    if ext == ".pdf" and not data.startswith(b"%PDF"): raise ValueError("Invalid PDF content")
    return ext

def store(hospital_id: str, visit_id: str, ext: str, data: bytes) -> tuple[str,str]:
    name = f"{uuid.uuid4().hex}{ext}"
    rel = Path(hospital_id) / visit_id / name
    dest = Path(settings.storage_dir) / rel
    dest.parent.mkdir(parents=True, exist_ok=True)
    dest.write_bytes(data)
    return str(rel).replace("\\","/"), hashlib.sha256(data).hexdigest()

def resolve_path(stored_path: str) -> Path:
    p = (Path(settings.storage_dir) / stored_path).resolve()
    root = Path(settings.storage_dir).resolve()
    if root not in p.parents and p != root: raise ValueError("Invalid stored path")
    return p
