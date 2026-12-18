export interface User { id:string; hospital_id:string; username:string; email?:string|null; full_name:string; role:string; is_active:boolean }
export interface Patient { id:string; hospital_id:string; patient_code:string; full_name:string; date_of_birth?:string|null; sex?:string|null; phone?:string|null; address?:string|null; created_at:string }
export interface Visit { id:string; hospital_id:string; patient_id:string; visit_code:string; department_id?:string|null; doctor_id?:string|null; chief_complaint?:string|null; visit_date:string; status:string }
export interface Department { id:string; name:string; code:string; is_active:boolean }
export interface Extraction { id:string; visit_id:string; image_id?:string|null; status:string; engine:string; raw_text?:string|null; confidence:number; extracted_data:any; flagged_fields:string[]; verified_data?:any; verified_by?:string|null; verified_at?:string|null; created_at:string }
export interface Dashboard { total_patients:number; todays_visits:number; total_visits:number; pending_verification:number; verified_records:number; unique_patients:number }
