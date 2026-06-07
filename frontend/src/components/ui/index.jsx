// ── Badge estado ──────────────────────────────────
export function EstadoBadge({ estado }) {
  const m = {
    registrado: 'bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-400',
    evaluacion: 'bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-400',
    observado:  'bg-orange-100 dark:bg-orange-900/40 text-orange-700 dark:text-orange-400',
    aprobado:   'bg-green-100 dark:bg-green-900/40 text-green-700 dark:text-green-400',
    rechazado:  'bg-red-100 dark:bg-red-900/40 text-red-700 dark:text-red-400',
    finalizado: 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400',
  }
  return <span className={`estado-badge ${m[estado]??m.finalizado}`}>{estado?.toUpperCase()}</span>
}

// ── Badge prioridad ───────────────────────────────
export function PrioridadBadge({ prioridad }) {
  const m = { alta:'badge-alta', media:'badge-media', baja:'badge-baja' }
  const ic = { alta:'ti-flame', media:'ti-minus', baja:'ti-arrow-down' }
  return (
    <span className={m[prioridad]??'badge-baja'}>
      <i className={`ti ${ic[prioridad]??'ti-minus'} text-[10px] mr-0.5`} />
      {prioridad?.toUpperCase()}
    </span>
  )
}

// ── StatCard ──────────────────────────────────────
export function StatCard({ label, value, icon, color='#2563a8', sub }) {
  return (
    <div className="card p-4">
      <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400 font-medium mb-2">
        <i className={`ti ${icon} text-base`} style={{color}} />
        {label}
      </div>
      <div className="text-2xl font-bold text-gray-900 dark:text-white font-mono">{value}</div>
      {sub && <div className="text-xs text-gray-400 dark:text-gray-500 mt-1">{sub}</div>}
    </div>
  )
}

// ── Spinner ───────────────────────────────────────
export function Spinner({ text }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-16">
      <i className="ti ti-loader animate-spin text-primary text-3xl" />
      {text && <span className="text-sm text-gray-400 dark:text-gray-500">{text}</span>}
    </div>
  )
}

// ── ErrorBox ──────────────────────────────────────
export function ErrorBox({ mensaje, onRetry }) {
  return (
    <div className="card p-5 border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-900/20 flex items-start gap-3">
      <i className="ti ti-alert-circle text-red-500 text-xl mt-0.5" />
      <div className="flex-1">
        <div className="text-sm font-semibold text-red-800 dark:text-red-400">Error de conexión</div>
        <div className="text-xs text-red-600 dark:text-red-400 mt-1">{mensaje}</div>
        {onRetry && <button onClick={onRetry} className="mt-2 text-xs text-red-700 dark:text-red-400 underline">Reintentar</button>}
      </div>
    </div>
  )
}

// ── Modal ─────────────────────────────────────────
export function Modal({ open, onClose, title, children, size='md' }) {
  if (!open) return null
  const w = { sm:'max-w-sm', md:'max-w-lg', lg:'max-w-2xl', xl:'max-w-4xl' }
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" />
      <div className={`relative bg-white dark:bg-gray-800 rounded-2xl shadow-modal w-full ${w[size]} max-h-[90vh] overflow-y-auto scale-in`}
           onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 dark:border-gray-700">
          <h3 className="font-semibold text-gray-800 dark:text-white">{title}</h3>
          <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors">
            <i className="ti ti-x text-gray-400" />
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  )
}

// ── Alert ─────────────────────────────────────────
export function Alert({ tipo='info', children }) {
  const s = {
    info:    'bg-blue-50 dark:bg-blue-900/30 border-blue-200 dark:border-blue-700 text-blue-800 dark:text-blue-300',
    success: 'bg-green-50 dark:bg-green-900/30 border-green-200 dark:border-green-700 text-green-800 dark:text-green-300',
    warning: 'bg-amber-50 dark:bg-amber-900/30 border-amber-200 dark:border-amber-700 text-amber-800 dark:text-amber-300',
    error:   'bg-red-50 dark:bg-red-900/30 border-red-200 dark:border-red-700 text-red-800 dark:text-red-300',
  }
  const ic = { info:'ti-info-circle', success:'ti-check', warning:'ti-alert-triangle', error:'ti-alert-circle' }
  return (
    <div className={`flex items-start gap-2.5 p-3 rounded-lg border text-sm ${s[tipo]}`}>
      <i className={`ti ${ic[tipo]} mt-0.5 flex-shrink-0`} />
      <div>{children}</div>
    </div>
  )
}

// ── Empty ─────────────────────────────────────────
export function Empty({ icon='ti-inbox', title, subtitle }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <i className={`ti ${icon} text-5xl text-gray-300 dark:text-gray-600 mb-3`} />
      <div className="text-sm font-medium text-gray-500 dark:text-gray-400">{title}</div>
      {subtitle && <div className="text-xs text-gray-400 dark:text-gray-500 mt-1">{subtitle}</div>}
    </div>
  )
}

// ── ScoreBar ──────────────────────────────────────
export function ScoreBar({ score }) {
  const pct = Math.round((score??0)*100)
  const color = pct>=80?'#dc2626':pct>=60?'#f59e0b':'#16a34a'
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 h-1.5 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden">
        <div className="h-full rounded-full" style={{width:`${pct}%`,background:color}} />
      </div>
      <span className="text-xs font-mono font-semibold w-9 text-right" style={{color}}>{pct}%</span>
    </div>
  )
}

// ── Tabs ──────────────────────────────────────────
export function Tabs({ tabs, active, onChange }) {
  return (
    <div className="flex gap-1 bg-gray-100 dark:bg-gray-700 rounded-xl p-1 w-fit flex-wrap">
      {tabs.map(t => (
        <button key={t.id} onClick={() => onChange(t.id)}
          className={`flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-sm font-medium transition-all
            ${active===t.id ? 'bg-white dark:bg-gray-600 text-gray-800 dark:text-white shadow-sm' : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200'}`}>
          {t.icon && <i className={`ti ${t.icon} text-sm`} />}
          {t.label}
        </button>
      ))}
    </div>
  )
}
