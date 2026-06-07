import { useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'

const nav = [
  { section:'Principal', items:[
    { path:'/admin/dashboard',    label:'Dashboard',         icon:'ti-chart-dots' },
    { path:'/admin/tramites',     label:'Trámites',          icon:'ti-files' },
    { path:'/admin/usuarios',     label:'Usuarios',          icon:'ti-users' },
  ]},
  { section:'Convocatorias', items:[
    { path:'/admin/convocatorias',label:'Convocatorias',     icon:'ti-briefcase' },
  ]},
  { section:'Sistema ML', items:[
    { path:'/admin/modelo',       label:'Modelo Predictivo', icon:'ti-brain' },
    { path:'/admin/reportes',     label:'Reportes',          icon:'ti-chart-bar' },
  ]},
]

export default function AdminSidebar() {
  const { user, logout } = useAuth()
  const { pathname }     = useLocation()
  const navigate         = useNavigate()

  return (
    <aside className="w-56 lg:w-60 bg-primary flex-shrink-0 flex flex-col fixed top-14 left-0 bottom-0 z-30 overflow-y-auto">
      {/* Logo */}
      <div className="px-4 py-4 border-b border-white/10 cursor-pointer" onClick={() => navigate('/')}>
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 bg-accent rounded-lg flex items-center justify-center font-bold text-white text-sm shadow-md">M</div>
          <div>
            <div className="text-white text-xs font-bold leading-tight">Panel Admin</div>
            <div className="text-white/40 text-[10px]">Municipalidad Yau</div>
          </div>
        </div>
      </div>

      {/* Usuario */}
      <div className="px-4 py-3 border-b border-white/10">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 bg-white/10 rounded-full flex items-center justify-center text-white font-semibold text-xs">
            {user?.nombres?.[0]??'A'}
          </div>
          <div className="min-w-0">
            <div className="text-white text-xs font-medium truncate">{user?.nombres}</div>
            <div className="text-white/40 text-[10px]">Administrador</div>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 py-3 px-2 space-y-0.5">
        {nav.map(section => (
          <div key={section.section} className="mb-2">
            <div className="text-[10px] font-bold text-white/30 uppercase tracking-widest px-3 mb-1">
              {section.section}
            </div>
            {section.items.map(item => (
              <div key={item.path}
                className={`nav-item ${pathname.startsWith(item.path)?'active':''}`}
                onClick={() => navigate(item.path)}>
                <i className={`ti ${item.icon} text-base flex-shrink-0`} />
                <span className="text-sm truncate">{item.label}</span>
              </div>
            ))}
          </div>
        ))}
      </nav>

      {/* Footer */}
      <div className="p-3 border-t border-white/10 space-y-0.5">
        <div className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-white/40">
          <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
          ML Engine activo
        </div>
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
