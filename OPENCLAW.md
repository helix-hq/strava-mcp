# Strava MCP + OpenClaw

This guide documents the OpenClaw-specific setup for `strava-mcp`.

## What this adds vs standard MCP usage

For OpenClaw, this project is used as a Docker sidecar (HTTP mode), not only stdio:

- `Dockerfile` builds a production image for sidecar runtime.
- `src/index.ts` supports `--transport http`.
- Health endpoint: `GET /health`.
- MCP endpoint: `/mcp` (streamable HTTP transport).

The server still supports stdio mode for normal MCP clients.

## Security model (recommended)

- Keep Strava tokens/client credentials in sidecar/container env only:
  - `STRAVA_ACCESS_TOKEN`
  - `STRAVA_REFRESH_TOKEN`
  - `STRAVA_CLIENT_ID`
  - `STRAVA_CLIENT_SECRET`
- Do not place these secrets in OpenClaw agent workspace files.
- Use direct MCP calls from OpenClaw via `mcporter` + configured MCP server.

This keeps secrets out of agent-visible workspace while preserving data access.

## Prerequisites

- OpenClaw gateway container running on a Docker network (example: `openclaw_default`).
- This repo built into an image and started as a sidecar on the same network.

## Build and run as sidecar

From this repo directory:

```bash
docker build -t local/strava-mcp-http .
```

Run:

```bash
docker rm -f strava-mcp-sidecar 2>/dev/null || true
docker run -d \
  --name strava-mcp-sidecar \
  --network openclaw_default \
  --network-alias strava-mcp \
  --restart unless-stopped \
  -e STRAVA_ACCESS_TOKEN="$STRAVA_ACCESS_TOKEN" \
  -e STRAVA_REFRESH_TOKEN="$STRAVA_REFRESH_TOKEN" \
  -e STRAVA_CLIENT_ID="$STRAVA_CLIENT_ID" \
  -e STRAVA_CLIENT_SECRET="$STRAVA_CLIENT_SECRET" \
  -e MCP_HOST=0.0.0.0 \
  -e MCP_PORT=8788 \
  local/strava-mcp-http
```

## OpenClaw integration points

From inside OpenClaw gateway container, use:

- MCP transport URL: `http://strava-mcp:8788/mcp`
- Health check: `http://strava-mcp:8788/health`

Example check:

```bash
docker exec openclaw-openclaw-gateway-1 sh -lc 'curl -fsS http://strava-mcp:8788/health'
```

## Direct MCP from OpenClaw (preferred)

Use direct MCP calls with `mcporter`:

```bash
mcporter --config /home/node/.openclaw/config/mcporter.json call strava.list_activities per_page=1 --output json
mcporter --config /home/node/.openclaw/config/mcporter.json call strava.get_athlete --output json
```

## Troubleshooting

- `web_fetch` errors with private/internal IP:
  - Expected; `web_fetch` is usually blocked for internal addresses.
  - Use `exec` + direct `mcporter call ...` commands.
- `No output — tool completed successfully`:
  - Check sidecar health first (`/health`).
  - Confirm the agent is using `exec` + `mcporter call ...`.
- No Strava data:
  - Verify tokens are valid and refresh credentials are present.
  - Check sidecar logs for refresh/API failures.
