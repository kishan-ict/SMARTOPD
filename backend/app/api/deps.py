from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer
from sqlalchemy.orm import Session
from ..database.session import get_db
from ..core.security import decode_token
from ..models import User

bearer = HTTPBearer(auto_error=False)

def get_current_user(db: Session = Depends(get_db), cred=Depends(bearer)) -> User:
    if cred is None: raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Not authenticated")
    try: payload = decode_token(cred.credentials)
    except Exception: raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Invalid or expired token")
    user = db.get(User, payload.get("sub"))
    if not user or not user.is_active: raise HTTPException(status.HTTP_401_UNAUTHORIZED, "User inactive or missing")
    return user

def require_roles(*roles):
    def dep(user: User = Depends(get_current_user)):
        if user.role not in roles and user.role != "admin":
            raise HTTPException(status.HTTP_403_FORBIDDEN, "Insufficient role for this action")
        return user
    return dep
ALL = ("admin","doctor","receptionist","verifier")
