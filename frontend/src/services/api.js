import axios from 'axios'

const api = axios.create({ baseURL: '/api', timeout: 15000 })

api.interceptors.request.use(cfg => {
  const t = localStorage.getItem('token')
  if (t) cfg.headers.Authorization = `Bearer ${t}`
  return cfg
})

api.interceptors.response.use(r => r, err => {
  if (err.response?.status === 401) {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    window.location.href = '/login'
  }
  return Promise.reject(err)
})

// ── Auth ──────────────────────────────────────────────────────
export const authAPI = {
  login:    d => api.post('/auth/login', d).then(r => r.data),
  registro: d => api.post('/auth/registro', d).then(r => r.data),
  me:       () => api.get('/auth/me').then(r => r.data),
  update:   d => api.patch('/auth/me', d).then(r => r.data),
}

// ── Trámites ──────────────────────────────────────────────────
export const tramitesAPI = {
  tipos:        ()  => api.get('/tramites/tipos').then(r => r.data),
  tipo:         id  => api.get(`/tramites/tipos/${id}`).then(r => r.data),
  listar:       p   => api.get('/tramites', { params: p }).then(r => r.data),
  crear:        d   => api.post('/tramites', d).then(r => r.data),
  detalle:      id  => api.get(`/tramites/${id}`).then(r => r.data),
  actualizar:   (id,d) => api.patch(`/tramites/${id}`, d).then(r => r.data),
  subirDoc:     (id,f) => {
    const fd = new FormData(); fd.append('archivo', f)
    return api.post(`/tramites/${id}/documentos`, fd, { headers: { 'Content-Type': 'multipart/form-data' } }).then(r => r.data)
  },
  estadisticas: () => api.get('/tramites/estadisticas').then(r => r.data),
  predecir:     d => api.post('/tramites/predecir', d).then(r => r.data),
}

// ── Convocatorias ───────────────────────────────────────────────
export const convAPI = {
  listar:   p => api.get('/convocatorias', { params: p }).then(r => r.data),
  detalle:  id => api.get(`/convocatorias/${id}`).then(r => r.data),
  crear:    d => api.post('/convocatorias', d).then(r => r.data),
  actualizar: (id,d) => api.patch(`/convocatorias/${id}`, d).then(r => r.data),
  eliminar: id => api.delete(`/convocatorias/${id}`).then(r => r.data),
  postular: (id, cv, extra) => {
    const fd = new FormData()
    fd.append('cv', cv)
    Object.entries(extra).forEach(([k,v]) => fd.append(k, v))
    return api.post(`/convocatorias/${id}/postular`, fd, { headers: { 'Content-Type': 'multipart/form-data' } }).then(r => r.data)
  },
  ranking:     id => api.get(`/convocatorias/${id}/ranking`).then(r => r.data),
  postulaciones: id => api.get(`/convocatorias/${id}/postulaciones`).then(r => r.data),
  // Admin: gestionar estado + observación de un postulante
  actualizarPostulacion: (convId, postId, data) =>
    api.patch(`/convocatorias/${convId}/postulaciones/${postId}`, data).then(r => r.data),
  // Admin: obtener URL directa del CV para abrir en nueva pestaña
  urlCV: (convId, postId) => `/api/convocatorias/${convId}/postulaciones/${postId}/cv`,
  // Cliente: mis postulaciones
  misPostulaciones: () => api.get('/cliente/postulaciones').then(r => r.data),
  // Cliente: cancelar postulación propia
  cancelarPostulacion: postId => api.delete(`/cliente/postulaciones/${postId}`).then(r => r.data),
}

// ── Admin ─────────────────────────────────────────────────────
export const adminAPI = {
  dashboard:    () => api.get('/admin/dashboard').then(r => r.data),
  usuarios:     () => api.get('/admin/usuarios').then(r => r.data),
  crearAdmin:   d => api.post('/admin/usuarios', d).then(r => r.data),
  toggleUser:   id => api.patch(`/admin/usuarios/${id}/toggle`).then(r => r.data),
  actualizarUsuario: (id, data) => api.patch(`/admin/usuarios/${id}`, data).then(r => r.data),
  reentrenarML: () => api.post('/admin/reentrenar-ml').then(r => r.data),
}

// ── Notificaciones ────────────────────────────────────────────
export const notifAPI = {
  listar:    () => api.get('/notificaciones').then(r => r.data),
  leer:      id => api.patch(`/notificaciones/${id}/leer`).then(r => r.data),
  leerTodas: () => api.patch('/notificaciones/leer-todas').then(r => r.data),
}

// ── Noticias / Público ────────────────────────────────────────
export const noticiaAPI = {
  listar: () => api.get('/noticias').then(r => r.data),
}
export const publicoAPI = {
  estadisticas: () => api.get('/publico/estadisticas').then(r => r.data),
}

// ── Reportes ──────────────────────────────────────────────────
export const reportesAPI = {
  tramitesPDF:   () => api.get('/reportes/tramites/pdf', { responseType: 'blob' }).then(r => r.data),
  tramitesExcel: () => api.get('/reportes/tramites/excel', { responseType: 'blob' }).then(r => r.data),
  postulantePDF: id => api.get(`/reportes/postulantes/${id}/pdf`, { responseType: 'blob' }).then(r => r.data),
}

export const downloadBlob = (blob, filename) => {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url; a.download = filename; a.click()
  URL.revokeObjectURL(url)
}

export default api
