import { useState } from 'react'
import { flushSync } from 'react-dom'
import { useNavigate, Link } from 'react-router-dom'
import { authAPI } from '../../services/api'
import { useAuth } from '../../context/AuthContext'
import { useTheme } from '../../context/ThemeContext'
import { Alert } from '../../components/ui'

// ── Fondo decorativo compartido ───────────────────
function AuthBackground() {
  return (
    <div className="fixed inset-0 -z-10">
      <div className="absolute inset-0 bg-gradient-to-br from-primary via-primary-light to-primary-dark" />
      <div className="absolute inset-0 opacity-10"
           style={{backgroundImage:'radial-gradient(circle at 20% 50%, white 1px, transparent 1px),radial-gradient(circle at 80% 20%, white 1px, transparent 1px)',backgroundSize:'40px 40px'}} />
      <div className="absolute top-0 right-0 w-96 h-96 bg-accent/20 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />
      <div className="absolute bottom-0 left-0 w-96 h-96 bg-primary-light/30 rounded-full blur-3xl translate-y-1/2 -translate-x-1/2" />
    </div>
  )
}

// ── Botón toggle dark/light ───────────────────────
function ThemeToggle() {
  const { dark, toggle } = useTheme()
  return (
    <button onClick={toggle}
      className="absolute top-4 right-4 w-9 h-9 flex items-center justify-center rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors"
      title={dark?'Tema claro':'Tema oscuro'}>
      <i className={`ti ${dark?'ti-sun':'ti-moon'} text-lg`} />
    </button>
  )
}

// ══════════════════════════════════════════════════
// LOGIN
// ══════════════════════════════════════════════════
export function Login() {
  const [form, setForm]   = useState({ correo:'', password:'' })
  const [loading, setLoad] = useState(false)
  const [error, setError]  = useState('')
  const [show, setShow]    = useState(false)
  const { login }          = useAuth()
  const navigate           = useNavigate()

  const submit = async e => {
    e.preventDefault(); setError(''); setLoad(true)
    try {
      const data = await authAPI.login(form)
      flushSync(() => login(data))
      navigate(data.rol==='admin' ? '/admin/dashboard' : '/cliente/dashboard', { replace:true })
    } catch(err) {
      setError(err.response?.data?.detail || 'Correo o contraseña incorrectos.')
    } finally { setLoad(false) }
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 relative">
      <AuthBackground />
      <ThemeToggle />

      <div className="w-full max-w-md fade-in">
        {/* Logo */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-white/15 backdrop-blur-sm rounded-2xl mb-3 border border-white/20">
            <span className="text-white font-bold text-2xl">M</span>
          </div>
          <h1 className="text-white font-bold text-xl">Municipalidad Provincial de Yau</h1>
          <p className="text-white/60 text-sm mt-1">Sistema de Gestión Municipal</p>
        </div>

        {/* Card */}
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-modal p-7">
          <h2 className="text-lg font-bold text-gray-800 dark:text-white mb-1">Iniciar Sesión</h2>
          <p className="text-gray-500 dark:text-gray-400 text-sm mb-5">Ingresa con tu cuenta para continuar</p>

          {error && <div className="mb-4"><Alert tipo="error">{error}</Alert></div>}

          <form onSubmit={submit} className="space-y-4">
            <div>
              <label className="label">Correo electrónico</label>
              <div className="relative">
                <i className="ti ti-mail absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm" />
                <input type="email" className="input pl-9" placeholder="correo@ejemplo.com"
                  value={form.correo} onChange={e=>setForm({...form,correo:e.target.value})} required />
              </div>
            </div>
            <div>
              <label className="label">Contraseña</label>
              <div className="relative">
                <i className="ti ti-key absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm" />
                <input type={show?'text':'password'} className="input pl-9 pr-10" placeholder="••••••••"
                  value={form.password} onChange={e=>setForm({...form,password:e.target.value})} required />
                <button type="button" onClick={()=>setShow(p=>!p)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300">
                  <i className={`ti ${show?'ti-eye-off':'ti-eye'} text-sm`} />
                </button>
              </div>
            </div>
            <button type="submit" disabled={loading}
              className="btn-primary w-full justify-center py-3 mt-2 text-base">
              <i className={`ti ${loading?'ti-loader animate-spin':'ti-login'}`} />
              {loading ? 'Ingresando...' : 'Iniciar Sesión'}
            </button>
          </form>

          <div className="mt-5 text-center text-sm text-gray-500 dark:text-gray-400">
            ¿No tienes cuenta?{' '}
            <Link to="/registro" className="text-primary-light dark:text-blue-400 font-semibold hover:underline">
              Regístrate aquí
            </Link>
          </div>

          <Link to="/" className="mt-3 flex items-center justify-center gap-1 text-xs text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300 transition-colors">
            <i className="ti ti-arrow-left text-xs" /> Volver al portal público
          </Link>

          {/* Demo credentials */}
          <div className="mt-5 p-3 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-700/50 rounded-xl">
            <div className="text-xs font-bold text-blue-700 dark:text-blue-400 mb-1.5">
              <i className="ti ti-info-circle mr-1" />Cuentas de prueba:
            </div>
            <div className="space-y-1 text-xs text-blue-700 dark:text-blue-400">
              <div className="flex items-center gap-2">
                <span className="bg-purple-100 dark:bg-purple-900/40 text-purple-700 dark:text-purple-400 font-bold px-1.5 py-0.5 rounded text-[10px]">ADMIN</span>
                <button type="button" onClick={()=>setForm({correo:'admin@municipalidadyau.gob.pe',password:'Admin123!'})}
                  className="hover:underline text-left">admin@municipalidadyau.gob.pe</button>
              </div>
              <div className="flex items-center gap-2">
                <span className="bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-400 font-bold px-1.5 py-0.5 rounded text-[10px]">CLIENTE</span>
                <button type="button" onClick={()=>setForm({correo:'c.quispe@gmail.com',password:'Cliente123!'})}
                  className="hover:underline text-left">c.quispe@gmail.com</button>
              </div>
              <div className="text-[10px] text-blue-500 dark:text-blue-500 mt-1">Haz clic en el correo para autocompletar · Contraseña: Admin123! o Cliente123!</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

// ══════════════════════════════════════════════════
// REGISTRO
// ══════════════════════════════════════════════════
export function Registro() {
  const [form, setForm] = useState({ nombres:'', apellidos:'', dni:'', correo:'', telefono:'', direccion:'', password:'', confirmar:'' })
  const [loading, setLoad] = useState(false)
  const [error, setError]  = useState('')
  const [ok, setOk]        = useState(false)
  const navigate           = useNavigate()
  const set = (k,v) => setForm(p=>({...p,[k]:v}))

  const submit = async e => {
    e.preventDefault(); setError('')
    if (form.password !== form.confirmar) { setError('Las contraseñas no coinciden.'); return }
    if (form.dni.length !== 8) { setError('El DNI debe tener 8 dígitos.'); return }
    if (form.password.length < 6) { setError('La contraseña debe tener al menos 6 caracteres.'); return }
    setLoad(true)
    try {
      await authAPI.registro({ nombres:form.nombres, apellidos:form.apellidos, dni:form.dni, correo:form.correo, telefono:form.telefono, direccion:form.direccion, password:form.password })
      setOk(true)
    } catch(err) {
      setError(err.response?.data?.detail || 'Error al crear la cuenta.')
    } finally { setLoad(false) }
  }

  if (ok) return (
    <div className="min-h-screen flex items-center justify-center px-4 relative">
      <AuthBackground />
      <ThemeToggle />
      <div className="w-full max-w-sm fade-in">
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-modal p-8 text-center">
          <div className="w-16 h-16 bg-green-100 dark:bg-green-900/40 rounded-full flex items-center justify-center mx-auto mb-4">
            <i className="ti ti-check text-green-600 dark:text-green-400 text-3xl" />
          </div>
          <h2 className="text-xl font-bold text-gray-800 dark:text-white mb-2">¡Cuenta creada!</h2>
          <p className="text-gray-500 dark:text-gray-400 text-sm mb-5">Tu cuenta fue registrada exitosamente. Ya puedes iniciar sesión.</p>
          <button onClick={() => navigate('/login')} className="btn-primary w-full justify-center">
            <i className="ti ti-login" /> Iniciar Sesión
          </button>
        </div>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-8 relative">
      <AuthBackground />
      <ThemeToggle />
      <div className="w-full max-w-lg fade-in">
        {/* Logo */}
        <div className="text-center mb-5">
          <div className="inline-flex items-center justify-center w-14 h-14 bg-white/15 backdrop-blur-sm rounded-2xl mb-3 border border-white/20">
            <span className="text-white font-bold text-xl">M</span>
          </div>
          <h1 className="text-white font-bold text-lg">Municipalidad Provincial de Yau</h1>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-modal p-7">
          <h2 className="text-lg font-bold text-gray-800 dark:text-white mb-1">Crear Cuenta</h2>
          <p className="text-gray-500 dark:text-gray-400 text-sm mb-5">Regístrate como ciudadano para acceder al portal</p>

          {error && <div className="mb-4"><Alert tipo="error">{error}</Alert></div>}

          <form onSubmit={submit}>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[['nombres','Nombres','ti-user','text'],['apellidos','Apellidos','ti-user','text'],['dni','DNI (8 dígitos)','ti-id-badge','text'],['telefono','Teléfono','ti-phone','text']].map(([k,l,ic,tp]) => (
                <div key={k} className="form-group mb-0">
                  <label className="label">{l}</label>
                  <div className="relative">
                    <i className={`ti ${ic} absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm`} />
                    <input className="input pl-9" type={tp} placeholder={l}
                      maxLength={k==='dni'?8:undefined} value={form[k]}
                      onChange={e=>set(k,e.target.value)}
                      required={['nombres','apellidos','dni'].includes(k)} />
                  </div>
                </div>
              ))}
              <div className="sm:col-span-2 form-group mb-0">
                <label className="label">Correo electrónico</label>
                <div className="relative">
                  <i className="ti ti-mail absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm" />
                  <input type="email" className="input pl-9" placeholder="correo@gmail.com"
                    value={form.correo} onChange={e=>set('correo',e.target.value)} required />
                </div>
              </div>
              <div className="sm:col-span-2 form-group mb-0">
                <label className="label">Dirección</label>
                <div className="relative">
                  <i className="ti ti-map-pin absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm" />
                  <input className="input pl-9" placeholder="Jr. Lima 123, Yau"
                    value={form.direccion} onChange={e=>set('direccion',e.target.value)} />
                </div>
              </div>
              {[['password','Contraseña'],['confirmar','Confirmar contraseña']].map(([k,l]) => (
                <div key={k} className="form-group mb-0">
                  <label className="label">{l}</label>
                  <div className="relative">
                    <i className="ti ti-lock absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm" />
                    <input type="password" className="input pl-9" placeholder="••••••••"
                      value={form[k]} onChange={e=>set(k,e.target.value)} minLength={6} required />
                  </div>
                </div>
              ))}
            </div>
            <button type="submit" disabled={loading}
              className="btn-primary w-full justify-center py-3 mt-5">
              <i className={`ti ${loading?'ti-loader animate-spin':'ti-user-plus'}`} />
              {loading ? 'Creando cuenta...' : 'Crear Cuenta'}
            </button>
          </form>

          <div className="mt-4 text-center text-sm text-gray-500 dark:text-gray-400">
            ¿Ya tienes cuenta?{' '}
            <Link to="/login" className="text-primary-light dark:text-blue-400 font-semibold hover:underline">
              Inicia sesión
            </Link>
          </div>
          <Link to="/" className="mt-2 flex items-center justify-center gap-1 text-xs text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300">
            <i className="ti ti-arrow-left text-xs" /> Volver al portal
          </Link>
        </div>
      </div>
    </div>
  )
}
