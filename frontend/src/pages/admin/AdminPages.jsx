import { useEffect, useState } from 'react'
import { useNavigate, useParams } from "react-router-dom"
import { AdminLayout } from "../../components/layout/Layouts"
import { tramitesAPI, adminAPI, convAPI, reportesAPI, downloadBlob } from '../../services/api'
import { StatCard, Spinner, ErrorBox, PrioridadBadge, EstadoBadge, ScoreBar, Modal, Alert, Empty } from '../../components/ui'
import { RadarChart, Radar, PolarGrid, PolarAngleAxis, ResponsiveContainer, Tooltip } from 'recharts'
// ══════════════════════════════════════════════════
// TRAMITES ADMIN
// ══════════════════════════════════════════════════
export function AdminTramites() {
  const [tramites, setTramites] = useState([])
  const [loading, setLoading]  = useState(true)
  const [filtro, setFiltro]    = useState({ estado:'', prioridad:'' })
  const [sel, setSel]          = useState(null)
  const [form, setForm]        = useState({ estado:'', observacion:'' })
  const [saving, setSaving]    = useState(false)
  const [msg, setMsg]          = useState(null)

  const cargar = () => {
    setLoading(true)
    const p = {}
    if (filtro.estado)    p.estado    = filtro.estado
    if (filtro.prioridad) p.prioridad = filtro.prioridad
    tramitesAPI.listar(p).then(setTramites).catch(() => {}).finally(() => setLoading(false))
  }
  useEffect(() => { cargar() }, [filtro])

  const abrirModal = t => {
    setSel(t)
    setForm({ estado: t.estado, observacion: t.observacion || '' })
    setMsg(null)
  }

  const guardar = async () => {
    setSaving(true)
    try {
      await tramitesAPI.actualizar(sel.id, form)
      setMsg({ tipo:'success', texto:'Trámite actualizado correctamente.' })
      cargar()
    } catch {
      setMsg({ tipo:'error', texto:'Error al actualizar.' })
    } finally { setSaving(false) }
  }

  const ESTADOS = ['','registrado','evaluacion','observado','aprobado','rechazado','finalizado']
  const PRIORIDADES = ['','alta','media','baja']

  return (
    <AdminLayout>
      <div className="space-y-4 fade-in">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h1 className="text-xl font-bold text-gray-800 dark:text-white">Gestión de Trámites</h1>
          <button onClick={cargar} className="btn-secondary self-start">
            <i className="ti ti-refresh" /> Actualizar
          </button>
        </div>

        <div className="card p-4 flex flex-wrap items-center gap-3">
          <i className="ti ti-filter text-gray-400" />
          <select className="input w-44" value={filtro.estado} onChange={e => setFiltro(p => ({...p,estado:e.target.value}))}>
            {ESTADOS.map(e => <option key={e} value={e}>{e || 'Todos los estados'}</option>)}
          </select>
          <select className="input w-40" value={filtro.prioridad} onChange={e => setFiltro(p => ({...p,prioridad:e.target.value}))}>
            {PRIORIDADES.map(p => <option key={p} value={p}>{p || 'Toda prioridad'}</option>)}
          </select>
          <span className="text-xs text-gray-400 dark:text-gray-500 ml-auto">{tramites.length} trámites</span>
        </div>

        <div className="card p-0 overflow-hidden">
          {loading ? (
            <Spinner text="Cargando trámites..." />
          ) : tramites.length === 0 ? (
            <Empty icon="ti-files" title="No hay trámites" />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 dark:bg-gray-700/50">
                  <tr>
                    {['Código','Tipo / Área','Asunto','Prioridad','Scores ML','Estado','Errores','Acciones'].map(h => (
                      <th key={h} className="table-header">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {tramites.map(t => (
                    <tr key={t.id} className="hover:bg-blue-50/20 dark:hover:bg-blue-900/10 transition-colors">
                      <td className="table-cell font-mono text-xs text-primary-light font-semibold">{t.codigo}</td>
                      <td className="table-cell">
                        <div className="text-xs font-medium">{t.tipo?.nombre}</div>
                        <div className="text-[11px] text-gray-400">{t.tipo?.area}</div>
                      </td>
                      <td className="table-cell">
                        <div className="text-xs max-w-[130px] truncate">{t.asunto}</div>
                      </td>
                      <td className="table-cell"><PrioridadBadge prioridad={t.prioridad_ml} /></td>
                      <td className="table-cell w-40">
                        <div className="space-y-1">
                          <div className="flex items-center gap-1"><span className="text-[10px] text-gray-400 w-5">RF</span><ScoreBar score={t.score_rf} /></div>
                          <div className="flex items-center gap-1"><span className="text-[10px] text-gray-400 w-5">DT</span><ScoreBar score={t.score_dt} /></div>
                          <div className="flex items-center gap-1"><span className="text-[10px] text-gray-400 w-5">LR</span><ScoreBar score={t.score_lr} /></div>
                        </div>
                      </td>
                      <td className="table-cell"><EstadoBadge estado={t.estado} /></td>
                      <td className="table-cell">
                        {t.tiene_errores ? (
                          <span className="text-[10px] bg-red-100 dark:bg-red-900/40 text-red-700 dark:text-red-400 px-1.5 py-0.5 rounded">
                            <i className="ti ti-alert-circle mr-0.5" />Errores
                          </span>
                        ) : (
                          <span className="text-[10px] text-green-600 dark:text-green-400">
                            <i className="ti ti-check mr-0.5" />OK
                          </span>
                        )}
                      </td>
                      <td className="table-cell">
                        <button onClick={() => abrirModal(t)} className="btn-secondary text-xs py-1 px-2.5">
                          <i className="ti ti-edit text-xs" /> Gestionar
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <Modal open={!!sel} onClose={() => setSel(null)} title={sel ? ("Gestionar: " + sel.codigo) : ""} size="md">
          {sel && (
            <div className="space-y-4">
              {msg && <Alert tipo={msg.tipo}>{msg.texto}</Alert>}
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <span className="text-gray-500 dark:text-gray-400">Tipo:</span>
                  <span className="font-medium ml-1">{sel.tipo?.nombre}</span>
                </div>
                <div>
                  <span className="text-gray-500 dark:text-gray-400">Prioridad ML:</span>
                  <span className="ml-1"><PrioridadBadge prioridad={sel.prioridad_ml} /></span>
                </div>
                <div>
                  <span className="text-gray-500 dark:text-gray-400">Score RF:</span>
                  <span className="font-mono font-semibold text-blue-600 ml-1">{(sel.score_rf*100).toFixed(1)}%</span>
                </div>
                <div>
                  <span className="text-gray-500 dark:text-gray-400">Score DT:</span>
                  <span className="font-mono font-semibold text-green-600 ml-1">{(sel.score_dt*100).toFixed(1)}%</span>
                </div>
              </div>
              {sel.tiene_errores && sel.errores_ml && (
                <Alert tipo="warning">
                  <div className="font-semibold mb-1">Errores ML:</div>
                  <div className="text-xs">{sel.errores_ml}</div>
                </Alert>
              )}
              <div>
                <label className="label">Cambiar Estado</label>
                <select className="input" value={form.estado} onChange={e => setForm(p => ({...p,estado:e.target.value}))}>
                  {['registrado','evaluacion','observado','aprobado','rechazado','finalizado'].map(e => (
                    <option key={e}>{e}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label">Observación</label>
                <textarea className="input resize-none" rows={3}
                  placeholder="Ingresa una observación o motivo..."
                  value={form.observacion}
                  onChange={e => setForm(p => ({...p,observacion:e.target.value}))} />
              </div>
              <div className="flex gap-2 justify-end">
                <button onClick={() => setSel(null)} className="btn-secondary">Cancelar</button>
                <button onClick={guardar} disabled={saving} className="btn-primary">
                  <i className={saving ? "ti ti-loader animate-spin" : "ti ti-device-floppy"} />
                  {saving ? 'Guardando...' : 'Guardar Cambios'}
                </button>
              </div>
            </div>
          )}
        </Modal>
      </div>
    </AdminLayout>
  )
}


// ══════════════════════════════════════════════════
// USUARIOS ADMIN
// ══════════════════════════════════════════════════
export function AdminUsuarios() {
  const [usuarios, setUsuarios] = useState([])
  const [loading, setLoading]   = useState(true)
  const [modal, setModal]       = useState(false)
  const [form, setForm]         = useState({ nombres:'', apellidos:'', dni:'', correo:'', telefono:'', password:'' })
  const [saving, setSaving]     = useState(false)
  const [msg, setMsg]           = useState(null)
  const [editUser, setEditUser] = useState(null)
  const [editForm, setEditForm] = useState({ nombres:'', apellidos:'', dni:'', correo:'', telefono:'', direccion:'', rol:'', activo:true, password:'' })
  const [editSaving, setEditSaving] = useState(false)
  const [editMsg, setEditMsg]       = useState(null)

  useEffect(() => {
    adminAPI.usuarios().then(setUsuarios).catch(() => {}).finally(() => setLoading(false))
  }, [])

  const toggleUser = async (id) => {
    const r = await adminAPI.toggleUser(id)
    setUsuarios(prev => prev.map(u => u.id === id ? { ...u, activo: r.activo } : u))
  }

  const crearAdmin = async () => {
    setSaving(true); setMsg(null)
    try {
      const u = await adminAPI.crearAdmin(form)
      setUsuarios(prev => [u, ...prev])
      setModal(false)
      setForm({ nombres:'', apellidos:'', dni:'', correo:'', telefono:'', password:'' })
    } catch (e) {
      setMsg(e.response?.data?.detail || 'Error al crear administrador.')
    } finally { setSaving(false) }
  }

  const abrirEditar = (u) => {
    setEditUser(u)
    setEditForm({
      nombres: u.nombres, apellidos: u.apellidos, dni: u.dni,
      correo: u.correo, telefono: u.telefono || '',
      direccion: u.direccion || '', rol: u.rol, activo: u.activo, password: ''
    })
    setEditMsg(null)
  }

  const guardarEditar = async () => {
    setEditSaving(true); setEditMsg(null)
    try {
      const payload = {}
      for (const k of ['nombres','apellidos','dni','correo','telefono','direccion','rol','activo']) {
        if (editForm[k] !== editUser[k]) payload[k] = editForm[k]
      }
      if (editForm.password) payload.password = editForm.password
      if (Object.keys(payload).length === 0) { setEditUser(null); return }
      const u = await adminAPI.actualizarUsuario(editUser.id, payload)
      setUsuarios(prev => prev.map(x => x.id === u.id ? u : x))
      setEditUser(null)
    } catch (e) {
      setEditMsg(e.response?.data?.detail || 'Error al actualizar usuario.')
    } finally { setEditSaving(false) }
  }

  return (
    <AdminLayout>
      <div className="space-y-4 fade-in">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h1 className="text-xl font-bold text-gray-800 dark:text-white">Gestión de Usuarios</h1>
          <button onClick={() => setModal(true)} className="btn-primary self-start">
            <i className="ti ti-user-plus" /> Nuevo Administrador
          </button>
        </div>

        <div className="card p-0 overflow-hidden">
          {loading ? <Spinner /> : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 dark:bg-gray-700/50">
                  <tr>
                    {['Nombre','DNI','Correo','Teléfono','Rol','Estado','Acciones'].map(h => (
                      <th key={h} className="table-header">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {usuarios.map(u => (
                    <tr key={u.id} className="hover:bg-gray-50/50 dark:hover:bg-gray-700/30">
                      <td className="table-cell">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 bg-primary/10 rounded-full flex items-center justify-center text-primary font-semibold text-xs">
                            {u.nombres[0]}
                          </div>
                          <div>
                            <div className="text-xs font-medium">{u.nombres} {u.apellidos}</div>
                            <div className="text-[10px] text-gray-400">{new Date(u.creado_en).toLocaleDateString('es-PE')}</div>
                          </div>
                        </div>
                      </td>
                      <td className="table-cell text-xs font-mono">{u.dni}</td>
                      <td className="table-cell text-xs">{u.correo}</td>
                      <td className="table-cell text-xs">{u.telefono}</td>
                      <td className="table-cell">
                        <span className={u.rol === 'admin' ? "text-[11px] font-bold px-2 py-0.5 rounded-full bg-purple-100 dark:bg-purple-900/40 text-purple-700 dark:text-purple-400" : "text-[11px] font-bold px-2 py-0.5 rounded-full bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-400"}>
                          {u.rol.toUpperCase()}
                        </span>
                      </td>
                      <td className="table-cell">
                        <span className={u.activo ? "text-[11px] font-semibold text-green-600 dark:text-green-400" : "text-[11px] font-semibold text-red-500 dark:text-red-400"}>
                          {u.activo ? '● Activo' : '● Inactivo'}
                        </span>
                      </td>
                      <td className="table-cell">
                        <div className="flex items-center gap-1.5">
                          <button onClick={() => abrirEditar(u)}
                            className="text-xs px-2.5 py-1 rounded-lg border border-blue-200 text-blue-600 hover:bg-blue-50 dark:border-blue-800 dark:text-blue-400 dark:hover:bg-blue-900/20">
                            <i className="ti ti-edit text-xs" /> Editar
                          </button>
                          <button onClick={() => toggleUser(u.id)}
                            className={u.activo ? "text-xs px-2.5 py-1 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20" : "text-xs px-2.5 py-1 rounded-lg border border-green-200 text-green-600 hover:bg-green-50 dark:hover:bg-green-900/20"}>
                            {u.activo ? 'Desactivar' : 'Activar'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <Modal open={modal} onClose={() => setModal(false)} title="Crear Nuevo Administrador">
          <div className="space-y-3">
            {msg && <Alert tipo="error">{msg}</Alert>}
            <div className="grid grid-cols-2 gap-3">
              {[['nombres','Nombres'],['apellidos','Apellidos'],['dni','DNI'],['correo','Correo'],['telefono','Teléfono'],['password','Contraseña']].map(([k, l]) => (
                <div key={k} className={k === 'correo' ? 'col-span-2' : ''}>
                  <label className="label">{l}</label>
                  <input
                    type={k === 'password' ? 'password' : k === 'correo' ? 'email' : 'text'}
                    className="input"
                    value={form[k]}
                    onChange={e => setForm(p => ({ ...p, [k]: e.target.value }))}
                  />
                </div>
              ))}
            </div>
            <div className="flex gap-2 justify-end pt-2">
              <button onClick={() => setModal(false)} className="btn-secondary">Cancelar</button>
              <button onClick={crearAdmin} disabled={saving} className="btn-primary">
                <i className={saving ? "ti ti-loader animate-spin" : "ti ti-user-plus"} />
                {saving ? 'Creando...' : 'Crear Admin'}
              </button>
            </div>
          </div>
        </Modal>

        <Modal open={!!editUser} onClose={() => setEditUser(null)} title={editUser ? `Editar: ${editUser.nombres} ${editUser.apellidos}` : ''} size="md">
          <div className="space-y-3">
            {editMsg && <Alert tipo="error">{editMsg}</Alert>}
            <div className="grid grid-cols-2 gap-3">
              {[
                ['nombres','Nombres','text'],
                ['apellidos','Apellidos','text'],
                ['dni','DNI','text'],
                ['correo','Correo','email'],
                ['telefono','Teléfono','text'],
                ['direccion','Dirección','text'],
              ].map(([k, l, t]) => (
                <div key={k} className={k === 'correo' || k === 'direccion' ? 'col-span-2' : ''}>
                  <label className="label">{l}</label>
                  <input type={t} className="input" value={editForm[k]}
                    onChange={e => setEditForm(p => ({...p, [k]: e.target.value}))} />
                </div>
              ))}
              <div>
                <label className="label">Rol</label>
                <select className="input" value={editForm.rol}
                  onChange={e => setEditForm(p => ({...p, rol: e.target.value}))}>
                  <option value="cliente">cliente</option>
                  <option value="admin">admin</option>
                </select>
              </div>
              <div>
                <label className="label">Estado</label>
                <select className="input" value={editForm.activo ? 'true' : 'false'}
                  onChange={e => setEditForm(p => ({...p, activo: e.target.value === 'true'}))}>
                  <option value="true">Activo</option>
                  <option value="false">Inactivo</option>
                </select>
              </div>
              <div className="col-span-2">
                <label className="label">Nueva Contraseña <span className="text-gray-400 font-normal">(dejar vacío para no cambiar)</span></label>
                <input type="password" className="input" value={editForm.password} placeholder="••••••••"
                  onChange={e => setEditForm(p => ({...p, password: e.target.value}))} />
              </div>
            </div>
            <div className="flex gap-2 justify-end pt-2">
              <button onClick={() => setEditUser(null)} className="btn-secondary">Cancelar</button>
              <button onClick={guardarEditar} disabled={editSaving} className="btn-primary">
                <i className={editSaving ? "ti ti-loader animate-spin" : "ti ti-device-floppy"} />
                {editSaving ? 'Guardando...' : 'Guardar Cambios'}
              </button>
            </div>
          </div>
        </Modal>
      </div>
    </AdminLayout>
  )
}


// ══════════════════════════════════════════════════
// CONVOCATORIAS ADMIN
// ══════════════════════════════════════════════════
export function AdminConvocatorias() {
  const [convs, setConvs]   = useState([])
  const [loading, setLoad]  = useState(true)
  const [modal, setModal]   = useState(false)
  const [saving, setSaving] = useState(false)
  const [msg, setMsg]       = useState(null)
  const navigate            = useNavigate()

  const initForm = {
    titulo:'', tipo:'CAS', cargo:'', area:'', descripcion:'',
    requisitos:'', palabras_clave:'', remuneracion:0, vacantes:1,
    fecha_inicio: new Date().toISOString().slice(0,16),
    fecha_cierre: new Date(Date.now()+30*86400000).toISOString().slice(0,16)
  }
  const [form, setForm] = useState(initForm)
  const setF = (k,v) => setForm(p => ({...p,[k]:v}))

  useEffect(() => {
    convAPI.listar({estado:''}).then(setConvs).catch(()=>{}).finally(()=>setLoad(false))
  }, [])

  const guardar = async () => {
    setSaving(true); setMsg(null)
    try {
      const payload = {
        ...form,
        fecha_inicio: new Date(form.fecha_inicio).toISOString(),
        fecha_cierre: new Date(form.fecha_cierre).toISOString()
      }
      const c = await convAPI.crear(payload)
      setConvs(p => [c, ...p])
      setModal(false)
      setForm(initForm)
    } catch (e) {
      setMsg(e.response?.data?.detail || 'Error al guardar.')
    } finally { setSaving(false) }
  }

  const cerrar = async (id) => {
    await convAPI.actualizar(id, { estado:'cerrada' })
    setConvs(p => p.map(c => c.id === id ? {...c, estado:'cerrada'} : c))
  }

  const tipoColors = {
    CAS: 'bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-400',
    administrativo: 'bg-green-100 dark:bg-green-900/40 text-green-700 dark:text-green-400',
    temporal: 'bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-400'
  }

  return (
    <AdminLayout>
      <div className="space-y-4 fade-in">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h1 className="text-xl font-bold text-gray-800 dark:text-white">Convocatorias Laborales</h1>
          <button onClick={() => setModal(true)} className="btn-primary self-start">
            <i className="ti ti-plus" /> Nueva Convocatoria
          </button>
        </div>

        {loading ? (
          <Spinner />
        ) : convs.length === 0 ? (
          <Empty icon="ti-briefcase" title="No hay convocatorias" />
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
            {convs.map(c => (
              <div key={c.id} className="card p-5">
                <div className="flex justify-between mb-2">
                  <span className={"text-[11px] font-bold px-2.5 py-1 rounded-full " + (tipoColors[c.tipo] || '')}>
                    {c.tipo?.toUpperCase()}
                  </span>
                  <span className={c.estado === 'activa' ? "text-xs font-medium text-green-600 dark:text-green-400" : "text-xs font-medium text-gray-400"}>
                    {c.estado.toUpperCase()}
                  </span>
                </div>
                <h3 className="font-semibold text-gray-800 dark:text-white mb-1 text-sm">{c.titulo}</h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 mb-3 line-clamp-2">{c.descripcion}</p>
                <div className="flex flex-wrap items-center gap-3 text-xs text-gray-400 mb-3">
                  <span><i className="ti ti-building mr-1" />{c.area}</span>
                  <span><i className="ti ti-currency-dollar mr-1" />S/ {c.remuneracion?.toLocaleString()}</span>
                  <span><i className="ti ti-calendar mr-1" />{new Date(c.fecha_cierre).toLocaleDateString('es-PE')}</span>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => navigate("/admin/convocatorias/" + c.id + "/ranking")}
                    className="btn-secondary text-xs py-1.5 flex-1 justify-center">
                    <i className="ti ti-trophy" /> Ranking ML
                  </button>
                  {c.estado === 'activa' && (
                    <button onClick={() => cerrar(c.id)}
                      className="btn-secondary text-xs py-1.5 text-red-600 border-red-200 hover:bg-red-50 dark:hover:bg-red-900/20">
                      Cerrar
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        <Modal open={modal} onClose={() => setModal(false)} title="Nueva Convocatoria" size="lg">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {msg && <div className="col-span-2"><Alert tipo="error">{msg}</Alert></div>}
            <div className="col-span-2">
              <label className="label">Título</label>
              <input className="input" value={form.titulo} onChange={e => setF('titulo',e.target.value)} />
            </div>
            <div>
              <label className="label">Tipo</label>
              <select className="input" value={form.tipo} onChange={e => setF('tipo',e.target.value)}>
                {['CAS','administrativo','temporal'].map(o => <option key={o}>{o}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Cargo</label>
              <input className="input" value={form.cargo} onChange={e => setF('cargo',e.target.value)} />
            </div>
            <div>
              <label className="label">Área</label>
              <input className="input" value={form.area} onChange={e => setF('area',e.target.value)} />
            </div>
            <div>
              <label className="label">Vacantes</label>
              <input type="number" className="input" value={form.vacantes} onChange={e => setF('vacantes',+e.target.value)} />
            </div>
            <div>
              <label className="label">Remuneración (S/)</label>
              <input type="number" className="input" value={form.remuneracion} onChange={e => setF('remuneracion',+e.target.value)} />
            </div>
            <div>
              <label className="label">Fecha Inicio</label>
              <input type="datetime-local" className="input" value={form.fecha_inicio} onChange={e => setF('fecha_inicio',e.target.value)} />
            </div>
            <div className="col-span-2">
              <label className="label">Fecha Cierre</label>
              <input type="datetime-local" className="input" value={form.fecha_cierre} onChange={e => setF('fecha_cierre',e.target.value)} />
            </div>
            <div className="col-span-2">
              <label className="label">Descripción</label>
              <textarea className="input resize-none" rows={2} value={form.descripcion} onChange={e => setF('descripcion',e.target.value)} />
            </div>
            <div className="col-span-2">
              <label className="label">Requisitos</label>
              <textarea className="input resize-none" rows={2} value={form.requisitos} onChange={e => setF('requisitos',e.target.value)} />
            </div>
            <div className="col-span-2">
              <label className="label">Palabras clave para ML</label>
              <input className="input font-mono text-sm" placeholder="ingeniería civil obras autocad"
                value={form.palabras_clave} onChange={e => setF('palabras_clave',e.target.value)} />
              <p className="text-xs text-gray-400 mt-1">El modelo TF-IDF usará estas palabras para puntuar CVs.</p>
            </div>
          </div>
          <div className="flex gap-2 justify-end mt-4">
            <button onClick={() => setModal(false)} className="btn-secondary">Cancelar</button>
            <button onClick={guardar} disabled={saving} className="btn-primary">
              <i className={saving ? "ti ti-loader animate-spin" : "ti ti-device-floppy"} />
              {saving ? 'Guardando...' : 'Crear Convocatoria'}
            </button>
          </div>
        </Modal>
      </div>
    </AdminLayout>
  )
}

// ══════════════════════════════════════════════════
// RANKING DE POSTULANTES
// ══════════════════════════════════════════════════
export function AdminRanking() {
  const { id }        = useParams()
  const navigate      = useNavigate()
  const [ranking, setRanking] = useState([])
  const [conv, setConv]       = useState(null)
  const [loading, setLoad]    = useState(true)
  // Modal gestión postulante
  const [selPost, setSelPost]   = useState(null)  // postulante seleccionado
  const [formPost, setFormPost] = useState({ estado: '', observacion: '' })
  const [saving, setSaving]     = useState(false)
  const [msgPost, setMsgPost]   = useState(null)

  const cargarDatos = () => {
    setLoad(true)
    Promise.all([convAPI.detalle(id), convAPI.ranking(id)])
      .then(([c,r]) => { setConv(c); setRanking(r) })
      .catch(() => {})
      .finally(() => setLoad(false))
  }

  useEffect(() => { cargarDatos() }, [id])

  const descargarPDF = async () => {
    try {
      const blob = await reportesAPI.postulantePDF(id)
      downloadBlob(blob, "ranking_" + id + ".pdf")
    } catch { alert('Error al generar PDF') }
  }

  const abrirModalPost = (p) => {
    setSelPost(p)
    setFormPost({ estado: p.estado || 'postulado', observacion: '' })
    setMsgPost(null)
  }

  const guardarPost = async () => {
    setSaving(true); setMsgPost(null)
    try {
      await convAPI.actualizarPostulacion(id, selPost.postulacion_id, formPost)
      setMsgPost({ tipo: 'success', texto: 'Estado actualizado correctamente.' })
      // Actualizar ranking local
      setRanking(prev => prev.map(p =>
        p.postulacion_id === selPost.postulacion_id
          ? { ...p, estado: formPost.estado }
          : p
      ))
    } catch (e) {
      setMsgPost({ tipo: 'error', texto: e.response?.data?.detail || 'Error al actualizar.' })
    } finally { setSaving(false) }
  }

  const abrirCV = (p) => {
    const token = localStorage.getItem('token')
    const url = convAPI.urlCV(id, p.postulacion_id)
    // Abrir con token en nueva pestaña vía fetch blob
    fetch(url, { headers: { Authorization: `Bearer ${token}` } })
      .then(r => {
        if (!r.ok) throw new Error('No se pudo cargar el CV')
        return r.blob()
      })
      .then(blob => {
        const blobUrl = URL.createObjectURL(blob)
        window.open(blobUrl, '_blank')
      })
      .catch(() => alert('No se pudo abrir el CV. Verifique que el archivo exista en el servidor.'))
  }

  const ESTADOS_POST = ['postulado', 'en_revision', 'aprobado', 'rechazado']
  const medalColors = ['#f59e0b','#94a3b8','#cd7f32']

  const estadoPostColors = {
    postulado:   'bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-400',
    en_revision: 'bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-400',
    aprobado:    'bg-green-100 dark:bg-green-900/40 text-green-700 dark:text-green-400',
    rechazado:   'bg-red-100 dark:bg-red-900/40 text-red-700 dark:text-red-400',
  }

  return (
    <AdminLayout>
      <div className="space-y-4 fade-in">
        <div className="flex flex-wrap items-center gap-3">
          <button onClick={() => navigate('/admin/convocatorias')} className="btn-secondary text-xs py-1.5">
            <i className="ti ti-arrow-left" /> Volver
          </button>
          <h1 className="text-xl font-bold text-gray-800 dark:text-white flex-1">{conv?.titulo || 'Ranking ML'}</h1>
          <button onClick={descargarPDF} className="btn-secondary text-xs">
            <i className="ti ti-file-type-pdf" /> PDF
          </button>
        </div>

        {loading ? (
          <Spinner text="Cargando ranking..." />
        ) : ranking.length === 0 ? (
          <Empty icon="ti-users" title="Sin postulantes aún" subtitle="Cuando alguien postule, aparecerá aquí con su puntaje ML." />
        ) : (
          <div className="card p-0 overflow-hidden">
            <div className="px-5 py-3 border-b border-gray-100 dark:border-gray-700 flex items-center gap-2">
              <i className="ti ti-trophy text-amber-500" />
              <span className="font-semibold text-gray-700 dark:text-gray-200 text-sm">Ranking — TF-IDF + Cosine Similarity</span>
              <span className="ml-auto text-xs text-gray-400">{ranking.length} postulante(s)</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 dark:bg-gray-700/50">
                  <tr>
                    {['Pos.','Postulante / CV','Puntaje ML','Experiencia','Estudios','Estado','Acciones'].map(h => (
                      <th key={h} className="table-header">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {ranking.map((p, i) => (
                    <tr key={i} className="hover:bg-amber-50/20 dark:hover:bg-amber-900/10 transition-colors">
                      <td className="table-cell">
                        <div className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold"
                          style={{
                            background: i < 3 ? medalColors[i] + '20' : '#f1f5f9',
                            color: i < 3 ? medalColors[i] : '#94a3b8'
                          }}>
                          {i < 3 ? (
                            <i className={i === 0 ? "ti ti-crown text-xs" : i === 1 ? "ti ti-medal text-xs" : "ti ti-rosette text-xs"} />
                          ) : i + 1}
                        </div>
                      </td>
                      <td className="table-cell">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 bg-primary/10 rounded-full flex items-center justify-center text-primary font-bold text-xs flex-shrink-0">
                            {p.nombre?.[0]}
                          </div>
                            <div>
                              <a
                                href={`http://localhost:8000/api/convocatorias/cv/${p.cv_filename}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-sm font-medium text-gray-800 dark:text-white hover:text-primary-light hover:underline"
                              >
                                {p.nombre}
                              </a>
                              <button
                                onClick={() => abrirCV(p)}
                                className="text-[11px] text-primary-light hover:underline flex items-center gap-0.5 mt-0.5"
                                title="Ver CV del postulante"
                              >
                                <i className="ti ti-file-type-pdf text-red-500" /> Ver CV
                              </button>
                            </div>
                        </div>
                      </td>
                      <td className="table-cell">
                        <div className="flex items-center gap-2">
                          <div className="w-20 h-2 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden">
                            <div className="h-full rounded-full bg-gradient-to-r from-primary to-primary-light"
                              style={{width: p.puntaje + "%"}} />
                          </div>
                          <span className="font-mono font-bold text-primary dark:text-blue-400 text-sm">{p.puntaje}</span>
                          <span className="text-xs text-gray-400">/100</span>
                        </div>
                      </td>
                      <td className="table-cell text-xs">{p.experiencia} años</td>
                      <td className="table-cell text-xs">{p.estudios || '—'}</td>
                      <td className="table-cell">
                        <button
                          onClick={() => abrirModalPost(p)}
                          className={`text-[11px] px-2 py-0.5 rounded-full font-semibold border-0 cursor-pointer transition-colors hover:opacity-80 ${estadoPostColors[p.estado] || 'bg-gray-100 text-gray-600'}`}
                          title="Gestionar estado del postulante"
                        >
                          {p.estado?.replace('_',' ').toUpperCase()}
                        </button>
                      </td>
                      <td className="table-cell">
                        <button
                          onClick={() => abrirModalPost(p)}
                          className="btn-secondary text-xs py-1 px-2.5"
                        >
                          <i className="ti ti-edit text-xs" /> Gestionar
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Modal gestión postulante — idéntico al de Trámites */}
      <Modal
        open={!!selPost}
        onClose={() => setSelPost(null)}
        title={selPost ? `Gestionar postulante: ${selPost.nombre}` : ''}
        size="md"
      >
        {selPost && (
          <div className="space-y-4">
            {msgPost && <Alert tipo={msgPost.tipo}>{msgPost.texto}</Alert>}

            {/* Info del postulante */}
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <span className="text-gray-500 dark:text-gray-400">Puntaje ML:</span>
                <span className="font-mono font-bold text-primary ml-2">{selPost.puntaje}/100</span>
              </div>
              <div>
                <span className="text-gray-500 dark:text-gray-400">Posición:</span>
                <span className="font-bold ml-2">#{ranking.findIndex(r => r.postulacion_id === selPost.postulacion_id) + 1}</span>
              </div>
              <div>
                <span className="text-gray-500 dark:text-gray-400">Estudios:</span>
                <span className="ml-1">{selPost.estudios || '—'}</span>
              </div>
              <div>
                <span className="text-gray-500 dark:text-gray-400">Experiencia:</span>
                <span className="ml-1">{selPost.experiencia} años</span>
              </div>
            </div>

            {/* Enlace CV */}
            <button
              onClick={() => abrirCV(selPost)}
              className="flex items-center gap-2 text-sm text-primary-light hover:underline"
            >
              <i className="ti ti-file-type-pdf text-red-500 text-base" />
              Ver/Descargar CV del postulante
            </button>

            {/* Cambiar estado */}
            <div>
              <label className="label">Cambiar Estado</label>
              <select
                className="input"
                value={formPost.estado}
                onChange={e => setFormPost(p => ({...p, estado: e.target.value}))}
              >
                {ESTADOS_POST.map(e => (
                  <option key={e} value={e}>{e.replace('_',' ').charAt(0).toUpperCase() + e.replace('_',' ').slice(1)}</option>
                ))}
              </select>
            </div>

            {/* Observación */}
            <div>
              <label className="label">Observación / Motivo</label>
              <textarea
                className="input resize-none"
                rows={3}
                placeholder="Ingresa una observación o motivo (especialmente si rechazas)..."
                value={formPost.observacion}
                onChange={e => setFormPost(p => ({...p, observacion: e.target.value}))}
              />
            </div>

            <div className="flex gap-2 justify-end">
              <button onClick={() => setSelPost(null)} className="btn-secondary">Cancelar</button>
              <button onClick={guardarPost} disabled={saving} className="btn-primary">
                <i className={saving ? "ti ti-loader animate-spin" : "ti ti-device-floppy"} />
                {saving ? 'Guardando...' : 'Guardar Cambios'}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </AdminLayout>
  )
}

// ══════════════════════════════════════════════════
// MODELO ML
// ══════════════════════════════════════════════════
export function AdminModelo() {
  const [data, setData]     = useState(null)
  const [loading, setLoad]  = useState(true)
  const [reentrenando, setR]= useState(false)

  const cargar = () => {
    tramitesAPI.estadisticas().then(setData).catch(()=>{}).finally(()=>setLoad(false))
  }
  useEffect(cargar, [])

  const reentrenar = async () => {
    if (!window.confirm('¿Reentrenar todos los modelos?')) return
    setR(true)
    try { await adminAPI.reentrenarML(); cargar() }
    catch { alert('Error al reentrenar.') }
    finally { setR(false) }
  }

  const radarData = data ? [
    { subject:'RF Acc', A: Math.round((data.modelos?.rf?.accuracy||0)*100) },
    { subject:'DT Acc', A: Math.round((data.modelos?.dt?.accuracy||0)*100) },
    { subject:'LR Acc', A: Math.round((data.modelos?.lr?.accuracy||0)*100) },
    { subject:'RF F1',  A: Math.round((data.modelos?.rf?.f1||0)*100) },
    { subject:'DT F1',  A: Math.round((data.modelos?.dt?.f1||0)*100) },
  ] : []

  return (
    <AdminLayout>
      <div className="space-y-5 fade-in">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h1 className="text-xl font-bold text-gray-800 dark:text-white">Modelo Predictivo ML</h1>
          <button onClick={reentrenar} disabled={reentrenando} className="btn-primary self-start">
            <i className={reentrenando ? "ti ti-loader animate-spin" : "ti ti-refresh"} />
            {reentrenando ? 'Reentrenando...' : 'Reentrenar'}
          </button>
        </div>

        {loading ? (
          <Spinner />
        ) : data && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {[
                { label:'Random Forest', key:'rf', color:'#2563a8', desc:'200 estimadores' },
                { label:'Decision Tree', key:'dt', color:'#16a34a', desc:'Max depth 8' },
                { label:'Log. Regression', key:'lr', color:'#9333ea', desc:'Max iter 1000' },
              ].map(m => (
                <div key={m.key} className="card p-4">
                  <div className="text-sm font-semibold text-gray-800 dark:text-white mb-1">{m.label}</div>
                  <div className="text-[11px] text-gray-400 mb-3">{m.desc}</div>
                  {[['Accuracy', data.modelos?.[m.key]?.accuracy],['F1', data.modelos?.[m.key]?.f1]].map(([lbl,val]) => (
                    <div key={lbl} className="mb-2">
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-gray-500 dark:text-gray-400">{lbl}</span>
                        <span className="font-mono font-bold" style={{color:m.color}}>{((val||0)*100).toFixed(1)}%</span>
                      </div>
                      <div className="w-full h-1.5 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden">
                        <div className="h-full rounded-full" style={{width: ((val||0)*100) + "%", background:m.color}} />
                      </div>
                    </div>
                  ))}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="card p-4">
                <div className="section-title"><i className="ti ti-radar text-gray-400" />Comparativa (Radar)</div>
                <ResponsiveContainer width="100%" height={240}>
                  <RadarChart data={radarData}>
                    <PolarGrid stroke="#e2e8f0" />
                    <PolarAngleAxis dataKey="subject" tick={{fontSize:11}} />
                    <Radar dataKey="A" stroke="#2563a8" fill="#2563a8" fillOpacity={0.15} strokeWidth={2} />
                    <Tooltip contentStyle={{fontSize:12}} formatter={v => v + "%"} />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
              <div className="card p-4">
                <div className="section-title"><i className="ti ti-list text-gray-400" />Features del Modelo</div>
                <div className="space-y-2">
                  {(data.features||[]).map((f,i) => (
                    <div key={f} className="flex items-center gap-2 text-xs py-1 border-b border-gray-50 dark:border-gray-700">
                      <span className="w-5 h-5 bg-primary/10 dark:bg-primary/20 text-primary rounded text-[10px] font-bold flex items-center justify-center">{i+1}</span>
                      <span className="font-mono text-gray-700 dark:text-gray-300">{f}</span>
                    </div>
                  ))}
                </div>
                <div className="mt-3 p-3 bg-slate-900 rounded-lg text-xs">
                  <div className="text-slate-400 mb-1">Dataset</div>
                  <div className="text-white font-medium">1,500 registros</div>
                  <div className="text-slate-400">80/20 split · 5-fold CV</div>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </AdminLayout>
  )
}

// ══════════════════════════════════════════════════
// REPORTES
// ══════════════════════════════════════════════════
export function AdminReportes() {
  const [loading, setLoading] = useState({pdf:false, xlsx:false})

  const descargar = async (tipo) => {
    setLoading(p => ({...p,[tipo]:true}))
    try {
      if (tipo === 'pdf') {
        const b = await reportesAPI.tramitesPDF()
        downloadBlob(b, 'tramites.pdf')
      } else {
        const b = await reportesAPI.tramitesExcel()
        downloadBlob(b, 'tramites.xlsx')
      }
    } catch { alert('Error al generar reporte') }
    finally { setLoading(p => ({...p,[tipo]:false})) }
  }

  return (
    <AdminLayout>
      <div className="space-y-5 fade-in">
        <h1 className="text-xl font-bold text-gray-800 dark:text-white">Reportes y Exportaciones</h1>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          {[
            { tipo:'pdf',  icon:'ti-file-type-pdf', titulo:'Reporte PDF',   desc:'Descarga todos los trámites en PDF con diseño institucional.', color:'#dc2626' },
            { tipo:'xlsx', icon:'ti-file-type-xls', titulo:'Reporte Excel', desc:'Exporta todos los trámites en Excel con formato de tabla.',    color:'#16a34a' },
          ].map(r => (
            <div key={r.tipo} className="card p-6">
              <div className="w-12 h-12 rounded-xl flex items-center justify-center mb-4"
                style={{background: r.color + "15"}}>
                <i className={"ti " + r.icon + " text-2xl"} style={{color:r.color}} />
              </div>
              <h3 className="font-semibold text-gray-800 dark:text-white mb-1">{r.titulo}</h3>
              <p className="text-gray-500 dark:text-gray-400 text-sm mb-4">{r.desc}</p>
              <button onClick={() => descargar(r.tipo)} disabled={loading[r.tipo]}
                className="btn-primary" style={{background:r.color}}>
                <i className={loading[r.tipo] ? "ti ti-loader animate-spin" : "ti ti-download"} />
                {loading[r.tipo] ? 'Generando...' : ('Descargar ' + r.tipo.toUpperCase())}
              </button>
            </div>
          ))}
        </div>
        <div className="card p-5">
          <div className="section-title"><i className="ti ti-info-circle text-gray-400" />Información</div>
          <div className="text-sm text-gray-600 dark:text-gray-400 space-y-2">
            <p>Los reportes incluyen: código, tipo, estado, prioridad ML y fecha de cada trámite.</p>
            <p>Para reportes de postulantes, ve a <strong>Convocatorias</strong> y usa el botón <strong>Ranking ML</strong>.</p>
          </div>
        </div>
      </div>
    </AdminLayout>
  )
}
