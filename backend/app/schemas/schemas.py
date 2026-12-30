from datetime import date, datetime
from pydantic import BaseModel, Field, ConfigDict

class ORM(BaseModel):
    model_config = ConfigDict(from_attributes=True)

class LoginRequest(BaseModel):
    username: str = Field(min_length=1)
    password: str = Field(min_length=1)
    hospital_code: str | None = None

class TokenResponse(BaseModel):
    access_token: str; token_type: str = "bearer"

class UserOut(ORM):
    id: str; hospital_id: str; username: str; email: str|None; full_name: str; role: str; is_active: bool

class UserCreate(BaseModel):
    username: str = Field(min_length=2, max_length=80); password: str = Field(min_length=8)
    full_name: str; email: str|None = None; role: str

class UserPatch(BaseModel):
    full_name: str|None = None; role: str|None = None; is_active: bool|None = None; password: str|None = None

class PatientCreate(BaseModel):
    full_name: str = Field(min_length=2, max_length=200)
    date_of_birth: date|None = None; sex: str|None = None
    phone: str|None = Field(default=None, max_length=30); address: str|None = None

class PatientPatch(BaseModel):
    full_name: str|None = None; date_of_birth: date|None = None; sex: str|None = None; phone: str|None = None; address: str|None = None

class PatientOut(ORM):
    id: str; hospital_id: str; patient_code: str; full_name: str
    date_of_birth: date|None; sex: str|None; phone: str|None; address: str|None; created_at: datetime

class QRResolveRequest(BaseModel):
    """Contains ONLY the random QR credential (never medical/personal data)."""
    token: str = Field(min_length=8, max_length=500)

class QROut(BaseModel):
    token: str; token_prefix: str; patient_id: str  # raw token returned ONCE at issuance

class DepartmentCreate(BaseModel):
    name: str = Field(min_length=1, max_length=200); code: str = Field(min_length=1, max_length=50)

class DepartmentOut(ORM):
    id: str; hospital_id: str; name: str; code: str; is_active: bool

class VisitCreate(BaseModel):
    patient_id: str; department_id: str|None = None; doctor_id: str|None = None; chief_complaint: str|None = None

class VisitOut(ORM):
    id: str; hospital_id: str; patient_id: str; visit_code: str
    department_id: str|None; doctor_id: str|None; chief_complaint: str|None
    visit_date: datetime; status: str; created_at: datetime

class ImageOut(ORM):
    id: str; visit_id: str; original_filename: str; content_type: str; size_bytes: int; sha256: str; created_at: datetime

class MedicationIn(BaseModel):
    medicine_name: str; strength: str|None = None; dosage_form: str|None = None
    dosage: str|None = None; frequency: str|None = None; duration: str|None = None
    quantity: float|None = Field(default=None, ge=0); quantity_unit: str|None = None
    instructions: str|None = None

class DiagnosisIn(BaseModel):
    name: str; icd_code: str|None = None

class VerifyRequest(BaseModel):
    complaints: str|None = None; symptom_duration: str|None = None
    diagnoses: list[DiagnosisIn] = []
    medications: list[MedicationIn] = []
    investigations: list[str] = []
    follow_up_date: str|None = None
    unreadable_fields: list[str] = []
    notes: str|None = None

class ExtractionOut(ORM):
    id: str; visit_id: str; image_id: str|None; hospital_id: str; status: str
    engine: str; raw_text: str|None; confidence: float
    extracted_data: dict; flagged_fields: list; verified_data: dict|None
    verified_by: str|None; verified_at: datetime|None; created_at: datetime

class AuditOut(ORM):
    id: str; hospital_id: str|None; user_id: str|None; action: str; entity_type: str; entity_id: str|None; details: dict; created_at: datetime
