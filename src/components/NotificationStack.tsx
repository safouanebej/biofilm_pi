import { useEffect } from 'react'
import type { Notification } from '../types'

type NotificationStackProps = {
  notifications: Notification[]
  onDismiss: (id: string) => void
}

const notificationColors: Record<Notification['type'], string> = {
  success: 'bg-emerald-500/90',
  error: 'bg-rose-500/90',
  info: 'bg-sky-500/90',
}

export const NotificationStack = ({ notifications, onDismiss }: NotificationStackProps) => {
  useEffect(() => {
    const timers = notifications.map((notification) =>
      window.setTimeout(() => onDismiss(notification.id), 5000),
    )

    return () => {
      timers.forEach((id) => window.clearTimeout(id))
    }
  }, [notifications, onDismiss])

  return (
    <div className="fixed right-4 top-4 z-50 flex w-80 flex-col gap-3">
      {notifications.map((notification) => (
        <div
          key={notification.id}
          className={`${notificationColors[notification.type]} rounded-xl px-4 py-3 text-sm text-white shadow-lg shadow-black/30 backdrop-blur`}
        >
          <div className="flex items-start justify-between gap-3">
            <p className="font-medium">{notification.message}</p>
            <button
              type="button"
              onClick={() => onDismiss(notification.id)}
              className="rounded-full p-1 text-white/80 transition hover:bg-white/20 hover:text-white"
            >
              ×
            </button>
          </div>
          <p className="mt-1 text-xs text-white/80">{new Date(notification.timestamp).toLocaleTimeString()}</p>
        </div>
      ))}
    </div>
  )
}

