# Biofilm Monitoring Dashboard (React)

Modern React + TailwindCSS frontend that mirrors the existing NiceGUI dashboard for multi-camera monitoring, sensor telemetry, automated capture, and archive downloads on a Raspberry Pi 4.

## Quick Start

```bash
git clone <repo-url>
cd pi-dashboard
cp env.example .env   # edit values if your network differs
npm install
npm run dev           # or npm run build && npm run preview
```

> **Important:** the `.env` file is required so the frontend knows how to reach the camera, sensor, lighting, and storage services. The defaults in `env.example` match the live NiceGUI deployment you shared:
>
> - Cameras: `192.168.7.2:18081`, `192.168.8.2:18081`
> - Sensors & storage: `http://192.168.7.2:18180`
> - Lights: `http://192.168.7.12:9002`

Adjust any of these if your network layout changes.

## Scripts

- `npm run dev` – start Vite dev server with hot reload.
- `npm run build` – type-check and generate a production bundle.
- `npm run preview` – serve the production bundle locally.

## Configuration Reference

| Variable | Description | Default |
| --- | --- | --- |
| `VITE_CAMERA_SERVERS` | Comma-separated list of camera endpoints (IP:PORT) serving `/image` and `/health`. | `192.168.7.2:18081,192.168.8.2:18081` |
| `VITE_SENSOR_SERVER` | Base URL exposing `/data` for temperature, humidity, pressure. | `http://192.168.7.2:18180` |
| `VITE_LIGHT_SERVER` | Base URL exposing `/lights?intensity=X`. | `http://192.168.7.12:9002` |
| `VITE_STORAGE_SERVER` | Base URL exposing `/store_datapoint_ex` and `/get_compressed_for_experiment`. | `http://192.168.7.2:18180` |

Optional overrides:

- `VITE_DEFAULT_EXPERIMENT` – initial experiment name (defaults to `Experiment_001`).
- `VITE_CAPTURE_INTERVAL_SECONDS` – default capture cadence in seconds (defaults to `30`).
- `VITE_AUTO_LIGHTING` – set to `false` to disable auto-light during captures.

## Repository Layout

- `src/App.tsx` – application shell, timers, API coordination.
- `src/components/` – modular UI (camera management, sensors, capture controls, notifications).
- `src/hooks/` – custom hooks for intervals and persistent settings.
- `src/utils/api.ts` – wrappers for camera, sensor, lighting, and storage calls.
- `env.example` – template for required environment variables.
- `tailwind.config.js`, `postcss.config.js` – styling configuration.

## Deployment Notes

1. Copy `env.example` to `.env` on the Pi and confirm the IPs match your services.
2. Run `npm install` once (Node.js 18+ recommended).
3. For development, `npm run dev` on the Pi exposes the app at `http://<pi>:5173`.
4. For production, `npm run build` and serve `dist/` with your preferred static server (e.g. `vite preview --host`, `serve`, or Nginx).
5. Ensure the Pi can reach the camera, sensor, light, and storage endpoints over the network.

Once pushed to GitHub, your teammates can clone the repo, run the same steps, and the dashboard will behave like the original NiceGUI deployment—live feeds, sensor updates, interval captures, lighting automation, and archive downloads. Adjust the `.env` file per location as needed.

