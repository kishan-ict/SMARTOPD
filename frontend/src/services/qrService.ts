import { api } from './api'
export const issueQR = (patientId:string) => api.post(`/api/patients/${patientId}/qr`).then(r=>r.data)
export const revokeQR = (patientId:string) => api.post(`/api/patients/${patientId}/qr/revoke`).then(r=>r.data)
export const resolveQR = (token:string) => api.post('/api/qr/resolve', { token }).then(r=>r.data)
