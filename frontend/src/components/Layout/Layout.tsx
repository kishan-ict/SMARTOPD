import Sidebar from '../Sidebar/Sidebar'; import Header from '../Header/Header'
import { NavLink } from 'react-router-dom'
import { LayoutDashboard, Users, QrCode, ClipboardList, ShieldCheck, FileText } from 'lucide-react'
import { useAuth } from '../../hooks/useAuth'

const MOBILE_TABS: [string, string, any, string[]][] = [
  ['/dashboard','Home',LayoutDashboard,['admin','doctor','receptionist','verifier']],
  ['/patients','Patients',Users,['admin','doctor','receptionist','verifier']],
  ['/scan','Scan QR',QrCode,['admin','doctor','receptionist','verifier']],
  ['/visits','Visits',ClipboardList,['admin','doctor','receptionist','verifier']],
  ['/verification','Verify',ShieldCheck,['admin','doctor','verifier']],
  ['/daily-report','Daily Report',FileText,['admin','doctor','verifier']],
]

export default function Layout({ children }: { children: React.ReactNode }) {
  const { user } = useAuth()
  const tabs = MOBILE_TABS.filter(([, , , roles]) => !user || roles.includes(user.role))
  return <div className="flex min-h-screen bg-slate-100">
    <Sidebar/>
    <div className="flex-1 min-w-0 flex flex-col">
      <Header/>
      <main className="p-3 sm:p-4 md:p-6 pb-24 md:pb-6 max-w-7xl w-full mx-auto flex-1">{children}</main>
    </div>
    <nav className="no-print md:hidden fixed bottom-0 left-0 right-0 bg-white/95 backdrop-blur-md border-t border-slate-200 z-30 flex items-center justify-around px-1 py-1.5 shadow-[0_-2px_10px_rgba(0,0,0,0.04)]">
      {tabs.map(([to,label,Icon])=>(
        <NavLink key={to} to={to} className={({isActive})=>`flex flex-col items-center justify-center gap-0.5 px-2.5 py-1.5 rounded-xl text-[11px] font-medium transition min-w-[56px] ${isActive?'text-clinical-600 bg-clinical-50':'text-slate-500 hover:text-slate-800'}`}>
          <Icon size={20}/><span>{label}</span>
        </NavLink>
      ))}
    </nav>
  </div>
}
