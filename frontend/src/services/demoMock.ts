const USERS: Record<string, { id: string; username: string; full_name: string; role: string; email: string; is_active: boolean }> = {
  admin: { id: 'u1', username: 'admin', full_name: 'Demo Administrator', role: 'admin', email: 'admin@demo.local', is_active: true },
  doctor1: { id: 'u2', username: 'doctor1', full_name: 'Dr. Demo Sharma', role: 'doctor', email: 'doctor1@demo.local', is_active: true },
  reception1: { id: 'u3', username: 'reception1', full_name: 'Demo Receptionist', role: 'receptionist', email: 'reception1@demo.local', is_active: true },
  verifier1: { id: 'u4', username: 'verifier1', full_name: 'Demo Verifier', role: 'verifier', email: 'verifier1@demo.local', is_active: true },
}

const PATIENTS = [
  { id: 'p1', patient_code: 'PAT-0001', full_name: 'Aarav Mehta', date_of_birth: '1988-04-12', sex: 'Male', phone: '+91-9800000001', address: '12 MG Road, Demo City' },
  { id: 'p2', patient_code: 'PAT-0002', full_name: 'Priya Nair', date_of_birth: '1995-09-23', sex: 'Female', phone: '+91-9800000002', address: '45 Park Street, Demo City' },
  { id: 'p3', patient_code: 'PAT-0003', full_name: 'Rohan Kulkarni', date_of_birth: '1972-01-05', sex: 'Male', phone: '+91-9800000003', address: '88 Lake View, Demo City' },
  { id: 'p4', patient_code: 'PAT-0004', full_name: 'Sneha Iyer', date_of_birth: '2016-07-19', sex: 'Female', phone: '+91-9800000004', address: '34 Gandhi Nagar, Demo City' },
  { id: 'p5', patient_code: 'PAT-0005', full_name: 'Vikram Singh', date_of_birth: '1965-11-30', sex: 'Male', phone: '+91-9800000005', address: '7 Station Road, Demo City' },
  { id: 'p6', patient_code: 'PAT-0006', full_name: 'Ananya Das', date_of_birth: '1991-03-14', sex: 'Female', phone: '+91-9800000006', address: '19 Civil Lines, Demo City' },
  { id: 'p7', patient_code: 'PAT-0007', full_name: 'Kabir Verma', date_of_birth: '2012-06-08', sex: 'Male', phone: '+91-9800000007', address: '52 Ring Road, Demo City' },
  { id: 'p8', patient_code: 'PAT-0008', full_name: 'Meera Joshi', date_of_birth: '1980-12-02', sex: 'Female', phone: '+91-9800000008', address: '91 Nehru Place, Demo City' },
]

const VISITS = [
  { id: 'v1', visit_code: 'VIS-0001', patient_id: 'p1', status: 'COMPLETED', visit_date: new Date().toISOString(), chief_complaint: 'Fever and sore throat for 2 days' },
  { id: 'v2', visit_code: 'VIS-0002', patient_id: 'p2', status: 'COMPLETED', visit_date: new Date().toISOString(), chief_complaint: 'Itchy red rash on forearms' },
  { id: 'v3', visit_code: 'VIS-0003', patient_id: 'p3', status: 'COMPLETED', visit_date: new Date(Date.now() - 86400000).toISOString(), chief_complaint: 'Routine BP and sugar check' },
  { id: 'v4', visit_code: 'VIS-0004', patient_id: 'p4', status: 'OPEN', visit_date: new Date().toISOString(), chief_complaint: 'Follow-up for persistent cough' },
]

const DISEASES = [
  { diagnosis: 'Acute Upper Respiratory Infection', count: 2 },
  { diagnosis: 'Atopic Dermatitis', count: 1 },
  { diagnosis: 'Essential Hypertension', count: 1 },
  { diagnosis: 'Viral Fever', count: 1 },
  { diagnosis: 'Osteoarthritis of Knee', count: 1 },
  { diagnosis: 'Acute Gastroenteritis', count: 1 },
  { diagnosis: 'Type 2 Diabetes Mellitus', count: 1 },
]

export function handleDemoFallback(config: any): any | null {
  const url = String(config?.url || '')
  const method = String(config?.method || 'get').toLowerCase()

  if (url.includes('/api/auth/login') && method === 'post') {
    const body = typeof config.data === 'string' ? JSON.parse(config.data) : (config.data || {})
    const u = USERS[body.username] || USERS.admin
    localStorage.setItem('demo_user', u.username)
    return { access_token: `demo-token-${u.username}`, token_type: 'bearer', user: u }
  }
  if (url.includes('/api/auth/me')) {
    const uname = localStorage.getItem('demo_user') || 'admin'
    return USERS[uname] || USERS.admin
  }
  if (url.includes('/api/analytics/daily')) {
    return { total_patients: 8, todays_visits: 3, pending_verification: 4, verified_records: 8, total_visits: 12, unique_patients: 8 }
  }
  if (url.includes('/api/analytics/diseases')) return DISEASES
  if (url.includes('/api/analytics/departments')) {
    return [
      { department: 'General Medicine', count: 6 },
      { department: 'Paediatrics', count: 2 },
      { department: 'Orthopaedics', count: 2 },
      { department: 'Dermatology', count: 2 },
    ]
  }
  if (url.includes('/api/analytics/trends')) {
    return [
      { date: 'Day -4', count: 2 },
      { date: 'Day -3', count: 1 },
      { date: 'Day -2', count: 2 },
      { date: 'Yesterday', count: 3 },
      { date: 'Today', count: 4 },
    ]
  }
  if (url.includes('/api/patients')) {
    const m = url.match(/\/api\/patients\/([^/?]+)/)
    if (m) return PATIENTS.find(p => p.id === m[1]) || PATIENTS[0]
    return PATIENTS
  }
  if (url.includes('/api/visits')) return VISITS
  if (url.includes('/api/extractions')) return []
  if (url.includes('/api/admin/users')) return Object.values(USERS)
  if (url.includes('/api/admin/departments')) {
    return [
      { id: 'd1', name: 'General Medicine', code: 'MED', is_active: true },
      { id: 'd2', name: 'Paediatrics', code: 'PED', is_active: true },
      { id: 'd3', name: 'Orthopaedics', code: 'ORTH', is_active: true },
      { id: 'd4', name: 'Dermatology', code: 'DERM', is_active: true },
    ]
  }
  if (url.includes('/api/admin/audit-logs')) return []
  return null
}
