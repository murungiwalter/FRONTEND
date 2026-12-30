# Rain detector frontend

React dashboard for the Arduino Uno + ESP8266 rain detector. The project is deployed at:

`https://murungiwalter.github.io/FRONTEND/`

The production build reads `VITE_API_BASE_URL` from `.env.production` and connects to the Django API on Railway.

## Deploy from a branch

Vite builds the static site into the tracked `docs/` folder. GitHub Pages publishes that folder directly from `main`.

1. In the GitHub repository, open **Settings → Pages**.
2. Set **Build and deployment → Source** to **Deploy from a branch**.
3. Select branch `main` and folder `/docs`, then save.
4. Build and push whenever the frontend changes:

   ```powershell
   npm.cmd run build
   git add .
   git commit -m "Build GitHub Pages site"
   git push
   ```

The workflow in `.github/workflows/deploy.yml` checks that the `docs/` site builds successfully; GitHub Pages serves the committed `docs/` folder.

The Vite base path is set to `/FRONTEND/` for this repository name. If you rename the repository, update `base` in `vite.config.js`.

## Run locally

```powershell
npm.cmd install
npm.cmd run dev -- --host 127.0.0.1 --port 5174 --strictPort
```

Local development defaults to `http://127.0.0.1:8001`; the production build uses the Railway URL in `.env.production`.
