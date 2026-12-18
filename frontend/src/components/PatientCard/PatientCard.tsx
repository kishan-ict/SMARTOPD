import type { Patient } from '../../types'
import { Link } from 'react-router-dom'
export default function PatientCard({ p }: { p: Patient }) {
  return <Link to={`/patients/${p.id}`} className="card block hover:border-clinical-600"><div className="font-semibold">{p.full_name}</div>
  <div className="text-sm text-slate-500">{p.patient_code} {p.sex?`· ${p.sex}`:''} {p.phone?`· ${p.phone}`:''}</div></Link>
}
