from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from ..database.session import get_db
from ..database.base import utcnow
from ..schemas.schemas import PatientCreate, PatientPatch, PatientOut, QROut, QRResolveRequest
from ..models import Patient, PatientQRToken, User
from ..services.qr_service import generate_token, hash_token, token_prefix
from ..services.audit_service import audit
from .deps import get_current_user, require_roles, ALL

router = APIRouter(prefix="/api", tags=["patients"])

def _next_code(db, hid, prefix, model, field):
    # simple count-based sequence (demo scale; swap for a DB sequence in production)
    count = db.query(model).filter_by(hospital_id=hid).count()
    stamp = datetime.now(timezone.utc).strftime("%y%m%d")
    return f"{prefix}-{stamp}-{count+1:04d}"

def _get_patient(db, hid, pid):
    p = db.query(Patient).filter(Patient.id==pid, Patient.hospital_id==hid).first()
    if not p: raise HTTPException(404, "Patient not found")
    return p

@router.post("/patients", response_model=PatientOut, status_code=201)
def create_patient(body: PatientCreate, db: Session = Depends(get_db), user=Depends(require_roles("admin","receptionist"))):
    p = Patient(hospital_id=user.hospital_id, patient_code=_next_code(db, user.hospital_id, "OPD", Patient, Patient.patient_code),
                full_name=body.full_name, date_of_birth=body.date_of_birth, sex=body.sex, phone=body.phone,
                address=body.address, created_by=user.id)
    db.add(p); db.flush()
    audit(db, user.hospital_id, user.id, "PATIENT_CREATED", "patient", p.id, {"patient_code": p.patient_code})
    db.commit(); db.refresh(p); return p

@router.get("/patients", response_model=list[PatientOut])
def list_patients(q: str|None = Query(default=None), db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    query = db.query(Patient).filter(Patient.hospital_id==user.hospital_id)
    if q: query = query.filter(Patient.full_name.ilike(f"%{q}%") | Patient.patient_code.ilike(f"%{q}%") | Patient.phone.ilike(f"%{q}%"))
    return query.order_by(Patient.created_at.desc()).limit(200).all()

@router.get("/patients/{pid}", response_model=PatientOut)
def get_patient(pid: str, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    return _get_patient(db, user.hospital_id, pid)

@router.patch("/patients/{pid}", response_model=PatientOut)
def patch_patient(pid: str, body: PatientPatch, db: Session = Depends(get_db), user=Depends(require_roles("admin","receptionist"))):
    p = _get_patient(db, user.hospital_id, pid)
    for k,v in body.model_dump(exclude_unset=True).items(): setattr(p,k,v)
    audit(db, user.hospital_id, user.id, "PATIENT_UPDATED", "patient", p.id); db.commit(); db.refresh(p); return p

@router.post("/patients/{pid}/qr", response_model=QROut, status_code=201)
def issue_qr(pid: str, db: Session = Depends(get_db), user=Depends(require_roles("admin","receptionist"))):
    p = _get_patient(db, user.hospital_id, pid)
    raw = generate_token()
    rec = PatientQRToken(hospital_id=user.hospital_id, patient_id=p.id, token_hash=hash_token(raw), token_prefix=token_prefix(raw), is_active=True)
    db.add(rec); audit(db, user.hospital_id, user.id, "QR_ISSUED", "patient_qr_token", rec.id, {"prefix": rec.token_prefix})
    db.commit(); db.refresh(rec)
    return QROut(token=raw, token_prefix=rec.token_prefix, patient_id=p.id)

@router.post("/patients/{pid}/qr/revoke")
def revoke_qr(pid: str, db: Session = Depends(get_db), user=Depends(require_roles("admin","receptionist"))):
    p = _get_patient(db, user.hospital_id, pid)
    toks = db.query(PatientQRToken).filter(PatientQRToken.patient_id==p.id, PatientQRToken.hospital_id==user.hospital_id, PatientQRToken.is_active==True).all()
    for t in toks: t.is_active=False; t.revoked_at=utcnow()
    audit(db, user.hospital_id, user.id, "QR_REVOKED", "patient", p.id, {"count": len(toks)}); db.commit()
    return {"detail": f"{len(toks)} active QR token(s) revoked", "replacement_hint": "POST /api/patients/{id}/qr to issue a new one"}

@router.post("/qr/resolve", response_model=PatientOut)
def resolve_qr(body: QRResolveRequest, db: Session = Depends(get_db), user: User = Depends(require_roles(*ALL))):
    rec = db.query(PatientQRToken).filter(PatientQRToken.token_hash==hash_token(body.token),
                                          PatientQRToken.hospital_id==user.hospital_id, PatientQRToken.is_active==True).first()
    if not rec: raise HTTPException(404, "Invalid, revoked or unknown QR credential")
    return _get_patient(db, user.hospital_id, rec.patient_id)
