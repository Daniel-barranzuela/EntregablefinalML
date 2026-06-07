import { useEffect, useState } from "react"
import { useNavigate, useParams } from 'react-router-dom'
import { tramitesAPI, convAPI, notifAPI, authAPI } from '../../services/api'
import { useAuth } from '../../context/AuthContext'
import { ClienteLayout } from '../../components/layout/Layouts'
import { StatCard, Spinner, EstadoBadge, PrioridadBadge, ScoreBar, Modal, Alert, Empty } from '../../components/ui'


// ══════════════════════════════════════════════════
// DASHBOARD CLIENTE
// ══════════════════════════════════════════════════
export function ClienteDashboard() {
  const { user } = useAuth()
  const [tramites, setTramites]   = useState([])
  const [notifs, setNotifs]       = useState([])
  const [convs, setConvs]         = useState([])
  const [loading, setLoading]     = useState(true)
  const navigate = useNavigate()

  useEffect(() => {
    Promise.all([
      tramitesAPI.listar({ limit: 5 }),
      notifAPI.listar(),
      convAPI.listar(),
    ]).then(([t, n, c]) => {
      setTramites(t); setNotifs(n.filter(x => !x.leida)); setConvs(c.slice(0,3))
    }).catch(() => {}).finally(() => setLoading(false))
  }, [])

  if (loading) return <ClienteLayout><Spinner text="Cargando tu panel..." /></ClienteLayout>

  const total      = tramites.length
  const pendientes = tramites.filter(t => ['registrado','evaluacion','observado'].includes(t.estado)).length
  const aprobados  = tramites.filter(t => t.estado === 'aprobado').length

  return (
    <ClienteLayout>
      <div className="space-y-5 fade-in">
        {/* Bienvenida */}
        <div className="rounded-2xl p-6 text-white" style={{background:'linear-gradient(135deg,#1a3a5c,#2563a8)'}}>
          <div className="flex items-center justify-between">
            <div>
              <div className="text-white/70 text-sm mb-1">Bienvenido de vuelta</div>
              <h1 className="text-2xl font-bold">{user?.nombres}</h1>
              <p className="text-white/60 text-sm mt-1">Gestiona tus trámites y convocatorias desde aquí.</p>
            </div>
            <div className="w-16 h-16 bg-white/10 rounded-2xl flex items-center justify-center text-3xl font-bold">
              {user?.nombres?.[0]}
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-4">
          <StatCard label="Mis Trámites"     value={total}      icon="ti-files"   color="#2563a8" />
          <StatCard label="Pendientes"        value={pendientes} icon="ti-clock"   color="#f59e0b" sub="Sin resolver" />
          <StatCard label="Aprobados"         value={aprobados}  icon="ti-check"   color="#16a34a" />
        </div>

        <div className="grid grid-cols-3 gap-5">
          {/* Trámites recientes */}
          <div className="col-span-2 card p-0 overflow-hidden">
            <div className="px-5 py-3.5 border-b border-gray-100 flex justify-between items-center">
              <div className="font-semibold text-gray-700 flex items-center gap-2">
                <i className="ti ti-files text-gray-400" />Mis Trámites Recientes
              </div>
              <button onClick={() => navigate('/cliente/tramites')} className="text-xs text-primary-light hover:underline">
                Ver todos
              </button>
            </div>
            {tramites.length === 0 ? (
              <Empty icon="ti-file-plus" title="No tienes trámites aún"
                subtitle="Inicia tu primer trámite desde el botón de arriba." />
            ) : (
              <div className="divide-y divide-gray-50">
                {tramites.map(t => (
                  <div key={t.id} className="px-5 py-3.5 hover:bg-gray-50/50 transition-colors cursor-pointer"
                       onClick={() => navigate('/cliente/tramites')}>
                    <div className="flex items-center justify-between">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs text-primary-light font-semibold">{t.codigo}</span>
                          <PrioridadBadge prioridad={t.prioridad_ml} />
                        </div>
                        <div className="text-sm font-medium text-gray-800 mt-0.5 truncate">{t.asunto}</div>
                        <div className="text-xs text-gray-400 mt-0.5">{t.tipo?.nombre}</div>
                      </div>
                      <div className="flex flex-col items-end gap-1 ml-3">
                        <EstadoBadge estado={t.estado} />
                        <ScoreBar score={t.score_rf} />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
            <div className="px-5 py-3 border-t border-gray-100">
              <button onClick={() => navigate('/cliente/nuevo-tramite')}
                className="btn-primary text-xs py-2 w-full justify-center">
                <i className="ti ti-plus" /> Iniciar Nuevo Trámite
              </button>
            </div>
          </div>

          {/* Panel derecho */}
          <div className="space-y-4">
            {/* Notificaciones */}
            <div className="card p-4">
              <div className="font-semibold text-gray-700 text-sm flex items-center gap-2 mb-3">
                <i className="ti ti-bell text-gray-400" />
                Notificaciones
                {notifs.length > 0 && (
                  <span className="bg-red-500 text-white text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center ml-auto">
                    {notifs.length}
                  </span>
                )}
              </div>
              {notifs.length === 0 ? (
                <div className="text-xs text-gray-400 text-center py-4">Sin notificaciones nuevas</div>
              ) : (
                <div className="space-y-2">
                  {notifs.slice(0,3).map(n => (
                    <div key={n.id} className={`p-2.5 rounded-lg text-xs border ${
                      n.tipo==='success'?'bg-green-50 border-green-200':
                      n.tipo==='warning'?'bg-amber-50 border-amber-200':
                      n.tipo==='error'?'bg-red-50 border-red-200':'bg-blue-50 border-blue-200'
                    }`}>
                      <div className="font-semibold text-gray-800">{n.titulo}</div>
                      <div className="text-gray-500 mt-0.5">{n.mensaje}</div>
                    </div>
                  ))}
                  <button onClick={() => navigate('/cliente/notificaciones')}
                    className="text-xs text-primary-light hover:underline w-full text-center">
                    Ver todas
                  </button>
                </div>
              )}
            </div>

            {/* Convocatorias activas */}
            <div className="card p-4">
              <div className="font-semibold text-gray-700 text-sm flex items-center gap-2 mb-3">
                <i className="ti ti-briefcase text-gray-400" />Convocatorias Activas
              </div>
              {convs.length === 0 ? (
                <div className="text-xs text-gray-400 text-center py-4">Sin convocatorias activas</div>
              ) : (
                <div className="space-y-2">
                  {convs.map(c => (
                    <div key={c.id} className="p-2.5 bg-gray-50 rounded-lg hover:bg-blue-50/50 cursor-pointer"
                         onClick={() => navigate('/cliente/convocatorias')}>
                      <div className="text-xs font-semibold text-gray-800 line-clamp-1">{c.cargo}</div>
                      <div className="text-[11px] text-gray-400 mt-0.5">{c.area}</div>
                      <div className="text-[11px] text-green-600 mt-0.5">S/ {c.remuneracion?.toLocaleString()}</div>
                    </div>
                  ))}
                  <button onClick={() => navigate('/cliente/convocatorias')}
                    className="text-xs text-primary-light hover:underline w-full text-center">
                    Ver todas
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </ClienteLayout>
  )
}

// ══════════════════════════════════════════════════
// MIS TRÁMITES
// ══════════════════════════════════════════════════
export function ClienteTramites() {
  const [tramites, setTramites] = useState([])
  const [loading, setLoading]   = useState(true)
  const [sel, setSel]           = useState(null)
  const [subiendo, setSubiendo] = useState(false)
  const navigate = useNavigate()

  const cargar = () => {
    setLoading(true)
    tramitesAPI.listar().then(setTramites).catch(() => {}).finally(() => setLoading(false))
  }
  useEffect(cargar, [])

  const subirDoc = async (tramiteId, file) => {
    setSubiendo(true)
    try {
      await tramitesAPI.subirDoc(tramiteId, file)
      cargar()
      alert('Documento subido correctamente.')
    } catch (e) {
      alert(e.response?.data?.detail || 'Error al subir documento.')
    } finally { setSubiendo(false) }
  }

  const PASOS = ['registrado','evaluacion','observado','aprobado','finalizado']
  const getPasoIdx = estado => {
    if (estado === 'rechazado') return -1
    return PASOS.indexOf(estado)
  }

  return (
    <ClienteLayout>
      <div className="space-y-4 fade-in">
        <div className="flex justify-between items-center">
          <h1 className="text-xl font-bold text-gray-800">Mis Trámites</h1>
          <button onClick={() => navigate('/cliente/nuevo-tramite')} className="btn-primary">
            <i className="ti ti-plus" /> Nuevo Trámite
          </button>
        </div>

        {loading ? <Spinner text="Cargando tus trámites..." /> :
         tramites.length === 0 ? (
          <Empty icon="ti-file-off" title="No tienes trámites registrados"
            subtitle="Inicia tu primer trámite haciendo clic en el botón de arriba." />
        ) : (
          <div className="space-y-3">
            {tramites.map(t => (
              <div key={t.id} className="card p-5 hover:shadow-md transition-all">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-mono text-sm font-bold text-primary-light">{t.codigo}</span>
                      <PrioridadBadge prioridad={t.prioridad_ml} />
                      <EstadoBadge estado={t.estado} />
                    </div>
                    <div className="font-semibold text-gray-800">{t.asunto}</div>
                    <div className="text-xs text-gray-400 mt-0.5">{t.tipo?.nombre} — {t.tipo?.area}</div>
                  </div>
                  <button onClick={() => setSel(t)} className="btn-secondary text-xs py-1.5">
                    <i className="ti ti-eye" /> Ver detalle
                  </button>
                </div>

                {/* Tracker de pasos */}
                {t.estado !== 'rechazado' ? (
                  <div className="flex items-center mt-3">
                    {PASOS.map((paso, i) => {
                      const idx = getPasoIdx(t.estado)
                      const done = i <= idx
                      const current = i === idx
                      return (
                        <div key={paso} className="flex items-center flex-1 last:flex-none">
                          <div className="flex flex-col items-center">
                            <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold transition-all
                              ${done ? 'bg-primary text-white' : 'bg-gray-200 text-gray-400'}
                              ${current ? 'ring-2 ring-primary ring-offset-1' : ''}`}>
                              {done && !current ? <i className="ti ti-check text-[10px]" /> : i+1}
                            </div>
                            <span className={`text-[10px] mt-1 text-center w-16 leading-tight ${done?'text-primary font-medium':'text-gray-400'}`}>
                              {paso.charAt(0).toUpperCase()+paso.slice(1)}
                            </span>
                          </div>
                          {i < PASOS.length-1 && (
                            <div className={`flex-1 h-0.5 mb-4 ${i < getPasoIdx(t.estado) ? 'bg-primary' : 'bg-gray-200'}`} />
                          )}
                        </div>
                      )
                    })}
                  </div>
                ) : (
                  <div className="mt-2 p-2.5 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700">
                    <i className="ti ti-x-circle mr-1" />
                    Trámite rechazado. {t.observacion && `Motivo: ${t.observacion}`}
                  </div>
                )}

                <div className="flex items-center justify-between mt-3 pt-3 border-t border-gray-100">
                  <div className="flex items-center gap-4 text-xs text-gray-400">
                    <span><i className="ti ti-file mr-1" />{t.n_documentos} documento(s)</span>
                    <span><i className="ti ti-calendar mr-1" />{new Date(t.creado_en).toLocaleDateString('es-PE')}</span>
                    <span>Score RF: <span className="font-mono font-semibold text-gray-600">{(t.score_rf*100).toFixed(0)}%</span></span>
                  </div>
                  <label className={`btn-secondary text-xs py-1.5 cursor-pointer ${subiendo?'opacity-50':''}`}>
                    <i className={`ti ${subiendo?'ti-loader animate-spin':'ti-upload'}`} />
                    Subir doc.
                    <input type="file" className="hidden" disabled={subiendo}
                      accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                      onChange={e => e.target.files[0] && subirDoc(t.id, e.target.files[0])} />
                  </label>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Modal detalle */}
        <Modal open={!!sel} onClose={() => setSel(null)} title={`Detalle: ${sel?.codigo}`} size="lg">
          {sel && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                {[['Tipo', sel.tipo?.nombre],['Área', sel.tipo?.area],['Estado', ''],['Prioridad ML','']].map(([k,v],i) => (
                  <div key={k} className="bg-gray-50 rounded-lg p-3">
                    <div className="text-xs text-gray-500 mb-1">{k}</div>
                    {i===2 ? <EstadoBadge estado={sel.estado} /> :
                     i===3 ? <PrioridadBadge prioridad={sel.prioridad_ml} /> :
                     <div className="text-sm font-medium text-gray-800">{v}</div>}
                  </div>
                ))}
              </div>

              <div>
                <div className="text-xs font-semibold text-gray-500 mb-1">Descripción</div>
                <div className="text-sm text-gray-700 bg-gray-50 p-3 rounded-lg">{sel.descripcion}</div>
              </div>

              {sel.observacion && (
                <Alert tipo="warning">
                  <div className="font-semibold">Observación del administrador:</div>
                  <div className="mt-1">{sel.observacion}</div>
                </Alert>
              )}

              <div>
                <div className="text-xs font-semibold text-gray-500 mb-2">Scores ML (3 modelos)</div>
                <div className="space-y-2">
                  {[['Random Forest', sel.score_rf,'#2563a8'],['Decision Tree', sel.score_dt,'#16a34a'],['Log. Regression', sel.score_lr,'#9333ea']].map(([l,v,c]) => (
                    <div key={l} className="flex items-center gap-3">
                      <span className="text-xs text-gray-500 w-36">{l}</span>
                      <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
                        <div className="h-full rounded-full" style={{width:`${(v||0)*100}%`,background:c}} />
                      </div>
                      <span className="text-xs font-mono font-semibold w-10 text-right" style={{color:c}}>
                        {((v||0)*100).toFixed(0)}%
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {sel.tiene_errores && sel.errores_ml && (
                <Alert tipo="error">
                  <div className="font-semibold mb-1">Errores detectados por ML:</div>
                  <div className="text-xs">{sel.errores_ml}</div>
                </Alert>
              )}

              {/* Historial */}
              {sel.historial?.length > 0 && (
                <div>
                  <div className="text-xs font-semibold text-gray-500 mb-2">Historial de cambios</div>
                  <div className="space-y-2 max-h-40 overflow-y-auto">
                    {sel.historial.map(h => (
                      <div key={h.id} className="flex items-start gap-2.5 text-xs">
                        <div className="w-1.5 h-1.5 rounded-full bg-primary mt-1.5 flex-shrink-0" />
                        <div>
                          <div className="font-medium text-gray-700">{h.accion}</div>
                          <div className="text-gray-400">{h.detalle}</div>
                          <div className="text-gray-300">{new Date(h.fecha).toLocaleString('es-PE')}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Documentos */}
              {sel.documentos?.length > 0 && (
                <div>
                  <div className="text-xs font-semibold text-gray-500 mb-2">Documentos adjuntos</div>
                  <div className="space-y-1.5">
                    {sel.documentos.map(d => (
                      <div key={d.id} className="flex items-center gap-2.5 p-2.5 bg-gray-50 rounded-lg">
                        <i className="ti ti-file text-primary text-sm" />
                        <span className="text-xs text-gray-700 flex-1 truncate">{d.nombre}</span>
                        <span className="text-[10px] text-gray-400">{d.tipo_mime?.split('/')[1]?.toUpperCase()}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </Modal>
      </div>
    </ClienteLayout>
  )
}

// ══════════════════════════════════════════════════
// NUEVO TRÁMITE
// ══════════════════════════════════════════════════
export function ClienteNuevoTramite() {
  const [tipos, setTipos]       = useState([])
  const [tipoSel, setTipoSel]   = useState(null)
  const [form, setForm]         = useState({ tipo_id:'', asunto:'', descripcion:'', urgencia:3, monto:0, reincidente:false, docs_completos:true })
  const [prediccion, setPrediccion] = useState(null)
  const [predLoading, setPredL] = useState(false)
  const [loading, setLoading]   = useState(false)
  const [result, setResult]     = useState(null)
  const [error, setError]       = useState(null)
  const navigate = useNavigate()
  const set = (k,v) => setForm(p => ({...p,[k]:v}))

  useEffect(() => { tramitesAPI.tipos().then(setTipos).catch(() => {}) }, [])

  const onTipoChange = async id => {
    const t = tipos.find(x => x.id === +id)
    setTipoSel(t); set('tipo_id', id)
    if (!t) return
    setPredL(true); setPrediccion(null)
    try {
      const r = await tramitesAPI.predecir({ tipo:t.nombre, area:t.area||'Secretaría General', n_documentos:1, dias_espera:0, monto:form.monto, urgencia:form.urgencia, reincidente:form.reincidente })
      setPrediccion(r)
    } catch {} finally { setPredL(false) }
  }

  const handleSubmit = async e => {
    e.preventDefault(); setError(null)
    if (!form.tipo_id || !form.asunto || !form.descripcion) {
      setError('Completa tipo, asunto y descripción.'); return
    }
    setLoading(true)
    try {
      const t = await tramitesAPI.crear({ ...form, tipo_id:+form.tipo_id, monto:+form.monto, urgencia:+form.urgencia })
      setResult(t)
    } catch (e) {
      setError(e.response?.data?.detail || 'Error al registrar el trámite.')
    } finally { setLoading(false) }
  }

  if (result) return (
    <ClienteLayout>
      <div className="max-w-lg mx-auto mt-10 fade-in">
        <div className="card p-8 text-center">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <i className="ti ti-check text-green-600 text-3xl" />
          </div>
          <h2 className="text-xl font-bold mb-1">¡Trámite Registrado!</h2>
          <div className="font-mono text-lg font-bold text-primary-light my-2">{result.codigo}</div>
          <div className="flex justify-center gap-4 my-4">
            <div className="text-center">
              <div className="text-xs text-gray-500">Prioridad ML</div>
              <div className="mt-1"><PrioridadBadge prioridad={result.prioridad_ml} /></div>
            </div>
            <div className="text-center">
              <div className="text-xs text-gray-500">Score RF</div>
              <div className="font-mono font-bold text-primary-light">{(result.score_rf*100).toFixed(1)}%</div>
            </div>
            <div className="text-center">
              <div className="text-xs text-gray-500">Tiempo Est.</div>
              <div className="font-semibold text-gray-800">{result.tipo?.tiempo_dias ?? '—'} días</div>
            </div>
          </div>
          {result.tiene_errores && (
            <Alert tipo="warning">El ML detectó posibles errores en tu solicitud. Un administrador los revisará.</Alert>
          )}
          <div className="flex gap-3 mt-5 justify-center">
            <button onClick={() => navigate('/cliente/tramites')} className="btn-primary">
              <i className="ti ti-files" /> Ver mis trámites
            </button>
            <button onClick={() => { setResult(null); setForm({ tipo_id:'', asunto:'', descripcion:'', urgencia:3, monto:0, reincidente:false, docs_completos:true }); setPrediccion(null) }}
              className="btn-secondary">
              Nuevo trámite
            </button>
          </div>
        </div>
      </div>
    </ClienteLayout>
  )

  return (
    <ClienteLayout>
      <div className="max-w-4xl mx-auto fade-in">
        <h1 className="text-xl font-bold text-gray-800 mb-5">Iniciar Nuevo Trámite</h1>
        <div className="grid grid-cols-3 gap-5">
          {/* Formulario */}
          <form onSubmit={handleSubmit} className="col-span-2 space-y-4">
            {error && <Alert tipo="error">{error}</Alert>}
            <div className="card p-5 space-y-4">
              <div className="section-title"><i className="ti ti-file-description text-gray-400" />Datos del Trámite</div>
              <div>
                <label className="label">Tipo de trámite *</label>
                <select className="input" value={form.tipo_id} onChange={e => onTipoChange(e.target.value)} required>
                  <option value="">— Selecciona un tipo —</option>
                  {tipos.map(t => <option key={t.id} value={t.id}>{t.nombre} ({t.area})</option>)}
                </select>
              </div>
              {tipoSel && (
                <div className="p-3 bg-blue-50 rounded-lg border border-blue-200 text-xs text-blue-800">
                  <div className="font-semibold mb-1">{tipoSel.nombre}</div>
                  <div className="text-blue-600 mb-1">{tipoSel.descripcion}</div>
                  <div className="flex gap-4">
                    <span><i className="ti ti-clock mr-1" />{tipoSel.tiempo_dias} días</span>
                    <span><i className="ti ti-currency-dollar mr-1" />{tipoSel.costo > 0 ? `S/ ${tipoSel.costo}` : 'Gratuito'}</span>
                  </div>
                </div>
              )}
              <div>
                <label className="label">Asunto / Motivo *</label>
                <input className="input" placeholder="Describe brevemente tu solicitud"
                  value={form.asunto} onChange={e => set('asunto',e.target.value)} required minLength={5} />
              </div>
              <div>
                <label className="label">Descripción detallada *</label>
                <textarea className="input resize-none" rows={4}
                  placeholder="Proporciona todos los detalles relevantes de tu solicitud..."
                  value={form.descripcion} onChange={e => set('descripcion',e.target.value)} required minLength={10} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Urgencia: {form.urgencia}/5</label>
                  <input type="range" className="w-full accent-blue-600" min={1} max={5}
                    value={form.urgencia} onChange={e => set('urgencia',+e.target.value)} />
                  <div className="flex justify-between text-[10px] text-gray-400 mt-0.5">
                    <span>Baja</span><span>Alta</span>
                  </div>
                </div>
                <div>
                  <label className="label">Monto relacionado (S/)</label>
                  <input type="number" className="input" min={0} value={form.monto}
                    onChange={e => set('monto',e.target.value)} />
                </div>
              </div>
              <div className="flex gap-6">
                <label className="flex items-center gap-2 cursor-pointer text-sm text-gray-600 select-none">
                  <input type="checkbox" className="accent-blue-600 w-4 h-4"
                    checked={form.reincidente} onChange={e => set('reincidente',e.target.checked)} />
                  Trámite previo similar
                </label>
                <label className="flex items-center gap-2 cursor-pointer text-sm text-gray-600 select-none">
                  <input type="checkbox" className="accent-blue-600 w-4 h-4"
                    checked={form.docs_completos} onChange={e => set('docs_completos',e.target.checked)} />
                  Documentación completa
                </label>
              </div>
            </div>
            <button type="submit" disabled={loading}
              className="btn-primary w-full justify-center py-3">
              <i className={`ti ${loading?'ti-loader animate-spin':'ti-device-floppy'}`} />
              {loading ? 'Registrando...' : 'Registrar Trámite'}
            </button>
          </form>

          {/* Panel ML */}
          <div className="space-y-4">
            <div className="rounded-xl p-4 text-white" style={{background:'linear-gradient(135deg,#1a3a5c,#234e8c)'}}>
              <div className="text-[10px] text-white/50 mb-1">PREDICCIÓN ML</div>
              <div className="text-sm font-semibold mb-1">Análisis de Prioridad</div>
              <div className="text-[11px] text-white/60">3 modelos: DT + RF + LR</div>
              {predLoading && (
                <div className="mt-3 flex items-center gap-2 text-blue-300 text-xs">
                  <i className="ti ti-loader animate-spin" /> Calculando...
                </div>
              )}
              {prediccion && !predLoading && (
                <div className="mt-4 space-y-3">
                  <div>
                    <div className="text-[10px] text-white/50">PRIORIDAD FINAL</div>
                    <div className={`text-2xl font-bold font-mono mt-0.5 ${prediccion.prioridad==='alta'?'text-red-400':prediccion.prioridad==='media'?'text-amber-400':'text-green-400'}`}>
                      {prediccion.prioridad?.toUpperCase()}
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    {[['DT',prediccion.dt],['RF',prediccion.rf],['LR',prediccion.lr]].map(([lbl,m]) => (
                      <div key={lbl} className="flex items-center gap-2">
                        <span className="text-[10px] text-white/50 w-5">{lbl}</span>
                        <div className="flex-1 h-1.5 bg-white/10 rounded-full overflow-hidden">
                          <div className="h-full rounded-full bg-white/60" style={{width:`${(m?.score||0)*100}%`}} />
                        </div>
                        <span className="text-[11px] font-mono text-white/70">{((m?.score||0)*100).toFixed(0)}%</span>
                        <span className={`text-[10px] font-bold ${m?.prioridad==='alta'?'text-red-400':m?.prioridad==='media'?'text-amber-400':'text-green-400'}`}>
                          {m?.prioridad?.toUpperCase()}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {!prediccion && !predLoading && (
                <div className="mt-3 text-[11px] text-white/40">
                  Selecciona un tipo de trámite para ver la predicción ML.
                </div>
              )}
            </div>
            {tipoSel && tipoSel.requisitos && (
              <div className="card p-4">
                <div className="text-xs font-semibold text-gray-600 mb-2">Documentos requeridos</div>
                <ul className="space-y-1.5">
                  {JSON.parse(tipoSel.requisitos).map((r,i) => (
                    <li key={i} className="flex items-start gap-2 text-xs text-gray-600">
                      <i className="ti ti-file-check text-primary text-sm flex-shrink-0" />{r}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      </div>
    </ClienteLayout>
  )
}

// ══════════════════════════════════════════════════
// CONVOCATORIAS CLIENTE
// ══════════════════════════════════════════════════
export function ClienteConvocatorias() {
  const [convs, setConvs] = useState([])
  const [loading, setLoad] = useState(true)
  const navigate = useNavigate()
  const tipo_colors = { CAS:'bg-blue-100 text-blue-700', administrativo:'bg-green-100 text-green-700', temporal:'bg-amber-100 text-amber-700' }

  useEffect(() => { convAPI.listar().then(setConvs).catch(()=>{}).finally(()=>setLoad(false)) }, [])

  return (
    <ClienteLayout>
      <div className="space-y-4 fade-in">
        <h1 className="text-xl font-bold text-gray-800">Convocatorias Laborales</h1>
        {loading ? <Spinner /> : convs.length === 0 ? (
          <Empty icon="ti-briefcase-off" title="No hay convocatorias activas" />
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
            {convs.map(c => {
              const dias = Math.ceil((new Date(c.fecha_cierre)-new Date())/86400000)
              return (
                <div key={c.id} className="card p-5 hover:shadow-md transition-all">
                  <div className="flex justify-between mb-2">
                    <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full ${tipo_colors[c.tipo]??''}`}>{c.tipo?.toUpperCase()}</span>
                    <span className={`text-xs font-medium ${dias<=5?'text-red-500':'text-gray-400'}`}>{dias>0?`Cierra en ${dias} días`:'Cerrada'}</span>
                  </div>
                  <h3 className="font-semibold text-gray-800 mb-1">{c.titulo}</h3>
                  <p className="text-xs text-gray-500 mb-3 line-clamp-2">{c.descripcion}</p>
                  <div className="flex items-center gap-3 text-xs text-gray-400 mb-3">
                    <span><i className="ti ti-building mr-1" />{c.area}</span>
                    <span><i className="ti ti-currency-dollar mr-1" />S/ {c.remuneracion?.toLocaleString()}</span>
                    <span><i className="ti ti-users mr-1" />{c.vacantes} vacante(s)</span>
                  </div>
                  {dias > 0 && (
                    <button onClick={() => navigate(`/cliente/convocatorias/${c.id}/postular`)}
                      className="btn-primary text-xs py-2 w-full justify-center">
                      <i className="ti ti-send" /> Postular ahora
                    </button>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>
    </ClienteLayout>
  )
}

// ══════════════════════════════════════════════════
// POSTULACIÓN
// ══════════════════════════════════════════════════
export function ClientePostular() {
  const { id } = useParams()
  const [conv, setConv]   = useState(null)
  const [form, setForm]   = useState({ experiencia:0, estudios:'', cursos:'' })
  const [cv, setCv]       = useState(null)
  const [loading, setLoad] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError]  = useState(null)
  const navigate = useNavigate()
  const set = (k,v) => setForm(p => ({...p,[k]:v}))

  useEffect(() => { convAPI.detalle(id).then(setConv).catch(() => navigate('/cliente/convocatorias')) }, [id])

  const handleSubmit = async e => {
    e.preventDefault(); setError(null)
    if (!cv) { setError('Adjunta tu CV en formato PDF.'); return }
    setLoad(true)
    try {
      const r = await convAPI.postular(id, cv, form)
      setResult(r)
    } catch (e) {
      setError(e.response?.data?.detail || 'Error al enviar la postulación.')
    } finally { setLoad(false) }
  }

  if (result) return (
    <ClienteLayout>
      <div className="max-w-lg mx-auto mt-10 fade-in">
        <div className="card p-8 text-center">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <i className="ti ti-check text-green-600 text-3xl" />
          </div>
          <h2 className="text-xl font-bold mb-1">¡Postulación Enviada!</h2>
          <p className="text-gray-500 text-sm mb-4">Tu CV fue analizado por el sistema ML.</p>
          <div className="bg-slate-900 rounded-xl p-4 text-left mb-4">
            <div className="text-[10px] text-slate-400 mb-1">PUNTAJE ML (TF-IDF)</div>
            <div className="text-4xl font-bold font-mono text-white">{result.puntaje_ml?.toFixed(1)}</div>
            <div className="text-slate-400 text-xs mt-1">/ 100 puntos</div>
            <div className="mt-3 text-xs text-slate-400">{result.detalle}</div>
            {result.kw_encontradas?.length > 0 && (
              <div className="mt-2">
                <div className="text-[10px] text-slate-500 mb-1">Keywords encontradas en tu CV:</div>
                <div className="flex flex-wrap gap-1">
                  {result.kw_encontradas.map(k => (
                    <span key={k} className="bg-white/10 text-white text-[10px] px-2 py-0.5 rounded-full">{k}</span>
                  ))}
                </div>
              </div>
            )}
          </div>
          <button onClick={() => navigate('/cliente/convocatorias')} className="btn-primary w-full justify-center">
            <i className="ti ti-arrow-left" /> Volver a Convocatorias
          </button>
        </div>
      </div>
    </ClienteLayout>
  )

  return (
    <ClienteLayout>
      <div className="max-w-2xl mx-auto fade-in">
        <button onClick={() => navigate('/cliente/convocatorias')} className="btn-secondary text-xs mb-4">
          <i className="ti ti-arrow-left" /> Volver
        </button>
        {conv && (
          <div className="card p-5 mb-5">
            <div className="text-xs text-gray-500 mb-1">{conv.tipo?.toUpperCase()}</div>
            <h2 className="font-bold text-gray-800">{conv.titulo}</h2>
            <div className="flex items-center gap-4 mt-2 text-xs text-gray-500">
              <span><i className="ti ti-building mr-1" />{conv.area}</span>
              <span><i className="ti ti-currency-dollar mr-1" />S/ {conv.remuneracion?.toLocaleString()}</span>
              <span><i className="ti ti-calendar mr-1" />Cierra: {new Date(conv.fecha_cierre).toLocaleDateString('es-PE')}</span>
            </div>
          </div>
        )}
        <div className="card p-6">
          <h3 className="section-title"><i className="ti ti-send text-gray-400" />Formulario de Postulación</h3>
          {error && <div className="mb-4"><Alert tipo="error">{error}</Alert></div>}
          <Alert tipo="info">
            El sistema analizará tu CV con <strong>TF-IDF + Cosine Similarity</strong> para calcular tu puntaje automáticamente.
          </Alert>
          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            <div>
              <label className="label">CV en formato PDF *</label>
              <div className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-all
                ${cv ? 'border-green-300 bg-green-50' : 'border-gray-200 hover:border-primary-light'}`}
                onClick={() => document.getElementById('cv-input').click()}>
                {cv ? (
                  <div className="text-green-700">
                    <i className="ti ti-file-type-pdf text-2xl block mb-1" />
                    <div className="text-sm font-semibold">{cv.name}</div>
                    <div className="text-xs text-green-500 mt-0.5">{(cv.size/1024).toFixed(1)} KB</div>
                  </div>
                ) : (
                  <div className="text-gray-400">
                    <i className="ti ti-upload text-2xl block mb-1" />
                    <div className="text-sm">Haz clic para seleccionar tu CV</div>
                    <div className="text-xs mt-0.5">Solo PDF — máx. 5MB</div>
                  </div>
                )}
              </div>
              <input id="cv-input" type="file" accept=".pdf" className="hidden"
                onChange={e => e.target.files[0] && setCv(e.target.files[0])} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Años de experiencia</label>
                <input type="number" className="input" min={0} max={50}
                  value={form.experiencia} onChange={e => set('experiencia',+e.target.value)} />
              </div>
              <div>
                <label className="label">Nivel de estudios</label>
                <select className="input" value={form.estudios} onChange={e => set('estudios',e.target.value)}>
                  {['','Secundaria','Técnico','Bachiller','Licenciado','Magíster','Doctor'].map(o => <option key={o}>{o}</option>)}
                </select>
              </div>
            </div>
            <div>
              <label className="label">Cursos y certificaciones</label>
              <textarea className="input resize-none" rows={3}
                placeholder="Ej: AutoCAD, Project Management, Excel avanzado, PMP..."
                value={form.cursos} onChange={e => set('cursos',e.target.value)} />
              <p className="text-xs text-gray-400 mt-1">El ML usará estas palabras para comparar con los requisitos del puesto.</p>
            </div>
            <button type="submit" disabled={loading} className="btn-primary w-full justify-center py-3">
              <i className={`ti ${loading?'ti-loader animate-spin':'ti-send'}`} />
              {loading ? 'Analizando CV...' : 'Enviar Postulación'}
            </button>
          </form>
        </div>
      </div>
    </ClienteLayout>
  )
}

// ══════════════════════════════════════════════════
// NOTIFICACIONES
// ══════════════════════════════════════════════════
export function ClienteNotificaciones() {
  const [notifs, setNotifs] = useState([])
  const [loading, setLoad]  = useState(true)

  const cargar = () => {
    notifAPI.listar().then(setNotifs).catch(()=>{}).finally(()=>setLoad(false))
  }
  useEffect(cargar, [])

  const leer = async id => {
    await notifAPI.leer(id)
    setNotifs(p => p.map(n => n.id===id ? {...n,leida:true} : n))
  }
  const leerTodas = async () => {
    await notifAPI.leerTodas()
    setNotifs(p => p.map(n => ({...n,leida:true})))
  }

  const tipo_styles = {
    success: 'bg-green-50 border-green-200 text-green-800',
    warning: 'bg-amber-50 border-amber-200 text-amber-800',
    error:   'bg-red-50 border-red-200 text-red-800',
    info:    'bg-blue-50 border-blue-200 text-blue-800',
  }
  const tipo_icons = { success:'ti-check', warning:'ti-alert-triangle', error:'ti-alert-circle', info:'ti-info-circle' }

  return (
    <ClienteLayout>
      <div className="space-y-4 fade-in">
        <div className="flex justify-between items-center">
          <h1 className="text-xl font-bold text-gray-800">Mis Notificaciones</h1>
          {notifs.some(n => !n.leida) && (
            <button onClick={leerTodas} className="btn-secondary text-xs">
              <i className="ti ti-checks" /> Marcar todas como leídas
            </button>
          )}
        </div>
        {loading ? <Spinner /> : notifs.length === 0 ? (
          <Empty icon="ti-bell-off" title="Sin notificaciones" subtitle="Aquí aparecerán las alertas sobre tus trámites." />
        ) : (
          <div className="space-y-2">
            {notifs.map(n => (
              <div key={n.id} className={`flex items-start gap-3 p-4 rounded-xl border transition-all
                ${tipo_styles[n.tipo]??tipo_styles.info} ${n.leida?'opacity-60':''}`}>
                <i className={`ti ${tipo_icons[n.tipo]??'ti-bell'} text-lg mt-0.5 flex-shrink-0`} />
                <div className="flex-1">
                  <div className="font-semibold text-sm">{n.titulo}</div>
                  <div className="text-xs mt-0.5">{n.mensaje}</div>
                  <div className="text-[11px] opacity-60 mt-1">
                    {new Date(n.creado_en).toLocaleString('es-PE',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'})}
                  </div>
                </div>
                {!n.leida && (
                  <button onClick={() => leer(n.id)}
                    className="text-xs px-2.5 py-1 border rounded-lg hover:bg-white/50 transition-all flex-shrink-0">
                    Leída
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </ClienteLayout>
  )
}

// ══════════════════════════════════════════════════
// PERFIL
// ══════════════════════════════════════════════════
export function ClientePerfil() {
  const { user, login } = useAuth()
  const [form, setForm] = useState({ nombres:'', apellidos:'', telefono:'', direccion:'', password:'' })
  const [loading, setLoad] = useState(false)
  const [msg, setMsg]      = useState(null)
  const set = (k,v) => setForm(p=>({...p,[k]:v}))

  useEffect(() => {
    if (user) setForm({ nombres:user.nombres.split(' ')[0]||'', apellidos:'', telefono:'', direccion:'', password:'' })
  }, [user])

  const guardar = async () => {
    setLoad(true); setMsg(null)
    const payload = {}
    if (form.nombres)   payload.nombres   = form.nombres
    if (form.telefono)  payload.telefono  = form.telefono
    if (form.direccion) payload.direccion = form.direccion
    if (form.password)  payload.password  = form.password
    try {
      await authAPI.update(payload)
      setMsg({ tipo:'success', texto:'Perfil actualizado correctamente.' })
    } catch { setMsg({ tipo:'error', texto:'Error al actualizar el perfil.' }) }
    finally { setLoad(false) }
  }

  return (
    <ClienteLayout>
      <div className="max-w-lg mx-auto fade-in">
        <h1 className="text-xl font-bold text-gray-800 mb-5">Mi Perfil</h1>
        <div className="card p-6 space-y-4">
          <div className="flex items-center gap-4 pb-4 border-b border-gray-100">
            <div className="w-16 h-16 bg-primary/10 rounded-2xl flex items-center justify-center text-primary text-2xl font-bold">
              {user?.nombres?.[0]}
            </div>
            <div>
              <div className="font-bold text-gray-800 text-lg">{user?.nombres}</div>
              <div className="text-sm text-gray-500">DNI: {user?.id}</div>
              <span className="text-[11px] bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full font-semibold">
                {user?.rol?.toUpperCase()}
              </span>
            </div>
          </div>
          {msg && <Alert tipo={msg.tipo}>{msg.texto}</Alert>}
          {[['nombres','Nombres'],['telefono','Teléfono'],['direccion','Dirección']].map(([k,l]) => (
            <div key={k}>
              <label className="label">{l}</label>
              <input className="input" value={form[k]} onChange={e => set(k,e.target.value)} />
            </div>
          ))}
          <div>
            <label className="label">Nueva contraseña (dejar vacío para no cambiar)</label>
            <input type="password" className="input" placeholder="••••••••"
              value={form.password} onChange={e => set('password',e.target.value)} minLength={6} />
          </div>
          <button onClick={guardar} disabled={loading} className="btn-primary w-full justify-center py-2.5">
            <i className={`ti ${loading?'ti-loader animate-spin':'ti-device-floppy'}`} />
            {loading ? 'Guardando...' : 'Guardar Cambios'}
          </button>
        </div>
      </div>
    </ClienteLayout>
  )
}

// ══════════════════════════════════════════════════
// MIS POSTULACIONES (CLIENTE)
// ══════════════════════════════════════════════════
export function ClienteMisPostulaciones() {
  const [postulaciones, setPostulaciones] = useState([])
  const [loading, setLoading]             = useState(true)
  const [selObs, setSelObs]               = useState(null)   // postulación seleccionada para ver observación
  const [cancelando, setCancelando]       = useState(null)   // id en proceso de cancelar
  const navigate = useNavigate()

  const cargar = () => {
    setLoading(true)
    convAPI.misPostulaciones().then(setPostulaciones).catch(() => {}).finally(() => setLoading(false))
  }
  useEffect(cargar, [])

  const cancelar = async (post) => {
    if (!window.confirm(`¿Estás seguro de cancelar tu postulación a "${post.titulo_puesto}"? Esta acción no se puede deshacer.`)) return
    setCancelando(post.id)
    try {
      await convAPI.cancelarPostulacion(post.id)
      setPostulaciones(prev => prev.filter(p => p.id !== post.id))
    } catch (e) {
      alert(e.response?.data?.detail || 'No se pudo cancelar la postulación.')
    } finally { setCancelando(null) }
  }

  // Configuración de badges por estado
  const estadoConfig = {
    postulado:   { label: 'POSTULADO',    bg: 'bg-amber-100 dark:bg-amber-900/40',   text: 'text-amber-700 dark:text-amber-300',   icon: 'ti-clock',        dot: 'bg-amber-400' },
    en_revision: { label: 'EN REVISIÓN',  bg: 'bg-blue-100 dark:bg-blue-900/40',     text: 'text-blue-700 dark:text-blue-300',     icon: 'ti-search',       dot: 'bg-blue-400'  },
    aprobado:    { label: 'APROBADO',     bg: 'bg-green-100 dark:bg-green-900/40',   text: 'text-green-700 dark:text-green-300',   icon: 'ti-circle-check', dot: 'bg-green-500' },
    rechazado:   { label: 'RECHAZADO',    bg: 'bg-red-100 dark:bg-red-900/40',       text: 'text-red-700 dark:text-red-300',       icon: 'ti-circle-x',     dot: 'bg-red-500'   },
  }

  const tipoColors = {
    CAS: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-400',
    administrativo: 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-400',
    temporal: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-400',
  }

  return (
    <ClienteLayout>
      <div className="space-y-5 fade-in">
        {/* Encabezado */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-gray-800 dark:text-white">Mis Postulaciones</h1>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">Revisa el estado de todas tus postulaciones a convocatorias laborales.</p>
          </div>
          <button onClick={() => navigate('/cliente/convocatorias')} className="btn-primary text-xs">
            <i className="ti ti-briefcase" /> Ver convocatorias
          </button>
        </div>

        {/* Resumen rápido */}
        {postulaciones.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: 'Total',        count: postulaciones.length,                                                     color: '#2563a8', icon: 'ti-send' },
              { label: 'En revisión',  count: postulaciones.filter(p => ['postulado','en_revision'].includes(p.estado)).length, color: '#f59e0b', icon: 'ti-clock' },
              { label: 'Aprobadas',    count: postulaciones.filter(p => p.estado === 'aprobado').length,                color: '#16a34a', icon: 'ti-circle-check' },
              { label: 'Rechazadas',   count: postulaciones.filter(p => p.estado === 'rechazado').length,               color: '#dc2626', icon: 'ti-circle-x' },
            ].map(s => (
              <div key={s.label} className="card p-4 flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: s.color + '15' }}>
                  <i className={`ti ${s.icon} text-lg`} style={{ color: s.color }} />
                </div>
                <div>
                  <div className="text-xl font-bold text-gray-800 dark:text-white leading-none">{s.count}</div>
                  <div className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{s.label}</div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Lista de postulaciones */}
        {loading ? (
          <Spinner text="Cargando tus postulaciones..." />
        ) : postulaciones.length === 0 ? (
          <div className="card p-10 text-center">
            <i className="ti ti-send-off text-5xl text-gray-300 dark:text-gray-600 block mb-3" />
            <div className="font-semibold text-gray-700 dark:text-gray-300 mb-1">No tienes postulaciones aún</div>
            <p className="text-sm text-gray-400 dark:text-gray-500 mb-5">Explora las convocatorias laborales activas y envía tu CV.</p>
            <button onClick={() => navigate('/cliente/convocatorias')} className="btn-primary mx-auto">
              <i className="ti ti-briefcase" /> Ver convocatorias
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {postulaciones.map(post => {
              const cfg = estadoConfig[post.estado] || estadoConfig.postulado
              const tieneObs = post.observacion && post.observacion.trim() !== ''
              return (
                <div key={post.id} className="card p-5 hover:shadow-md transition-all">
                  <div className="flex flex-col sm:flex-row sm:items-start gap-4">
                    {/* Icono cargo */}
                    <div className="w-12 h-12 rounded-2xl flex items-center justify-center flex-shrink-0"
                      style={{ background: 'linear-gradient(135deg, #1a3a5c20, #2563a820)' }}>
                      <i className="ti ti-briefcase text-primary text-xl" />
                    </div>

                    {/* Info principal */}
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${tipoColors[post.tipo] || ''}`}>
                          {post.tipo?.toUpperCase()}
                        </span>
                        {/* Badge de estado con punto animado si está en revisión */}
                        <span className={`inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-1 rounded-full ${cfg.bg} ${cfg.text}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot} ${post.estado === 'en_revision' ? 'animate-pulse' : ''}`} />
                          {cfg.label}
                        </span>
                        {/* Ojito para ver observación (si existe) */}
                        {tieneObs && (
                          <button
                            onClick={() => setSelObs(post)}
                            className="inline-flex items-center gap-1 text-[11px] text-gray-500 dark:text-gray-400 hover:text-primary-light transition-colors"
                            title="Ver observación del evaluador"
                          >
                            <i className="ti ti-eye text-sm" /> Ver detalle
                          </button>
                        )}
                      </div>

                      <h3 className="font-semibold text-gray-800 dark:text-white text-sm sm:text-base leading-tight truncate">
                        {post.titulo_puesto}
                      </h3>
                      <div className="flex flex-wrap items-center gap-3 text-xs text-gray-500 dark:text-gray-400 mt-1.5">
                        <span><i className="ti ti-building mr-1" />{post.area}</span>
                        <span><i className="ti ti-currency-dollar mr-1" />S/ {post.remuneracion?.toLocaleString()}</span>
                        <span><i className="ti ti-calendar mr-1" />{new Date(post.fecha_postulacion).toLocaleDateString('es-PE', { day:'2-digit', month:'short', year:'numeric' })}</span>
                      </div>

                      {/* Puntaje ML */}
                      <div className="flex items-center gap-3 mt-3">
                        <div className="flex-1 max-w-[180px]">
                          <div className="flex justify-between text-[10px] text-gray-400 mb-1">
                            <span>Puntaje ML</span>
                            <span className="font-mono font-bold text-primary dark:text-blue-400">{post.puntaje_ml?.toFixed(1)}/100</span>
                          </div>
                          <div className="w-full h-1.5 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-primary to-primary-light transition-all"
                              style={{ width: `${Math.min(post.puntaje_ml, 100)}%` }}
                            />
                          </div>
                        </div>
                        {post.ranking > 0 && (
                          <span className="text-xs text-gray-400 dark:text-gray-500">
                            Posición <span className="font-bold text-gray-700 dark:text-gray-300">#{post.ranking}</span> en ranking
                          </span>
                        )}
                      </div>

                      {/* Observación resumida si fue rechazado */}
                      {post.estado === 'rechazado' && tieneObs && (
                        <div className="mt-3 flex items-start gap-2 p-2.5 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
                          <i className="ti ti-alert-circle text-red-500 text-sm flex-shrink-0 mt-0.5" />
                          <div className="flex-1 min-w-0">
                            <div className="text-xs font-semibold text-red-700 dark:text-red-400 mb-0.5">Motivo de rechazo:</div>
                            <div className="text-xs text-red-600 dark:text-red-300 line-clamp-2">{post.observacion}</div>
                          </div>
                          <button
                            onClick={() => setSelObs(post)}
                            className="text-red-500 hover:text-red-700 flex-shrink-0"
                            title="Ver detalle completo"
                          >
                            <i className="ti ti-eye text-sm" />
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Acciones */}
                    <div className="flex sm:flex-col gap-2 flex-shrink-0">
                      {post.estado === 'postulado' && (
                        <button
                          onClick={() => cancelar(post)}
                          disabled={cancelando === post.id}
                          className="text-xs px-3 py-1.5 rounded-lg border border-red-200 dark:border-red-800 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/30 transition-all flex items-center gap-1.5 disabled:opacity-50"
                        >
                          {cancelando === post.id ? (
                            <><i className="ti ti-loader animate-spin" /> Cancelando...</>
                          ) : (
                            <><i className="ti ti-trash" /> Cancelar</>
                          )}
                        </button>
                      )}
                      <button
                        onClick={() => navigate('/cliente/convocatorias')}
                        className="text-xs px-3 py-1.5 rounded-lg border border-gray-200 dark:border-gray-600 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-all flex items-center gap-1.5"
                      >
                        <i className="ti ti-external-link" /> Convocatorias
                      </button>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Modal observación completa */}
      <Modal
        open={!!selObs}
        onClose={() => setSelObs(null)}
        title="Detalle de evaluación"
        size="md"
      >
        {selObs && (
          <div className="space-y-4">
            {/* Encabezado del puesto */}
            <div className="p-4 bg-gray-50 dark:bg-gray-800/60 rounded-xl">
              <div className="text-xs text-gray-500 dark:text-gray-400 mb-1">{selObs.tipo?.toUpperCase()} · {selObs.area}</div>
              <div className="font-semibold text-gray-800 dark:text-white">{selObs.titulo_puesto}</div>
              <div className="flex items-center gap-3 mt-2 text-xs text-gray-500">
                <span><i className="ti ti-calendar mr-1" />Postulado el {new Date(selObs.fecha_postulacion).toLocaleDateString('es-PE', { day:'2-digit', month:'long', year:'numeric' })}</span>
              </div>
            </div>

            {/* Estado */}
            <div className="flex items-center gap-3">
              <span className="text-sm text-gray-600 dark:text-gray-400">Estado final:</span>
              {(() => {
                const cfg = estadoConfig[selObs.estado] || estadoConfig.postulado
                return (
                  <span className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full ${cfg.bg} ${cfg.text}`}>
                    <i className={`ti ${cfg.icon}`} /> {cfg.label}
                  </span>
                )
              })()}
            </div>

            {/* Puntaje */}
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded-xl text-center">
                <div className="text-2xl font-bold font-mono text-primary dark:text-blue-400">{selObs.puntaje_ml?.toFixed(1)}</div>
                <div className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">Puntaje ML / 100</div>
              </div>
              <div className="p-3 bg-gray-50 dark:bg-gray-800/60 rounded-xl text-center">
                <div className="text-2xl font-bold text-gray-800 dark:text-white">#{selObs.ranking || '—'}</div>
                <div className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">Posición ranking</div>
              </div>
            </div>

            {/* Observación completa */}
            {selObs.observacion && selObs.observacion.trim() !== '' && (
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <i className={`ti ti-message-circle text-sm ${selObs.estado === 'rechazado' ? 'text-red-500' : 'text-blue-500'}`} />
                  <span className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                    {selObs.estado === 'rechazado' ? 'Motivo de rechazo' : 'Observación del evaluador'}
                  </span>
                </div>
                <div className={`p-4 rounded-xl text-sm leading-relaxed ${
                  selObs.estado === 'rechazado'
                    ? 'bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-800 dark:text-red-300'
                    : 'bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 text-blue-800 dark:text-blue-300'
                }`}>
                  {selObs.observacion}
                </div>
              </div>
            )}

            <div className="flex justify-end">
              <button onClick={() => setSelObs(null)} className="btn-primary">
                <i className="ti ti-check" /> Entendido
              </button>
            </div>
          </div>
        )}
      </Modal>
    </ClienteLayout>
  )
}
