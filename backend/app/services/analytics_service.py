from datetime import datetime, timezone, timedelta
from sqlalchemy import func, and_
from sqlalchemy.orm import Session
from ..models import Patient, Visit, AIExtraction, Diagnosis, Department, User

def dashboard(db: Session, hid: str) -> dict:
    today = datetime.now(timezone.utc).date()
    total_patients = db.query(func.count(Patient.id)).filter(Patient.hospital_id==hid).scalar() or 0
    today_visits = db.query(func.count(Visit.id)).filter(Visit.hospital_id==hid, func.date(Visit.visit_date)==today.isoformat()).scalar() or 0
    total_visits = db.query(func.count(Visit.id)).filter(Visit.hospital_id==hid).scalar() or 0
    pending = db.query(func.count(AIExtraction.id)).filter(AIExtraction.hospital_id==hid, AIExtraction.status.in_(["PENDING","NEEDS_REVIEW"])).scalar() or 0
    verified = db.query(func.count(AIExtraction.id)).filter(AIExtraction.hospital_id==hid, AIExtraction.status=="VERIFIED").scalar() or 0
    return {"total_patients": total_patients, "todays_visits": today_visits, "total_visits": total_visits,
            "pending_verification": pending, "verified_records": verified,
            "unique_patients": total_patients}

def disease_stats(db: Session, hid: str) -> list[dict]:
    """VERIFIED diagnoses only — unverified AI output never enters analytics."""
    rows = (db.query(Diagnosis.name, func.count(Diagnosis.id)).join(Visit, Diagnosis.visit_id==Visit.id)
            .filter(Diagnosis.hospital_id==hid, Diagnosis.is_verified==True).group_by(Diagnosis.name).order_by(func.count(Diagnosis.id).desc()).limit(20).all())
    return [{"diagnosis": n, "count": c} for n,c in rows]

def department_stats(db: Session, hid: str) -> list[dict]:
    rows = (db.query(Department.name, func.count(Visit.id)).outerjoin(Visit, Visit.department_id==Department.id)
            .filter(Department.hospital_id==hid).group_by(Department.name).all())
    return [{"department": n or "Unassigned", "visits": c} for n,c in rows]

def doctor_stats(db: Session, hid: str) -> list[dict]:
    rows = (db.query(User.full_name, func.count(Visit.id)).outerjoin(Visit, Visit.doctor_id==User.id)
            .filter(User.hospital_id==hid, User.role=="doctor").group_by(User.full_name).all())
    return [{"doctor": n, "consultations": c} for n,c in rows]

def trends(db: Session, hid: str, days: int = 30) -> list[dict]:
    since = datetime.now(timezone.utc) - timedelta(days=days-1)
    visits = (db.query(func.date(Visit.visit_date).label("d"), func.count(Visit.id)).filter(Visit.hospital_id==hid, Visit.visit_date>=since).group_by("d").all())
    verified = (db.query(func.date(AIExtraction.verified_at).label("d"), func.count(AIExtraction.id))
                .filter(AIExtraction.hospital_id==hid, AIExtraction.status=="VERIFIED", AIExtraction.verified_at>=since).group_by("d").all())
    vmap = {str(d): c for d,c in visits}; amap = {str(d): c for d,c in verified}
    out = []
    for i in range(days):
        d = (since + timedelta(days=i)).date().isoformat()
        out.append({"date": d, "visits": vmap.get(d,0), "verified_consultations": amap.get(d,0)})
    return out

def daily_summary(db, hid, on_date=None):
    d = on_date or datetime.now(timezone.utc).date()
    q = db.query(func.count(Visit.id)).filter(Visit.hospital_id==hid, func.date(Visit.visit_date)==d.isoformat())
    verified = db.query(func.count(AIExtraction.id)).filter(AIExtraction.hospital_id==hid, AIExtraction.status=="VERIFIED", func.date(AIExtraction.verified_at)==d.isoformat()).scalar() or 0
    return {"date": d.isoformat(), "visits": q.scalar() or 0, "verified_consultations": verified,
            "diseases": disease_stats(db, hid), "departments": department_stats(db, hid), "doctors": doctor_stats(db, hid)}

def monthly_summary(db, hid, year: int, month: int):
    start = datetime(year, month, 1, tzinfo=timezone.utc)
    end = datetime(year+ (month//12), (month % 12)+1, 1, tzinfo=timezone.utc)
    visits = db.query(func.count(Visit.id)).filter(Visit.hospital_id==hid, Visit.visit_date>=start, Visit.visit_date<end).scalar() or 0
    verified = db.query(func.count(AIExtraction.id)).filter(AIExtraction.hospital_id==hid, AIExtraction.status=="VERIFIED", AIExtraction.verified_at>=start, AIExtraction.verified_at<end).scalar() or 0
    uniq = db.query(func.count(func.distinct(Visit.patient_id))).filter(Visit.hospital_id==hid, Visit.visit_date>=start, Visit.visit_date<end).scalar() or 0
    return {"year": year, "month": month, "visits": visits, "unique_patients": uniq, "verified_consultations": verified,
            "diseases": disease_stats(db, hid), "departments": department_stats(db, hid), "doctors": doctor_stats(db, hid)}
