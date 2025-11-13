import { useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import type { CameraConfig, CameraStatusInfo } from '../types'
import { StatusPill } from './StatusPill'

type CameraControlsProps = {
  cameras: CameraConfig[]
  selectedCameraId: string | null
  onSelectCamera: (cameraId: string) => void
  onAddCamera: (camera: CameraConfig) => void
  onUpdateCamera: (camera: CameraConfig) => void
  onRemoveCamera: (cameraId: string) => void
  statuses: Record<string, CameraStatusInfo>
  liveImageUrl: string | null
  onRefreshImage: () => void
  isLoadingImage: boolean
  onImageLoaded: () => void
}

type CameraFormState = {
  id: string
  name: string
  endpoint: string
}

const emptyForm: CameraFormState = {
  id: '',
  name: '',
  endpoint: '',
}

export const CameraControls = ({
  cameras,
  selectedCameraId,
  onSelectCamera,
  onAddCamera,
  onUpdateCamera,
  onRemoveCamera,
  statuses,
  liveImageUrl,
  onRefreshImage,
  isLoadingImage,
  onImageLoaded,
}: CameraControlsProps) => {
  const [isManaging, setIsManaging] = useState(false)
  const [formState, setFormState] = useState<CameraFormState>(emptyForm)
  const [editingId, setEditingId] = useState<string | null>(null)

  const selectedStatus = selectedCameraId ? statuses[selectedCameraId] : undefined

  const submitDisabled = useMemo(() => {
    return formState.id.trim().length === 0 || formState.name.trim().length === 0 || formState.endpoint.trim().length === 0
  }, [formState.id, formState.name, formState.endpoint])

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (submitDisabled) return

    const payload: CameraConfig = {
      id: formState.id.trim(),
      name: formState.name.trim(),
      endpoint: formState.endpoint.trim(),
    }

    if (editingId) {
      onUpdateCamera({ ...payload, id: editingId })
    } else {
      onAddCamera(payload)
    }

    setFormState(emptyForm)
    setEditingId(null)
    setIsManaging(false)
  }

  const startEditing = (camera: CameraConfig) => {
    setIsManaging(true)
    setEditingId(camera.id)
    setFormState({
      id: camera.id,
      name: camera.name,
      endpoint: camera.endpoint,
    })
  }

  const resetForm = () => {
    setFormState(emptyForm)
    setEditingId(null)
  }

  return (
    <div className="space-y-4 rounded-3xl bg-slate-900/70 p-6 shadow-xl shadow-black/20 ring-1 ring-slate-800">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-white">Camera Feed</h2>
          <p className="text-sm text-slate-400">Monitor live video streams and manage camera endpoints.</p>
        </div>
        {selectedStatus ? <StatusPill status={selectedStatus.status} /> : null}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <label className="text-sm font-medium text-slate-300" htmlFor="camera-select">
          Active camera
        </label>
        <select
          id="camera-select"
          value={selectedCameraId ?? ''}
          onChange={(event) => onSelectCamera(event.target.value)}
          className="flex-1 rounded-xl border border-slate-700 bg-slate-800/80 px-4 py-2 text-white outline-none transition focus:border-sky-400 focus:ring-2 focus:ring-sky-400/40"
        >
          {cameras.length === 0 && <option value="">No cameras configured</option>}
          {cameras.map((camera) => (
            <option key={camera.id} value={camera.id}>
              {camera.name}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => {
            setIsManaging((value) => !value)
            resetForm()
          }}
          className="rounded-xl border border-sky-500/40 bg-sky-500/10 px-3 py-2 text-sm font-medium text-sky-200 transition hover:bg-sky-500/20"
        >
          {isManaging ? 'Close' : 'Manage'}
        </button>
        <button
          type="button"
          onClick={onRefreshImage}
          className="rounded-xl border border-slate-700 bg-slate-800/80 px-3 py-2 text-sm font-medium text-slate-200 transition hover:border-slate-500 hover:bg-slate-700"
        >
          Refresh
        </button>
      </div>

      <div className="relative overflow-hidden rounded-2xl bg-slate-950/40 ring-1 ring-slate-800">
        {liveImageUrl ? (
          <img
            src={liveImageUrl}
            alt="Live camera feed"
            onLoad={onImageLoaded}
            onError={onImageLoaded}
            className={`h-72 w-full object-contain transition-opacity duration-700 ${isLoadingImage ? 'opacity-0' : 'opacity-100'}`}
          />
        ) : (
          <div className="flex h-72 w-full items-center justify-center text-sm text-slate-400">
            Select a camera to display the live feed.
          </div>
        )}

        <div className="absolute left-4 top-4 space-y-1 rounded-xl bg-slate-900/70 px-3 py-2 text-xs text-slate-200 backdrop-blur">
          <p>{selectedStatus?.status.toUpperCase() ?? 'NO STATUS'}</p>
          {selectedStatus?.lastUpdated ? (
            <p className="text-[11px] text-slate-400">
              Updated {new Date(selectedStatus.lastUpdated).toLocaleTimeString()}
            </p>
          ) : null}
        </div>
      </div>

      {isManaging ? (
        <div className="rounded-2xl bg-slate-950/60 p-5 ring-1 ring-slate-800">
          <form className="space-y-4" onSubmit={handleSubmit}>
            <div className="grid gap-4 md:grid-cols-3">
              <label className="col-span-1 flex flex-col text-sm text-slate-300">
                <span className="mb-1 font-medium">Camera ID</span>
                <input
                  type="text"
                  value={formState.id}
                  onChange={(event) => setFormState((prev) => ({ ...prev, id: event.target.value }))}
                  disabled={Boolean(editingId)}
                  className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-white outline-none transition focus:border-sky-400 focus:ring-2 focus:ring-sky-400/40 disabled:cursor-not-allowed disabled:bg-slate-800"
                  placeholder="camera-1"
                  required
                />
              </label>

              <label className="col-span-1 flex flex-col text-sm text-slate-300">
                <span className="mb-1 font-medium">Name</span>
                <input
                  type="text"
                  value={formState.name}
                  onChange={(event) => setFormState((prev) => ({ ...prev, name: event.target.value }))}
                  className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-white outline-none transition focus:border-sky-400 focus:ring-2 focus:ring-sky-400/40"
                  placeholder="Greenhouse Cam"
                  required
                />
              </label>

              <label className="col-span-1 flex flex-col text-sm text-slate-300">
                <span className="mb-1 font-medium">Endpoint</span>
                <input
                  type="text"
                  value={formState.endpoint}
                  onChange={(event) => setFormState((prev) => ({ ...prev, endpoint: event.target.value }))}
                  className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-white outline-none transition focus:border-sky-400 focus:ring-2 focus:ring-sky-400/40"
                  placeholder="192.168.7.2:18081"
                  required
                />
              </label>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3">
              <button
                type="button"
                onClick={resetForm}
                className="rounded-xl border border-slate-700 px-4 py-2 text-sm font-medium text-slate-300 transition hover:border-slate-500 hover:text-white"
              >
                Clear
              </button>
              <button
                type="submit"
                disabled={submitDisabled}
                className="rounded-xl bg-sky-500 px-5 py-2 text-sm font-semibold text-white shadow-lg shadow-sky-500/30 transition hover:bg-sky-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300 disabled:cursor-not-allowed disabled:bg-sky-500/40"
              >
                {editingId ? 'Update camera' : 'Add camera'}
              </button>
            </div>
          </form>

          <div className="mt-6 space-y-3">
            <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-400">Configured cameras</h3>
            <div className="flex flex-wrap gap-3">
              {cameras.map((camera) => (
                <div
                  key={camera.id}
                  className="flex items-center gap-3 rounded-xl bg-slate-900 px-4 py-2 text-sm text-slate-200 ring-1 ring-slate-700"
                >
                  <div>
                    <p className="font-semibold">{camera.name}</p>
                    <p className="text-xs text-slate-400">{camera.endpoint}</p>
                  </div>
                  <div className="ml-2 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => startEditing(camera)}
                      className="rounded-full bg-sky-500/20 p-2 text-sky-200 transition hover:bg-sky-500/30"
                      aria-label={`Edit ${camera.name}`}
                    >
                      ✏️
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemoveCamera(camera.id)}
                      className="rounded-full bg-rose-500/20 p-2 text-rose-200 transition hover:bg-rose-500/30"
                      aria-label={`Remove ${camera.name}`}
                    >
                      🗑
                    </button>
                  </div>
                </div>
              ))}
              {cameras.length === 0 ? <p className="text-sm text-slate-500">Add at least one camera to start capturing.</p> : null}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}

