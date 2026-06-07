import AdminSidebar from './AdminSidebar'
import ClienteSidebar from './ClienteSidebar'
import AppHeader from './AppHeader'
import { useLocation } from 'react-router-dom'

// Mapa de títulos por ruta
const TITLES_ADMIN = {
  '/admin/dashboard':    'Dashboard Administrativo',
  '/admin/tramites':     'Gestión de Trámites',
  '/admin/usuarios':     'Gestión de Usuarios',
  '/admin/convocatorias':'Convocatorias Laborales',
  '/admin/modelo':       'Modelo Predictivo ML',
  '/admin/reportes':     'Reportes y Exportaciones',
}
const TITLES_CLIENTE = {
  '/cliente/dashboard':      'Mi Dashboard',
  '/cliente/tramites':       'Mis Trámites',
  '/cliente/nuevo-tramite':  'Nuevo Trámite',
  '/cliente/convocatorias':  'Convocatorias',
  '/cliente/notificaciones': 'Notificaciones',
  '/cliente/perfil':         'Mi Perfil',
}

export function AdminLayout({ children }) {
  const { pathname } = useLocation()
  const titulo = Object.entries(TITLES_ADMIN).find(([k]) => pathname.startsWith(k))?.[1] ?? 'Administración'

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <AppHeader titulo={titulo} adminMode={true} />
      <AdminSidebar />
      {/* Contenido: margen para header (top-14) y sidebar (left-56 lg:left-60) */}
      <main className="pt-14 ml-56 lg:ml-60 min-h-screen">
        <div className="p-4 md:p-6">
          {children}
        </div>
      </main>
    </div>
  )
}

export function ClienteLayout({ children }) {
  const { pathname } = useLocation()
  const titulo = Object.entries(TITLES_CLIENTE).find(([k]) => pathname.startsWith(k))?.[1] ?? 'Portal Ciudadano'

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <AppHeader titulo={titulo} adminMode={false} />
      <ClienteSidebar />
      {/* Contenido: margen para header (top-14) y sidebar (left-52 lg:left-56) */}
      <main className="pt-14 ml-52 lg:ml-56 min-h-screen">
        <div className="p-4 md:p-6">
          {children}
        </div>
      </main>
    </div>
  )
}
