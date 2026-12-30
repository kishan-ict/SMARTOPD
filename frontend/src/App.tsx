import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from './hooks/useAuth'
import Layout from './components/Layout/Layout'
import Login from './pages/Login'; import Dashboard from './pages/Dashboard'; import Patients from './pages/Patients'
import RegisterPatient from './pages/RegisterPatient'; import PatientDetails from './pages/PatientDetails'
import QRScannerPage from './pages/QRScanner'; import Visits from './pages/Visits'; import PrescriptionCapture from './pages/PrescriptionCapture'
import Verification from './pages/Verification'; import Analytics from './pages/Analytics'; import Reports from './pages/Reports'; import Settings from './pages/Settings'
import DailyOPDReport from './pages/DailyOPDReport'

function Protected({ children, roles }: { children: React.ReactNode; roles?: string[] }) {
  const { user, loading } = useAuth()
  if (loading) return <div className="p-8">Loading…</div>
  if (!user) return <Navigate to="/login" replace/>
  if (roles && !roles.includes(user.role)) return <Navigate to="/dashboard" replace/>
  return <Layout>{children}</Layout>
}
export default function App() {
  return <Routes>
    <Route path="/login" element={<Login/>}/>
    <Route path="/" element={<Navigate to="/dashboard" replace/>}/>
    <Route path="/dashboard" element={<Protected><Dashboard/></Protected>}/>
    <Route path="/patients" element={<Protected><Patients/></Protected>}/>
    <Route path="/register" element={<Protected roles={['admin','receptionist']}><RegisterPatient/></Protected>}/>
    <Route path="/patients/:id" element={<Protected><PatientDetails/></Protected>}/>
    <Route path="/scan" element={<Protected><QRScannerPage/></Protected>}/>
    <Route path="/visits" element={<Protected><Visits/></Protected>}/>
    <Route path="/capture" element={<Protected><PrescriptionCapture/></Protected>}/>
    <Route path="/verification" element={<Protected roles={['admin','doctor','verifier']}><Verification/></Protected>}/>
    <Route path="/analytics" element={<Protected><Analytics/></Protected>}/>
    <Route path="/reports" element={<Protected><Reports/></Protected>}/>
    <Route path="/daily-report" element={<Protected roles={['admin','doctor','verifier']}><DailyOPDReport/></Protected>}/>
    <Route path="/settings" element={<Protected roles={['admin']}><Settings/></Protected>}/>
    <Route path="*" element={<Navigate to="/dashboard" replace/>}/>
  </Routes>
}
