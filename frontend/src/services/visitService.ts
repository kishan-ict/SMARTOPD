import { api } from './api'
export const listVisits = (patientId='') => api.get('/api/visits', { params: patientId ? { patient_id: patientId } : {} }).then(r=>r.data)
export const createVisit = (b:any) => api.post('/api/visits', b).then(r=>r.data)
export const uploadPrescription = (visitId:string, file:File) => { const f=new FormData(); f.append('file',file); return api.post(`/api/visits/${visitId}/prescription`, f, {headers:{'Content-Type':'multipart/form-data'}}).then(r=>r.data) }
export const runExtraction = (visitId:string, manualText='') => { const f=new FormData(); if(manualText) f.append('manual_text',manualText); return api.post(`/api/visits/${visitId}/extract`, f).then(r=>r.data) }
export const verifyExtraction = (id:string, b:any) => api.post(`/api/extractions/${id}/verify`, b).then(r=>r.data)
export const rejectExtraction = (id:string) => api.post(`/api/extractions/${id}/reject`).then(r=>r.data)
export const listExtractions = (status='') => api.get('/api/extractions', { params: status?{status}:{} }).then(r=>r.data)
export const latestPrescriptions = (visitId:string) => api.get(`/api/visits/${visitId}/prescription`).then(r=>r.data)
