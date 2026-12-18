import { useEffect, useState } from 'react'; import { listPatients } from '../services/patientService'; import PatientCard from '../components/PatientCard/PatientCard'; import { Link } from 'react-router-dom'
export default function Patients(){ const [q,setQ]=useState(''); const [rows,setRows]=useState<any[]>([]); const [loading,setLoading]=useState(true)
  useEffect(()=>{ setLoading(true); listPatients(q).then(setRows).catch(()=>setRows([])).finally(()=>setLoading(false)) },[q])
  return <div className="space-y-4"><div className="flex justify-between items-center"><h1 className="text-2xl font-bold">Patients</h1><Link className="btn-primary no-print" to="/register">Register Patient</Link></div>
  <input className="input" placeholder="Search name, Patient ID or phone…" value={q} onChange={e=>setQ(e.target.value)} aria-label="Search patients"/>
  {loading?<p>Loading…</p>: rows.length===0?<p className="card text-slate-500">No patients found.</p>:<div className="grid md:grid-cols-2 gap-3">{rows.map(p=><PatientCard key={p.id} p={p}/>)}</div>}</div> }
