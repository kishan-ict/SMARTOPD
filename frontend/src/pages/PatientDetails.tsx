import { useEffect, useState } from 'react'; import { useParams, Link } from 'react-router-dom'; import { getPatient } from '../services/patientService'; import { listVisits } from '../services/visitService'; import { issueQR, revokeQR } from '../services/qrService'; import QRDisplay from '../components/QRDisplay/QRDisplay'; import { errMsg } from '../services/api'
export default function PatientDetails(){
  const { id } = useParams(); const [p,setP]=useState<any>(null); const [vis,setVis]=useState<any[]>([]); const [qr,setQr]=useState<any>(null); const [e,setE]=useState('')
  const load=async()=>{ try{ setP(await getPatient(id!)); setVis(await listVisits(id)) }catch(x:any){ setE(errMsg(x)) } }
  useEffect(()=>{ load() },[id])
  if(e) return <div className="card text-red-700">{e}</div>; if(!p) return <p>Loading…</p>
  return <div className="space-y-4"><h1 className="text-2xl font-bold">{p.full_name}</h1>
  <div className="card grid md:grid-cols-2 gap-2 text-sm"><span><b>Patient ID:</b> {p.patient_code}</span><span><b>Phone:</b> {p.phone||'—'}</span><span><b>DOB:</b> {p.date_of_birth||'—'}</span><span><b>Sex:</b> {p.sex||'—'}</span><span><b>Registered:</b> {new Date(p.created_at).toLocaleString()}</span></div>
  <div className="flex gap-2 flex-wrap no-print"><button className="btn-primary" onClick={async()=>setQr(await issueQR(p.id))}>Generate / Replace QR</button>
  <button className="btn-secondary" onClick={async()=>{ if(confirm('Revoke active QR?')){ await revokeQR(p.id); setQr(null) } }}>Revoke QR</button>
  <Link className="btn-secondary" to="/scan">Scan QR to Start Visit</Link></div>
  {qr && <QRDisplay token={qr.token} name={p.full_name} code={p.patient_code}/>}
  <div className="card"><h2 className="font-semibold mb-2">Visit History ({vis.length})</h2>{vis.map((v:any)=><div key={v.id} className="border-b py-2 text-sm"><b>{v.visit_code}</b> · {new Date(v.visit_date).toLocaleString()} · {v.status} {v.chief_complaint?`· ${v.chief_complaint}`:''} <Link className="text-clinical-600 ml-2" to={`/capture?visit=${v.id}`}>Prescription</Link></div>)}{vis.length===0&&<p className="text-slate-500 text-sm">No visits yet.</p>}</div></div> }
