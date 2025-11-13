const rawCameraServers = import.meta.env.VITE_CAMERA_SERVERS ?? '192.168.7.2:18081,192.168.8.2:18081'
const SENSOR_SERVER = import.meta.env.VITE_SENSOR_SERVER ?? 'http://192.168.7.2:18180'
const LIGHT_SERVER = import.meta.env.VITE_LIGHT_SERVER ?? 'http://192.168.7.12:9002'
const STORAGE_SERVER = import.meta.env.VITE_STORAGE_SERVER ?? 'http://192.168.7.2:18180'

const normalizeBase = (value: string) => {
  if (!value) return ''
  if (value.startsWith('http://') || value.startsWith('https://')) return value.replace(/\/$/, '')
  return `http://${value.replace(/\/$/, '')}`
}

export const CAMERA_ENDPOINTS = rawCameraServers
  .split(',')
  .map((entry, index) => {
    const trimmed = entry.trim()
    if (!trimmed) return null
    return {
      id: `camera-${index + 1}`,
      name: `Camera ${index + 1}`,
      endpoint: normalizeBase(trimmed),
    }
  })
  .filter((entry): entry is { id: string; name: string; endpoint: string } => Boolean(entry))

const SENSOR_BASE = normalizeBase(SENSOR_SERVER)
const LIGHT_BASE = normalizeBase(LIGHT_SERVER)
const STORAGE_BASE = normalizeBase(STORAGE_SERVER)

export const getCameraHealth = async (endpoint: string) => {
  const response = await fetch(`${normalizeBase(endpoint)}/health`, { method: 'GET' })
  if (!response.ok) throw new Error(`Camera health request failed (${response.status})`)
  return response.json() as Promise<{ status?: string; state?: string }>
}

export const getCameraImageUrl = (endpoint: string, refreshToken: number) => {
  const base = normalizeBase(endpoint)
  const url = new URL(`${base}/image`)
  url.searchParams.set('t', String(refreshToken))
  return url.toString()
}

export const fetchSensorData = async () => {
  if (!SENSOR_BASE) throw new Error('Sensor server not configured')
  const response = await fetch(`${SENSOR_BASE}/data`, { method: 'GET' })
  if (!response.ok) throw new Error(`Sensor request failed (${response.status})`)
  return response.json() as Promise<Record<string, unknown>>
}

export const setLightIntensity = async (intensityPercent: number) => {
  if (!LIGHT_BASE) return
  const clamped = Math.min(Math.max(intensityPercent, 0), 100)
  const normalized = Math.round((clamped / 100) * 256)
  await fetch(`${LIGHT_BASE}/lights?intensity=${normalized}`, { method: 'GET' })
}

export const storeDatapoint = async (payload: unknown) => {
  if (!STORAGE_BASE) throw new Error('Storage server not configured')
  const response = await fetch(`${STORAGE_BASE}/store_datapoint_ex`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(payload),
  })

  if (!response.ok) {
    const message = await response.text()
    throw new Error(message || `Failed to store datapoint (${response.status})`)
  }

  return response.json().catch(() => undefined)
}

export const downloadExperimentArchive = async (experimentName: string) => {
  if (!STORAGE_BASE) throw new Error('Storage server not configured')
  const url = new URL(`${STORAGE_BASE}/get_compressed_for_experiment`)
  if (experimentName) {
    url.searchParams.set('experiment', experimentName)
  }

  const response = await fetch(url.toString(), { method: 'GET' })
  if (!response.ok) throw new Error(`Archive request failed (${response.status})`)
  return response.blob()
}

