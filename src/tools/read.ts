import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { ToolAnnotations } from "@modelcontextprotocol/sdk/types.js";
import { z } from "zod";
import type { StravaClient } from "../strava-client.js";

function readAnnotations(title: string): ToolAnnotations {
  return {
    title,
    readOnlyHint: true,
    openWorldHint: true,
  };
}

const Pagination = {
  page: z.number().optional().describe("Page number (default 1)"),
  per_page: z
    .number()
    .optional()
    .describe("Items per page (default 30, max 200)"),
};

export function registerReadTools(
  server: McpServer,
  client: StravaClient,
): void {
  // ── Athlete ──────────────────────────────────────────────

  server.tool(
    "get_athlete",
    "Get the currently authenticated athlete",
    {},
    readAnnotations("Get Athlete"),
    async () => ({
      content: [
        { type: "text", text: JSON.stringify(await client.get("/athlete")) },
      ],
    }),
  );

  server.tool(
    "get_athlete_stats",
    "Get stats for an athlete (totals, recent, YTD, all-time)",
    { athlete_id: z.number().describe("Athlete ID") },
    readAnnotations("Get Athlete Stats"),
    async ({ athlete_id }) => ({
      content: [
        {
          type: "text",
          text: JSON.stringify(
            await client.get(`/athletes/${athlete_id}/stats`),
          ),
        },
      ],
    }),
  );

  server.tool(
    "get_athlete_zones",
    "Get heart rate and power zones for the authenticated athlete",
    {},
    readAnnotations("Get Athlete Zones"),
    async () => ({
      content: [
        {
          type: "text",
          text: JSON.stringify(await client.get("/athlete/zones")),
        },
      ],
    }),
  );

  // ── Activities ───────────────────────────────────────────

  server.tool(
    "list_activities",
    "List the authenticated athlete's activities",
    {
      before: z
        .number()
        .optional()
        .describe("Unix epoch timestamp — only activities before this time"),
      after: z
        .number()
        .optional()
        .describe("Unix epoch timestamp — only activities after this time"),
      ...Pagination,
    },
    readAnnotations("List Activities"),
    async (params) => ({
      content: [
        {
          type: "text",
          text: JSON.stringify(
            await client.get("/athlete/activities", params),
          ),
        },
      ],
    }),
  );

  server.tool(
    "get_activity",
    "Get details of a specific activity",
    {
      activity_id: z.number().describe("Activity ID"),
      include_all_efforts: z
        .boolean()
        .optional()
        .describe("Include all segment efforts (default false)"),
    },
    readAnnotations("Get Activity"),
    async ({ activity_id, include_all_efforts }) => ({
      content: [
        {
          type: "text",
          text: JSON.stringify(
            await client.get(`/activities/${activity_id}`, {
              include_all_efforts,
            }),
          ),
        },
      ],
    }),
  );

  server.tool(
    "list_activity_comments",
    "List comments on an activity",
    {
      activity_id: z.number().describe("Activity ID"),
      ...Pagination,
    },
    readAnnotations("List Activity Comments"),
    async ({ activity_id, ...rest }) => ({
      content: [
        {
          type: "text",
          text: JSON.stringify(
            await client.get(`/activities/${activity_id}/comments`, rest),
          ),
        },
      ],
    }),
  );

  server.tool(
    "list_activity_kudoers",
    "List athletes who kudoed an activity",
    {
      activity_id: z.number().describe("Activity ID"),
      ...Pagination,
    },
    readAnnotations("List Activity Kudoers"),
    async ({ activity_id, ...rest }) => ({
      content: [
        {
          type: "text",
          text: JSON.stringify(
            await client.get(`/activities/${activity_id}/kudos`, rest),
          ),
        },
      ],
    }),
  );

  server.tool(
    "list_activity_laps",
    "List laps of an activity",
    { activity_id: z.number().describe("Activity ID") },
    readAnnotations("List Activity Laps"),
    async ({ activity_id }) => ({
      content: [
        {
          type: "text",
          text: JSON.stringify(
            await client.get(`/activities/${activity_id}/laps`),
          ),
        },
      ],
    }),
  );

  server.tool(
    "get_activity_zones",
    "Get heart rate and power zones of an activity",
    { activity_id: z.number().describe("Activity ID") },
    readAnnotations("Get Activity Zones"),
    async ({ activity_id }) => ({
      content: [
        {
          type: "text",
          text: JSON.stringify(
            await client.get(`/activities/${activity_id}/zones`),
          ),
        },
      ],
    }),
  );

  server.tool(
    "get_activity_streams",
    "Get time-series data streams for an activity",
    {
      activity_id: z.number().describe("Activity ID"),
      keys: z
        .string()
        .describe(
          "Comma-separated stream types: time,distance,latlng,altitude,velocity_smooth,heartrate,cadence,watts,temp,moving,grade_smooth",
        ),
      key_by_type: z
        .boolean()
        .optional()
        .describe("Key results by stream type (default true)"),
    },
    readAnnotations("Get Activity Streams"),
    async ({ activity_id, keys, key_by_type }) => ({
      content: [
        {
          type: "text",
          text: JSON.stringify(
            await client.get(`/activities/${activity_id}/streams`, {
              keys,
              key_by_type,
            }),
          ),
        },
      ],
    }),
  );

  // ── Segments ─────────────────────────────────────────────

  server.tool(
    "get_segment",
    "Get details of a specific segment",
    { segment_id: z.number().describe("Segment ID") },
    readAnnotations("Get Segment"),
    async ({ segment_id }) => ({
      content: [
        {
          type: "text",
          text: JSON.stringify(await client.get(`/segments/${segment_id}`)),
        },
      ],
    }),
  );

  server.tool(
    "explore_segments",
    "Find popular segments within a geographic area",
    {
      bounds: z
        .string()
        .describe(
          "Comma-separated bounding box: south_lat,west_lng,north_lat,east_lng",
        ),
      activity_type: z
        .enum(["running", "riding"])
        .optional()
        .describe("Filter by activity type"),
      min_cat: z
        .number()
        .optional()
        .describe("Minimum climb category (0–5)"),
      max_cat: z
        .number()
        .optional()
        .describe("Maximum climb category (0–5)"),
    },
    readAnnotations("Explore Segments"),
    async (params) => ({
      content: [
        {
          type: "text",
          text: JSON.stringify(
            await client.get("/segments/explore", params),
          ),
        },
      ],
    }),
  );

  server.tool(
    "list_starred_segments",
    "List segments starred by the authenticated athlete",
    Pagination,
    readAnnotations("List Starred Segments"),
    async (params) => ({
      content: [
        {
          type: "text",
          text: JSON.stringify(
            await client.get("/athlete/segments/starred", params),
          ),
        },
      ],
    }),
  );

  // ── Segment Efforts ──────────────────────────────────────

  server.tool(
    "get_segment_effort",
    "Get details of a specific segment effort",
    { effort_id: z.number().describe("Segment effort ID") },
    readAnnotations("Get Segment Effort"),
    async ({ effort_id }) => ({
      content: [
        {
          type: "text",
          text: JSON.stringify(
            await client.get(`/segment_efforts/${effort_id}`),
          ),
        },
      ],
    }),
  );

  server.tool(
    "list_segment_efforts",
    "List efforts on a given segment, optionally filtered by date",
    {
      segment_id: z.number().describe("Segment ID"),
      start_date_local: z
        .string()
        .optional()
        .describe("ISO 8601 start date filter"),
      end_date_local: z
        .string()
        .optional()
        .describe("ISO 8601 end date filter"),
      ...Pagination,
    },
    readAnnotations("List Segment Efforts"),
    async ({ segment_id, ...rest }) => ({
      content: [
        {
          type: "text",
          text: JSON.stringify(
            await client.get(`/segments/${segment_id}/efforts`, rest),
          ),
        },
      ],
    }),
  );

  // ── Streams (Segments) ──────────────────────────────────

  server.tool(
    "get_segment_streams",
    "Get data streams for a segment",
    {
      segment_id: z.number().describe("Segment ID"),
      keys: z
        .string()
        .describe(
          "Comma-separated stream types: distance,latlng,altitude",
        ),
      key_by_type: z.boolean().optional().describe("Key results by type"),
    },
    readAnnotations("Get Segment Streams"),
    async ({ segment_id, keys, key_by_type }) => ({
      content: [
        {
          type: "text",
          text: JSON.stringify(
            await client.get(`/segments/${segment_id}/streams`, {
              keys,
              key_by_type,
            }),
          ),
        },
      ],
    }),
  );

  server.tool(
    "get_segment_effort_streams",
    "Get data streams for a segment effort",
    {
      effort_id: z.number().describe("Segment effort ID"),
      keys: z
        .string()
        .describe(
          "Comma-separated stream types: time,distance,latlng,altitude,velocity_smooth,heartrate,cadence,watts,temp,moving,grade_smooth",
        ),
      key_by_type: z.boolean().optional().describe("Key results by type"),
    },
    readAnnotations("Get Segment Effort Streams"),
    async ({ effort_id, keys, key_by_type }) => ({
      content: [
        {
          type: "text",
          text: JSON.stringify(
            await client.get(`/segment_efforts/${effort_id}/streams`, {
              keys,
              key_by_type,
            }),
          ),
        },
      ],
    }),
  );

  // ── Routes ───────────────────────────────────────────────

  server.tool(
    "get_route",
    "Get details of a specific route",
    { route_id: z.number().describe("Route ID") },
    readAnnotations("Get Route"),
    async ({ route_id }) => ({
      content: [
        {
          type: "text",
          text: JSON.stringify(await client.get(`/routes/${route_id}`)),
        },
      ],
    }),
  );

  server.tool(
    "list_athlete_routes",
    "List routes created by an athlete",
    {
      athlete_id: z.number().describe("Athlete ID"),
      ...Pagination,
    },
    readAnnotations("List Athlete Routes"),
    async ({ athlete_id, ...rest }) => ({
      content: [
        {
          type: "text",
          text: JSON.stringify(
            await client.get(`/athletes/${athlete_id}/routes`, rest),
          ),
        },
      ],
    }),
  );

  server.tool(
    "get_route_streams",
    "Get data streams for a route",
    { route_id: z.number().describe("Route ID") },
    readAnnotations("Get Route Streams"),
    async ({ route_id }) => ({
      content: [
        {
          type: "text",
          text: JSON.stringify(
            await client.get(`/routes/${route_id}/streams`),
          ),
        },
      ],
    }),
  );

  // ── Clubs ────────────────────────────────────────────────

  server.tool(
    "get_club",
    "Get details of a specific club",
    { club_id: z.number().describe("Club ID") },
    readAnnotations("Get Club"),
    async ({ club_id }) => ({
      content: [
        {
          type: "text",
          text: JSON.stringify(await client.get(`/clubs/${club_id}`)),
        },
      ],
    }),
  );

  server.tool(
    "list_athlete_clubs",
    "List clubs the authenticated athlete is a member of",
    Pagination,
    readAnnotations("List Athlete Clubs"),
    async (params) => ({
      content: [
        {
          type: "text",
          text: JSON.stringify(await client.get("/athlete/clubs", params)),
        },
      ],
    }),
  );

  server.tool(
    "list_club_members",
    "List members of a club",
    {
      club_id: z.number().describe("Club ID"),
      ...Pagination,
    },
    readAnnotations("List Club Members"),
    async ({ club_id, ...rest }) => ({
      content: [
        {
          type: "text",
          text: JSON.stringify(
            await client.get(`/clubs/${club_id}/members`, rest),
          ),
        },
      ],
    }),
  );

  server.tool(
    "list_club_activities",
    "List recent activities in a club",
    {
      club_id: z.number().describe("Club ID"),
      ...Pagination,
    },
    readAnnotations("List Club Activities"),
    async ({ club_id, ...rest }) => ({
      content: [
        {
          type: "text",
          text: JSON.stringify(
            await client.get(`/clubs/${club_id}/activities`, rest),
          ),
        },
      ],
    }),
  );

  // ── Gear ─────────────────────────────────────────────────

  server.tool(
    "get_gear",
    "Get details of a piece of gear/equipment",
    { gear_id: z.string().describe("Gear ID (e.g. 'b12345')") },
    readAnnotations("Get Gear"),
    async ({ gear_id }) => ({
      content: [
        {
          type: "text",
          text: JSON.stringify(await client.get(`/gear/${gear_id}`)),
        },
      ],
    }),
  );
}
