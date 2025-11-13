# Raspberry Pi Experiment Console

A modern React + TailwindCSS dashboard that mirrors the existing NiceGUI workflow for multi-camera monitoring, sensor telemetry, and automated data capture on a Raspberry Pi 4.

## Features

- Switchable live feeds for multiple IP cameras with status indicators.
- Real-time temperature, humidity, and pressure cards with configurable refresh interval.
- Manual and interval-based snapshot capture, experiment metadata, and lighting automation.
- Downloadable ZIP bundles of stored sensor readings and captured images.
- Toast notifications for key actions and errors.
- Modular code ready for future AI integrations.

## Prerequisites

- Node.js 18+ (Node 22 LTS recommended on Raspberry Pi 4).
- npm 9+.
- Access to the backend API that exposes:
  - `/image`
  - `/health`
  - `/data`
  - `/lights`
  - `/store_datapoint_ex`
  - `/get_compressed_for_experiment`

## Getting Started

```bash
git clone <repo-url>
cd pi-dashboard
npm install
```

### Configure the Backend URL

Copy `env.example` to `.env` and set the backend address that matches your environment:

```
VITE_BACKEND_URL=http://<pi-host-or-ip>:<port>
```

- Use an IP or hostname accessible from the user’s network (e.g. `http://192.168.1.25:8000`).
- Omit the trailing slash; the frontend handles path concatenation.
- If the frontend is served from the same origin as the backend, the `.env` file can be omitted.

### Network-Dependent Settings

- **Camera endpoints:** Per-user configuration happens inside the UI under *Manage* → the camera list is stored in browser `localStorage`, so each operator can add cameras matching their network topology without touching source code.
- **Lighting presets:** Auto-light values are also per-browser and can be tuned via the UI sliders.
- **Sensor cadence:** Refresh intervals are configurable per session within the UI.

## Available Scripts

- `npm run dev` – start the Vite dev server (hot reload).
- `npm run build` – type-check and create an optimized production bundle.
- `npm run preview` – serve the production build locally for smoke tests.

## Deployment Notes

1. Build on the Pi (or another machine) using `npm run build`.
2. Serve the `dist/` directory with any static file server (e.g. `vite preview`, `serve`, Nginx).
3. Ensure the backend API is reachable at the URL configured in `.env`.
4. Share the repository URL; teammates only need to run the steps in *Getting Started* and adjust their `.env`/camera list as described above.

## Repository Structure

- `src/App.tsx` – glue logic for state management and API coordination.
- `src/components/` – UI modules (camera viewer, sensors, capture controls, notifications).
- `src/hooks/` – reused hooks (interval timers, local storage).
- `src/utils/api.ts` – helper for backend fetches and downloads.
- `tailwind.config.js` / `postcss.config.js` – styling setup.

Feel free to fork or extend modules (e.g. add AI inference panels) without altering the core dashboard flow.

