"""Rule-based structured extraction from OCR/HTR raw text.
Conservative by design: only fills fields it can support from the text; anything
uncertain/missing is listed in flagged_fields for human verification.
It never guesses a dosage from incomplete handwriting.
"""
import re

# Synthetic demonstration lexicon (common generic names). Staff can extend per hospital.
MEDICINES = ["Paracetamol","Ibuprofen","Amoxicillin","Azithromycin","Cetirizine","Metformin",
             "Omeprazole","Paracetamol","Diclofenac","Amlodipine","Atorvastatin","Losartan",
             "Hydrochlorothiazide","Rabeprazole","Pantoprazole","Cefixime","Doxycycline","Levothyroxine"]
CONDITIONS = ["fever","cold","cough","headache","migraine","hypertension","diabetes","asthma",
              "bronchitis","gastritis","acidity","pain","infection","allergy","anemia","thyroid"]
FREQ_WORDS = {"od":"1x daily","bd":"2x daily","tid":"3x daily","qid":"4x daily",
              "once daily":"1x daily","twice daily":"2x daily","thrice daily":"3x daily"}

def extract_structured(raw_text: str) -> tuple[dict, list[str], float]:
    text = raw_text or ""
    low = text.lower()
    flagged: list[str] = []
    conf: dict[str,float] = {}

    complaints = [c for c in CONDITIONS if c in low]
    conf["complaints"] = 0.8 if complaints else 0.0
    if not complaints: flagged.append("complaints")

    m = re.search(r"(\d+\s*(?:days?|weeks?|months?))", low)
    duration_symptom = m.group(1) if m else None
    conf["symptom_duration"] = 0.8 if duration_symptom else 0.0
    if not duration_symptom: flagged.append("symptom_duration")

    diagnoses = [{"name": c.title(), "confidence": 0.65} for c in complaints[:3]]
    if not diagnoses: flagged.append("diagnosis")
    conf["diagnosis"] = 0.65 if diagnoses else 0.0

    meds = []
    for name in dict.fromkeys(MEDICINES):
        # find medicine occurrence, then look for strength/dosage nearby
        for hit in re.finditer(re.escape(name.lower()), low):
            window = low[hit.start(): hit.start()+80]
            sm = re.search(r"(\d+\s*(?:mg|mcg|ml|g)\b)", window)
            dm = re.search(r"\b(1-0-1|1-1-1|0-0-1|1-0-0|0-1-0|bd|tid|qid|od)\b", window)
            fm = re.search(r"(\d+\s*(?:days?|weeks?))", window)
            med = {"medicine_name": name, "confidence": 0.85 if sm else 0.5}
            med["strength"] = re.sub(r"\s+","",sm.group(1)) if sm else None
            if not sm: flagged.append(f"medications[{name}].strength")
            med["dosage"] = dm.group(1) if dm else None
            if not dm: flagged.append(f"medications[{name}].dosage")
            med["frequency"] = FREQ_WORDS.get(med["dosage"] or "", med["dosage"])
            med["duration"] = fm.group(1) if fm else None
            if not fm: flagged.append(f"medications[{name}].duration")
            meds.append(med); break
    if not meds: flagged.append("medications")
    conf["medications"] = 0.8 if meds and all(x["strength"] and x["dosage"] for x in meds) else (0.5 if meds else 0.0)

    fu = re.search(r"(\d{4}-\d{2}-\d{2}|\d{1,2}[-/]\d{1,2}[-/]\d{2,4})", text)
    follow_up = fu.group(1) if fu else None
    conf["follow_up_date"] = 0.75 if follow_up else 0.0
    if not follow_up: flagged.append("follow_up_date")

    data = {"complaints": ", ".join(complaints) or None, "symptom_duration": duration_symptom,
            "diagnoses": diagnoses, "medications": meds, "follow_up_date": follow_up,
            "field_confidence": conf}
    overall = round(sum(conf.values())/max(len(conf),1), 3) if text.strip() else 0.0
    if not text.strip():
        flagged = ["complaints","symptom_duration","diagnosis","medications","follow_up_date"]
    return data, flagged, overall

def status_for(flagged: list[str], raw_text: str) -> str:
    if not raw_text.strip(): return "NEEDS_REVIEW"
    return "NEEDS_REVIEW" if flagged else "PENDING"
