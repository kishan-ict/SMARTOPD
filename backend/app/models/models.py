from sqlalchemy import String, Integer, Float, Boolean, ForeignKey, DateTime, Date, JSON, Text, UniqueConstraint, Index, CheckConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship
from ..database.base import Base, TimestampMixin, new_uuid, utcnow

ROLES = ("admin","doctor","receptionist","verifier")
EXTRACTION_STATUSES = ("PENDING","NEEDS_REVIEW","VERIFIED","REJECTED")

def _id(): return mapped_column(String(36), primary_key=True, default=new_uuid)
def _hid(): return mapped_column(String(36), ForeignKey("hospitals.id", ondelete="CASCADE"), nullable=False, index=True)

class Hospital(Base, TimestampMixin):
    __tablename__ = "hospitals"
    id = _id(); name: Mapped[str] = mapped_column(String(200), nullable=False)
    code: Mapped[str] = mapped_column(String(50), unique=True, nullable=False, index=True)
    address: Mapped[str|None] = mapped_column(String(500), nullable=True)
    phone: Mapped[str|None] = mapped_column(String(30), nullable=True)

class User(Base, TimestampMixin):
    __tablename__ = "users"
    __table_args__ = (UniqueConstraint("hospital_id","username", name="uq_user_hosp_name"),)
    id = _id(); hospital_id = _hid()
    username: Mapped[str] = mapped_column(String(80), nullable=False)
    email: Mapped[str|None] = mapped_column(String(200), nullable=True)
    full_name: Mapped[str] = mapped_column(String(200), nullable=False)
    hashed_password: Mapped[str] = mapped_column(String(500), nullable=False)
    role: Mapped[str] = mapped_column(String(30), nullable=False, index=True)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    __table_args__ = (UniqueConstraint("hospital_id","username", name="uq_user_hosp_name"),
                      CheckConstraint("role IN ('admin','doctor','receptionist','verifier')", name="ck_user_role"))

class Department(Base, TimestampMixin):
    __tablename__ = "departments"
    __table_args__ = (UniqueConstraint("hospital_id","code", name="uq_dept_hosp_code"),)
    id = _id(); hospital_id = _hid()
    name: Mapped[str] = mapped_column(String(200), nullable=False)
    code: Mapped[str] = mapped_column(String(50), nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)

class Patient(Base, TimestampMixin):
    __tablename__ = "patients"
    __table_args__ = (UniqueConstraint("hospital_id","patient_code", name="uq_patient_hosp_code"),)
    id = _id(); hospital_id = _hid()
    patient_code: Mapped[str] = mapped_column(String(30), nullable=False, index=True)
    full_name: Mapped[str] = mapped_column(String(200), nullable=False)
    date_of_birth: Mapped[object|None] = mapped_column(Date, nullable=True)
    sex: Mapped[str|None] = mapped_column(String(20), nullable=True)
    phone: Mapped[str|None] = mapped_column(String(30), nullable=True, index=True)
    address: Mapped[str|None] = mapped_column(String(500), nullable=True)
    created_by: Mapped[str|None] = mapped_column(String(36), ForeignKey("users.id"), nullable=True)
    qr_tokens = relationship("PatientQRToken", back_populates="patient", cascade="all, delete-orphan")
    visits = relationship("Visit", back_populates="patient", cascade="all, delete-orphan")

class PatientQRToken(Base, TimestampMixin):
    __tablename__ = "patient_qr_tokens"
    id = _id(); hospital_id = _hid()
    patient_id: Mapped[str] = mapped_column(String(36), ForeignKey("patients.id", ondelete="CASCADE"), nullable=False, index=True)
    token_hash: Mapped[str] = mapped_column(String(64), unique=True, nullable=False, index=True)
    token_prefix: Mapped[str] = mapped_column(String(12), nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False, index=True)
    revoked_at: Mapped[object|None] = mapped_column(DateTime(timezone=True), nullable=True)
    replaced_by_id: Mapped[str|None] = mapped_column(String(36), nullable=True)
    patient = relationship("Patient", back_populates="qr_tokens")

class Visit(Base, TimestampMixin):
    __tablename__ = "visits"
    __table_args__ = (UniqueConstraint("hospital_id","visit_code", name="uq_visit_hosp_code"), Index("ix_visit_hosp_date","hospital_id","visit_date"))
    id = _id(); hospital_id = _hid()
    patient_id: Mapped[str] = mapped_column(String(36), ForeignKey("patients.id", ondelete="CASCADE"), nullable=False, index=True)
    visit_code: Mapped[str] = mapped_column(String(30), nullable=False, index=True)
    department_id: Mapped[str|None] = mapped_column(String(36), ForeignKey("departments.id"), nullable=True)
    doctor_id: Mapped[str|None] = mapped_column(String(36), ForeignKey("users.id"), nullable=True)
    chief_complaint: Mapped[str|None] = mapped_column(Text, nullable=True)
    visit_date: Mapped[object] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False, index=True)
    status: Mapped[str] = mapped_column(String(20), default="OPEN", nullable=False)
    created_by: Mapped[str|None] = mapped_column(String(36), ForeignKey("users.id"), nullable=True)
    patient = relationship("Patient", back_populates="visits")
    images = relationship("PrescriptionImage", back_populates="visit", cascade="all, delete-orphan")

class PrescriptionImage(Base, TimestampMixin):
    __tablename__ = "prescription_images"
    id = _id(); hospital_id = _hid()
    visit_id: Mapped[str] = mapped_column(String(36), ForeignKey("visits.id", ondelete="CASCADE"), nullable=False, index=True)
    original_filename: Mapped[str] = mapped_column(String(300), nullable=False)
    stored_path: Mapped[str] = mapped_column(String(600), nullable=False)  # relative to STORAGE_DIR, private
    content_type: Mapped[str] = mapped_column(String(100), nullable=False)
    size_bytes: Mapped[int] = mapped_column(Integer, nullable=False)
    sha256: Mapped[str] = mapped_column(String(64), nullable=False, index=True)
    uploaded_by: Mapped[str|None] = mapped_column(String(36), ForeignKey("users.id"), nullable=True)
    visit = relationship("Visit", back_populates="images")

class AIExtraction(Base, TimestampMixin):
    __tablename__ = "ai_extractions"
    id = _id(); hospital_id = _hid()
    visit_id: Mapped[str] = mapped_column(String(36), ForeignKey("visits.id", ondelete="CASCADE"), nullable=False, index=True)
    image_id: Mapped[str|None] = mapped_column(String(36), ForeignKey("prescription_images.id", ondelete="SET NULL"), nullable=True)
    status: Mapped[str] = mapped_column(String(20), default="PENDING", nullable=False, index=True)
    engine: Mapped[str] = mapped_column(String(60), default="none", nullable=False)
    raw_text: Mapped[str|None] = mapped_column(Text, nullable=True)
    confidence: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    extracted_data: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)
    flagged_fields: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    verified_data: Mapped[dict|None] = mapped_column(JSON, nullable=True)
    verified_by: Mapped[str|None] = mapped_column(String(36), ForeignKey("users.id"), nullable=True)
    verified_at: Mapped[object|None] = mapped_column(DateTime(timezone=True), nullable=True)

class Diagnosis(Base, TimestampMixin):
    __tablename__ = "diagnoses"
    __table_args__ = (Index("ix_diag_hosp_visit","hospital_id","visit_id"),)
    id = _id(); hospital_id = _hid()
    visit_id: Mapped[str] = mapped_column(String(36), ForeignKey("visits.id", ondelete="CASCADE"), nullable=False, index=True)
    extraction_id: Mapped[str|None] = mapped_column(String(36), ForeignKey("ai_extractions.id", ondelete="SET NULL"), nullable=True)
    name: Mapped[str] = mapped_column(String(300), nullable=False)
    icd_code: Mapped[str|None] = mapped_column(String(20), nullable=True)
    is_verified: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False, index=True)

class Medication(Base, TimestampMixin):
    __tablename__ = "medications"
    id = _id(); hospital_id = _hid()
    visit_id: Mapped[str] = mapped_column(String(36), ForeignKey("visits.id", ondelete="CASCADE"), nullable=False, index=True)
    extraction_id: Mapped[str|None] = mapped_column(String(36), ForeignKey("ai_extractions.id", ondelete="SET NULL"), nullable=True)
    medicine_name: Mapped[str] = mapped_column(String(300), nullable=False)
    strength: Mapped[str|None] = mapped_column(String(60), nullable=True)
    dosage_form: Mapped[str|None] = mapped_column(String(60), nullable=True)
    dosage: Mapped[str|None] = mapped_column(String(60), nullable=True)
    frequency: Mapped[str|None] = mapped_column(String(60), nullable=True)
    duration: Mapped[str|None] = mapped_column(String(60), nullable=True)
    quantity: Mapped[float|None] = mapped_column(Float, nullable=True)
    quantity_unit: Mapped[str|None] = mapped_column(String(60), nullable=True)
    instructions: Mapped[str|None] = mapped_column(Text, nullable=True)
    is_verified: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)

class AuditLog(Base, TimestampMixin):
    __tablename__ = "audit_logs"
    id = _id()
    hospital_id: Mapped[str|None] = mapped_column(String(36), ForeignKey("hospitals.id", ondelete="CASCADE"), nullable=True, index=True)
    user_id: Mapped[str|None] = mapped_column(String(36), ForeignKey("users.id"), nullable=True, index=True)
    action: Mapped[str] = mapped_column(String(80), nullable=False, index=True)
    entity_type: Mapped[str] = mapped_column(String(80), nullable=False)
    entity_id: Mapped[str|None] = mapped_column(String(36), nullable=True)
    details: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)
