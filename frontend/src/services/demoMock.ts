const USERS: Record<string, { id: string; username: string; full_name: string; role: string; email: string; is_active: boolean }> = {
  admin: { id: 'u1', username: 'admin', full_name: 'Demo Administrator', role: 'admin', email: 'admin@demo.local', is_active: true },
  doctor1: { id: 'u2', username: 'doctor1', full_name: 'Dr. Demo Sharma', role: 'doctor', email: 'doctor1@demo.local', is_active: true },
  reception1: { id: 'u3', username: 'reception1', full_name: 'Demo Receptionist', role: 'receptionist', email: 'reception1@demo.local', is_active: true },
  verifier1: { id: 'u4', username: 'verifier1', full_name: 'Demo Verifier', role: 'verifier', email: 'verifier1@demo.local', is_active: true },
}

const INITIAL_PATIENTS = [
  { id: 'p1', patient_code: 'PAT-0001', full_name: 'Aarav Mehta', date_of_birth: '1988-04-12', sex: 'Male', phone: '+91-9800000001', address: '12 MG Road, Demo City', qr_token: 'DEMO-QR-PAT-0001' },
  { id: 'p2', patient_code: 'PAT-0002', full_name: 'Priya Nair', date_of_birth: '1995-09-23', sex: 'Female', phone: '+91-9800000002', address: '45 Park Street, Demo City', qr_token: 'DEMO-QR-PAT-0002' },
  { id: 'p3', patient_code: 'PAT-0003', full_name: 'Rohan Kulkarni', date_of_birth: '1972-01-05', sex: 'Male', phone: '+91-9800000003', address: '88 Lake View, Demo City', qr_token: 'DEMO-QR-PAT-0003' },
  { id: 'p4', patient_code: 'PAT-0004', full_name: 'Sneha Iyer', date_of_birth: '2016-07-19', sex: 'Female', phone: '+91-9800000004', address: '34 Gandhi Nagar, Demo City', qr_token: 'DEMO-QR-PAT-0004' },
  { id: 'p5', patient_code: 'PAT-0005', full_name: 'Vikram Singh', date_of_birth: '1965-11-30', sex: 'Male', phone: '+91-9800000005', address: '7 Station Road, Demo City', qr_token: 'DEMO-QR-PAT-0005' },
  { id: 'p6', patient_code: 'PAT-0006', full_name: 'Ananya Das', date_of_birth: '1991-03-14', sex: 'Female', phone: '+91-9800000006', address: '19 Civil Lines, Demo City', qr_token: 'DEMO-QR-PAT-0006' },
  { id: 'p7', patient_code: 'PAT-0007', full_name: 'Kabir Verma', date_of_birth: '2012-06-08', sex: 'Male', phone: '+91-9800000007', address: '52 Ring Road, Demo City', qr_token: 'DEMO-QR-PAT-0007' },
  { id: 'p8', patient_code: 'PAT-0008', full_name: 'Meera Joshi', date_of_birth: '1980-12-02', sex: 'Female', phone: '+91-9800000008', address: '91 Nehru Place, Demo City', qr_token: 'DEMO-QR-PAT-0008' },
]

const INITIAL_VISITS = [
  { id: 'v1', visit_code: 'VIS-0001', patient_id: 'p1', status: 'COMPLETED', visit_date: new Date().toISOString(), chief_complaint: 'Fever and sore throat for 2 days' },
  { id: 'v2', visit_code: 'VIS-0002', patient_id: 'p2', status: 'COMPLETED', visit_date: new Date().toISOString(), chief_complaint: 'Itchy red rash on forearms' },
  { id: 'v3', visit_code: 'VIS-0003', patient_id: 'p3', status: 'COMPLETED', visit_date: new Date(Date.now() - 86400000).toISOString(), chief_complaint: 'Routine BP and sugar check' },
  { id: 'v4', visit_code: 'VIS-0004', patient_id: 'p4', status: 'OPEN', visit_date: new Date().toISOString(), chief_complaint: 'Follow-up for persistent cough' },
]

const INITIAL_EXTRACTIONS: any[] = [
  {
    id: 'e1', visit_id: 'v4', status: 'NEEDS_REVIEW', engine: 'demo_seed', confidence: 0.58,
    raw_text: 'Dx: Acute Bronchitis\nRx: Amoxicillin 500mg TID x 5 days',
    flagged_fields: ['diagnosis', 'medications'],
    extracted_data: { chief_complaint: 'Follow-up for persistent cough', diagnosis: 'Acute Bronchitis', icd_code: 'J20.9', medications: [{ medicine_name: 'Amoxicillin', strength: '500mg', dosage: '1 cap', frequency: 'TID', duration: '5 days' }] },
  },
  {
    id: 'e2', visit_id: 'v1', status: 'VERIFIED', engine: 'demo_seed', confidence: 0.94,
    raw_text: 'Dx: Acute Viral Fever\nRx: Paracetamol 650mg, Cetirizine 10mg, ORS',
    flagged_fields: [],
    extracted_data: {
      chief_complaint: 'Fever and sore throat for 2 days',
      diagnoses: [{ name: 'Acute Upper Respiratory Infection', icd_code: 'J06.9' }],
      medications: [
        { medicine_name: 'Paracetamol', strength: '500 mg', dosage: '1 tab', frequency: 'TID', duration: '5 days' },
        { medicine_name: 'Azithromycin', strength: '500 mg', dosage: '1 tab', frequency: 'OD', duration: '3 days' },
        { medicine_name: 'ORS', strength: '', dosage: '1 sachet', frequency: 'After loose stools', duration: '3 days' },
      ],
    },
    verified_data: {
      complaints: 'Fever and sore throat for 2 days',
      diagnoses: [{ name: 'Acute Upper Respiratory Infection', icd_code: 'J06.9' }],
      medications: [
        { medicine_name: 'Paracetamol', strength: '500 mg', dosage: '1 tab', frequency: 'TID', duration: '5 days' },
        { medicine_name: 'Azithromycin', strength: '500 mg', dosage: '1 tab', frequency: 'OD', duration: '3 days' },
        { medicine_name: 'ORS', strength: '', dosage: '1 sachet', frequency: 'After loose stools', duration: '3 days' },
      ],
    },
  },
  {
    id: 'e3', visit_id: 'v2', status: 'VERIFIED', engine: 'demo_seed', confidence: 0.91,
    raw_text: 'Dx: Atopic Dermatitis\nRx: Cetirizine 10mg, Hydrocortisone Cream 1%',
    flagged_fields: [],
    extracted_data: {
      chief_complaint: 'Itchy red rash on forearms',
      diagnoses: [{ name: 'Atopic Dermatitis', icd_code: 'L20.9' }],
      medications: [
        { medicine_name: 'Cetirizine', strength: '10 mg', dosage: '1 tab', frequency: 'OD', duration: '7 days' },
        { medicine_name: 'Hydrocortisone Cream', strength: '1%', dosage: 'Apply thin', frequency: 'BD', duration: '7 days' },
      ],
    },
    verified_data: {
      complaints: 'Itchy red rash on forearms',
      diagnoses: [{ name: 'Atopic Dermatitis', icd_code: 'L20.9' }],
      medications: [
        { medicine_name: 'Cetirizine', strength: '10 mg', dosage: '1 tab', frequency: 'OD', duration: '7 days' },
        { medicine_name: 'Hydrocortisone Cream', strength: '1%', dosage: 'Apply thin', frequency: 'BD', duration: '7 days' },
      ],
    },
  },
  {
    id: 'e4', visit_id: 'v3', status: 'VERIFIED', engine: 'demo_seed', confidence: 0.95,
    raw_text: 'Dx: Essential Hypertension\nRx: Amlodipine 5mg, Telmisartan 40mg',
    flagged_fields: [],
    extracted_data: {
      chief_complaint: 'Routine BP and sugar check',
      diagnoses: [{ name: 'Essential Hypertension', icd_code: 'I10' }],
      medications: [
        { medicine_name: 'Amlodipine', strength: '5 mg', dosage: '1 tab', frequency: 'OD', duration: '30 days' },
        { medicine_name: 'Telmisartan', strength: '40 mg', dosage: '1 tab', frequency: 'OD', duration: '30 days' },
      ],
    },
    verified_data: {
      complaints: 'Routine BP and sugar check',
      diagnoses: [{ name: 'Essential Hypertension', icd_code: 'I10' }],
      medications: [
        { medicine_name: 'Amlodipine', strength: '5 mg', dosage: '1 tab', frequency: 'OD', duration: '30 days' },
        { medicine_name: 'Telmisartan', strength: '40 mg', dosage: '1 tab', frequency: 'OD', duration: '30 days' },
      ],
    },
  },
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

function load<T>(key: string, fallback: T): T {
  try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : fallback } catch { return fallback }
}
function save(key: string, val: any) {
  try { localStorage.setItem(key, JSON.stringify(val)) } catch {}
}
function parseBody(data: any) {
  if (!data) return {}
  if (typeof data === 'string') { try { return JSON.parse(data) } catch { return {} } }
  return data
}

export function handleDemoFallback(config: any): any | null {
  const url = String(config?.url || '')
  const method = String(config?.method || 'get').toLowerCase()
  const body = parseBody(config?.data)

  if (url.includes('/api/auth/login') && method === 'post') {
    const u = USERS[body.username] || USERS.admin
    localStorage.setItem('demo_user', u.username)
    return { access_token: `demo-token-${u.username}`, token_type: 'bearer', user: u }
  }
  if (url.includes('/api/auth/me')) {
    const uname = localStorage.getItem('demo_user') || 'admin'
    return USERS[uname] || USERS.admin
  }

  const patients = load('demo_patients', INITIAL_PATIENTS)
  const visits = load('demo_visits', INITIAL_VISITS)
  const storedExtractions = load('demo_extractions', INITIAL_EXTRACTIONS)
  const existingIds = new Set(storedExtractions.map((x: any) => x.id))
  const extractions = [...storedExtractions, ...INITIAL_EXTRACTIONS.filter((x) => !existingIds.has(x.id))]

  if (url.includes('/api/analytics/daily')) {
    return { total_patients: patients.length, todays_visits: visits.length, pending_verification: extractions.filter((x: any) => x.status === 'NEEDS_REVIEW').length, verified_records: 8, total_visits: visits.length + 8, unique_patients: patients.length }
  }
  if (url.includes('/api/analytics/diseases')) return DISEASES
  if (url.includes('/api/analytics/departments')) {
    return {
      departments: [
        { department: 'General Medicine', visits: 6 },
        { department: 'Paediatrics', visits: 2 },
        { department: 'Orthopaedics', visits: 2 },
        { department: 'Dermatology', visits: 2 },
      ],
      doctors: [
        { doctor: 'Dr. Demo Sharma', consultations: visits.length + 8 },
      ],
    }
  }
  if (url.includes('/api/analytics/trends')) {
    return [
      { date: 'Day -4', visits: 2, verified_consultations: 1 },
      { date: 'Day -3', visits: 1, verified_consultations: 1 },
      { date: 'Day -2', visits: 2, verified_consultations: 2 },
      { date: 'Yesterday', visits: 3, verified_consultations: 2 },
      { date: 'Today', visits: 4, verified_consultations: 2 },
    ]
  }

  // QR Resolve
  if (url.includes('/api/qr/resolve') && method === 'post') {
    const tok = String(body.token || '').trim()
    const p = patients.find((x: any) => x.qr_token === tok || x.patient_code === tok) || patients[0]
    return { patient: p, active_visits: visits.filter((v: any) => v.patient_id === p.id) }
  }

  // Patient QR issue / revoke
  const qrRevokeMatch = url.match(/\/api\/patients\/([^/]+)\/qr\/revoke/)
  if (qrRevokeMatch && method === 'post') {
    const pid = qrRevokeMatch[1]
    save('demo_patients', patients.map((p: any) => p.id === pid ? { ...p, qr_token: null } : p))
    return { ok: true }
  }
  const qrIssueMatch = url.match(/\/api\/patients\/([^/]+)\/qr(?:\?|$|\/issue)/)
  if (qrIssueMatch && method === 'post') {
    const pid = qrIssueMatch[1]
    const tok = `DEMO-QR-${pid.toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`
    const updated = patients.map((p: any) => p.id === pid ? { ...p, qr_token: tok } : p)
    save('demo_patients', updated)
    return { token: tok, qr_token: tok, token_prefix: tok.slice(0, 8), is_active: true }
  }

  // Patients CRUD
  if (url.includes('/api/patients') && method === 'post') {
    const id = `p${patients.length + 1}`
    const code = `PAT-${String(patients.length + 1).padStart(4, '0')}`
    const qr_token = `DEMO-QR-${code}`
    const np = { id, patient_code: code, full_name: body.full_name || 'New Patient', date_of_birth: body.date_of_birth || '1990-01-01', sex: body.sex || 'Other', phone: body.phone || '', address: body.address || '', qr_token }
    save('demo_patients', [np, ...patients])
    return { ...np, qr_token }
  }
  if (url.includes('/api/patients')) {
    const m = url.match(/\/api\/patients\/([^/?]+)/)
    if (m) return patients.find((p: any) => p.id === m[1]) || patients[0]
    return patients
  }

  // Visits CRUD + Prescription upload
  if (url.includes('/prescriptions') && method === 'post') {
    const vidMatch = url.match(/\/api\/visits\/([^/]+)\/prescriptions/)
    const vid = vidMatch ? vidMatch[1] : visits[0]?.id
    const ext = {
      id: `e${extractions.length + 1}`, visit_id: vid, status: 'NEEDS_REVIEW', engine: 'demo_ocr', confidence: 0.62,
      raw_text: body.staff_transcript || 'Rx: Paracetamol 500mg TID x 3 days',
      flagged_fields: ['diagnosis'],
      extracted_data: { chief_complaint: '', diagnosis: 'Viral Fever', icd_code: 'B34.9', medications: [{ medicine_name: 'Paracetamol', strength: '500mg', dosage: '1 tab', frequency: 'TID', duration: '3 days' }] },
    }
    save('demo_extractions', [ext, ...extractions])
    return { extraction: ext, image: { id: `img-${Date.now()}`, original_filename: 'prescription.png' } }
  }
  if (url.includes('/api/visits') && method === 'post') {
    const nv = { id: `v${visits.length + 1}`, visit_code: `VIS-${String(visits.length + 1).padStart(4, '0')}`, patient_id: body.patient_id || patients[0].id, status: 'OPEN', visit_date: new Date().toISOString(), chief_complaint: body.chief_complaint || 'OPD Consultation' }
    save('demo_visits', [nv, ...visits])
    return nv
  }
  if (url.includes('/api/visits')) return visits

  // Reports fallback (demo mode)
  if (url.includes('/api/reports/daily') || url.includes('/api/reports/monthly')) {
    const isCsv = url.includes('format=csv') || config?.params?.format === 'csv'
    if (isCsv) {
      const csv = ['diagnosis,count', ...DISEASES.map((d) => `"${d.diagnosis.replace(/"/g, '""')}",${d.count}`)].join('\n')
      return new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    }
    const today = new Date().toISOString().slice(0, 10)
    if (url.includes('/api/reports/daily')) {
      return { date: config?.params?.on || today, visits: visits.length, verified_consultations: extractions.filter((x: any) => x.status === 'VERIFIED').length, diseases: DISEASES }
    }
    return { year: config?.params?.year || new Date().getFullYear(), month: config?.params?.month || new Date().getMonth() + 1, visits: visits.length, unique_patients: patients.length, verified_consultations: extractions.filter((x: any) => x.status === 'VERIFIED').length, diseases: DISEASES }
  }

  // Extractions verify / reject / list
  const verMatch = url.match(/\/api\/extractions\/([^/]+)\/(verify|reject)/)
  if (verMatch && method === 'post') {
    const [, eid, action] = verMatch
    const status = action === 'verify' ? 'VERIFIED' : 'REJECTED'
    save('demo_extractions', extractions.map((x: any) => x.id === eid ? { ...x, status, ...(action === 'verify' ? { verified_data: body } : {}) } : x))
    return { ok: true, status }
  }
  if (url.includes('/api/extractions')) {
    const statusParam = config?.params?.status
    if (statusParam) return extractions.filter((x: any) => x.status === statusParam)
    return extractions.filter((x: any) => x.status === 'NEEDS_REVIEW')
  }

  if (url.includes('/api/admin/users')) return Object.values(USERS)
  if (url.includes('/api/admin/departments')) {
    return [{ id: 'd1', name: 'General Medicine', code: 'MED', is_active: true }, { id: 'd2', name: 'Paediatrics', code: 'PED', is_active: true }, { id: 'd3', name: 'Orthopaedics', code: 'ORTH', is_active: true }, { id: 'd4', name: 'Dermatology', code: 'DERM', is_active: true }]
  }
  if (url.includes('/api/admin/audit-logs')) return []
  return null
}
