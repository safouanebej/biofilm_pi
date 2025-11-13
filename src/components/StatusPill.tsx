import type { CameraStatus } from '../types'

const statusMap: Record<CameraStatus, { label: string; color: string }> = {
  online: { label: 'Online', color: 'bg-emerald-500' },
  running: { label: 'Running', color: 'bg-amber-500' },
  offline: { label: 'Offline', color: 'bg-rose-500' },
  idle: { label: 'Idle', color: 'bg-slate-500' },
  unknown: { label: 'Unknown', color: 'bg-slate-400' },
}

type StatusPillProps = {
  status: CameraStatus
}

export const StatusPill = ({ status }: StatusPillProps) => {
  const { label, color } = statusMap[status] ?? statusMap.unknown

  return (
    <span className="inline-flex items-center gap-2 rounded-full bg-slate-800 px-3 py-1 text-sm text-slate-100 ring-1 ring-slate-700">
      <span className={`h-2.5 w-2.5 rounded-full ${color}`} />
      {label}
    </span>
  )
}

