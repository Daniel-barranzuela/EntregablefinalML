import { useState, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { useTheme } from '../../context/ThemeContext'

const links = [
  { label:'Inicio',             path:'/' },
  { label:'Trámites',           path:'/tramites' },
  { label:'Convocatorias',      path:'/convocatorias' },
  { label:'Transparencia',      path:'/transparencia' },
  { label:'FAQ',                path:'/faq' },
  { label:'Contacto',           path:'/contacto' },
]

export default function PublicNavbar() {
  const { user, logout } = useAuth()
  const { dark, toggle } = useTheme()
  const navigate         = useNavigate()
  const { pathname }     = useLocation()
  const [scrolled, setScrolled] = useState(false)
  const [menu, setMenu]         = useState(false)

  useEffect(() => {
    const fn = () => setScrolled(window.scrollY > 20)
    window.addEventListener('scroll', fn)
    return () => window.removeEventListener('scroll', fn)
  }, [])

  const handleDashboard = () => {
    if (user?.rol === 'admin') navigate('/admin/dashboard')
    else navigate('/cliente/dashboard')
  }

  return (
    <header className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300
      ${scrolled ? 'bg-primary shadow-xl' : 'bg-primary/95 backdrop-blur-sm'}`}>

      {/* Barra superior */}
      <div className="hidden md:flex bg-primary-dark/60 text-white/50 text-[11px] py-1 px-6 items-center justify-between">
        <span><i className="ti ti-map-pin mr-1" />Plaza de Armas s/n, Yau, Lima — Perú</span>
        <span><i className="ti ti-phone mr-1" />(01) 234-5678 &nbsp;|&nbsp;<i className="ti ti-mail mr-1" />municipalidad@yau.gob.pe</span>
      </div>

      <div className="px-4 md:px-6 py-3 flex items-center justify-between max-w-7xl mx-auto gap-3">
        {/* Logo */}
        <div className="flex items-center gap-2.5 cursor-pointer flex-shrink-0" onClick={() => navigate('/')}>
          <div className="w-9 h-9 bg-accent rounded-xl flex items-center justify-center font-bold text-white shadow-md">M</div>
          <div className="hidden sm:block">
            <div className="text-white font-bold text-sm leading-tight">Municipalidad Provincial</div>
            <div className="text-white/50 text-[11px]">de Yau — Lima</div>
          </div>
        </div>

        {/* Nav desktop */}
        <nav className="hidden lg:flex items-center gap-0.5">
          {links.map(l => (
            <button key={l.path} onClick={() => navigate(l.path)}
              className={`px-3 py-2 rounded-lg text-sm transition-all
                ${pathname===l.path ? 'bg-white/15 text-white font-medium' : 'text-white/70 hover:text-white hover:bg-white/10'}`}>
              {l.label}
            </button>
          ))}
        </nav>

        {/* Acciones */}
        <div className="flex items-center gap-2">
          {/* Dark mode toggle */}
          <button onClick={toggle}
            className="w-8 h-8 flex items-center justify-center rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors"
            title={dark?'Tema claro':'Tema oscuro'}>
            <i className={`ti ${dark?'ti-sun text-amber-400':'ti-moon'} text-base`} />
          </button>

          {/* Auth buttons */}
          {user ? (
            <div className="hidden lg:flex items-center gap-2">
              <button onClick={handleDashboard}
                className="flex items-center gap-2 bg-white/10 hover:bg-white/20 text-white text-sm px-3 py-2 rounded-lg transition-all">
                <i className="ti ti-layout-dashboard text-sm" />
                <span className="hidden xl:inline">Mi Panel</span>
              </button>
              <button onClick={logout}
                className="text-white/60 hover:text-white text-sm p-2 rounded-lg hover:bg-white/10 transition-all">
                <i className="ti ti-logout" />
              </button>
            </div>
          ) : (
            <div className="hidden lg:flex items-center gap-2">
              <button onClick={() => navigate('/login')}
                className="text-white/80 hover:text-white text-sm px-4 py-2 rounded-lg hover:bg-white/10 transition-all">
                Ingresar
              </button>
              <button onClick={() => navigate('/registro')}
                className="bg-accent hover:bg-amber-500 text-white text-sm px-4 py-2 rounded-lg transition-all font-medium shadow-sm">
                Registrarse
              </button>
            </div>
          )}

          {/* Mobile hamburger */}
          <button className="lg:hidden w-9 h-9 flex items-center justify-center rounded-lg bg-white/10 text-white"
            onClick={() => setMenu(!menu)}>
            <i className={`ti ${menu?'ti-x':'ti-menu-2'} text-lg`} />
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {menu && (
        <div className="lg:hidden bg-primary-dark/90 backdrop-blur-sm border-t border-white/10 px-4 pb-4">
          {links.map(l => (
            <button key={l.path} onClick={() => { navigate(l.path); setMenu(false) }}
              className={`block w-full text-left py-3 text-sm border-b border-white/5 last:border-none transition-colors
                ${pathname===l.path ? 'text-white font-medium' : 'text-white/70 hover:text-white'}`}>
              {l.label}
            </button>
          ))}
          <div className="flex gap-2 mt-3">
            {user ? (
              <>
                <button onClick={() => { handleDashboard(); setMenu(false) }}
                  className="flex-1 bg-white/10 text-white text-sm py-2.5 rounded-lg font-medium">
                  Mi Panel
                </button>
                <button onClick={() => { logout(); setMenu(false) }}
                  className="bg-red-500/80 text-white text-sm px-4 py-2.5 rounded-lg">
                  Salir
                </button>
              </>
            ) : (
              <>
                <button onClick={() => { navigate('/login'); setMenu(false) }}
                  className="flex-1 bg-white/10 text-white text-sm py-2.5 rounded-lg">
                  Ingresar
                </button>
                <button onClick={() => { navigate('/registro'); setMenu(false) }}
                  className="flex-1 bg-accent text-white text-sm py-2.5 rounded-lg font-medium">
                  Registrarse
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  )
}
