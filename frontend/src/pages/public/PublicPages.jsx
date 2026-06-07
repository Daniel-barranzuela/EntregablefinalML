import { useState, useEffect } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { tramitesAPI, convAPI } from '../../services/api'
import { useAuth } from '../../context/AuthContext'
import PublicNavbar from '../../components/layout/PublicNavbar'

// ══════════════════════════════════════════════════
// CATÁLOGO DE TRÁMITES PÚBLICO
// ══════════════════════════════════════════════════
export function TramitesPublico() {
  const [tipos, setTipos] = useState([])
  const [sel, setSel] = useState(null)
  const navigate = useNavigate()
  const { user } = useAuth()

  useEffect(() => { tramitesAPI.tipos().then(setTipos).catch(() => {}) }, [])

  return (
    <div className="min-h-screen bg-gray-50">
      <PublicNavbar />
      <div className="max-w-6xl mx-auto px-6 pt-28 pb-16">
        <div className="text-center mb-10">
          <h1 className="text-3xl font-bold text-primary mb-3">Catálogo de Trámites</h1>
          <p className="text-gray-500">Selecciona el trámite que necesitas realizar</p>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {tipos.map(t => (
            <div key={t.id} onClick={() => setSel(t)}
              className="card p-5 cursor-pointer hover:shadow-md transition-all hover:border-primary-light/30 border">
              <div className="flex items-start justify-between mb-3">
                <div className="w-10 h-10 bg-primary/5 rounded-xl flex items-center justify-center">
                  <i className="ti ti-file-description text-primary" />
                </div>
                <span className="text-xs text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full">{t.tiempo_dias} días</span>
              </div>
              <h3 className="font-semibold text-gray-800 mb-1.5">{t.nombre}</h3>
              <p className="text-gray-500 text-xs leading-relaxed line-clamp-2">{t.descripcion}</p>
              <div className="mt-3 pt-3 border-t border-gray-100 flex justify-between">
                <span className="text-xs text-gray-400">{t.area}</span>
                <span className="text-xs font-semibold text-primary-light">{t.costo > 0 ? `S/ ${t.costo}` : 'Gratuito'}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
      {sel && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40" onClick={() => setSel(null)}>
          <div className="bg-white rounded-2xl shadow-modal w-full max-w-lg p-6 max-h-[85vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <div className="flex justify-between mb-4">
              <h2 className="font-bold text-gray-800">{sel.nombre}</h2>
              <button onClick={() => setSel(null)}><i className="ti ti-x text-gray-400" /></button>
            </div>
            <p className="text-gray-600 text-sm mb-4">{sel.descripcion}</p>
            <div className="space-y-2 mb-4">
              {[['Área', sel.area],['Tiempo estimado', `${sel.tiempo_dias} días`],['Costo', sel.costo > 0 ? `S/ ${sel.costo}` : 'Gratuito']].map(([k,v]) => (
                <div key={k} className="flex justify-between text-sm">
                  <span className="text-gray-500">{k}:</span>
                  <span className="font-medium">{v}</span>
                </div>
              ))}
            </div>
            {sel.requisitos && (
              <div className="mb-4">
                <div className="text-sm font-semibold mb-2">Requisitos:</div>
                <ul className="text-sm text-gray-600 space-y-1">
                  {JSON.parse(sel.requisitos).map((r,i) => (
                    <li key={i} className="flex items-start gap-2"><i className="ti ti-check text-green-500 text-xs mt-0.5" />{r}</li>
                  ))}
                </ul>
              </div>
            )}
            <button onClick={() => { setSel(null); user ? navigate('/cliente/nuevo-tramite') : navigate('/login') }}
              className="btn-primary w-full justify-center">
              <i className="ti ti-file-plus" />
              {user ? 'Iniciar trámite' : 'Iniciar sesión para tramitar'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

// ══════════════════════════════════════════════════
// CONVOCATORIAS PÚBLICAS
// ══════════════════════════════════════════════════
export function ConvocatoriasPublico() {
  const [convs, setConvs] = useState([])
  const [sel, setSel] = useState(null)
  const navigate = useNavigate()
  const { user } = useAuth()
  const tipo_colors = { CAS:'bg-blue-100 text-blue-700', administrativo:'bg-green-100 text-green-700', temporal:'bg-amber-100 text-amber-700' }

  useEffect(() => { convAPI.listar().then(setConvs).catch(() => {}) }, [])

  return (
    <div className="min-h-screen bg-gray-50">
      <PublicNavbar />
      <div className="max-w-6xl mx-auto px-6 pt-28 pb-16">
        <div className="text-center mb-10">
          <h1 className="text-3xl font-bold text-primary mb-3">Convocatorias Laborales</h1>
          <p className="text-gray-500">Oportunidades de trabajo en la Municipalidad Provincial de Yau</p>
        </div>
        {convs.length === 0 ? (
          <div className="text-center py-20 text-gray-400">
            <i className="ti ti-briefcase-off text-5xl block mb-3" />No hay convocatorias activas.
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-5">
            {convs.map(c => {
              const dias = Math.ceil((new Date(c.fecha_cierre) - new Date()) / 86400000)
              return (
                <div key={c.id} onClick={() => setSel(c)}
                  className="card p-5 hover:shadow-md transition-all cursor-pointer">
                  <div className="flex justify-between mb-3">
                    <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full ${tipo_colors[c.tipo]??'bg-gray-100'}`}>{c.tipo?.toUpperCase()}</span>
                    <span className={`text-xs font-medium ${dias<=5?'text-red-500':'text-gray-400'}`}>{dias>0?`Cierra en ${dias} días`:'Cerrada'}</span>
                  </div>
                  <h3 className="font-semibold text-gray-800 mb-1">{c.titulo}</h3>
                  <p className="text-sm text-gray-500 mb-3 line-clamp-2">{c.descripcion}</p>
                  <div className="flex items-center gap-4 text-xs text-gray-400">
                    <span><i className="ti ti-building mr-1" />{c.area}</span>
                    <span><i className="ti ti-currency-dollar mr-1" />S/ {c.remuneracion?.toLocaleString()}</span>
                    <span><i className="ti ti-users mr-1" />{c.vacantes} vacante(s)</span>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
      {sel && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40" onClick={() => setSel(null)}>
          <div className="bg-white rounded-2xl shadow-modal w-full max-w-lg p-6 max-h-[85vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <div className="flex justify-between mb-3">
              <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full ${tipo_colors[sel.tipo]??''}`}>{sel.tipo?.toUpperCase()}</span>
              <button onClick={() => setSel(null)}><i className="ti ti-x text-gray-400" /></button>
            </div>
            <h2 className="font-bold text-lg text-gray-800 mb-1">{sel.titulo}</h2>
            <p className="text-gray-500 text-sm mb-4">{sel.descripcion}</p>
            <div className="space-y-2 mb-4">
              {[['Área',sel.area],['Cargo',sel.cargo],['Remuneración',`S/ ${sel.remuneracion?.toLocaleString()}`],['Vacantes',sel.vacantes],['Cierre',new Date(sel.fecha_cierre).toLocaleDateString('es-PE')]].map(([k,v]) => (
                <div key={k} className="flex justify-between text-sm"><span className="text-gray-500">{k}:</span><span className="font-medium">{v}</span></div>
              ))}
            </div>
            <div className="mb-4"><div className="text-sm font-semibold mb-1">Requisitos:</div><p className="text-sm text-gray-600">{sel.requisitos}</p></div>
            <button onClick={() => { setSel(null); user ? navigate(`/cliente/convocatorias/${sel.id}/postular`) : navigate('/login') }}
              className="btn-primary w-full justify-center">
              <i className="ti ti-send" />{user ? 'Postular ahora' : 'Iniciar sesión para postular'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export function Transparencia() {
  return <div className="min-h-screen bg-gray-50"><PublicNavbar /><div className="max-w-4xl mx-auto px-6 pt-28 pb-16 text-center"><h1 className="text-3xl font-bold text-primary mb-4">Transparencia</h1><p className="text-gray-500">Portal de transparencia y acceso a la información pública.</p></div></div>
}
export function Contacto() {
  return <div className="min-h-screen bg-gray-50"><PublicNavbar /><div className="max-w-4xl mx-auto px-6 pt-28 pb-16 text-center"><h1 className="text-3xl font-bold text-primary mb-4">Contacto</h1><p className="text-gray-500">Plaza de Armas s/n, Yau — (01) 234-5678 — municipalidad@yau.gob.pe</p></div></div>
}
export function FAQ() {
  const items = [
    { q:'¿Cómo inicio un trámite?', r:'Regístrate, inicia sesión y selecciona el tipo de trámite.' },
    { q:'¿Cuánto tiempo tarda mi trámite?', r:'Depende del tipo. El sistema ML asigna prioridad automáticamente.' },
    { q:'¿Cómo sé el estado de mi trámite?', r:'Desde tu panel puedes ver el estado en tiempo real.' },
    { q:'¿Qué documentos debo adjuntar?', r:'Cada tipo indica sus requisitos. Se aceptan PDF, JPG y PNG.' },
  ]
  return (
    <div className="min-h-screen bg-gray-50"><PublicNavbar />
      <div className="max-w-3xl mx-auto px-6 pt-28 pb-16">
        <h1 className="text-3xl font-bold text-primary text-center mb-10">Preguntas Frecuentes</h1>
        <div className="space-y-3">
          {items.map((item,i) => (
            <div key={i} className="card p-5">
              <div className="font-semibold text-gray-800 mb-1">{item.q}</div>
              <div className="text-gray-500 text-sm">{item.r}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
