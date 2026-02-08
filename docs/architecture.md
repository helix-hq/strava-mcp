# Architecture

## Overview

strava-mcp is a TypeScript MCP (Model Context Protocol) server that wraps the Strava API v3. It communicates over stdio using JSON-RPC, exposing Strava endpoints as individual MCP tools that any MCP client can call.

## File structure

```
src/
├── index.ts            Entry point — arg parsing, server creation, transport
├── auth.ts             Standalone OAuth flow — browser auth, token exchange, .env update
├── strava-client.ts    HTTP client wrapping the Strava API with token management
└── tools/
    ├── read.ts         24 read-only tool registrations
    └── write.ts        3 write/mutating tool registrations
```

### `src/index.ts`

The entry point. Parses `process.argv` for the `--write` flag, instantiates the `StravaClient` and `McpServer`, registers tools, and connects via `StdioServerTransport`. This is the only file that knows about the read/write split — it conditionally calls `registerWriteTools()` based on the flag.

### `src/auth.ts`

A standalone CLI script (`pnpm auth`) that handles the full Strava OAuth2 authorization code flow:

1. Reads `STRAVA_CLIENT_ID` and `STRAVA_CLIENT_SECRET` from `.env`
2. Opens the browser to Strava's authorization page requesting all scopes
3. Starts a temporary HTTP server on port 7842 to receive the callback
4. Exchanges the authorization code for access and refresh tokens
5. Writes the tokens back to `.env`

This is not part of the MCP server itself — it's a setup utility run once (or whenever tokens need re-authorization).

### `src/strava-client.ts`

A minimal HTTP client for the Strava API. Handles:

- **Authentication** — reads `STRAVA_ACCESS_TOKEN` from the environment and attaches it as a Bearer token to every request.
- **Token refresh** — if a request returns 401 and refresh credentials are available (`STRAVA_REFRESH_TOKEN`, `STRAVA_CLIENT_ID`, `STRAVA_CLIENT_SECRET`), it POSTs to Strava's OAuth token endpoint, updates the in-memory tokens, and retries the original request.
- **Request building** — exposes `get()`, `post()`, and `put()` methods that handle URL construction, query parameter serialization (stripping `undefined` values), and JSON body encoding.

### `src/tools/read.ts`

Exports `registerReadTools(server, client)`. Registers 24 read-only tools covering all GET endpoints in the Strava API: athlete profile/stats/zones, activities (list, detail, comments, kudos, laps, zones, streams), segments (detail, explore, starred, efforts, streams), routes (detail, list, streams), clubs (detail, list, members, activities), and gear.

### `src/tools/write.ts`

Exports `registerWriteTools(server, client)`. Registers 3 mutating tools: `create_activity` (POST), `update_activity` (PUT), and `star_segment` (PUT).

## Data flow

```
MCP Client (Claude Desktop, Claude Code, etc.)
    ↕ stdio (JSON-RPC)
McpServer (index.ts)
    ↕ tool handler calls
StravaClient (strava-client.ts)
    ↕ HTTPS
Strava API v3
```

1. The MCP client sends a `tools/call` JSON-RPC request over stdio.
2. The `McpServer` routes it to the matching tool handler.
3. The handler calls the appropriate `StravaClient` method (`get`, `post`, or `put`).
4. `StravaClient` makes an HTTPS request to `https://www.strava.com/api/v3/...`.
5. If the response is 401 and refresh credentials exist, it refreshes the token and retries.
6. The JSON response is serialized and returned as MCP text content.

## Dependencies

| Dependency | Purpose |
|---|---|
| `@modelcontextprotocol/sdk` | MCP server framework (McpServer, StdioServerTransport) |
| `zod` | Tool parameter schema validation (bundled with the SDK but used directly) |
| `typescript` | Build-time only — compiles to plain JS |
| `@types/node` | Build-time only — Node.js type definitions |

No other runtime dependencies. Uses Node.js built-in `fetch` (Node 18+).
