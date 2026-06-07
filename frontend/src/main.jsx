import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import './index.css'

import { AuthProvider, useAuth } from './context/AuthContext'
import { ThemeProvider } from './context/ThemeContext'

// Páginas públicas
import Inicio from './pages/public/Inicio'
import {
  TramitesPublico, ConvocatoriasPublico,
  Transparencia, Contacto, FAQ
} from './pages/public/PublicPages'

// Auth - páginas independientes sin navbar
import { Login, Registro } from './pages/public/AuthPages'

// Admin
import AdminDashboard from './pages/admin/AdminDashboard'
import {
  AdminTramites, AdminUsuarios,
  AdminConvocatorias, AdminRanking,
  AdminModelo, AdminReportes
} from './pages/admin/AdminPages'

// Cliente
import {
  ClienteDashboard, ClienteTramites, ClienteNuevoTramite,
  ClienteConvocatorias, ClientePostular,
  ClienteNotificaciones, ClientePerfil,
  ClienteMisPostulaciones
} from './pages/cliente/ClientePages'

// ── Guards ────────────────────────────────────────
function RequireAuth({ children, role }) {
  const { user, loading } = useAuth()
  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-950">
      <div className="flex flex-col items-center gap-3">
        <i className="ti ti-loader animate-spin text-primary text-4xl" />
        <span className="text-sm text-gray-400 dark:text-gray-500">Cargando...</span>
      </div>
    </div>
  )
  if (!user) return <Navigate to="/login" replace />
  if (role && user.rol !== role) {
    // Cliente intenta acceder a ruta admin → redirigir a su dashboard
    return <Navigate to={user.rol === 'admin' ? '/admin/dashboard' : '/cliente/dashboard'} replace />
  }
  return children
}

function RedirectIfAuth({ children }) {
  const { user, loading } = useAuth()
  if (loading) return null
  if (user) return <Navigate to={user.rol === 'admin' ? '/admin/dashboard' : '/cliente/dashboard'} replace />
  return children
}

// ── App ───────────────────────────────────────────
function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* ── Públicas ─────────────────────────── */}
        <Route path="/"              element={<Inicio />} />
        <Route path="/tramites"      element={<TramitesPublico />} />
        <Route path="/convocatorias" element={<ConvocatoriasPublico />} />
        <Route path="/transparencia" element={<Transparencia />} />
        <Route path="/contacto"      element={<Contacto />} />
        <Route path="/faq"           element={<FAQ />} />

        {/* ── Auth (sin navbar) ────────────────── */}
        <Route path="/login"    element={<RedirectIfAuth><Login /></RedirectIfAuth>} />
        <Route path="/registro" element={<RedirectIfAuth><Registro /></RedirectIfAuth>} />

        {/* ── Admin (solo rol admin) ───────────── */}
        <Route path="/admin/dashboard"
          element={<RequireAuth role="admin"><AdminDashboard /></RequireAuth>} />
        <Route path="/admin/tramites"
          element={<RequireAuth role="admin"><AdminTramites /></RequireAuth>} />
        <Route path="/admin/usuarios"
          element={<RequireAuth role="admin"><AdminUsuarios /></RequireAuth>} />
        <Route path="/admin/convocatorias"
          element={<RequireAuth role="admin"><AdminConvocatorias /></RequireAuth>} />
        <Route path="/admin/convocatorias/:id/ranking"
          element={<RequireAuth role="admin"><AdminRanking /></RequireAuth>} />
        <Route path="/admin/modelo"
          element={<RequireAuth role="admin"><AdminModelo /></RequireAuth>} />
        <Route path="/admin/reportes"
          element={<RequireAuth role="admin"><AdminReportes /></RequireAuth>} />

        {/* ── Cliente (solo rol cliente) ───────── */}
        <Route path="/cliente/dashboard"
          element={<RequireAuth role="cliente"><ClienteDashboard /></RequireAuth>} />
        <Route path="/cliente/tramites"
          element={<RequireAuth role="cliente"><ClienteTramites /></RequireAuth>} />
        <Route path="/cliente/nuevo-tramite"
          element={<RequireAuth role="cliente"><ClienteNuevoTramite /></RequireAuth>} />
        <Route path="/cliente/convocatorias"
          element={<RequireAuth role="cliente"><ClienteConvocatorias /></RequireAuth>} />
        <Route path="/cliente/convocatorias/:id/postular"
          element={<RequireAuth role="cliente"><ClientePostular /></RequireAuth>} />
        <Route path="/cliente/notificaciones"
          element={<RequireAuth role="cliente"><ClienteNotificaciones /></RequireAuth>} />
        <Route path="/cliente/perfil"
          element={<RequireAuth role="cliente"><ClientePerfil /></RequireAuth>} />
        <Route path="/cliente/mis-postulaciones"
          element={<RequireAuth role="cliente"><ClienteMisPostulaciones /></RequireAuth>} />

        {/* ── Fallback ─────────────────────────── */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ThemeProvider>
      <AuthProvider>
        <App />
      </AuthProvider>
    </ThemeProvider>
  </React.StrictMode>
)
