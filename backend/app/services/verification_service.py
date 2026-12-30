from ..models import Diagnosis, Medication
from .audit_service import audit

def apply_verification(db, extraction, user, payload):
    """Creates VERIFIED diagnosis/medication rows only from human-verified payload."""
    # A visit has one current verified report; re-verifying replaces its rows.
    db.query(Diagnosis).filter(Diagnosis.visit_id==extraction.visit_id).delete()
    db.query(Medication).filter(Medication.visit_id==extraction.visit_id).delete()
    verified = {"complaints": payload.complaints, "symptom_duration": payload.symptom_duration,
                "diagnoses": [d.model_dump() for d in payload.diagnoses],
                "medications": [m.model_dump() for m in payload.medications],
                "investigations": [item.strip() for item in payload.investigations if item.strip()],
                "follow_up_date": payload.follow_up_date,
                "unreadable_fields": payload.unreadable_fields, "notes": payload.notes}
    for d in payload.diagnoses:
        if d.name.strip():
            db.add(Diagnosis(hospital_id=extraction.hospital_id, visit_id=extraction.visit_id,
                             extraction_id=extraction.id, name=d.name.strip(), icd_code=d.icd_code, is_verified=True))
    for med in payload.medications:
        if med.medicine_name.strip():
            db.add(Medication(hospital_id=extraction.hospital_id, visit_id=extraction.visit_id,
                              extraction_id=extraction.id, medicine_name=med.medicine_name.strip(),
                              strength=med.strength, dosage_form=med.dosage_form, dosage=med.dosage,
                              quantity=med.quantity, quantity_unit=med.quantity_unit, frequency=med.frequency,
                              duration=med.duration, instructions=med.instructions, is_verified=True))
    extraction.verified_data = verified
    extraction.status = "VERIFIED"; extraction.verified_by = user.id
    from ..database.base import utcnow
    extraction.verified_at = utcnow()
    audit(db, extraction.hospital_id, user.id, "EXTRACTION_VERIFIED", "ai_extraction", extraction.id,
          {"ai_extracted": extraction.extracted_data, "verified": verified})
    db.flush()
    return extraction
