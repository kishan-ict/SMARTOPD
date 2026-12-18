import { api } from './api'
export const listPatients = (q='') => api.get('/api/patients', { params: q ? { q } : {} }).then(r=>r.data)
export const getPatient = (id:string) => api.get(`/api/patients/${id}`).then(r=>r.data)
export const createPatient = (b:any) => api.post('/api/patients', b).then(r=>r.data)
