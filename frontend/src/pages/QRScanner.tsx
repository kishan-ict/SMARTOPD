import { useState } from 'react'; import QRScanner from '../components/QRScanner/QRScanner'; import { resolveQR } from '../services/qrService'; import { createVisit } from '../services/visitService'; import { errMsg } from '../services/api'; import { Link } from 'react-router-dom'
export default function QRScannerPage(){
  const [manual,setManual]=useState(''); const [pat,setPat]=useState<any>(null); const [e,setE]=useState(''); const [msg,setMsg]=useState(''); const [complaint,setComplaint]=useState('')
  const resolve=async(t:string)=>{ setE(''); try{ setPat(await resolveQR(t.trim())); setMsg('Patient resolved. Create an OPD visit below.') }catch(x:any){ setPat(null); setE(errMsg(x)) } }
  const startVisit=async()=>{ try{ const v=await createVisit({patient_id:pat.id,chief_complaint:complaint||undefined}); setMsg(`Visit ${v.visit_code} created.`); sessionStorage.setItem('lastVisit',v.id) }catch(x:any){ setE(errMsg(x)) } }
  return <div className="space-y-4 max-w-xl"><h1 className="text-2xl font-bold">QR Scanner</h1><p className="text-sm text-slate-500">Scan the patient's OPD booklet QR. The QR holds only a random credential — no medical data.</p>
  <QRScanner onRead={resolve}/>
  <form onSubmit={ev=>{ev.preventDefault(); resolve(manual)}} className="card space-y-2"><label className="label">USB scanner / manual patient code</label><div className="flex gap-2"><input className="input" value={manual} onChange={x=>setManual(x.target.value)} placeholder="Paste/scan SMARTOPD1:… token" aria-label="Manual QR token"/><button className="btn-primary">Resolve</button></div></form>
  {e&&<div className="bg-red-50 text-red-700 p-3 rounded" role="alert">{e}</div>}{msg&&<div className="bg-green-50 text-green-800 p-3 rounded">{msg}</div>}
  {pat&&<div className="card"><div className="font-semibold">{pat.full_name}</div><div className="text-sm text-slate-500">{pat.patient_code}</div>
    <label className="label mt-3">Chief complaint (optional)</label><input className="input" value={complaint} onChange={x=>setComplaint(x.target.value)}/>
    <div className="flex gap-2 mt-3"><button className="btn-primary" onClick={startVisit}>Create OPD Visit</button><Link className="btn-secondary" to={`/patients/${pat.id}`}>View Profile</Link><Link className="btn-secondary" to="/capture">Capture Prescription</Link></div></div>}</div> }
