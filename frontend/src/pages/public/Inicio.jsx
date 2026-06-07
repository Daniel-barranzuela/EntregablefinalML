import { useEffect, useState } from 'react'
import { useTheme } from '../../context/ThemeContext'
import { useNavigate } from 'react-router-dom'
import { publicoAPI, noticiaAPI, tramitesAPI } from '../../services/api'
import { useAuth } from '../../context/AuthContext'
import PublicNavbar from '../../components/layout/PublicNavbar'

const SERVICIOS = [
  { icon: 'ti-building-store', titulo: 'Licencias Comerciales', desc: 'Obtén tu licencia de funcionamiento de forma rápida y digital.' },
  { icon: 'ti-home', titulo: 'Catastro y Posesión', desc: 'Certificados de posesión y registros catastrales en línea.' },
  { icon: 'ti-hammer', titulo: 'Permisos de Obra', desc: 'Autoriza tu construcción o ampliación con asistencia digital.' },
  { icon: 'ti-user-check', titulo: 'Registro Civil', desc: 'Partidas de nacimiento, constancias y documentos civiles.' },
  { icon: 'ti-message-circle', titulo: 'Reclamos', desc: 'Presenta tus quejas y recibe seguimiento en tiempo real.' },
  { icon: 'ti-calendar-event', titulo: 'Eventos', desc: 'Solicita permisos para realizar eventos en espacios públicos.' },
]

const FAQ = [
  { q: '¿Cómo inicio un trámite?', r: 'Regístrate en el portal, inicia sesión y selecciona el tipo de trámite.' },
  { q: '¿Cuánto tiempo tarda mi trámite?', r: 'Depende del tipo. El sistema ML asigna prioridad automáticamente y muestra el tiempo estimado.' },
  { q: '¿Cómo sé el estado de mi trámite?', r: 'Desde tu panel de cliente puedes ver el estado en tiempo real y recibir notificaciones.' },
  { q: '¿Qué documentos debo adjuntar?', r: 'Cada tipo de trámite indica sus requisitos. Se aceptan PDF, JPG y PNG.' },
]

export default function Inicio() {
  const [stats, setStats] = useState(null)
  const [noticias, setNoticias] = useState([])
  const [tipos, setTipos] = useState([])
  const navigate = useNavigate()
  const { user } = useAuth()

  useEffect(() => {
    publicoAPI.estadisticas().then(setStats).catch(() => {})
    noticiaAPI.listar().then(setNoticias).catch(() => {})
    tramitesAPI.tipos().then(ts => setTipos(ts.slice(0, 6))).catch(() => {})
  }, [])

  const handleIniciarTramite = () => {
    if (user) navigate('/cliente/nuevo-tramite')
    else navigate('/login', { state: { from: '/cliente/nuevo-tramite' } })
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <PublicNavbar />

      {/* ── Hero ────────────────────────────────────────────── */}
      <section className="relative bg-gradient-to-br from-primary via-primary-light to-primary-dark
                           text-white pt-36 pb-24 overflow-hidden">
        <div className="absolute inset-0 opacity-10"
             style={{ backgroundImage: 'radial-gradient(circle at 30% 50%, white 1px, transparent 1px)', backgroundSize: '30px 30px' }} />
        <div className="max-w-6xl mx-auto px-6 relative">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 bg-white/10 rounded-full px-4 py-1.5 text-sm mb-6">
              <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
              Sistema Digital con Machine Learning
            </div>
            <h1 className="text-4xl md:text-5xl font-bold leading-tight mb-5">
              Municipalidad Provincial<br />
              <span className="text-accent">de Yau</span>
            </h1>
            <p className="text-white/80 text-lg mb-8 leading-relaxed">
              Gestiona tus trámites municipales de forma rápida, transparente y digital.
              Nuestro sistema inteligente prioriza y agiliza cada solicitud.
            </p>
            <div className="flex flex-wrap gap-3">
              <button onClick={handleIniciarTramite}
                className="bg-accent hover:bg-amber-500 text-white font-semibold px-7 py-3.5
                           rounded-xl transition-all shadow-lg flex items-center gap-2">
                <i className="ti ti-file-plus" /> Iniciar Trámite
              </button>
              <button onClick={() => navigate('/convocatorias')}
                className="bg-white/10 hover:bg-white/20 text-white font-medium px-7 py-3.5
                           rounded-xl transition-all flex items-center gap-2 border border-white/20">
                <i className="ti ti-briefcase" /> Ver Convocatorias
              </button>
            </div>
          </div>
        </div>

        {/* Stats flotantes */}
        {stats && (
          <div className="max-w-6xl mx-auto px-6 mt-14">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { label: 'Trámites Atendidos', value: stats.tramites_atendidos, icon: 'ti-check' },
                { label: 'Ciudadanos Registrados', value: stats.ciudadanos_registrados, icon: 'ti-users' },
                { label: 'Convocatorias Activas', value: stats.convocatorias_activas, icon: 'ti-briefcase' },
                { label: 'Trámites Totales', value: stats.tramites_totales, icon: 'ti-files' },
              ].map((s, i) => (
                <div key={i} className="bg-white/10 backdrop-blur-sm rounded-xl p-4 border border-white/15">
                  <i className={`ti ${s.icon} text-accent text-xl mb-2 block`} />
                  <div className="text-2xl font-bold font-mono">{s.value}</div>
                  <div className="text-white/60 text-xs mt-1">{s.label}</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* ── Misión y Visión ──────────────────────────────────── */}
      <section className="py-16 bg-white">
        <div className="max-w-6xl mx-auto px-6">
          <div className="text-center mb-10">
            <h2 className="text-2xl font-bold text-primary mb-2">Nuestra Institución</h2>
            <div className="w-12 h-1 bg-accent mx-auto rounded-full" />
          </div>
          <div className="grid md:grid-cols-2 gap-8">
            {[
              { icon: 'ti-target', titulo: 'Misión', color: '#2563a8',
                texto: 'Brindar servicios municipales de calidad, eficientes y transparentes a los ciudadanos de la Provincia de Yau, promoviendo el desarrollo sostenible y mejorando la calidad de vida mediante el uso de tecnología innovadora.' },
              { icon: 'ti-eye', titulo: 'Visión', color: '#e8a020',
                texto: 'Ser la municipalidad más moderna y eficiente de la región, reconocida por su gestión transparente, su uso de inteligencia artificial y su compromiso con el bienestar ciudadano y el desarrollo provincial.' },
            ].map(item => (
              <div key={item.titulo} className="flex gap-4 p-6 bg-gray-50 rounded-2xl">
                <div className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0"
                     style={{ background: `${item.color}15` }}>
                  <i className={`ti ${item.icon} text-xl`} style={{ color: item.color }} />
                </div>
                <div>
                  <h3 className="font-bold text-gray-800 mb-2">{item.titulo}</h3>
                  <p className="text-gray-600 text-sm leading-relaxed">{item.texto}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Servicios ────────────────────────────────────────── */}
      <section className="py-16 bg-gray-50">
        <div className="max-w-6xl mx-auto px-6">
          <div className="text-center mb-10">
            <h2 className="text-2xl font-bold text-primary mb-2">Servicios Municipales</h2>
            <p className="text-gray-500 text-sm">Accede a todos nuestros trámites de forma digital</p>
            <div className="w-12 h-1 bg-accent mx-auto rounded-full mt-3" />
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {SERVICIOS.map((s, i) => (
              <div key={i} onClick={handleIniciarTramite}
                className="bg-white rounded-2xl p-5 shadow-card hover:shadow-md
                           transition-all cursor-pointer group border border-gray-100
                           hover:border-primary-light/30">
                <div className="w-12 h-12 bg-primary/5 group-hover:bg-primary/10 rounded-xl
                                flex items-center justify-center mb-4 transition-colors">
                  <i className={`ti ${s.icon} text-xl text-primary`} />
                </div>
                <h3 className="font-semibold text-gray-800 mb-1.5">{s.titulo}</h3>
                <p className="text-gray-500 text-sm leading-relaxed">{s.desc}</p>
                <div className="mt-3 text-primary-light text-xs font-medium flex items-center gap-1">
                  Iniciar trámite <i className="ti ti-arrow-right text-xs" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Noticias ─────────────────────────────────────────── */}
      {noticias.length > 0 && (
        <section className="py-16 bg-white">
          <div className="max-w-6xl mx-auto px-6">
            <div className="text-center mb-10">
              <h2 className="text-2xl font-bold text-primary mb-2">Noticias e Información</h2>
              <div className="w-12 h-1 bg-accent mx-auto rounded-full" />
            </div>
            <div className="grid md:grid-cols-3 gap-6">
              {noticias.map(n => (
                <article key={n.id} className="bg-gray-50 rounded-2xl overflow-hidden
                                               border border-gray-100 hover:shadow-md transition-all">
                  <div className="h-2 bg-gradient-to-r from-primary to-primary-light" />
                  <div className="p-5">
                    <div className="text-xs text-gray-400 mb-2">
                      <i className="ti ti-calendar mr-1" />
                      {new Date(n.creado_en).toLocaleDateString('es-PE', { day:'2-digit', month:'short', year:'numeric' })}
                    </div>
                    <h3 className="font-semibold text-gray-800 mb-2 line-clamp-2">{n.titulo}</h3>
                    <p className="text-gray-500 text-sm leading-relaxed line-clamp-3">{n.resumen}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ── FAQ ──────────────────────────────────────────────── */}
      <section className="py-16 bg-gray-50">
        <div className="max-w-3xl mx-auto px-6">
          <div className="text-center mb-10">
            <h2 className="text-2xl font-bold text-primary mb-2">Preguntas Frecuentes</h2>
            <div className="w-12 h-1 bg-accent mx-auto rounded-full" />
          </div>
          <div className="space-y-3">
            {FAQ.map((item, i) => (
              <div key={i} className="bg-white rounded-xl p-5 shadow-card border border-gray-100">
                <div className="flex items-start gap-3">
                  <div className="w-6 h-6 bg-primary/10 rounded-full flex items-center
                                  justify-content-center flex-shrink-0 mt-0.5">
                    <i className="ti ti-question-mark text-primary text-xs ml-1.5" />
                  </div>
                  <div>
                    <div className="font-semibold text-gray-800 text-sm mb-1">{item.q}</div>
                    <div className="text-gray-500 text-sm">{item.r}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Footer ───────────────────────────────────────────── */}
      <footer className="bg-primary text-white py-12">
        <div className="max-w-6xl mx-auto px-6">
          <div className="grid md:grid-cols-3 gap-8 mb-8">
            <div>
              <div className="flex items-center gap-2 mb-4">
                <div className="w-8 h-8 bg-accent rounded-lg flex items-center justify-center font-bold">M</div>
                <span className="font-bold">Municipalidad Yau</span>
              </div>
              <p className="text-white/60 text-sm leading-relaxed">
                Sistema Digital de Gestión Municipal con Machine Learning.
                Modernizando el servicio ciudadano.
              </p>
            </div>
            <div>
              <h4 className="font-semibold mb-3 text-sm">Servicios</h4>
              <div className="space-y-2 text-white/60 text-sm">
                {['Trámites en Línea','Convocatorias CAS','Portal Ciudadano','Transparencia'].map(s => (
                  <div key={s} className="hover:text-white cursor-pointer transition-colors">{s}</div>
                ))}
              </div>
            </div>
            <div>
              <h4 className="font-semibold mb-3 text-sm">Contacto</h4>
              <div className="space-y-2 text-white/60 text-sm">
                <div><i className="ti ti-map-pin mr-2" />Plaza de Armas s/n, Yau</div>
                <div><i className="ti ti-phone mr-2" />(01) 234-5678</div>
                <div><i className="ti ti-mail mr-2" />municipalidad@yau.gob.pe</div>
                <div><i className="ti ti-clock mr-2" />Lun–Vie 8:00–16:30</div>
              </div>
            </div>
          </div>
          <div className="border-t border-white/10 pt-6 text-center text-white/40 text-xs">
            © {new Date().getFullYear()} Municipalidad Provincial de Yau — Lima, Perú.
            Sistema ML desarrollado con FastAPI + React + scikit-learn.
          </div>
        </div>
      </footer>
    </div>
  )
}
