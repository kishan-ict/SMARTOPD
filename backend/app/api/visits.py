from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File, Form
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session
from pathlib import Path
from ..database.session import get_db
from ..schemas.schemas import VisitCreate, VisitOut, ImageOut, ExtractionOut, VerifyRequest
from ..models import Visit, Patient, PrescriptionImage, AIExtraction, User
from ..services.audit_service import audit
from ..services import image_service
from ..services.ai_service import recognize
from ..services.extraction_service import extract_structured, status_for
from ..services.verification_service import apply_verification
from .deps import get_current_user, require_roles, ALL
from .patients import _next_code

router = APIRouter(prefix="/api", tags=["visits"])

def _get_visit(db, hid, vid):
    v = db.query(Visit).filter(Visit.id==vid, Visit.hospital_id==hid).first()
    if not v: raise HTTPException(404, "Visit not found")
    return v

@router.post("/visits", response_model=VisitOut, status_code=201)
def create_visit(body: VisitCreate, db: Session = Depends(get_db), user=Depends(require_roles("admin","receptionist","doctor"))):
    p = db.query(Patient).filter(Patient.id==body.patient_id, Patient.hospital_id==user.hospital_id).first()
    if not p: raise HTTPException(404, "Patient not found in this hospital")
    v = Visit(hospital_id=user.hospital_id, patient_id=p.id,
              visit_code=_next_code(db, user.hospital_id, "VIS", Visit, Visit.visit_code),
              department_id=body.department_id, doctor_id=body.doctor_id or (user.id if user.role=="doctor" else None),
              chief_complaint=body.chief_complaint, created_by=user.id)
    db.add(v); audit(db, user.hospital_id, user.id, "VISIT_CREATED", "visit", v.id, {"patient_id": p.id})
    db.commit(); db.refresh(v); return v

@router.get("/visits", response_model=list[VisitOut])
def list_visits(patient_id: str|None = Query(default=None), db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    q = db.query(Visit).filter(Visit.hospital_id==user.hospital_id)
    if patient_id: q = q.filter(Visit.patient_id==patient_id)
    return q.order_by(Visit.visit_date.desc()).limit(200).all()

@router.get("/visits/{vid}", response_model=VisitOut)
def get_visit(vid: str, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    return _get_visit(db, user.hospital_id, vid)

@router.get("/patients/{pid}/visits", response_model=list[VisitOut])
def patient_visits(pid: str, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    p = db.query(Patient).filter(Patient.id==pid, Patient.hospital_id==user.hospital_id).first()
    if not p: raise HTTPException(404, "Patient not found")
    return db.query(Visit).filter(Visit.patient_id==pid, Visit.hospital_id==user.hospital_id).order_by(Visit.visit_date.desc()).all()

# --- Prescription capture ---
@router.post("/visits/{vid}/prescription", response_model=ImageOut, status_code=201)
async def upload_prescription(vid: str, file: UploadFile = File(...), db: Session = Depends(get_db),
                              user=Depends(require_roles("admin","doctor","verifier","receptionist"))):
    _get_visit(db, user.hospital_id, vid)
    data = await file.read()
    try: ext = image_service.validate_upload(file.filename or "", data)
    except ValueError as e: raise HTTPException(422, str(e))
    stored, sha = image_service.store(user.hospital_id, vid, ext, data)
    img = PrescriptionImage(hospital_id=user.hospital_id, visit_id=vid, original_filename=file.filename or "upload",
                            stored_path=stored, content_type=file.content_type or "application/octet-stream",
                            size_bytes=len(data), sha256=sha, uploaded_by=user.id)
    db.add(img); audit(db, user.hospital_id, user.id, "PRESCRIPTION_UPLOADED", "prescription_image", img.id, {"visit_id": vid})
    db.commit(); db.refresh(img); return img

@router.get("/visits/{vid}/prescription", response_model=list[ImageOut])
def list_prescriptions(vid: str, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    _get_visit(db, user.hospital_id, vid)
    return db.query(PrescriptionImage).filter(PrescriptionImage.visit_id==vid).order_by(PrescriptionImage.created_at.desc()).all()

@router.get("/visits/{vid}/prescription/{image_id}/image")
def get_prescription_image(vid: str, image_id: str, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    img = db.query(PrescriptionImage).filter(PrescriptionImage.id==image_id, PrescriptionImage.visit_id==vid, PrescriptionImage.hospital_id==user.hospital_id).first()
    if not img: raise HTTPException(404, "Image not found")
    return FileResponse(image_service.resolve_path(img.stored_path), filename=img.original_filename)

# --- AI extraction ---
@router.post("/visits/{vid}/extract", response_model=ExtractionOut, status_code=201)
def extract(vid: str, manual_text: str|None = Form(default=None), db: Session = Depends(get_db),
            user=Depends(require_roles("admin","doctor","verifier"))):
    """manual_text: optional staff-typed transcript fallback when no local OCR engine is installed
    (e.g. USB-scanner keyboard wedge / demo). If omitted, runs the local AI pipeline on the image."""
    _get_visit(db, user.hospital_id, vid)
    img = db.query(PrescriptionImage).filter(PrescriptionImage.visit_id==vid).order_by(PrescriptionImage.created_at.desc()).first()
    if not img and not manual_text: raise HTTPException(422, "Upload a prescription image first (or supply manual_text transcript)")
    if manual_text: raw, engine = manual_text, "manual-transcript"
    else:
        raw, engine = recognize(Path(image_service.resolve_path(img.stored_path)))
    data, flagged, conf = extract_structured(raw)
    ex = AIExtraction(hospital_id=user.hospital_id, visit_id=vid, image_id=img.id if img else None,
                      status=status_for(flagged, raw), engine=engine, raw_text=raw or None,
                      confidence=conf, extracted_data=data, flagged_fields=flagged)
    db.add(ex); audit(db, user.hospital_id, user.id, "AI_EXTRACTION_RUN", "ai_extraction", ex.id, {"engine": engine, "confidence": conf})
    db.commit(); db.refresh(ex); return ex

@router.get("/visits/{vid}/extraction", response_model=ExtractionOut|None)
def latest_extraction(vid: str, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    _get_visit(db, user.hospital_id, vid)
    return db.query(AIExtraction).filter(AIExtraction.visit_id==vid).order_by(AIExtraction.created_at.desc()).first()

@router.get("/extractions", response_model=list[ExtractionOut])
def list_extractions(status_filter: str|None = Query(default=None, alias="status"), db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    q = db.query(AIExtraction).filter(AIExtraction.hospital_id==user.hospital_id)
    if status_filter: q = q.filter(AIExtraction.status==status_filter)
    return q.order_by(AIExtraction.created_at.desc()).limit(200).all()

@router.post("/extractions/{eid}/verify", response_model=ExtractionOut)
def verify(eid: str, body: VerifyRequest, db: Session = Depends(get_db),
           user=Depends(require_roles("admin","doctor","verifier"))):
    ex = db.query(AIExtraction).filter(AIExtraction.id==eid, AIExtraction.hospital_id==user.hospital_id).first()
    if not ex: raise HTTPException(404, "Extraction not found")
    if ex.status == "REJECTED": raise HTTPException(422, "Rejected extraction cannot be verified")
    apply_verification(db, ex, user, body); db.commit(); db.refresh(ex); return ex

@router.post("/extractions/{eid}/reject", response_model=ExtractionOut)
def reject(eid: str, db: Session = Depends(get_db), user=Depends(require_roles("admin","doctor","verifier"))):
    ex = db.query(AIExtraction).filter(AIExtraction.id==eid, AIExtraction.hospital_id==user.hospital_id).first()
    if not ex: raise HTTPException(404, "Extraction not found")
    ex.status = "REJECTED"
    audit(db, user.hospital_id, user.id, "EXTRACTION_REJECTED", "ai_extraction", ex.id); db.commit(); db.refresh(ex); return ex
