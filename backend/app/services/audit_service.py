from ..models import AuditLog
def audit(db, hospital_id, user_id, action, entity_type, entity_id=None, details=None):
    db.add(AuditLog(hospital_id=hospital_id, user_id=user_id, action=action,
                    entity_type=entity_type, entity_id=entity_id, details=details or {}))
    db.flush()
