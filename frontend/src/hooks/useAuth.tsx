import { createContext, useContext, useEffect, useState, ReactNode } from 'react'
import { api } from '../services/api'
import type { User } from '../types'
const Ctx = createContext<any>(null)
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User|null>(null); const [loading, setLoading] = useState(true)
  useEffect(() => { const t = localStorage.getItem('token'); if (!t) { setLoading(false); return }
    api.get('/api/auth/me').then(r=>setUser(r.data)).catch(()=>localStorage.removeItem('token')).finally(()=>setLoading(false)) }, [])
  const login = async (username:string, password:string) => { const r = await api.post('/api/auth/login', { username, password }); localStorage.setItem('token', r.data.access_token); const me = await api.get('/api/auth/me'); setUser(me.data); return me.data }
  const logout = async () => { try{ await api.post('/api/auth/logout') }catch{} localStorage.removeItem('token'); setUser(null) }
  return <Ctx.Provider value={{ user, loading, login, logout }}>{children}</Ctx.Provider>
}
export const useAuth = () => useContext(Ctx)
