import { useState } from 'react'; import { api } from '../services/api'
export default function Reports(){ const [data,setData]=useState<any>(null); const [y,setY]=useState(2026); const [m,setM]=useState(1); const [msg,setMsg]=useState('')
  const daily=async()=>setData((await api.get('/api/reports/daily')).data)
  const monthly=async()=>setData((await api.get('/api/reports/monthly',{params:{year:y,month:m}})).data)
  const csv=async(kind:string)=>{ const url=kind==='daily'?'/api/reports/daily?format=csv':`/api/reports/monthly?format=csv&year=${y}&month=${m}`; const r=await api.get(url,{responseType:'blob'}); const a=document.createElement('a'); a.href=URL.createObjectURL(r.data); a.download=kind+'.csv'; a.click(); setMsg('CSV downloaded') }
  return <div className="space-y-4"><h1 className="text-2xl font-bold">Reports</h1>{msg&&<div className="bg-green-50 text-green-800 p-2 rounded">{msg}</div>}
  <div className="card flex flex-wrap gap-2 items-end"><button className="btn-primary" onClick={daily}>Daily OPD Summary</button>
  <label className="label">Year<input type="number" className="input" value={y} onChange={x=>setY(+x.target.value)}/></label>
  <label className="label">Month<input type="number" min="1" max="12" className="input" value={m} onChange={x=>setM(+x.target.value)}/></label>
  <button className="btn-secondary" onClick={monthly}>Monthly Summary</button>
  <button className="btn-secondary" onClick={()=>csv('daily')}>Download Daily CSV</button><button className="btn-secondary" onClick={()=>csv('monthly')}>Download Monthly CSV</button>
  <button className="btn-secondary no-print" onClick={()=>window.print()}>Print / Save PDF</button></div>
  {data&&<div className="card print:shadow-none"><h2 className="font-bold">Report</h2><pre className="text-sm overflow-auto mt-2">{JSON.stringify(data,null,2)}</pre></div>}</div> }
