import { useEffect, useState } from 'react'; import { api } from '../services/api'; import { DiseaseBar, DiseasePie, TrendLine } from '../components/Charts/Charts'
export default function Analytics(){
  const [dis,setDis]=useState<any[]>([]); const [tr,setTr]=useState<any[]>([]); const [dept,setDept]=useState<any>(null); const [d,setD]=useState<any>(null)
  useEffect(()=>{ (async()=>{
    const disRes=(await api.get('/api/analytics/diseases')).data
    const trRes=(await api.get('/api/analytics/trends?days=30')).data
    const deptRes=(await api.get('/api/analytics/departments')).data
    const dailyRes=(await api.get('/api/analytics/daily')).data
    setDis(Array.isArray(disRes)?disRes:[])
    setTr(Array.isArray(trRes)?trRes:[])
    setDept(deptRes && typeof deptRes==='object' && !Array.isArray(deptRes)?deptRes:null)
    setD(dailyRes && typeof dailyRes==='object'?dailyRes:null)
  })().catch(()=>{}) },[])
  const departments=Array.isArray(dept?.departments)?dept.departments:[]
  const doctors=Array.isArray(dept?.doctors)?dept.doctors:[]
  return <div className="space-y-4"><h1 className="text-2xl font-bold">Analytics</h1><p className="text-sm text-slate-500">Disease statistics use <b>verified records only</b>. Total visits ≠ unique patients.</p>
  {d&&<div className="grid grid-cols-2 md:grid-cols-5 gap-3">{[['Total Visits',d.total_visits],['Unique Patients',d.unique_patients],['Today',d.todays_visits],['Pending',d.pending_verification],['Verified',d.verified_records]].map(([l,v]:any)=><div key={l} className="card text-center"><div className="text-xl font-bold">{v}</div><div className="text-xs text-slate-500">{l}</div></div>)}</div>}
  <div className="grid lg:grid-cols-2 gap-4"><div className="card"><h2 className="font-semibold mb-2">Most Frequent Diagnoses</h2><DiseaseBar data={dis.map((x:any)=>({diagnosis:x.diagnosis,count:x.count}))}/></div>
  <div className="card"><h2 className="font-semibold mb-2">Disease Distribution</h2><DiseasePie data={dis.map((x:any)=>({diagnosis:x.diagnosis,count:x.count}))}/></div></div>
  <div className="card"><h2 className="font-semibold mb-2">Daily Trend (30 days)</h2><TrendLine data={tr}/></div>
  <div className="grid md:grid-cols-2 gap-4">{dept&&<><div className="card"><h2 className="font-semibold mb-2">Department-wise</h2>{departments.map((x:any)=><div key={x.department} className="flex justify-between border-b py-1 text-sm"><span>{x.department}</span><b>{x.visits ?? x.count ?? 0}</b></div>)}</div>
  <div className="card"><h2 className="font-semibold mb-2">Doctor-wise</h2>{doctors.map((x:any)=><div key={x.doctor} className="flex justify-between border-b py-1 text-sm"><span>{x.doctor}</span><b>{x.consultations ?? 0}</b></div>)}</div></>}</div></div> }
