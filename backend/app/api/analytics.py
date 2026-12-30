import csv, io
from datetime import date
from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import PlainTextResponse
from sqlalchemy.orm import Session
from ..database.session import get_db
from ..models import User
from ..services import analytics_service as an
from ..services.daily_report_service import daily_opd_report
from .deps import get_current_user, require_roles

router = APIRouter(prefix="/api", tags=["analytics"])

@router.get("/analytics/daily")
def daily(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    s = an.daily_summary(db, user.hospital_id)
    return {"date": s["date"], "visits": s["visits"], "verified_consultations": s["verified_consultations"], **an.dashboard(db, user.hospital_id)}

@router.get("/analytics/diseases")
def diseases(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    return an.disease_stats(db, user.hospital_id)

@router.get("/analytics/departments")
def departments(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    return {"departments": an.department_stats(db, user.hospital_id), "doctors": an.doctor_stats(db, user.hospital_id)}

@router.get("/analytics/trends")
def trends(days: int = Query(30, ge=1, le=365), db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    return an.trends(db, user.hospital_id, days)

def _csv(rows, fields):
    buf = io.StringIO(); w = csv.DictWriter(buf, fieldnames=fields); w.writeheader()
    for r in rows: w.writerow({k: r.get(k) for k in fields})
    return buf.getvalue()

@router.get("/reports/daily")
def report_daily(format: str = Query("json"), on: date|None = Query(default=None), db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    s = an.daily_summary(db, user.hospital_id, on)
    if format == "csv":
        return PlainTextResponse(_csv(s["diseases"], ["diagnosis","count"]), media_type="text/csv",
                                 headers={"Content-Disposition": f"attachment; filename=daily-{s['date']}.csv"})
    return s

@router.get("/reports/monthly")
def report_monthly(year: int, month: int = Query(ge=1, le=12), format: str = Query("json"), db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    s = an.monthly_summary(db, user.hospital_id, year, month)
    if format == "csv":
        return PlainTextResponse(_csv(s["diseases"], ["diagnosis","count"]), media_type="text/csv",
                                 headers={"Content-Disposition": f"attachment; filename=monthly-{year}-{month:02d}.csv"})
    return s

@router.get("/reports/opd-daily")
def report_opd_daily(
    start_date: date = Query(...),
    end_date: date = Query(...),
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("admin", "doctor", "verifier")),
):
    if end_date < start_date:
        raise HTTPException(status_code=422, detail="end_date must be on or after start_date")
    return daily_opd_report(db, user.hospital_id, start_date, end_date)
