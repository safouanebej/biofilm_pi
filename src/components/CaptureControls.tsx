import type { SensorData } from '../types'

type CaptureControlsProps = {
  experimentName: string
  onExperimentNameChange: (value: string) => void
  snapshotName: string
  onSnapshotNameChange: (value: string) => void
  captureInterval: number
  onCaptureIntervalChange: (seconds: number) => void
  isCapturing: boolean
  onToggleCapture: () => void
  onCaptureNow: () => void
  capturedCount: number
  lastCaptureAt: string | null
  autoLighting: boolean
  onToggleAutoLighting: (value: boolean) => void
  lightIntensity: number
  onLightIntensityChange: (value: number) => void
  onDownloadZip: () => void
  isDownloading: boolean
  captureHistory: { snapshotName: string; timestamp: string; automated: boolean }[]
  latestSensorData: SensorData | null
  selectedCameraName: string | null
}

const intervals = [
  { label: '1s', value: 1 },
  { label: '5s', value: 5 },
  { label: '10s', value: 10 },
  { label: '30s', value: 30 },
  { label: '1m', value: 60 },
  { label: '5m', value: 300 },
  { label: '10m', value: 600 },
  { label: '30m', value: 1800 },
  { label: '1h', value: 3600 },
  { label: '12h', value: 43200 },
  { label: '24h', value: 86400 },
]

const formatTimestamp = (timestamp: string | null) => {
  if (!timestamp) return '—'
  return new Date(timestamp).toLocaleString()
}

export const CaptureControls = ({
  experimentName,
  onExperimentNameChange,
  snapshotName,
  onSnapshotNameChange,
  captureInterval,
  onCaptureIntervalChange,
  isCapturing,
  onToggleCapture,
  onCaptureNow,
  capturedCount,
  lastCaptureAt,
  autoLighting,
  onToggleAutoLighting,
  lightIntensity,
  onLightIntensityChange,
  onDownloadZip,
  isDownloading,
  captureHistory,
  latestSensorData,
  selectedCameraName,
}: CaptureControlsProps) => {
  return (
    <div className="space-y-6 rounded-3xl bg-slate-900/70 p-6 shadow-xl shadow-black/20 ring-1 ring-slate-800">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-white">Capture Control</h2>
          <p className="text-sm text-slate-400">
            Configure experiment metadata, capture frequency, and lighting automation.
          </p>
        </div>
        <div className="rounded-full bg-slate-800/80 px-4 py-2 text-xs font-medium uppercase tracking-wide text-slate-300">
          {isCapturing ? 'Capturing' : 'Idle'}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <label className="flex flex-col text-sm text-slate-300">
          <span className="mb-1 font-medium">Experiment name</span>
          <input
            type="text"
            value={experimentName}
            onChange={(event) => onExperimentNameChange(event.target.value)}
            placeholder="Leaf growth study"
            className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-white outline-none transition focus:border-sky-400 focus:ring-2 focus:ring-sky-400/40"
          />
        </label>

        <label className="flex flex-col text-sm text-slate-300">
          <span className="mb-1 font-medium">Snapshot name</span>
          <input
            type="text"
            value={snapshotName}
            onChange={(event) => onSnapshotNameChange(event.target.value)}
            placeholder="Top-view"
            className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-white outline-none transition focus:border-sky-400 focus:ring-2 focus:ring-sky-400/40"
          />
        </label>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <label className="flex flex-col text-sm text-slate-300">
          <span className="mb-1 font-medium">Capture interval (seconds)</span>
          <input
            type="number"
            min={1}
            max={86400}
            value={captureInterval}
            onChange={(event) => onCaptureIntervalChange(Number(event.target.value))}
            className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-white outline-none transition focus:border-emerald-400 focus:ring-2 focus:ring-emerald-400/40"
          />
        </label>
        <div className="flex flex-wrap items-center gap-2">
          {intervals.map((preset) => (
            <button
              key={preset.value}
              type="button"
              onClick={() => onCaptureIntervalChange(preset.value)}
              className={`rounded-xl px-3 py-2 text-xs font-medium transition ${
                captureInterval === preset.value
                  ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/30'
                  : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl bg-slate-950/60 p-5 ring-1 ring-slate-800">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-200">Auto lighting</p>
              <p className="text-xs text-slate-400">
                Adjust intensity before each capture for consistent illumination.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={autoLighting}
              onClick={() => onToggleAutoLighting(!autoLighting)}
              className={`relative inline-flex h-7 w-12 items-center rounded-full transition ${
                autoLighting ? 'bg-amber-400/80' : 'bg-slate-700'
              }`}
            >
              <span
                className={`inline-block h-5 w-5 transform rounded-full bg-white transition ${
                  autoLighting ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>
          <label className="mt-4 flex flex-col text-sm text-slate-300">
            <span className="mb-1 font-medium">Light intensity (%)</span>
            <input
              type="range"
              min={0}
              max={100}
              value={lightIntensity}
              onChange={(event) => onLightIntensityChange(Number(event.target.value))}
              className="accent-amber-400"
            />
            <span className="mt-2 text-xs text-slate-400">{lightIntensity}%</span>
          </label>
        </div>

        <div className="rounded-2xl bg-slate-950/60 p-5 ring-1 ring-slate-800">
          <p className="text-sm font-medium text-slate-200">Latest sensor snapshot</p>
          <div className="mt-3 grid grid-cols-3 gap-3 text-xs text-slate-400">
            <div>
              <p className="uppercase tracking-wide text-slate-500">Temp</p>
              <p className="mt-1 text-lg font-semibold text-slate-200">
                {latestSensorData ? `${latestSensorData.temperature.toFixed(1)}°C` : '—'}
              </p>
            </div>
            <div>
              <p className="uppercase tracking-wide text-slate-500">Humidity</p>
              <p className="mt-1 text-lg font-semibold text-slate-200">
                {latestSensorData ? `${latestSensorData.humidity.toFixed(1)}%` : '—'}
              </p>
            </div>
            <div>
              <p className="uppercase tracking-wide text-slate-500">Pressure</p>
              <p className="mt-1 text-lg font-semibold text-slate-200">
                {latestSensorData ? `${latestSensorData.pressure.toFixed(1)} hPa` : '—'}
              </p>
            </div>
          </div>
          <p className="mt-3 text-xs text-slate-500">
            {latestSensorData ? `Captured ${formatTimestamp(latestSensorData.timestamp)}` : 'No sensor data yet.'}
          </p>
        </div>
      </div>

      <div className="rounded-2xl bg-slate-950/60 p-5 ring-1 ring-slate-800">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm text-slate-300">
              Captured datapoints{' '}
              <span className="text-base font-semibold text-white">{capturedCount.toLocaleString()}</span>
            </p>
            <p className="text-xs text-slate-500">
              Last capture · {formatTimestamp(lastCaptureAt)} {selectedCameraName ? `· ${selectedCameraName}` : ''}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onCaptureNow}
              className="rounded-xl border border-slate-700 bg-slate-800 px-4 py-2 text-sm font-medium text-slate-200 transition hover:border-sky-400 hover:bg-slate-700"
            >
              Capture now
            </button>
            <button
              type="button"
              onClick={onToggleCapture}
              className={`rounded-xl px-5 py-2 text-sm font-semibold text-white shadow-lg transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 ${
                isCapturing
                  ? 'bg-rose-500 shadow-rose-500/40 focus-visible:outline-rose-200 hover:bg-rose-400'
                  : 'bg-emerald-500 shadow-emerald-500/40 focus-visible:outline-emerald-200 hover:bg-emerald-400'
              }`}
            >
              {isCapturing ? 'Stop capture' : 'Start capture'}
            </button>
            <button
              type="button"
              onClick={onDownloadZip}
              disabled={isDownloading}
              className="rounded-xl border border-sky-500/30 bg-sky-500/10 px-4 py-2 text-sm font-semibold text-sky-200 transition hover:bg-sky-500/20 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isDownloading ? 'Preparing…' : 'Download ZIP'}
            </button>
          </div>
        </div>

        <div className="mt-6 max-h-40 space-y-3 overflow-y-auto pr-2">
          {captureHistory.length === 0 ? (
            <p className="text-sm text-slate-500">No captures yet. Trigger a snapshot to see history.</p>
          ) : (
            captureHistory.map((entry) => (
              <div
                key={`${entry.timestamp}-${entry.snapshotName}`}
                className="flex items-center justify-between rounded-xl bg-slate-900/80 px-4 py-2 text-sm text-slate-200"
              >
                <div>
                  <p className="font-semibold">{entry.snapshotName}</p>
                  <p className="text-xs text-slate-500">{new Date(entry.timestamp).toLocaleString()}</p>
                </div>
                <span
                  className={`rounded-full px-2 py-1 text-xs font-semibold uppercase ${
                    entry.automated ? 'bg-emerald-500/20 text-emerald-200' : 'bg-sky-500/20 text-sky-200'
                  }`}
                >
                  {entry.automated ? 'Auto' : 'Manual'}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}

