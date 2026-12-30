import { useEffect, useState } from 'react'
import { api } from '../services/api'
import { Users, ClipboardList, Clock, ShieldCheck } from 'lucide-react'
import { DiseaseBar } from '../components/Charts/Charts'
import PatientCard from '../components/PatientCard/PatientCard'
import { Link } from 'react-router-dom'
import { FileText } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
export default function Dashboard() {
  const { user } = useAuth()
  const [d,setD]=useState<any>(null); const [dis,setDis]=useState<any[]>([]); const [vis,setVis]=useState<any[]>([]); const [pts,setPts]=useState<any[]>([]); const [err,setErr]=useState('')
  useEffect(()=>{ (async()=>{ try{ setD((await api.get('/api/analytics/daily')).data); setDis((await api.get('/api/analytics/diseases')).data); setVis((await api.get('/api/visits')).data); setPts((await api.get('/api/patients')).data) }catch(e:any){ setErr(e?.response?.data?.detail||'Failed to load dashboard') } })() },[])
  if (err) return <div className="card text-red-700">{err}</div>
  if (!d) return <p>Loading dashboard…</p>
  const cards=[[ 'Total Patients',d.total_patients,Users],["Today's OPD Visits",d.todays_visits,ClipboardList],['Pending Verification',d.pending_verification,Clock],['Verified Records',d.verified_records,ShieldCheck]]
  return <div className="space-y-4"><h1 className="text-2xl font-bold">Dashboard</h1>
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">{cards.map(([l,v,Icon]:any)=><div key={l} className="card flex items-center gap-3"><span className="bg-clinical-50 text-clinical-600 p-2 rounded-lg"><Icon/></span><div><div className="text-2xl font-bold">{v}</div><div className="text-sm text-slate-500">{l}</div></div></div>)}</div>
    {user && ['admin','doctor','verifier'].includes(user.role) && <Link to="/daily-report" className="card flex flex-wrap items-center justify-between gap-3 hover:border-clinical-300">
      <span><b className="block">Daily OPD Report</b><span className="text-sm text-slate-500">Verified patient, medicine, disease and investigation summaries</span></span>
      <span className="btn-primary"><FileText size={18}/> Open Daily Report</span>
    </Link>}
    <div className="card"><h2 className="font-semibold mb-2">Disease Distribution (verified only) {dis.length===0 && <span className="text-sm text-slate-500">— no verified diagnoses yet</span>}</h2><DiseaseBar data={dis.map((x:any)=>({diagnosis:x.diagnosis,count:x.count}))}/></div>
    <div className="grid md:grid-cols-2 gap-4"><div className="card"><h2 className="font-semibold mb-2">Recent Visits / Patients</h2>{pts.slice(0,5).map((p:any)=><PatientCard key={p.id} p={p}/>)}{pts.length===0&&<p className="text-slate-500 text-sm">No patients yet.</p>}</div>
    <div className="card"><h2 className="font-semibold mb-2">Recent OPD Visits</h2>{vis.slice(0,6).map((v:any)=><div key={v.id} className="border-b py-2 text-sm"><b>{v.visit_code}</b> · {v.status} · {new Date(v.visit_date).toLocaleString()} {v.chief_complaint?`· ${v.chief_complaint}`:''}</div>)}{vis.length===0&&<p className="text-slate-500 text-sm">No visits yet. Scan a QR to create one.</p>}<p className="text-xs text-slate-500 mt-2">Total visits: {d.total_visits} · Unique patients: {d.unique_patients}</p></div></div></div>
}
