import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { useTheme } from '../../context/ThemeContext'
import { notifAPI, authAPI } from '../../services/api'
import { Alert } from '../ui'

// ── Reloj en tiempo real ──────────────────────────
function RelojActual() {
  const [now, setNow] = useState(new Date())
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(t)
  }, [])
  const fecha = now.toLocaleDateString('es-PE', { weekday:'short', day:'2-digit', month:'short', year:'numeric' })
  const hora  = now.toLocaleTimeString('es-PE', { hour:'2-digit', minute:'2-digit', second:'2-digit' })
  return (
    <div className="hidden md:flex flex-col items-center">
      <div className="text-xs font-mono font-bold text-gray-700 dark:text-gray-200">{hora}</div>
      <div className="text-[10px] text-gray-400 dark:text-gray-500 capitalize">{fecha}</div>
    </div>
  )
}

// ── Modal Notificaciones ──────────────────────────
function ModalNotificaciones({ open, onClose, notifs, onLeer, onLeerTodas, navigate }) {
  if (!open) return null
  const tipoStyles = {
    success: 'bg-green-50 dark:bg-green-900/30 border-green-200 dark:border-green-700',
    warning: 'bg-amber-50 dark:bg-amber-900/30 border-amber-200 dark:border-amber-700',
    error:   'bg-red-50 dark:bg-red-900/30 border-red-200 dark:border-red-700',
    info:    'bg-blue-50 dark:bg-blue-900/30 border-blue-200 dark:border-blue-700',
  }
  const tipoIcons = { success:'ti-check text-green-500', warning:'ti-alert-triangle text-amber-500', error:'ti-alert-circle text-red-500', info:'ti-info-circle text-blue-500' }

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-end pt-16 pr-4 md:pr-6" onClick={onClose}>
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-modal w-full max-w-sm border border-gray-200 dark:border-gray-700 scale-in"
           onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100 dark:border-gray-700">
          <div className="font-semibold text-gray-800 dark:text-white flex items-center gap-2">
            <i className="ti ti-bell text-primary" />
            Notificaciones
            {notifs.filter(n=>!n.leida).length > 0 && (
              <span className="bg-red-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                {notifs.filter(n=>!n.leida).length}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            {notifs.some(n=>!n.leida) && (
              <button onClick={onLeerTodas} className="text-xs text-primary-light hover:underline">
                Leer todas
              </button>
            )}
            <button onClick={onClose} className="w-6 h-6 flex items-center justify-center rounded hover:bg-gray-100 dark:hover:bg-gray-700">
              <i className="ti ti-x text-gray-400 text-sm" />
            </button>
          </div>
        </div>
        <div className="max-h-80 overflow-y-auto">
          {notifs.length === 0 ? (
            <div className="text-center py-8 text-gray-400 dark:text-gray-500">
              <i className="ti ti-bell-off text-3xl block mb-2" />
              <div className="text-sm">Sin notificaciones</div>
            </div>
          ) : (
            notifs.slice(0,8).map(n => (
              <div key={n.id}
                className={`flex items-start gap-3 p-3 border-b border-gray-50 dark:border-gray-700 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors ${n.leida?'opacity-60':''}`}
                onClick={() => { onLeer(n.id); onClose() }}>
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 border ${tipoStyles[n.tipo]??tipoStyles.info}`}>
                  <i className={`ti ${tipoIcons[n.tipo]??'ti-bell text-blue-500'} text-sm`} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-semibold text-gray-800 dark:text-white">{n.titulo}</div>
                  <div className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5 line-clamp-2">{n.mensaje}</div>
                  <div className="text-[10px] text-gray-400 dark:text-gray-500 mt-1">
                    {new Date(n.creado_en).toLocaleString('es-PE',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'})}
                  </div>
                </div>
                {!n.leida && <div className="w-2 h-2 bg-primary-light rounded-full mt-1 flex-shrink-0" />}
              </div>
            ))
          )}
        </div>
        <div className="px-4 py-2.5 border-t border-gray-100 dark:border-gray-700">
          <button onClick={() => { navigate('/cliente/notificaciones'); onClose() }}
            className="text-xs text-primary-light hover:underline w-full text-center">
            Ver todas las notificaciones →
          </button>
        </div>
      </div>
    </div>
  )
}

// ── Modal Perfil / Configuración ──────────────────
function ModalPerfil({ open, onClose, user, isAdmin }) {
  const [tab, setTab]      = useState('perfil')
  const [form, setForm]    = useState({ nombres:'', apellidos:'', telefono:'', direccion:'', password:'' })
  const [saving, setSaving] = useState(false)
  const [msg, setMsg]      = useState(null)
  const set = (k,v) => setForm(p=>({...p,[k]:v}))

  useEffect(() => {
    if (user && open) {
      const parts = (user.nombres||'').split(' ')
      setForm({ nombres: parts[0]||'', apellidos: parts.slice(1).join(' ')||'', telefono:'', direccion:'', password:'' })
      setMsg(null)
    }
  }, [user, open])

  const guardar = async () => {
    setSaving(true); setMsg(null)
    const payload = {}
    if (form.nombres)   payload.nombres   = form.nombres
    if (form.apellidos) payload.apellidos = form.apellidos
    if (form.telefono)  payload.telefono  = form.telefono
    if (form.direccion) payload.direccion = form.direccion
    if (form.password && form.password.length >= 6) payload.password = form.password
    try {
      await authAPI.update(payload)
      setMsg({ tipo:'success', texto:'Perfil actualizado correctamente.' })
    } catch { setMsg({ tipo:'error', texto:'Error al actualizar.' }) }
    finally { setSaving(false) }
  }

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-end pt-16 pr-4 md:pr-6" onClick={onClose}>
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-modal w-full max-w-sm border border-gray-200 dark:border-gray-700 scale-in"
           onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100 dark:border-gray-700">
          <div className="font-semibold text-gray-800 dark:text-white flex items-center gap-2">
            <i className="ti ti-settings text-primary" /> Configuración
          </div>
          <button onClick={onClose} className="w-6 h-6 flex items-center justify-center rounded hover:bg-gray-100 dark:hover:bg-gray-700">
            <i className="ti ti-x text-gray-400 text-sm" />
          </button>
        </div>

        {/* Avatar */}
        <div className="px-4 pt-4 pb-3 flex items-center gap-3 border-b border-gray-100 dark:border-gray-700">
          <div className="w-12 h-12 bg-primary/10 dark:bg-primary/20 rounded-xl flex items-center justify-center text-primary font-bold text-xl">
            {user?.nombres?.[0]??'U'}
          </div>
          <div>
            <div className="font-semibold text-gray-800 dark:text-white text-sm">{user?.nombres}</div>
            <div className="text-xs text-gray-400 dark:text-gray-500">{user?.id && `ID: ${user.id}`}</div>
            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${user?.rol==='admin'?'bg-purple-100 dark:bg-purple-900/40 text-purple-700 dark:text-purple-400':'bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-400'}`}>
              {user?.rol?.toUpperCase()}
            </span>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-gray-100 dark:border-gray-700">
          {['perfil','seguridad'].map(t => (
            <button key={t} onClick={() => setTab(t)}
              className={`flex-1 py-2.5 text-xs font-semibold transition-all capitalize
                ${tab===t ? 'text-primary border-b-2 border-primary' : 'text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300'}`}>
              {t === 'perfil' ? 'Mi Perfil' : 'Seguridad'}
            </button>
          ))}
        </div>

        <div className="p-4 space-y-3 max-h-72 overflow-y-auto">
          {msg && <Alert tipo={msg.tipo}>{msg.texto}</Alert>}
          {tab === 'perfil' && (
            <>
              {[['nombres','Nombres'],['apellidos','Apellidos'],['telefono','Teléfono'],['direccion','Dirección']].map(([k,l]) => (
                <div key={k}>
                  <label className="label">{l}</label>
                  <input className="input text-sm" placeholder={l} value={form[k]} onChange={e => set(k,e.target.value)} />
                </div>
              ))}
              {/* Solo admin ve su rol */}
              {isAdmin && (
                <div>
                  <label className="label">Rol</label>
                  <input className="input text-sm bg-gray-50 dark:bg-gray-700 cursor-not-allowed" value={user?.rol?.toUpperCase()} readOnly />
                </div>
              )}
            </>
          )}
          {tab === 'seguridad' && (
            <div>
              <label className="label">Nueva Contraseña</label>
              <input type="password" className="input text-sm" placeholder="Mínimo 6 caracteres"
                value={form.password} onChange={e => set('password',e.target.value)} minLength={6} />
              <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">Deja vacío para no cambiar.</p>
            </div>
          )}
        </div>

        <div className="px-4 pb-4">
          <button onClick={guardar} disabled={saving}
            className="btn-primary w-full justify-center py-2">
            <i className={`ti ${saving?'ti-loader animate-spin':'ti-device-floppy'}`} />
            {saving ? 'Guardando...' : 'Guardar Cambios'}
          </button>
        </div>
      </div>
    </div>
  )
}

// ── Header Principal ──────────────────────────────
export default function AppHeader({ titulo, adminMode = false }) {
  const { user, logout } = useAuth()
  const { dark, toggle } = useTheme()
  const navigate = useNavigate()
  const [notifs, setNotifs]       = useState([])
  const [showNotif, setShowNotif] = useState(false)
  const [showPerfil, setShowPerfil] = useState(false)

  useEffect(() => {
    notifAPI.listar().then(setNotifs).catch(() => {})
    const interval = setInterval(() => {
      notifAPI.listar().then(setNotifs).catch(() => {})
    }, 30000)
    return () => clearInterval(interval)
  }, [])

  const noLeidas = notifs.filter(n => !n.leida).length

  const leer = async (id) => {
    await notifAPI.leer(id).catch(() => {})
    setNotifs(p => p.map(n => n.id===id ? {...n,leida:true} : n))
  }
  const leerTodas = async () => {
    await notifAPI.leerTodas().catch(() => {})
    setNotifs(p => p.map(n => ({...n,leida:true})))
  }

  return (
    <>
      <header className="fixed top-0 left-0 right-0 z-40 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 h-14 flex items-center px-4 md:px-6">
        {/* Título izquierda */}
        <div className="flex-1 min-w-0">
          <span className="text-sm font-semibold text-gray-800 dark:text-white truncate">{titulo}</span>
        </div>

        {/* Centro: reloj */}
        <div className="flex-1 flex justify-center">
          <RelojActual />
        </div>

        {/* Derecha: acciones */}
        <div className="flex-1 flex items-center justify-end gap-1 md:gap-2">
          {/* Toggle dark/light */}
          <button onClick={toggle}
            className="w-9 h-9 flex items-center justify-center rounded-xl hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
            title={dark ? 'Tema claro' : 'Tema oscuro'}>
            <i className={`ti ${dark?'ti-sun text-amber-400':'ti-moon text-gray-500'} text-lg`} />
          </button>

          {/* Campana notificaciones */}
          <button onClick={() => { setShowNotif(p=>!p); setShowPerfil(false) }}
            className="relative w-9 h-9 flex items-center justify-center rounded-xl hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
            title="Notificaciones">
            <i className="ti ti-bell text-gray-500 dark:text-gray-400 text-lg" />
            {noLeidas > 0 && (
              <span className="absolute top-1 right-1 w-4 h-4 bg-red-500 text-white text-[9px] font-bold rounded-full flex items-center justify-center">
                {noLeidas > 9 ? '9+' : noLeidas}
              </span>
            )}
          </button>

          {/* Configuración / Perfil */}
          <button onClick={() => { setShowPerfil(p=>!p); setShowNotif(false) }}
            className="relative w-9 h-9 flex items-center justify-center rounded-xl hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
            title="Configuración">
            <i className="ti ti-settings text-gray-500 dark:text-gray-400 text-lg" />
          </button>

          {/* Separador */}
          <div className="hidden md:block w-px h-6 bg-gray-200 dark:bg-gray-600 mx-1" />

          {/* Avatar + nombre */}
          <div className="hidden md:flex items-center gap-2">
            <div className="w-8 h-8 bg-primary/10 dark:bg-primary/20 rounded-full flex items-center justify-center text-primary font-bold text-sm">
              {user?.nombres?.[0]??'U'}
            </div>
            <div className="hidden lg:block">
              <div className="text-xs font-semibold text-gray-800 dark:text-white leading-tight max-w-[100px] truncate">{user?.nombres}</div>
              <div className={`text-[10px] font-bold ${user?.rol==='admin'?'text-purple-500':'text-blue-500'}`}>{user?.rol?.toUpperCase()}</div>
            </div>
          </div>

          {/* Logout */}
          <button onClick={logout}
            className="hidden md:flex w-9 h-9 items-center justify-center rounded-xl hover:bg-red-50 dark:hover:bg-red-900/20 text-red-400 hover:text-red-600 transition-colors"
            title="Cerrar sesión">
            <i className="ti ti-logout text-lg" />
          </button>
        </div>
      </header>

      {/* Modales */}
      <ModalNotificaciones
        open={showNotif} onClose={() => setShowNotif(false)}
        notifs={notifs} onLeer={leer} onLeerTodas={leerTodas} navigate={navigate}
      />
      <ModalPerfil
        open={showPerfil} onClose={() => setShowPerfil(false)}
        user={user} isAdmin={adminMode}
      />
    </>
  )
}
