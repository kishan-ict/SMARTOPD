import { useState } from 'react'
import { useAuth } from '../hooks/useAuth'
import { errMsg } from '../services/api'
import { Stethoscope } from 'lucide-react'
const DEMO_ROLES = [
  { key: 'admin', label: 'Admin', u: 'admin', p: 'Admin123!' },
  { key: 'doctor', label: 'Doctor', u: 'doctor1', p: 'Doctor123!' },
  { key: 'receptionist', label: 'Receptionist', u: 'reception1', p: 'Recept123!' },
  { key: 'verifier', label: 'Verifier', u: 'verifier1', p: 'Verify123!' },
] as const

export default function Login() {
  const { login } = useAuth(); const [role,setRole]=useState('admin'); const [u,setU]=useState('admin'); const [p,setP]=useState('Admin123!'); const [e,setE]=useState(''); const [busy,setBusy]=useState(false)
  const selectRole = (r: typeof DEMO_ROLES[number]) => { setRole(r.key); setU(r.u); setP(r.p); setE('') }
  const go = async (ev:any) => { ev.preventDefault(); setBusy(true); setE(''); try{ await login(u,p); location.href='/dashboard' }catch(x:any){ setE(errMsg(x)) } finally{ setBusy(false) } }
  return <div className="min-h-screen flex items-center justify-center bg-clinical-50 p-4"><form onSubmit={go} className="card w-full max-w-sm space-y-4">
    <div className="text-center"><Stethoscope className="mx-auto text-clinical-600" size={36}/><h1 className="text-xl font-bold">SMART OPD</h1><p className="text-sm text-slate-500">Hospital Login · Select a role to auto-fill</p></div>
    <div>
      <span className="label">Demo Role</span>
      <div className="grid grid-cols-2 gap-2 mt-1">
        {DEMO_ROLES.map(r => (
          <button
            key={r.key}
            type="button"
            onClick={() => selectRole(r)}
            className={`px-3 py-2 rounded-lg text-sm font-medium border transition ${role === r.key ? 'bg-clinical-600 text-white border-clinical-600' : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'}`}
          >
            {r.label}
          </button>
        ))}
      </div>
    </div>
    {e && <div className="bg-red-50 text-red-700 p-2 rounded text-sm" role="alert">{e}</div>}
    <div><label className="label" htmlFor="u">Username</label><input id="u" className="input" value={u} onChange={x=>setU(x.target.value)} required/></div>
    <div><label className="label" htmlFor="p">Password</label><input id="p" type="password" className="input" value={p} onChange={x=>setP(x.target.value)} required/></div>
    <button className="btn-primary w-full" disabled={busy}>{busy?'Signing in…':'Login'}</button>
    <p className="text-xs text-slate-500">Synthetic demo data only.</p></form></div>
}
