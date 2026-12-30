# Rain detector frontend

React dashboard for the Arduino Uno + ESP8266 rain detector. The project is deployed at:

`https://murungiwalter.github.io/FRONTEND/`

The production build reads `VITE_API_BASE_URL` from `.env.production` and connects to the Django API on Railway.

## Deploy

The `main` branch is built and deployed to GitHub Pages by `.github/workflows/deploy.yml`.

1. In the GitHub repository, open **Settings → Pages**.
2. Set **Build and deployment → Source** to **GitHub Actions**.
3. Push to `main`; the workflow builds the app and publishes `dist/`.

The Vite base path is set to `/FRONTEND/` for this repository name. If you rename the repository, update `base` in `vite.config.js`.

## Run locally

```powershell
npm.cmd install
npm.cmd run dev -- --host 127.0.0.1 --port 5174 --strictPort
```

Local development defaults to `http://127.0.0.1:8001`; the production build uses the Railway URL in `.env.production`.
