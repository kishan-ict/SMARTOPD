import { NavLink } from 'react-router-dom'
import { LayoutDashboard, Users, UserPlus, QrCode, ClipboardList, Camera, ShieldCheck, BarChart3, FileText, Settings, Stethoscope } from 'lucide-react'
import { useAuth } from '../../hooks/useAuth'

const items: [string, string, any, string[]][] = [
  ['/dashboard','Dashboard',LayoutDashboard,['admin','doctor','receptionist','verifier']],
  ['/patients','Patients',Users,['admin','doctor','receptionist','verifier']],
  ['/register','Register Patient',UserPlus,['admin','receptionist']],
  ['/scan','QR Scanner',QrCode,['admin','doctor','receptionist','verifier']],
  ['/visits','Visits',ClipboardList,['admin','doctor','receptionist','verifier']],
  ['/capture','Prescription Capture',Camera,['admin','doctor','receptionist','verifier']],
  ['/verification','Verification',ShieldCheck,['admin','doctor','verifier']],
  ['/analytics','Analytics',BarChart3,['admin','doctor','receptionist','verifier']],
  ['/reports','Reports',FileText,['admin','doctor','receptionist','verifier']],
  ['/daily-report','Daily OPD Report',FileText,['admin','doctor','verifier']],
  ['/settings','Settings',Settings,['admin']],
]
export default function Sidebar() {
  const { user } = useAuth()
  const visible = items.filter(([, , , roles]) => !user || roles.includes(user.role))
  return <aside className="no-print w-60 shrink-0 bg-clinical-900 text-white min-h-screen hidden md:block">
    <div className="p-4 flex items-center gap-2 border-b border-white/10"><Stethoscope/><div><div className="font-bold">SMART OPD</div><div className="text-xs text-blue-200">Prescription Digitization</div></div></div>
    <nav className="p-2 space-y-1">{visible.map(([to,label,Icon])=>(
      <NavLink key={to} to={to} className={({isActive})=>`flex items-center gap-3 px-3 py-2.5 rounded-lg ${isActive?'bg-clinical-600':'hover:bg-white/10'}`}><Icon size={18}/><span className="text-sm">{label}</span></NavLink>))}
    </nav><div className="p-4 text-xs text-blue-200">Synthetic demo data only. AI output requires human verification.</div>
  </aside>
}
