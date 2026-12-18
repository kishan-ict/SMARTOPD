import { useState } from 'react'; import { createPatient } from '../services/patientService'; import { issueQR } from '../services/qrService'; import QRDisplay from '../components/QRDisplay/QRDisplay'; import { errMsg } from '../services/api'; import { useNavigate } from 'react-router-dom'
export default function RegisterPatient(){
  const nav=useNavigate(); const [f,setF]=useState({full_name:'',date_of_birth:'',sex:'',phone:'',address:'',}); const [qr,setQr]=useState<any>(null); const [pat,setPat]=useState<any>(null); const [e,setE]=useState(''); const [busy,setBusy]=useState(false)
  const set=(k:string)=>(ev:any)=>setF({...f,[k]:ev.target.value})
  const submit=async(ev:any)=>{ ev.preventDefault(); setBusy(true); setE(''); try{ const p=await createPatient({...f,date_of_birth:f.date_of_birth||null,sex:f.sex||null,phone:f.phone||null}); setPat(p); setQr(await issueQR(p.id)) }catch(x:any){ setE(errMsg(x)) } finally{ setBusy(false) } }
  if (pat && qr) return <div className="space-y-4 max-w-md mx-auto"><div className="card bg-green-50 text-green-800">Patient {pat.patient_code} registered.</div><QRDisplay token={qr.token} name={pat.full_name} code={pat.patient_code}/><button className="btn-secondary w-full" onClick={()=>nav(`/patients/${pat.id}`)}>View Patient</button></div>
  return <form onSubmit={submit} className="card max-w-xl space-y-4"><h1 className="text-2xl font-bold">Register Patient</h1>{e&&<div className="bg-red-50 text-red-700 p-2 rounded" role="alert">{e}</div>}
  <div><label className="label">Full name *</label><input className="input" required value={f.full_name} onChange={set('full_name')}/></div>
  <div className="grid grid-cols-2 gap-3"><div><label className="label">Date of birth</label><input type="date" className="input" value={f.date_of_birth} onChange={set('date_of_birth')}/></div>
  <div><label className="label">Sex</label><select className="input" value={f.sex} onChange={set('sex')}><option value="">Select</option><option>Female</option><option>Male</option><option>Other</option><option>Prefer not to say</option></select></div></div>
  <div><label className="label">Phone</label><input className="input" value={f.phone} onChange={set('phone')}/></div>
  <div><label className="label">Address</label><input className="input" value={f.address} onChange={set('address')}/></div>
  <button className="btn-primary w-full" disabled={busy}>{busy?'Registering…':'Register & Generate QR'}</button></form> }
