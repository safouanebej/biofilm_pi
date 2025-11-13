const API_BASE_URL = import.meta.env.VITE_BACKEND_URL?.replace(/\/$/, '') ?? ''

export const buildApiUrl = (path: string, params?: Record<string, string | number | boolean | undefined>) => {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`
  const base = API_BASE_URL || window.location.origin
  const url = new URL(normalizedPath, base)

  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value === undefined || value === null) return
      url.searchParams.set(key, String(value))
    })
  }

  return url.toString()
}

export const fetchJson = async <T>(path: string, params?: Record<string, string | number | boolean | undefined>) => {
  const response = await fetch(buildApiUrl(path, params), {
    headers: {
      Accept: 'application/json',
    },
  })

  if (!response.ok) {
    throw new Error(`Request failed (${response.status})`)
  }

  return (await response.json()) as T
}

export const postJson = async <T>(
  path: string,
  body: unknown,
  params?: Record<string, string | number | boolean | undefined>,
) => {
  const response = await fetch(buildApiUrl(path, params), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(body),
  })

  if (!response.ok) {
    const message = await response.text()
    throw new Error(message || `Request failed (${response.status})`)
  }

  if (response.headers.get('content-type')?.includes('application/json')) {
    return (await response.json()) as T
  }

  return undefined as T
}

export const downloadBinary = async (path: string, params?: Record<string, string | number | boolean | undefined>) => {
  const response = await fetch(buildApiUrl(path, params), {
    method: 'GET',
  })

  if (!response.ok) {
    throw new Error(`Request failed (${response.status})`)
  }

  return response.blob()
}

