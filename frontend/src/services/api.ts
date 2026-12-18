import axios from 'axios'
import { handleDemoFallback } from './demoMock'

export const api = axios.create({ baseURL: (import.meta as any).env?.VITE_API_URL || 'http://localhost:8000' })
api.interceptors.request.use(c => { const t = localStorage.getItem('token'); if (t) c.headers.Authorization = `Bearer ${t}`; return c })
api.interceptors.response.use(r => r, e => {
  if (!e.response) {
    const data = handleDemoFallback(e.config)
    if (data !== null) return Promise.resolve({ data, status: 200, statusText: 'OK', headers: {}, config: e.config })
  }
  if (e.response?.status === 401) { localStorage.removeItem('token'); if (location.pathname !== '/login') location.href = '/login' }
  return Promise.reject(e)
})
export const errMsg = (e:any) => e?.response?.data?.detail || e?.message || 'Request failed'
