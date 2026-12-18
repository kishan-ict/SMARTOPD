import { useEffect, useState } from 'react'; import { useSearchParams } from 'react-router-dom'; import { api, errMsg } from '../services/api'; import { listExtractions, verifyExtraction, rejectExtraction, listVisits } from '../services/visitService'; import VerificationPanel from '../components/VerificationPanel/VerificationPanel'
export default function Verification(){
  const [params]=useSearchParams(); const [rows,setRows]=useState<any[]>([]); const [sel,setSel]=useState<any>(null); const [imgUrl,setImgUrl]=useState(''); const [e,setE]=useState(''); const [msg,setMsg]=useState('')
  const [form,setForm]=useState<any>({complaints:'',symptom_duration:'',diagnoses:[{name:'',icd_code:''}],medications:[{medicine_name:'',strength:'',dosage:'',frequency:'',duration:''}],follow_up_date:'',unreadable_fields:''})
  const load=async()=>{ try{ setRows(await listExtractions()) }catch(x:any){ setE(errMsg(x)) } }
  useEffect(()=>{ load() },[])
  const pick=async(ex:any)=>{ setSel(ex); const d=ex.extracted_data||{}; const meds=(d.medications||[]).map((m:any)=>({medicine_name:m.medicine_name||'',strength:m.strength||'',dosage:m.dosage||'',frequency:m.frequency||'',duration:m.duration||''}))
    const diags=(d.diagnoses||[]).map((x:any)=>({name:x.name||'',icd_code:x.icd_code||''}))
    setForm({complaints:d.complaints||'',symptom_duration:d.symptom_duration||'',diagnoses:diags.length?diags:[{name:'',icd_code:''}],medications:meds.length?meds:[{medicine_name:'',strength:'',dosage:'',frequency:'',duration:''}],follow_up_date:d.follow_up_date||'',unreadable_fields:''})
    if(ex.image_id){ try{ const r=await api.get(`/api/visits/${ex.visit_id}/prescription/${ex.image_id}/image`,{responseType:'blob'}); setImgUrl(URL.createObjectURL(r.data)) }catch{ setImgUrl('') } } }
  useEffect(()=>{ const vid=params.get('visit'); if(vid&&rows.length) { const m=rows.find(r=>r.visit_id===vid); if(m) pick(m) } },[rows])
  const setF=(k:string)=>(ev:any)=>setForm({...form,[k]:ev.target.value})
  const setArr=(k:string,i:number,field:string)=>(ev:any)=>{ const a=[...form[k]]; a[i]={...a[i],[field]:ev.target.value}; setForm({...form,[k]:a}) }
  const submit=async()=>{ setE(''); try{ await verifyExtraction(sel.id,{...form,diagnoses:form.diagnoses.filter((d:any)=>d.name.trim()),medications:form.medications.filter((m:any)=>m.medicine_name.trim()),unreadable_fields:form.unreadable_fields?form.unreadable_fields.split(',').map((s:string)=>s.trim()).filter(Boolean):[]}); setMsg('Verified and saved. Dashboard/disease analytics updated (verified only).'); load() }catch(x:any){ setE(errMsg(x)) } }
  return <div className="space-y-4"><h1 className="text-2xl font-bold">Verification</h1>
  <div className="card"><label className="label">Extraction (PENDING / NEEDS_REVIEW first)</label><select className="input" onChange={x=>{ const ex=rows.find(r=>r.id===x.target.value); if(ex) pick(ex) }} defaultValue=""><option value="">Select extraction…</option>{rows.map((r:any)=><option key={r.id} value={r.id}>{r.status} · visit {r.visit_id.slice(0,8)} · {r.engine} · conf {Math.round((r.confidence||0)*100)}%</option>)}</select>{rows.length===0&&<p className="text-sm text-slate-500 mt-1">No extractions yet. Upload a prescription and run extraction first.</p>}</div>
  {e&&<div className="bg-red-50 text-red-700 p-2 rounded" role="alert">{e}</div>}{msg&&<div className="bg-green-50 text-green-800 p-2 rounded">{msg}</div>}
  {sel&&<><VerificationPanel imageUrl={imgUrl}>
    <p className="text-xs text-slate-500 mb-2">Raw OCR: {sel.raw_text||'(none — fill fields manually)' } · Flagged: {(sel.flagged_fields||[]).join(', ')||'none'}</p>
    <div className="space-y-3">
    <div><label className="label">Complaints</label><input className="input" value={form.complaints} onChange={setF('complaints')}/></div>
    <div><label className="label">Symptom duration</label><input className="input" value={form.symptom_duration} onChange={setF('symptom_duration')}/></div>
    <div><label className="label">Diagnosis</label>{form.diagnoses.map((d:any,i:number)=><div key={i} className="flex gap-2"><input className="input" placeholder="Name" value={d.name} onChange={setArr('diagnoses',i,'name')}/><input className="input" placeholder="ICD-10" value={d.icd_code} onChange={setArr('diagnoses',i,'icd_code')}/></div>)}</div>
    <div><label className="label">Medications</label>{form.medications.map((m:any,i:number)=><div key={i} className="grid grid-cols-2 gap-2 border rounded p-2">{['medicine_name','strength','dosage','frequency','duration'].map(f=><input key={f} className="input" placeholder={f} value={m[f]} onChange={setArr('medications',i,f)}/>)}</div>)}
    <button type="button" className="btn-secondary text-sm" onClick={()=>setForm({...form,medications:[...form.medications,{medicine_name:'',strength:'',dosage:'',frequency:'',duration:''}]})}>+ Medication</button></div>
    <div><label className="label">Follow-up date</label><input className="input" value={form.follow_up_date} onChange={setF('follow_up_date')}/></div>
    <div><label className="label">Unreadable fields (comma separated)</label><input className="input" value={form.unreadable_fields} onChange={setF('unreadable_fields')}/></div>
    </div></VerificationPanel>
    <div className="flex gap-2"><button className="btn-primary" onClick={submit}>Approve &amp; Save Verified Record</button><button className="btn-secondary" onClick={async()=>{ await rejectExtraction(sel.id); setMsg('Rejected.'); load() }}>Reject</button></div></>}
  </div> }
