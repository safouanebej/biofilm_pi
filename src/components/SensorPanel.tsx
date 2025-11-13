import type { SensorData } from '../types'

type SensorPanelProps = {
  sensorData: SensorData | null
  lastUpdated: string | null
  refreshInterval: number
  onRefreshIntervalChange: (seconds: number) => void
  onManualRefresh: () => void
  isRefreshing: boolean
}

const formatValue = (value: number | undefined, suffix: string) => {
  if (typeof value !== 'number' || Number.isNaN(value)) return '—'
  return `${value.toFixed(1)}${suffix}`
}

export const SensorPanel = ({
  sensorData,
  lastUpdated,
  refreshInterval,
  onRefreshIntervalChange,
  onManualRefresh,
  isRefreshing,
}: SensorPanelProps) => {
  return (
    <div className="flex h-full flex-col gap-4 rounded-3xl bg-slate-900/70 p-6 shadow-xl shadow-black/20 ring-1 ring-slate-800">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-white">Environment</h2>
          <p className="text-sm text-slate-400">Live sensor data from the experiment zone.</p>
        </div>
        <div className="flex items-center gap-2 text-xs text-slate-400">
          <span>Updated</span>
          <strong className="text-slate-200">
            {lastUpdated ? new Date(lastUpdated).toLocaleTimeString() : '—'}
          </strong>
        </div>
      </div>

      <div className="grid flex-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl bg-gradient-to-br from-amber-500/20 via-amber-500/10 to-amber-500/5 p-4 ring-1 ring-amber-500/20">
          <p className="text-sm text-amber-200/80">Temperature</p>
          <p className="mt-2 text-3xl font-semibold text-amber-100">
            {formatValue(sensorData?.temperature, '°C')}
          </p>
        </div>
        <div className="rounded-2xl bg-gradient-to-br from-sky-500/20 via-sky-500/10 to-sky-500/5 p-4 ring-1 ring-sky-500/20">
          <p className="text-sm text-sky-200/80">Humidity</p>
          <p className="mt-2 text-3xl font-semibold text-sky-100">
            {formatValue(sensorData?.humidity, '%')}
          </p>
        </div>
        <div className="rounded-2xl bg-gradient-to-br from-emerald-500/20 via-emerald-500/10 to-emerald-500/5 p-4 ring-1 ring-emerald-500/20">
          <p className="text-sm text-emerald-200/80">Pressure</p>
          <p className="mt-2 text-3xl font-semibold text-emerald-100">
            {formatValue(sensorData?.pressure, ' hPa')}
          </p>
        </div>
      </div>

      <div className="rounded-2xl bg-slate-950/60 p-4 ring-1 ring-slate-800">
        <div className="flex flex-wrap items-end gap-4">
          <label className="flex flex-col text-sm text-slate-300">
            <span className="mb-1 font-medium">Refresh interval (seconds)</span>
            <input
              type="number"
              min={1}
              max={3600}
              value={refreshInterval}
              onChange={(event) => onRefreshIntervalChange(Number(event.target.value))}
              className="w-36 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-white outline-none transition focus:border-sky-400 focus:ring-2 focus:ring-sky-400/40"
            />
          </label>
          <button
            type="button"
            onClick={onManualRefresh}
            className="rounded-xl border border-slate-700 bg-slate-800/80 px-4 py-2 text-sm font-medium text-slate-200 transition hover:border-sky-400 hover:bg-slate-700"
          >
            {isRefreshing ? 'Refreshing…' : 'Refresh now'}
          </button>
        </div>
      </div>
    </div>
  )
}

