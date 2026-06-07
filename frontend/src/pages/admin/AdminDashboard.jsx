import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { adminAPI, tramitesAPI } from '../../services/api'
import { AdminLayout } from '../../components/layout/Layouts'
import { StatCard, Spinner, ErrorBox, PrioridadBadge, EstadoBadge, ScoreBar } from '../../components/ui'
import { BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from 'recharts'

const C_ESTADO = { registrado:'#3b82f6',evaluacion:'#f59e0b',observado:'#f97316',aprobado:'#16a34a',rechazado:'#dc2626',finalizado:'#94a3b8' }
const C_PRIO   = { alta:'#dc2626',media:'#f59e0b',baja:'#16a34a' }

export default function AdminDashboard() {
  const [data, setData]       = useState(null)
  const [tramites, setTramites] = useState([])
  const [loading, setLoading]  = useState(true)
  const [error, setError]      = useState(null)
  const [reentrenando, setR]   = useState(false)
  const navigate = useNavigate()

  const cargar = () => {
    setLoading(true)
    Promise.all([adminAPI.dashboard(), tramitesAPI.listar({ limit:8 })])
      .then(([d,t]) => { setData(d); setTramites(t) })
      .catch(() => setError('No se pudo conectar con el backend. ¿Está corriendo en el puerto 8000?'))
      .finally(() => setLoading(false))
  }
  useEffect(cargar, [])

  const reentrenar = async () => {
    if (!window.confirm('¿Reentrenar los modelos ML?')) return
    setR(true)
    try { await adminAPI.reentrenarML(); cargar() }
    catch { alert('Error al reentrenar.') }
    finally { setR(false) }
  }

  if (loading) return <AdminLayout><Spinner text="Cargando dashboard..." /></AdminLayout>
  if (error)   return <AdminLayout><ErrorBox mensaje={error} onRetry={cargar} /></AdminLayout>

  const pieEstados  = Object.entries(data.tramites_por_estado).map(([name,value]) => ({ name, value }))
  const piePriori   = Object.entries(data.tramites_por_prioridad).map(([name,value]) => ({ name, value }))

  return (
    <AdminLayout>
      <div className="space-y-5 fade-in">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold text-gray-800 dark:text-white">Dashboard</h1>
            <p className="text-gray-500 dark:text-gray-400 text-sm">{new Date().toLocaleDateString('es-PE',{weekday:'long',day:'2-digit',month:'long',year:'numeric'})}</p>
          </div>
          <button onClick={reentrenar} disabled={reentrenando} className="btn-secondary">
            <i className={`ti ${reentrenando?'ti-loader animate-spin':'ti-refresh'}`} />
            {reentrenando?'Reentrenando...':'Reentrenar ML'}
          </button>
        </div>

        {/* KPIs */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <StatCard label="Total Trámites"   value={data.total_tramites}        icon="ti-files"     color="#2563a8" />
          <StatCard label="Pendientes"       value={data.pendientes}            icon="ti-clock"     color="#f59e0b" sub="Sin resolver" />
          <StatCard label="Urgentes"         value={data.urgentes}              icon="ti-flame"     color="#dc2626" sub="Prioridad alta" />
          <StatCard label="Aprobados"        value={data.aprobados}             icon="ti-check"     color="#16a34a" />
          <StatCard label="Observados"       value={data.observados}            icon="ti-eye"       color="#f97316" />
          <StatCard label="Rechazados"       value={data.rechazados}            icon="ti-x"         color="#dc2626" />
          <StatCard label="Ciudadanos"       value={data.total_usuarios}        icon="ti-users"     color="#9333ea" />
          <StatCard label="Convocatorias"    value={data.convocatorias_activas} icon="ti-briefcase" color="#0891b2" sub="Activas" />
        </div>

        {/* Gráficos */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Pie estados */}
          <div className="card p-4">
            <div className="section-title"><i className="ti ti-chart-pie text-gray-400" />Por Estado</div>
            <ResponsiveContainer width="100%" height={180}>
              <PieChart>
                <Pie data={pieEstados} cx="50%" cy="50%" innerRadius={45} outerRadius={70} dataKey="value" paddingAngle={2}>
                  {pieEstados.map((e,i) => <Cell key={i} fill={C_ESTADO[e.name]??'#94a3b8'} />)}
                </Pie>
                <Tooltip contentStyle={{fontSize:11,background:'var(--tw-bg)',borderRadius:8}} formatter={(v,n)=>[v,n.toUpperCase()]} />
              </PieChart>
            </ResponsiveContainer>
            <div className="grid grid-cols-2 gap-1 mt-1">
              {pieEstados.filter(e=>e.value>0).map(e => (
                <div key={e.name} className="flex items-center gap-1 text-xs">
                  <div className="w-2 h-2 rounded-sm flex-shrink-0" style={{background:C_ESTADO[e.name]}} />
                  <span className="text-gray-500 dark:text-gray-400 capitalize truncate">{e.name}</span>
                  <span className="font-semibold ml-auto">{e.value}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Bar prioridad */}
          <div className="card p-4">
            <div className="section-title"><i className="ti ti-brain text-gray-400" />Prioridad ML</div>
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={piePriori} layout="vertical">
                <XAxis type="number" tick={{fontSize:10}} />
                <YAxis type="category" dataKey="name" tick={{fontSize:11}} width={45} />
                <Tooltip contentStyle={{fontSize:11}} />
                <Bar dataKey="value" radius={[0,4,4,0]}>
                  {piePriori.map((e,i) => <Cell key={i} fill={C_PRIO[e.name]??'#94a3b8'} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Modelos ML */}
          <div className="card p-4">
            <div className="section-title"><i className="ti ti-chart-bar text-gray-400" />Accuracy Modelos</div>
            <div className="space-y-4 mt-2">
              {[['Random Forest',data.ml_rf_accuracy,'#2563a8'],
                ['Decision Tree',data.ml_dt_accuracy,'#16a34a'],
                ['Log. Regression',data.ml_lr_accuracy,'#9333ea']
              ].map(([l,v,c]) => (
                <div key={l}>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-gray-600 dark:text-gray-400 font-medium">{l}</span>
                    <span className="font-mono font-bold" style={{color:c}}>{((v||0)*100).toFixed(1)}%</span>
                  </div>
                  <div className="w-full h-2 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden">
                    <div className="h-full rounded-full" style={{width:`${(v||0)*100}%`,background:c}} />
                  </div>
                </div>
              ))}
              <div className="mt-2 p-2.5 bg-slate-900 dark:bg-slate-950 rounded-lg">
                <div className="text-[10px] text-slate-400">Mejor Modelo</div>
                <div className="text-white text-sm font-semibold">Random Forest {(data.ml_rf_accuracy*100).toFixed(1)}%</div>
              </div>
            </div>
          </div>
        </div>

        {/* Tabla trámites recientes */}
        <div className="card overflow-hidden p-0">
          <div className="px-5 py-3.5 border-b border-gray-100 dark:border-gray-700 flex items-center justify-between">
            <div className="section-title mb-0"><i className="ti ti-list-check text-gray-400" />Trámites Recientes</div>
            <button onClick={() => navigate('/admin/tramites')} className="btn-secondary text-xs py-1.5">
              Ver todos <i className="ti ti-arrow-right" />
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 dark:bg-gray-700/50">
                <tr>{['Código','Tipo','Asunto','Prioridad','Score RF','Estado','Fecha'].map(h=><th key={h} className="table-header">{h}</th>)}</tr>
              </thead>
              <tbody>
                {tramites.map(t => (
                  <tr key={t.id} className="hover:bg-blue-50/20 dark:hover:bg-blue-900/10 cursor-pointer" onClick={() => navigate('/admin/tramites')}>
                    <td className="table-cell font-mono text-xs text-primary-light font-semibold">{t.codigo}</td>
                    <td className="table-cell"><div className="text-xs font-medium">{t.tipo?.nombre}</div><div className="text-[10px] text-gray-400">{t.tipo?.area}</div></td>
                    <td className="table-cell text-xs max-w-[120px] truncate">{t.asunto}</td>
                    <td className="table-cell"><PrioridadBadge prioridad={t.prioridad_ml} /></td>
                    <td className="table-cell w-32"><ScoreBar score={t.score_rf} /></td>
                    <td className="table-cell"><EstadoBadge estado={t.estado} /></td>
                    <td className="table-cell text-xs text-gray-400">{new Date(t.creado_en).toLocaleDateString('es-PE')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AdminLayout>
  )
}
