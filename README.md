# proxyRender

Reverse proxy that forwards `/v1/*` requests to `https://api.anthropic.com`,
including streaming (SSE) responses. Useful as a custom `ANTHROPIC_BASE_URL`
for Claude Code.

## How it works

- `server.js` forwards every request under `/v1/*` to the real Anthropic API,
  keeping all headers (including `x-api-key` and `anthropic-version`) and
  streaming the response back without buffering.
- `GET /health` returns `{"status":"ok"}` so you can check the proxy is alive
  without spending any API quota.

## Deploy to Render

1. Push this repo to GitHub.
2. In the [Render Dashboard](https://dashboard.render.com), click
   **New > Blueprint**, and connect your GitHub repo. Render will detect
   `render.yaml` and set everything up automatically (build command,
   start command, free plan).
3. Once deployed, Render gives you a URL like
   `https://proxy-render-xxxx.onrender.com`.
4. Check it's alive: `https://proxy-render-xxxx.onrender.com/health` should
   return `{"status":"ok"}`.

## Point Claude Code at your proxy

Set `ANTHROPIC_BASE_URL` to your Render URL on the client machine.

### Windows (PowerShell)

```powershell
$env:ANTHROPIC_BASE_URL = "https://proxy-render-xxxx.onrender.com"
```

To make it persistent across sessions:

```powershell
[Environment]::SetEnvironmentVariable("ANTHROPIC_BASE_URL", "https://proxy-render-xxxx.onrender.com", "User")
```

### Mac / Linux (zsh)

```zsh
export ANTHROPIC_BASE_URL="https://proxy-render-xxxx.onrender.com"
```

To make it persistent, add that line to `~/.zshrc`.

## Local development

```bash
npm install
npm start
```

The server listens on `PORT` (default `3000`, see `.env.example`).
