from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from ..database.session import get_db
from ..core.security import verify_password, create_access_token
from ..schemas.schemas import LoginRequest, TokenResponse, UserOut
from ..models import User, Hospital
from ..services.audit_service import audit
from .deps import get_current_user

router = APIRouter(prefix="/api/auth", tags=["auth"])

@router.post("/login", response_model=TokenResponse)
def login(body: LoginRequest, db: Session = Depends(get_db)):
    q = db.query(User)
    if body.hospital_code:
        h = db.query(Hospital).filter(Hospital.code==body.hospital_code).first()
        if h: q = q.filter(User.hospital_id==h.id)
    user = q.filter(User.username==body.username).first()
    if not user or not user.is_active or not verify_password(body.password, user.hashed_password):
        raise HTTPException(401, "Invalid username or password")
    token = create_access_token(user.id, user.role, user.hospital_id)
    audit(db, user.hospital_id, user.id, "LOGIN", "user", user.id); db.commit()
    return TokenResponse(access_token=token)

@router.post("/logout")
def logout(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    audit(db, user.hospital_id, user.id, "LOGOUT", "user", user.id); db.commit()
    return {"detail": "Logged out. Discard the token client-side (stateless JWT)."}

@router.get("/me", response_model=UserOut)
def me(user: User = Depends(get_current_user)): return user
