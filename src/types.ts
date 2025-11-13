export type CameraConfig = {
  id: string
  name: string
  ipAddress?: string
}

export type CameraStatus = 'online' | 'offline' | 'running' | 'idle' | 'unknown'

export type CameraStatusInfo = {
  status: CameraStatus
  lastUpdated: string | null
  message?: string
}

export type SensorData = {
  temperature: number
  humidity: number
  pressure: number
  timestamp: string
}

export type NotificationType = 'success' | 'error' | 'info'

export type Notification = {
  id: string
  type: NotificationType
  message: string
  timestamp: number
}

export type CaptureHistoryItem = {
  id: string
  snapshotName: string
  cameraId: string
  timestamp: string
  automated: boolean
}

