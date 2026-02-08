# Design Decisions

## Read/write split via `--write` flag

Tools are split into two registration functions (`registerReadTools` and `registerWriteTools`) in separate files. The entry point conditionally calls `registerWriteTools()` only when `--write` is passed as a CLI argument.

**Why:** This lets you run the server in read-only mode by default, limiting the blast radius of an AI assistant interacting with your Strava account. You can browse activities, stats, and segments without any risk of accidental modifications. When you explicitly want to create or update activities, you opt in with `--write`.

**Alternative considered:** An environment variable (`STRAVA_WRITE=true`) was considered but a CLI flag is more visible in MCP client configs and harder to accidentally set.

## Token refresh on 401 (reactive, not proactive)

Rather than tracking `expires_at` and proactively refreshing before expiry, the client simply retries on 401.

**Why:** Strava's token refresh endpoint returns the same unexpired token if there's more than an hour left, so proactive refresh would add complexity (timers, expiry tracking) for minimal benefit. The reactive approach keeps the client stateless with respect to timing — it just holds the current token and refresh credentials.

**Trade-off:** The first request after token expiry will incur one extra round-trip (the failed 401, the refresh POST, then the retry). This is negligible for an MCP server where tool calls are infrequent and human-driven.

## Thin client — no response mapping

The `StravaClient` returns Strava's JSON responses as-is. Tool handlers pass them directly to MCP as serialized text content.

**Why:**

- **Maintenance:** Strava occasionally adds fields to their API responses. A passthrough approach means the server automatically surfaces new data without code changes.
- **Simplicity:** Mapping responses to custom types would add significant code with little value — the MCP client (typically an LLM) can interpret raw JSON directly.
- **Debuggability:** The MCP response matches what you'd see calling the Strava API directly, making it easy to cross-reference with Strava's documentation.

## Native fetch, no HTTP library

The server uses Node.js built-in `fetch` (stable since Node 18) instead of libraries like `axios` or `node-fetch`.

**Why:** Zero additional runtime dependencies. The Strava API is straightforward REST — no need for interceptors, retry middleware, or other features that HTTP libraries provide. The `StravaClient` class handles the only complex behavior (token refresh) directly.

## Zod for tool schemas

Tool parameters are defined inline using Zod schemas rather than JSON Schema objects.

**Why:** The MCP SDK's `server.tool()` method accepts Zod schemas natively and handles the JSON Schema conversion internally. Writing schemas in Zod is more concise, provides TypeScript type inference in the handler function, and co-locates validation with the tool definition.

## Flat tool namespace

All tools use a flat naming convention (`get_activity`, `list_club_members`) rather than hierarchical names (`activities.get`, `clubs.members.list`).

**Why:** MCP tool names are simple strings. A flat namespace with consistent prefixes (`get_`, `list_`, `create_`, `update_`) is easy to scan and aligns with how LLMs parse tool names. The verb prefix makes the tool's HTTP method obvious.

## No pagination abstraction

Paginated endpoints expose raw `page` and `per_page` parameters rather than providing an auto-pagination tool.

**Why:** MCP tools are stateless — each call is independent. Auto-pagination would require either fetching all pages in a single call (potentially hitting rate limits and returning massive responses) or maintaining cursor state across calls (adding complexity). Exposing the raw pagination params lets the MCP client decide how much data to fetch.

## Error handling

API errors are thrown as `Error` instances with the HTTP status code, method, path, and response body in the message. The MCP SDK catches these and returns them as error responses to the client.

**Why:** Strava's error responses include useful details (rate limit info, specific validation errors). Passing them through as-is gives the MCP client enough context to explain the issue or retry appropriately.
