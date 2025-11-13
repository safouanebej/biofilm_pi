import { useCallback, useEffect, useMemo, useState } from 'react'
import { CameraControls } from './components/CameraControls'
import { CaptureControls } from './components/CaptureControls'
import { NotificationStack } from './components/NotificationStack'
import { SensorPanel } from './components/SensorPanel'
import { useInterval } from './hooks/useInterval'
import { useLocalStorage } from './hooks/useLocalStorage'
import {
  CAMERA_ENDPOINTS,
  downloadExperimentArchive,
  fetchSensorData,
  getCameraHealth,
  getCameraImageUrl,
  setLightIntensity,
  storeDatapoint,
} from './utils/api'
import type {
  CameraConfig,
  CameraStatus,
  CameraStatusInfo,
  CaptureHistoryItem,
  Notification,
  NotificationType,
  SensorData,
} from './types'

const CAMERA_STATUS_POLL_MS = 5_000
const LIVE_IMAGE_REFRESH_MS = 1_000
const DEFAULT_CAMERAS: CameraConfig[] = CAMERA_ENDPOINTS.map((camera) => ({
  id: camera.id,
  name: camera.name,
  endpoint: camera.endpoint,
}))
const DEFAULT_EXPERIMENT_NAME = 'Experiment_001'
const DEFAULT_CAPTURE_INTERVAL = 30
const DEFAULT_AUTO_LIGHT = true

const mapCameraStatus = (value?: string | null): CameraStatus => {
  switch (value?.toLowerCase()) {
    case 'online':
    case 'ok':
    case 'ready':
      return 'online'
    case 'running':
    case 'active':
      return 'running'
    case 'idle':
      return 'idle'
    case 'offline':
    case 'error':
      return 'offline'
    default:
      return 'unknown'
  }
}

const clampInterval = (value: number, min: number, max: number) => {
  if (Number.isNaN(value)) return min
  return Math.min(Math.max(value, min), max)
}

const createNotificationId = () => {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID()
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`
}

const App = () => {
  const [cameraConfigs, setCameraConfigs] = useLocalStorage<CameraConfig[]>(
    'pi-dashboard:cameras',
    DEFAULT_CAMERAS.length > 0
      ? DEFAULT_CAMERAS
      : [
        {
          id: 'camera-1',
          name: 'Camera 1',
          endpoint: 'http://127.0.0.1:8000',
        },
      ],
  )
  const [selectedCameraId, setSelectedCameraId] = useState<string | null>(cameraConfigs[0]?.id ?? null)
  const [cameraStatuses, setCameraStatuses] = useState<Record<string, CameraStatusInfo>>({})
  const [imageRefreshToken, setImageRefreshToken] = useState(Date.now())
  const [isImageLoading, setIsImageLoading] = useState(false)

  const [sensorData, setSensorData] = useState<SensorData | null>(null)
  const [sensorLastUpdated, setSensorLastUpdated] = useState<string | null>(null)
  const [sensorInterval, setSensorInterval] = useState<number>(5)
  const [isSensorRefreshing, setIsSensorRefreshing] = useState(false)

  const [experimentName, setExperimentName] = useState<string>(DEFAULT_EXPERIMENT_NAME)
  const [snapshotName, setSnapshotName] = useState<string>('')
  const [captureIntervalSeconds, setCaptureIntervalSeconds] = useState<number>(DEFAULT_CAPTURE_INTERVAL)
  const [isCapturing, setIsCapturing] = useState(false)
  const [isCaptureBusy, setIsCaptureBusy] = useState(false)
  const [capturedCount, setCapturedCount] = useState(0)
  const [lastCaptureAt, setLastCaptureAt] = useState<string | null>(null)
  const [captureHistory, setCaptureHistory] = useState<CaptureHistoryItem[]>([])

  const [autoLighting, setAutoLighting] = useState(DEFAULT_AUTO_LIGHT)
  const [lightIntensity, setLightIntensityState] = useState(60)
  const [isDownloading, setIsDownloading] = useState(false)

  const [notifications, setNotifications] = useState<Notification[]>([])

  useEffect(() => {
    if (cameraConfigs.length === 0) {
      setSelectedCameraId(null)
      return
    }
    if (!selectedCameraId || !cameraConfigs.some((camera) => camera.id === selectedCameraId)) {
      setSelectedCameraId(cameraConfigs[0].id)
    }
  }, [cameraConfigs, selectedCameraId])

  const selectedCamera = useMemo(
    () => cameraConfigs.find((camera) => camera.id === selectedCameraId) ?? null,
    [cameraConfigs, selectedCameraId],
  )

  const pushNotification = useCallback((type: NotificationType, message: string) => {
    setNotifications((prev) => {
      const next: Notification[] = [
        ...prev.slice(Math.max(prev.length - 4, 0)),
        {
          id: createNotificationId(),
          type,
          message,
          timestamp: Date.now(),
        },
      ]
      return next
    })
  }, [])

  const dismissNotification = useCallback((id: string) => {
    setNotifications((prev) => prev.filter((notification) => notification.id !== id))
  }, [])

  const handleAddCamera = useCallback(
    (camera: CameraConfig) => {
      setCameraConfigs((prev) => {
        const exists = prev.some((existing) => existing.id === camera.id)
        if (exists) {
          pushNotification('error', `Camera with id "${camera.id}" already exists.`)
          return prev
        }
        pushNotification('success', `Camera "${camera.name}" added`)
        return [...prev, camera]
      })
    },
    [pushNotification, setCameraConfigs],
  )

  const handleUpdateCamera = useCallback(
    (camera: CameraConfig) => {
      setCameraConfigs((prev) => {
        const updated = prev.map((existing) => (existing.id === camera.id ? { ...existing, ...camera } : existing))
        pushNotification('info', `Camera "${camera.name}" updated`)
        return updated
      })
    },
    [pushNotification, setCameraConfigs],
  )

  const handleRemoveCamera = useCallback(
    (cameraId: string) => {
      setCameraConfigs((prev) => prev.filter((camera) => camera.id !== cameraId))
      if (selectedCameraId === cameraId) {
        setSelectedCameraId(null)
      }
      pushNotification('info', 'Camera removed')
    },
    [pushNotification, selectedCameraId, setCameraConfigs],
  )

  const refreshSensorData = useCallback(async () => {
    setIsSensorRefreshing(true)
    try {
      const data = await fetchSensorData()
      const enriched: SensorData = {
        temperature: Number(data.temperature ?? sensorData?.temperature ?? 0),
        humidity: Number(data.humidity ?? sensorData?.humidity ?? 0),
        pressure: Number(data.pressure ?? sensorData?.pressure ?? 0),
        timestamp: data.timestamp ? String(data.timestamp) : new Date().toISOString(),
      }
      setSensorData(enriched)
      setSensorLastUpdated(new Date().toISOString())
    } catch (error) {
      console.error(error)
      pushNotification('error', 'Failed to refresh sensor data')
    } finally {
      setIsSensorRefreshing(false)
    }
  }, [pushNotification, sensorData])

  useEffect(() => {
    void refreshSensorData()
  }, [refreshSensorData])

  useInterval(
    () => {
      void refreshSensorData()
    },
    clampInterval(sensorInterval, 1, 3600) * 1000,
  )

  const updateCameraStatuses = useCallback(async () => {
    if (cameraConfigs.length === 0) return
    const entries = await Promise.all(
      cameraConfigs.map(async (camera) => {
        try {
          const response = await getCameraHealth(camera.endpoint)
          const status = response.status ?? response.state
          return [
            camera.id,
            {
              status: mapCameraStatus(status),
              lastUpdated: new Date().toISOString(),
              message: typeof status === 'string' ? status : undefined,
            } satisfies CameraStatusInfo,
          ] as const
        } catch (error) {
          console.error(error)
          return [
            camera.id,
            {
              status: 'offline' as CameraStatus,
              lastUpdated: new Date().toISOString(),
              message: 'Health check failed',
            },
          ] as const
        }
      }),
    )
    setCameraStatuses(Object.fromEntries(entries))
  }, [cameraConfigs])

  useEffect(() => {
    void updateCameraStatuses()
  }, [updateCameraStatuses])

  useInterval(
    () => {
      void updateCameraStatuses()
    },
    cameraConfigs.length > 0 ? CAMERA_STATUS_POLL_MS : null,
  )

  useEffect(() => {
    if (!selectedCameraId) return
    setImageRefreshToken(Date.now())
  }, [selectedCameraId])

  useInterval(
    () => {
      if (!selectedCameraId) return
      setIsImageLoading(true)
      setImageRefreshToken(Date.now())
    },
    selectedCameraId ? LIVE_IMAGE_REFRESH_MS : null,
  )

  const liveImageUrl = useMemo(() => {
    if (!selectedCamera) return null
    return getCameraImageUrl(selectedCamera.endpoint, imageRefreshToken)
  }, [imageRefreshToken, selectedCamera])

  const handleImageRefresh = useCallback(() => {
    if (!selectedCameraId) return
    setIsImageLoading(true)
    setImageRefreshToken(Date.now())
  }, [selectedCameraId])

  const ensureLighting = useCallback(async () => {
    if (!autoLighting) return
    try {
      await setLightIntensity(lightIntensity)
      await new Promise((resolve) => window.setTimeout(resolve, 800))
    } catch (error) {
      console.error(error)
      pushNotification('error', 'Failed to adjust lighting')
    }
  }, [autoLighting, lightIntensity, pushNotification])

  const resetLighting = useCallback(async () => {
    if (!autoLighting) return
    try {
      await setLightIntensity(0)
    } catch (error) {
      console.error(error)
    }
  }, [autoLighting])

  const fetchCameraFrame = useCallback(async (camera: CameraConfig) => {
    const response = await fetch(`${camera.endpoint.replace(/\/$/, '')}/image`, {
      method: 'GET',
      cache: 'no-store',
    })
    if (!response.ok) throw new Error(`Failed to fetch image from ${camera.name} (${response.status})`)
    const blob = await response.blob()
    const arrayBuffer = await blob.arrayBuffer()
    const uint8Array = new Uint8Array(arrayBuffer)
    let binary = ''
    uint8Array.forEach((byte) => {
      binary += String.fromCharCode(byte)
    })
    const base64 = window.btoa(binary)
    return {
      cameraId: camera.id,
      contentType: blob.type || 'image/jpeg',
      data: base64,
    }
  }, [])

  const handleCapture = useCallback(
    async (automated: boolean) => {
      if (!selectedCamera || isCaptureBusy) return
      setIsCaptureBusy(true)

      try {
        await ensureLighting()

        const frames = await Promise.all(
          cameraConfigs.map(async (camera) => {
            try {
              return await fetchCameraFrame(camera)
            } catch (error) {
              console.error(error)
              return null
            }
          }),
        )

        const filteredFrames = frames.filter((frame): frame is NonNullable<typeof frame> => Boolean(frame))

        const payload = {
          experimentName: experimentName.trim().length > 0 ? experimentName : DEFAULT_EXPERIMENT_NAME,
          snapshotName: snapshotName.trim().length > 0 ? snapshotName.trim() : `snapshot-${Date.now()}`,
          automated,
          autoLighting,
          lightIntensity,
          timestamp: new Date().toISOString(),
          cameraFrames: filteredFrames,
          sensorData,
          meta: {
            selectedCameraId: selectedCamera.id,
            selectedCameraName: selectedCamera.name,
          },
        }

        await storeDatapoint(payload)

        setCapturedCount((prev) => prev + 1)
        const captureTimestamp = new Date().toISOString()
        setLastCaptureAt(captureTimestamp)

        setCaptureHistory((history) => {
          const next: CaptureHistoryItem[] = [
            {
              id: createNotificationId(),
              snapshotName: payload.snapshotName,
              cameraId: selectedCamera.id,
              timestamp: captureTimestamp,
              automated,
            },
            ...history,
          ]
          return next.slice(0, 30)
        })

        if (!automated) {
          pushNotification('success', `Snapshot "${payload.snapshotName}" saved`)
          setSnapshotName('')
        }
      } catch (error) {
        console.error(error)
        pushNotification('error', 'Failed to save snapshot')
      } finally {
        await resetLighting()
        setIsCaptureBusy(false)
      }
    },
    [
      autoLighting,
      cameraConfigs,
      ensureLighting,
      experimentName,
      fetchCameraFrame,
      isCaptureBusy,
      lightIntensity,
      pushNotification,
      resetLighting,
      selectedCamera,
      sensorData,
      snapshotName,
    ],
  )

  useInterval(
    () => {
      void handleCapture(true)
    },
    isCapturing ? clampInterval(captureIntervalSeconds, 1, 86400) * 1000 : null,
  )

  const toggleCapture = useCallback(() => {
    if (!selectedCamera) {
      pushNotification('error', 'Select a camera before starting capture')
      return
    }
    setIsCapturing((value) => {
      const next = !value
      pushNotification(next ? 'success' : 'info', next ? 'Capture started' : 'Capture stopped')
      return next
    })
  }, [pushNotification, selectedCamera])

  const handleDownloadZip = useCallback(async () => {
    setIsDownloading(true)
    try {
      const blob = await downloadExperimentArchive(experimentName)
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      const safeName = experimentName.trim().length > 0 ? experimentName.trim() : 'experiment'
      link.download = `${safeName.replace(/\s+/g, '_')}-${Date.now()}.zip`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      URL.revokeObjectURL(url)
      pushNotification('success', 'Download ready')
    } catch (error) {
      console.error(error)
      pushNotification('error', 'Failed to download archive')
    } finally {
      setIsDownloading(false)
    }
  }, [experimentName, pushNotification])

  const handleCaptureNow = useCallback(() => {
    void handleCapture(false)
  }, [handleCapture])

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 text-slate-100">
      <header className="border-b border-slate-800/80 bg-slate-950/60 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-6 py-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold text-white">Biofilm Monitoring Dashboard</h1>
            <p className="text-sm text-slate-400">
              Manage multi-camera captures, live sensors, and experiment datasets in real time.
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs text-slate-400">
            <div className="rounded-xl bg-slate-900/80 px-4 py-2 ring-1 ring-slate-800">
              <span className="text-slate-500">Experiment</span>{' '}
              <span className="font-semibold text-slate-200">
                {experimentName.trim().length > 0 ? experimentName : DEFAULT_EXPERIMENT_NAME}
              </span>
            </div>
            <div className="rounded-xl bg-slate-900/80 px-4 py-2 ring-1 ring-slate-800">
              <span className="text-slate-500">Total datapoints</span>{' '}
              <span className="font-semibold text-slate-200">{capturedCount.toLocaleString()}</span>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto flex max-w-7xl flex-col gap-6 px-6 py-8">
        <div className="grid gap-6 lg:grid-cols-[3fr_2fr]">
          <CameraControls
            cameras={cameraConfigs}
            selectedCameraId={selectedCameraId}
            onSelectCamera={setSelectedCameraId}
            onAddCamera={handleAddCamera}
            onUpdateCamera={handleUpdateCamera}
            onRemoveCamera={handleRemoveCamera}
            statuses={cameraStatuses}
            liveImageUrl={liveImageUrl}
            onRefreshImage={handleImageRefresh}
            isLoadingImage={isImageLoading}
            onImageLoaded={() => setIsImageLoading(false)}
          />
          <SensorPanel
            sensorData={sensorData}
            lastUpdated={sensorLastUpdated}
            refreshInterval={sensorInterval}
            onRefreshIntervalChange={(value) => setSensorInterval(clampInterval(value, 1, 3600))}
            onManualRefresh={() => {
              void refreshSensorData()
            }}
            isRefreshing={isSensorRefreshing}
          />
        </div>

        <CaptureControls
          experimentName={experimentName}
          onExperimentNameChange={setExperimentName}
          snapshotName={snapshotName}
          onSnapshotNameChange={setSnapshotName}
          captureInterval={captureIntervalSeconds}
          onCaptureIntervalChange={(value) => setCaptureIntervalSeconds(clampInterval(value, 1, 86400))}
          isCapturing={isCapturing}
          onToggleCapture={toggleCapture}
          onCaptureNow={handleCaptureNow}
          capturedCount={capturedCount}
          lastCaptureAt={lastCaptureAt}
          autoLighting={autoLighting}
          onToggleAutoLighting={setAutoLighting}
          lightIntensity={lightIntensity}
          onLightIntensityChange={setLightIntensityState}
          onDownloadZip={handleDownloadZip}
          isDownloading={isDownloading}
          captureHistory={captureHistory.map((entry) => ({
            snapshotName: entry.snapshotName,
            timestamp: entry.timestamp,
            automated: entry.automated,
          }))}
          latestSensorData={sensorData}
          selectedCameraName={selectedCamera?.name ?? null}
        />
      </main>

      <NotificationStack notifications={notifications} onDismiss={dismissNotification} />
    </div>
  )
}

export default App

