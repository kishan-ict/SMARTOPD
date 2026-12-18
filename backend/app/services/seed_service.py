"""Synthetic demo data only. Runs when DEMO_SEED=true and DB empty."""
from datetime import date, datetime, timedelta, timezone
import hashlib, secrets
from ..models import (
    Hospital, User, Department, Patient, PatientQRToken,
    Visit, AIExtraction, Diagnosis, Medication,
)
from ..core.security import hash_password

def utcnow(): return datetime.now(timezone.utc)

DEMO_USERS = [("admin","Admin123!","Demo Administrator","admin"),
              ("doctor1","Doctor123!","Dr. Demo Sharma","doctor"),
              ("reception1","Recept123!","Demo Receptionist","receptionist"),
              ("verifier1","Verify123!","Demo Verifier","verifier")]

MOCK_PATIENTS = [
    ("PAT-0001", "Aarav Mehta", date(1988, 4, 12), "Male", "+91-9800000001", "12 MG Road, Demo City"),
    ("PAT-0002", "Priya Nair", date(1995, 9, 23), "Female", "+91-9800000002", "45 Park Street, Demo City"),
    ("PAT-0003", "Rohan Kulkarni", date(1972, 1, 5), "Male", "+91-9800000003", "88 Lake View, Demo City"),
    ("PAT-0004", "Sneha Iyer", date(2016, 7, 19), "Female", "+91-9800000004", "34 Gandhi Nagar, Demo City"),
    ("PAT-0005", "Vikram Singh", date(1965, 11, 30), "Male", "+91-9800000005", "7 Station Road, Demo City"),
    ("PAT-0006", "Ananya Das", date(1991, 3, 14), "Female", "+91-9800000006", "19 Civil Lines, Demo City"),
    ("PAT-0007", "Kabir Verma", date(2012, 6, 8), "Male", "+91-9800000007", "52 Ring Road, Demo City"),
    ("PAT-0008", "Meera Joshi", date(1980, 12, 2), "Female", "+91-9800000008", "91 Nehru Place, Demo City"),
]

MOCK_VISITS = [
    # (patient_idx, dept_code, days_ago, complaint, status, diagnosis, icd, meds)
    (0, "MED", 0, "Fever and sore throat for 2 days", "VERIFIED", "Acute Upper Respiratory Infection", "J06.9", [("Paracetamol", "500mg", "1 tab", "TID", "5 days"), ("Azithromycin", "500mg", "1 tab", "OD", "3 days")]),
    (1, "DERM", 0, "Itchy red rash on forearms", "VERIFIED", "Atopic Dermatitis", "L20.9", [("Cetirizine", "10mg", "1 tab", "OD", "7 days"), ("Hydrocortisone Cream", "1%", "Apply thin", "BD", "7 days")]),
    (2, "MED", 1, "Routine BP and sugar check", "VERIFIED", "Essential Hypertension", "I10", [("Amlodipine", "5mg", "1 tab", "OD", "30 days")]),
    (3, "PED", 1, "High fever and cough", "VERIFIED", "Viral Fever", "B34.9", [("Paracetamol Syrup", "250mg/5ml", "5 ml", "TID", "3 days")]),
    (4, "ORTH", 2, "Right knee pain while climbing stairs", "VERIFIED", "Osteoarthritis of Knee", "M17.9", [("Ibuprofen", "400mg", "1 tab", "BD", "5 days"), ("Calcium + Vit D3", "500mg", "1 tab", "OD", "30 days")]),
    (5, "MED", 3, "Loose stools and abdominal cramps", "VERIFIED", "Acute Gastroenteritis", "A09", [("ORS", "1 sachet", "200 ml", "After each stool", "3 days"), ("Metronidazole", "400mg", "1 tab", "TID", "5 days")]),
    (6, "PED", 4, "Runny nose and mild wheezing", "VERIFIED", "Acute Upper Respiratory Infection", "J06.9", [("Salbutamol Syrup", "2mg/5ml", "5 ml", "TID", "5 days")]),
    (7, "MED", 5, "Elevated fasting blood glucose", "VERIFIED", "Type 2 Diabetes Mellitus", "E11.9", [("Metformin", "500mg", "1 tab", "BD", "30 days")]),
    # Pending verification items
    (0, "MED", 0, "Follow-up for persistent cough", "NEEDS_REVIEW", "Acute Bronchitis", "J20.9", [("Amoxicillin", "500mg", "1 cap", "TID", "5 days")]),
    (2, "ORTH", 0, "Lower back stiffness", "NEEDS_REVIEW", "Mechanical Low Back Pain", "M54.5", [("Diclofenac", "50mg", "1 tab", "BD", "5 days")]),
    (5, "DERM", 1, "Dry scaly patches on scalp", "NEEDS_REVIEW", "Seborrheic Dermatitis", "L21.9", [("Ketoconazole Shampoo", "2%", "Wash", "Twice weekly", "4 weeks")]),
    (7, "MED", 2, "Headache and dizziness", "NEEDS_REVIEW", "Essential Hypertension", "I10", [("Telmisartan", "40mg", "1 tab", "OD", "30 days")]),
]

def _seed_clinical_data(db, h, users_by_role, depts_by_code):
    if db.query(Patient).first():
        return False
    now = utcnow()
    rec_id = users_by_role.get("receptionist")
    doc_id = users_by_role.get("doctor")
    ver_id = users_by_role.get("verifier")

    patients = []
    for pcode, name, dob, sex, phone, addr in MOCK_PATIENTS:
        p = Patient(hospital_id=h.id, patient_code=pcode, full_name=name, date_of_birth=dob,
                    sex=sex, phone=phone, address=addr, created_by=rec_id)
        db.add(p); db.flush()
        raw_tok = secrets.token_urlsafe(24)
        db.add(PatientQRToken(
            hospital_id=h.id, patient_id=p.id,
            token_hash=hashlib.sha256(raw_tok.encode()).hexdigest(),
            token_prefix=raw_tok[:8], is_active=True,
        ))
        patients.append(p)

    for idx, (p_idx, d_code, days_ago, complaint, status, diag_name, icd, meds) in enumerate(MOCK_VISITS, start=1):
        v_date = now - timedelta(days=days_ago, hours=idx % 5)
        v = Visit(
            hospital_id=h.id, patient_id=patients[p_idx].id,
            visit_code=f"VIS-{idx:04d}", department_id=depts_by_code[d_code].id,
            doctor_id=doc_id, chief_complaint=complaint, visit_date=v_date,
            status="COMPLETED" if status == "VERIFIED" else "OPEN", created_by=rec_id,
        )
        db.add(v); db.flush()

        med_dicts = [{"medicine_name": m[0], "strength": m[1], "dosage": m[2], "frequency": m[3], "duration": m[4]} for m in meds]
        payload = {"chief_complaint": complaint, "diagnosis": diag_name, "icd_code": icd, "medications": med_dicts}
        is_ver = status == "VERIFIED"

        ext = AIExtraction(
            hospital_id=h.id, visit_id=v.id, status=status, engine="demo_seed",
            raw_text=f"Dx: {diag_name}\nRx: " + ", ".join(f"{m[0]} {m[1]}" for m in meds),
            confidence=0.92 if is_ver else 0.58,
            extracted_data=payload,
            flagged_fields=[] if is_ver else ["diagnosis", "medications"],
            verified_data=payload if is_ver else None,
            verified_by=ver_id if is_ver else None,
            verified_at=v_date if is_ver else None,
        )
        db.add(ext); db.flush()

        db.add(Diagnosis(hospital_id=h.id, visit_id=v.id, extraction_id=ext.id,
                         name=diag_name, icd_code=icd, is_verified=is_ver))
        for m in meds:
            db.add(Medication(hospital_id=h.id, visit_id=v.id, extraction_id=ext.id,
                              medicine_name=m[0], strength=m[1], dosage=m[2],
                              frequency=m[3], duration=m[4], is_verified=is_ver))
    return True

def seed_if_empty(db):
    h = db.query(Hospital).first()
    if not h:
        h = Hospital(name="Demo General Hospital", code="DEMO01", address="Synthetic address, Demo City", phone="+91-0000000000")
        db.add(h); db.flush()
        for uname, pw, name, role in DEMO_USERS:
            db.add(User(hospital_id=h.id, username=uname, email=f"{uname}@demo.local", full_name=name,
                        hashed_password=hash_password(pw), role=role))
        for name, code in [("General Medicine","MED"),("Paediatrics","PED"),("Orthopaedics","ORTH"),("Dermatology","DERM")]:
            db.add(Department(hospital_id=h.id, name=name, code=code))
        db.flush()

    users_by_role = {u.role: u.id for u in db.query(User).filter_by(hospital_id=h.id).all()}
    depts_by_code = {d.code: d for d in db.query(Department).filter_by(hospital_id=h.id).all()}
    seeded = _seed_clinical_data(db, h, users_by_role, depts_by_code)
    db.commit()
    return seeded
