import { useCallback, useEffect, useMemo, useState } from 'react'
import { CameraControls } from './components/CameraControls'
import { CaptureControls } from './components/CaptureControls'
import { NotificationStack } from './components/NotificationStack'
import { SensorPanel } from './components/SensorPanel'
import { useInterval } from './hooks/useInterval'
import { useLocalStorage } from './hooks/useLocalStorage'
import { buildApiUrl, downloadBinary, fetchJson, postJson } from './utils/api'
import type {
  CameraConfig,
  CameraStatus,
  CameraStatusInfo,
  CaptureHistoryItem,
  Notification,
  NotificationType,
  SensorData,
} from './types'

const DEFAULT_CAMERAS: CameraConfig[] = []
const CAMERA_STATUS_POLL_MS = 5_000
const LIVE_IMAGE_REFRESH_MS = 1_000

const mapCameraStatus = (value?: string | null): CameraStatus => {
  switch (value?.toLowerCase()) {
    case 'online':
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

const createNotificationId = () => {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID()
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`
}

const clampInterval = (value: number, min: number, max: number) => {
  if (Number.isNaN(value)) return min
  return Math.min(Math.max(value, min), max)
}

const DEFAULT_EXPERIMENT_NAME = 'Untitled experiment'

const App = () => {
  const [cameraConfigs, setCameraConfigs] = useLocalStorage<CameraConfig[]>('pi-dashboard:cameras', DEFAULT_CAMERAS)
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
  const [captureIntervalSeconds, setCaptureIntervalSeconds] = useState<number>(10)
  const [isCapturing, setIsCapturing] = useState(false)
  const [isCaptureBusy, setIsCaptureBusy] = useState(false)
  const [capturedCount, setCapturedCount] = useState(0)
  const [lastCaptureAt, setLastCaptureAt] = useState<string | null>(null)
  const [captureHistory, setCaptureHistory] = useState<CaptureHistoryItem[]>([])

  const [autoLighting, setAutoLighting] = useState(true)
  const [lightIntensity, setLightIntensity] = useState(60)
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

  const fetchSensors = useCallback(async () => {
    setIsSensorRefreshing(true)
    try {
      const data = await fetchJson<Partial<SensorData>>('/data', selectedCameraId ? { cameraId: selectedCameraId } : undefined)
      const enriched: SensorData = {
        temperature: Number(data.temperature ?? sensorData?.temperature ?? 0),
        humidity: Number(data.humidity ?? sensorData?.humidity ?? 0),
        pressure: Number(data.pressure ?? sensorData?.pressure ?? 0),
        timestamp: data.timestamp ?? new Date().toISOString(),
      }
      setSensorData(enriched)
      setSensorLastUpdated(new Date().toISOString())
    } catch (error) {
      console.error(error)
      pushNotification('error', 'Failed to refresh sensor data')
    } finally {
      setIsSensorRefreshing(false)
    }
  }, [pushNotification, selectedCameraId, sensorData])

  useEffect(() => {
    void fetchSensors()
  }, [fetchSensors])

  useInterval(
    () => {
      void fetchSensors()
    },
    clampInterval(sensorInterval, 1, 3600) * 1000,
  )

  const updateCameraStatuses = useCallback(async () => {
    if (cameraConfigs.length === 0) return
    try {
      const entries = await Promise.all(
        cameraConfigs.map(async (camera) => {
          try {
            const response = await fetchJson<{ status?: string; message?: string }>(
              '/health',
              camera.id ? { cameraId: camera.id } : undefined,
            )

            const status = mapCameraStatus(response.status)
            return [
              camera.id,
              {
                status,
                lastUpdated: new Date().toISOString(),
                message: response.message,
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
    } catch (error) {
      console.error(error)
      pushNotification('error', 'Failed to update camera status')
    }
  }, [cameraConfigs, pushNotification])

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
    if (!selectedCameraId) return null
    return buildApiUrl('/image', {
      cameraId: selectedCameraId,
      t: imageRefreshToken,
    })
  }, [imageRefreshToken, selectedCameraId])

  const handleImageRefresh = useCallback(() => {
    if (!selectedCameraId) return
    setIsImageLoading(true)
    setImageRefreshToken(Date.now())
  }, [selectedCameraId])

  const ensureLighting = useCallback(async () => {
    if (!autoLighting || !selectedCameraId) return
    try {
      await postJson('/lights', {
        intensity: lightIntensity,
        cameraId: selectedCameraId,
      })
    } catch (error) {
      console.error(error)
      pushNotification('error', 'Failed to adjust lighting')
    }
  }, [autoLighting, lightIntensity, pushNotification, selectedCameraId])

  const handleCapture = useCallback(
    async (automated: boolean) => {
      if (!selectedCameraId || isCaptureBusy) return
      setIsCaptureBusy(true)

      try {
        await ensureLighting()

        const nameBase = snapshotName.trim().length > 0 ? snapshotName.trim() : `snapshot-${Date.now()}`
        const computedSnapshotName = automated ? `${nameBase}-auto` : nameBase

        const payload = {
          cameraId: selectedCameraId,
          experimentName: experimentName.trim().length > 0 ? experimentName : DEFAULT_EXPERIMENT_NAME,
          snapshotName: computedSnapshotName,
          automated,
          autoLighting,
          lightIntensity,
          sensorData,
          timestamp: new Date().toISOString(),
        }

        await postJson('/store_datapoint_ex', payload)

        setCapturedCount((prev) => prev + 1)
        const captureTimestamp = new Date().toISOString()
        setLastCaptureAt(captureTimestamp)

        setCaptureHistory((history) => {
          const next: CaptureHistoryItem[] = [
            {
              id: createNotificationId(),
              snapshotName: computedSnapshotName,
              cameraId: selectedCameraId,
              timestamp: captureTimestamp,
              automated,
            },
            ...history,
          ]
          return next.slice(0, 30)
        })

        if (!automated) {
          pushNotification('success', `Snapshot "${computedSnapshotName}" saved`)
        }
      } catch (error) {
        console.error(error)
        pushNotification('error', 'Failed to save snapshot')
      } finally {
        setIsCaptureBusy(false)
        if (!automated) {
          setSnapshotName('')
        }
      }
    },
    [
      autoLighting,
      ensureLighting,
      experimentName,
      isCaptureBusy,
      lightIntensity,
      pushNotification,
      selectedCameraId,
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
    if (!selectedCameraId) {
      pushNotification('error', 'Select a camera before starting capture')
      return
    }
    setIsCapturing((value) => {
      const next = !value
      pushNotification(next ? 'success' : 'info', next ? 'Capture started' : 'Capture stopped')
      return next
    })
  }, [pushNotification, selectedCameraId])

  const handleDownloadZip = useCallback(async () => {
    setIsDownloading(true)
    try {
      const blob = await downloadBinary('/get_compressed_for_experiment', {
        experimentName: experimentName.trim().length > 0 ? experimentName : undefined,
      })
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
            <h1 className="text-2xl font-semibold text-white">Raspberry Pi Experiment Console</h1>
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
              void fetchSensors()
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
          onLightIntensityChange={setLightIntensity}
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

