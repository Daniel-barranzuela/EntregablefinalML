import { useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'

const nav = [
  { path:'/cliente/dashboard',          label:'Mi Dashboard',        icon:'ti-layout-dashboard' },
  { path:'/cliente/tramites',           label:'Mis Trámites',        icon:'ti-files' },
  { path:'/cliente/nuevo-tramite',      label:'Nuevo Trámite',       icon:'ti-file-plus' },
  { path:'/cliente/convocatorias',      label:'Convocatorias',       icon:'ti-briefcase' },
  { path:'/cliente/mis-postulaciones',  label:'Mis Postulaciones',   icon:'ti-send' },
  { path:'/cliente/notificaciones',     label:'Notificaciones',      icon:'ti-bell' },
]

export default function ClienteSidebar() {
  const { user, logout } = useAuth()
  const { pathname }     = useLocation()
  const navigate         = useNavigate()

  return (
    <aside className="w-52 lg:w-56 bg-primary flex-shrink-0 flex flex-col fixed top-14 left-0 bottom-0 z-30 overflow-y-auto">
      {/* Logo */}
      <div className="px-4 py-4 border-b border-white/10 cursor-pointer" onClick={() => navigate('/')}>
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 bg-accent rounded-lg flex items-center justify-center font-bold text-white text-sm">M</div>
          <div>
            <div className="text-white text-xs font-bold">Portal Ciudadano</div>
            <div className="text-white/40 text-[10px]">Municipalidad Yau</div>
          </div>
        </div>
      </div>

      {/* Usuario */}
      <div className="px-4 py-3 border-b border-white/10">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 bg-white/10 rounded-full flex items-center justify-center text-white font-semibold text-xs">
            {user?.nombres?.[0]??'C'}
          </div>
          <div className="min-w-0">
            <div className="text-white text-xs font-medium truncate">{user?.nombres}</div>
            <div className="text-white/40 text-[10px]">Ciudadano</div>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 py-3 px-2 space-y-0.5">
        {nav.map(item => (
          <div key={item.path}
            className={`nav-item ${pathname===item.path?'active':''}`}
            onClick={() => navigate(item.path)}>
            <i className={`ti ${item.icon} text-base flex-shrink-0`} />
            <span className="text-sm truncate">{item.label}</span>
          </div>
        ))}
      </nav>

      {/* Footer */}
      <div className="p-3 border-t border-white/10 space-y-0.5">
        <div className="nav-item cursor-pointer" onClick={() => navigate('/')}>
          <i className="ti ti-world text-base" /><span className="text-sm">Portal Público</span>
        </div>
        <div className="nav-item text-red-400 hover:text-red-300 hover:bg-red-500/10 cursor-pointer" onClick={logout}>
          <i className="ti ti-logout text-base" /><span className="text-sm">Cerrar Sesión</span>
        </div>
      </div>
    </aside>
  )
}
