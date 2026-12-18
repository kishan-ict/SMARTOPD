from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from ..database.session import get_db
from ..core.security import hash_password
from ..schemas.schemas import UserCreate, UserPatch, UserOut, DepartmentCreate, DepartmentOut, AuditOut
from ..models import User, Department, Hospital, AuditLog
from ..services.audit_service import audit
from .deps import get_current_user, require_roles

router = APIRouter(prefix="/api/admin", tags=["admin"])

@router.get("/users", response_model=list[UserOut])
def list_users(db: Session = Depends(get_db), user: User = Depends(require_roles("admin"))):
    return db.query(User).filter(User.hospital_id==user.hospital_id).all()

@router.post("/users", response_model=UserOut, status_code=201)
def create_user(body: UserCreate, db: Session = Depends(get_db), user: User = Depends(require_roles("admin"))):
    if body.role not in ("admin","doctor","receptionist","verifier"): raise HTTPException(422, "Invalid role")
    if db.query(User).filter(User.hospital_id==user.hospital_id, User.username==body.username).first(): raise HTTPException(409, "Username exists")
    u = User(hospital_id=user.hospital_id, username=body.username, email=body.email, full_name=body.full_name,
             hashed_password=hash_password(body.password), role=body.role)
    db.add(u); audit(db, user.hospital_id, user.id, "USER_CREATED", "user", u.id, {"role": body.role}); db.commit(); db.refresh(u); return u

@router.patch("/users/{uid}", response_model=UserOut)
def patch_user(uid: str, body: UserPatch, db: Session = Depends(get_db), user: User = Depends(require_roles("admin"))):
    u = db.query(User).filter(User.id==uid, User.hospital_id==user.hospital_id).first()
    if not u: raise HTTPException(404, "User not found")
    for k,v in body.model_dump(exclude_unset=True).items():
        if k=="password": u.hashed_password = hash_password(v)
        else: setattr(u,k,v)
    audit(db, user.hospital_id, user.id, "USER_UPDATED", "user", u.id); db.commit(); db.refresh(u); return u

@router.get("/departments", response_model=list[DepartmentOut])
def list_depts(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    return db.query(Department).filter(Department.hospital_id==user.hospital_id).all()

@router.post("/departments", response_model=DepartmentOut, status_code=201)
def create_dept(body: DepartmentCreate, db: Session = Depends(get_db), user: User = Depends(require_roles("admin"))):
    d = Department(hospital_id=user.hospital_id, name=body.name, code=body.code)
    db.add(d); audit(db, user.hospital_id, user.id, "DEPARTMENT_CREATED", "department", d.id); db.commit(); db.refresh(d); return d

@router.patch("/departments/{did}", response_model=DepartmentOut)
def patch_dept(did: str, body: DepartmentCreate, db: Session = Depends(get_db), user: User = Depends(require_roles("admin"))):
    d = db.query(Department).filter(Department.id==did, Department.hospital_id==user.hospital_id).first()
    if not d: raise HTTPException(404, "Department not found")
    d.name, d.code = body.name, body.code; db.commit(); db.refresh(d); return d

@router.get("/audit-logs", response_model=list[AuditOut])
def audit_logs(limit: int = Query(200, ge=1, le=1000), db: Session = Depends(get_db), user: User = Depends(require_roles("admin"))):
    return db.query(AuditLog).filter(AuditLog.hospital_id==user.hospital_id).order_by(AuditLog.created_at.desc()).limit(limit).all()

@router.get("/settings")
def settings_view(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    h = db.get(Hospital, user.hospital_id)
    return {"hospital": {"id": h.id, "name": h.name, "code": h.code, "address": h.address, "phone": h.phone} if h else None,
            "current_user": {"id": user.id, "username": user.username, "role": user.role, "full_name": user.full_name}}
