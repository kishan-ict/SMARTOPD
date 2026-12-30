from collections import defaultdict
from datetime import date

from sqlalchemy import func
from sqlalchemy.orm import Session

from ..models import AIExtraction, Diagnosis, Medication, Patient, Visit


def daily_opd_report(db: Session, hospital_id: str, start_date: date, end_date: date) -> dict:
    visits = (
        db.query(Visit, Patient)
        .join(Patient, Patient.id == Visit.patient_id)
        .filter(
            Visit.hospital_id == hospital_id,
            Patient.hospital_id == hospital_id,
            func.date(Visit.visit_date) >= start_date.isoformat(),
            func.date(Visit.visit_date) <= end_date.isoformat(),
        )
        .order_by(Visit.visit_date, Visit.id)
        .all()
    )

    verified_extractions = (
        db.query(AIExtraction)
        .filter(
            AIExtraction.hospital_id == hospital_id,
            AIExtraction.status == "VERIFIED",
            AIExtraction.visit_id.in_([visit.id for visit, _ in visits]),
        )
        .order_by(AIExtraction.verified_at.desc(), AIExtraction.created_at.desc())
        .all()
    ) if visits else []
    latest_extraction = {}
    for extraction in verified_extractions:
        latest_extraction.setdefault(extraction.visit_id, extraction)

    selected_visits = [(visit, patient, latest_extraction[visit.id])
                       for visit, patient in visits if visit.id in latest_extraction]
    extraction_ids = [extraction.id for _, _, extraction in selected_visits]

    diagnoses = (
        db.query(Diagnosis)
        .filter(Diagnosis.hospital_id == hospital_id,
                Diagnosis.is_verified.is_(True),
                Diagnosis.extraction_id.in_(extraction_ids))
        .order_by(Diagnosis.created_at, Diagnosis.id)
        .all()
    ) if extraction_ids else []
    medications = (
        db.query(Medication)
        .filter(Medication.hospital_id == hospital_id,
                Medication.is_verified.is_(True),
                Medication.extraction_id.in_(extraction_ids))
        .order_by(Medication.created_at, Medication.id)
        .all()
    ) if extraction_ids else []

    diagnoses_by_extraction = defaultdict(list)
    for diagnosis in diagnoses:
        diagnoses_by_extraction[diagnosis.extraction_id].append(diagnosis.name)

    medications_by_extraction = defaultdict(list)
    medicine_totals = {}
    for medication in medications:
        medications_by_extraction[medication.extraction_id].append(medication)
        key = (
            (medication.medicine_name or "").strip().casefold(),
            (medication.strength or "").strip().casefold(),
            (medication.dosage_form or "").strip().casefold(),
            (medication.quantity_unit or "").strip().casefold(),
        )
        total = medicine_totals.setdefault(key, {
            "medicine_name": medication.medicine_name,
            "strength": medication.strength,
            "dosage_form": medication.dosage_form,
            "quantity_unit": medication.quantity_unit,
            "known_subtotal": 0.0,
            "missing_quantity_records": 0,
            "total_quantity": 0.0,
        })
        if medication.quantity is None or not (medication.quantity_unit or "").strip():
            total["missing_quantity_records"] += 1
        else:
            total["known_subtotal"] += medication.quantity
            total["total_quantity"] += medication.quantity

    patient_report = []
    diagnosis_patients = defaultdict(set)
    medicine_count = 0
    investigation_count = 0
    unique_patient_ids = set()
    for visit, patient, extraction in selected_visits:
        visit_diagnoses = diagnoses_by_extraction[extraction.id]
        meds = medications_by_extraction[extraction.id]
        investigations = [
            item.strip() for item in
            ((extraction.verified_data or {}).get("investigations") or [])
            if isinstance(item, str) and item.strip()
        ]
        unique_patient_ids.add(patient.id)
        medicine_count += len(meds)
        investigation_count += len(investigations)
        for diagnosis in set(visit_diagnoses):
            diagnosis_patients[diagnosis].add(patient.id)
        patient_report.append({
            "visit_id": visit.id,
            "patient_id": patient.id,
            "patient_code": patient.patient_code,
            "patient_name": patient.full_name,
            "consultation_date": visit.visit_date.isoformat(),
            "diagnosis": ", ".join(dict.fromkeys(visit_diagnoses)) or "—",
            "medications": [{
                "medicine_name": med.medicine_name,
                "strength": med.strength,
                "dosage_form": med.dosage_form,
                "dosage": med.dosage,
                "duration": med.duration,
                "quantity": med.quantity,
                "quantity_unit": med.quantity_unit,
                "quantity_needs_verification": (
                    med.quantity is None or not (med.quantity_unit or "").strip()
                ),
            } for med in meds],
            "investigations": investigations,
        })

    for total in medicine_totals.values():
        if total["missing_quantity_records"]:
            total["total_quantity"] = None
        elif not total["total_quantity"]:
            total["total_quantity"] = 0.0
        total["known_subtotal"] = round(total["known_subtotal"], 3)
        if total["total_quantity"] is not None:
            total["total_quantity"] = round(total["total_quantity"], 3)

    return {
        "start_date": start_date.isoformat(),
        "end_date": end_date.isoformat(),
        "patient_report": patient_report,
        "medicine_totals": sorted(
            medicine_totals.values(),
            key=lambda item: (item["medicine_name"].casefold(), (item["strength"] or "").casefold(),
                              (item["dosage_form"] or "").casefold(), (item["quantity_unit"] or "").casefold()),
        ),
        "disease_counts": [
            {"diagnosis": diagnosis, "count": len(patient_ids)}
            for diagnosis, patient_ids in sorted(
                diagnosis_patients.items(), key=lambda item: (-len(item[1]), item[0].casefold())
            )
        ],
        "statistics": {
            "total_patients": len(unique_patient_ids),
            "total_consultations": len(selected_visits),
            "total_medicines": medicine_count,
            "investigations_advised": investigation_count,
        },
    }
