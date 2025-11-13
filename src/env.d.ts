interface ImportMetaEnv {
  readonly VITE_CAMERA_SERVERS: string
  readonly VITE_SENSOR_SERVER: string
  readonly VITE_LIGHT_SERVER: string
  readonly VITE_STORAGE_SERVER: string
  readonly VITE_DEFAULT_EXPERIMENT?: string
  readonly VITE_CAPTURE_INTERVAL_SECONDS?: string
  readonly VITE_AUTO_LIGHTING?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
