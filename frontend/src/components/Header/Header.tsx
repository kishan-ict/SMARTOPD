import { useAuth } from '../../hooks/useAuth'
import { LogOut, Menu, X, Stethoscope } from 'lucide-react'
import { useState } from 'react'
import { NavLink } from 'react-router-dom'

const ALL_LINKS: [string, string, string[]][] = [
  ['/dashboard','Dashboard',['admin','doctor','receptionist','verifier']],
  ['/patients','Patients',['admin','doctor','receptionist','verifier']],
  ['/register','Register Patient',['admin','receptionist']],
  ['/scan','Scan QR',['admin','doctor','receptionist','verifier']],
  ['/visits','Visits',['admin','doctor','receptionist','verifier']],
  ['/capture','Prescription Capture',['admin','doctor','receptionist','verifier']],
  ['/verification','Verification',['admin','doctor','verifier']],
  ['/analytics','Analytics',['admin','doctor','receptionist','verifier']],
  ['/reports','Reports',['admin','doctor','receptionist','verifier']],
  ['/daily-report','Daily OPD Report',['admin','doctor','verifier']],
  ['/settings','Settings',['admin']],
]

export default function Header() {
  const { user, logout } = useAuth(); const [open,setOpen]=useState(false)
  const links = ALL_LINKS.filter(([, , roles]) => !user || roles.includes(user.role))
  return <header className="no-print bg-white/90 backdrop-blur-md border-b border-slate-200/80 px-4 py-3 flex items-center justify-between sticky top-0 z-30">
    <div className="flex items-center gap-2.5">
      <button className="md:hidden p-2 -ml-2 rounded-xl hover:bg-slate-100 active:scale-95 transition" onClick={()=>setOpen(!open)} aria-label="Menu">
        {open ? <X size={22}/> : <Menu size={22}/>}
      </button>
      <div className="flex items-center gap-2 md:hidden">
        <Stethoscope size={20} className="text-clinical-600"/>
        <span className="font-bold tracking-tight text-slate-900">SMART OPD</span>
      </div>
      <span className="hidden md:inline text-slate-500 text-sm font-medium">Hospital OPD Management</span>
    </div>
    <div className="flex items-center gap-2 sm:gap-3">
      {user && <>
        <div className="flex items-center gap-2">
          <span className="hidden sm:inline text-sm font-medium text-slate-700">{user.full_name}</span>
          <span className="badge bg-blue-100 text-clinical-700 capitalize">{user.role}</span>
        </div>
        <button className="btn-secondary !min-h-[38px] !px-3 !py-1.5 text-sm" onClick={logout} aria-label="Logout">
          <LogOut size={16}/><span className="hidden sm:inline">Logout</span>
        </button>
      </>}
    </div>
    {open && <>
      <div className="fixed inset-0 top-[57px] bg-slate-900/30 backdrop-blur-xs z-20 md:hidden" onClick={()=>setOpen(false)}/>
      <nav className="fixed top-[57px] left-0 right-0 bg-white border-b border-slate-200 shadow-lg md:hidden p-3 space-y-1 z-30 max-h-[75vh] overflow-y-auto">
        {links.map(([to,l])=>(
          <NavLink key={to} to={to} onClick={()=>setOpen(false)} className={({isActive})=>`block px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${isActive?'bg-clinical-600 text-white':'text-slate-700 hover:bg-slate-100'}`}>
            {l}
          </NavLink>
        ))}
      </nav>
    </>}
  </header>
}
