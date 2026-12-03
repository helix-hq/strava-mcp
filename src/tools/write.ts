import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { ToolAnnotations } from "@modelcontextprotocol/sdk/types.js";
import { z } from "zod";
import type { StravaClient } from "../strava-client.js";

const createActivityAnnotations: ToolAnnotations = {
  title: "Create Activity",
  readOnlyHint: false,
  destructiveHint: false,
  idempotentHint: false,
  openWorldHint: true,
};

const updateActivityAnnotations: ToolAnnotations = {
  title: "Update Activity",
  readOnlyHint: false,
  destructiveHint: true,
  idempotentHint: true,
  openWorldHint: true,
};

const starSegmentAnnotations: ToolAnnotations = {
  title: "Star Segment",
  readOnlyHint: false,
  destructiveHint: true,
  idempotentHint: true,
  openWorldHint: true,
};

export function registerWriteTools(
  server: McpServer,
  client: StravaClient,
): void {
  server.tool(
    "create_activity",
    "Create a manual activity",
    {
      name: z.string().describe("Activity name"),
      sport_type: z
        .string()
        .describe(
          "Sport type (e.g. Run, Ride, Swim, Hike, Walk, WeightTraining, Workout, etc.)",
        ),
      start_date_local: z
        .string()
        .describe("ISO 8601 local start date (e.g. 2024-01-15T08:30:00Z)"),
      elapsed_time: z.number().describe("Total elapsed time in seconds"),
      description: z.string().optional().describe("Activity description"),
      distance: z
        .number()
        .optional()
        .describe("Distance in meters"),
      trainer: z
        .boolean()
        .optional()
        .describe("Whether this is a trainer/indoor activity"),
      commute: z
        .boolean()
        .optional()
        .describe("Whether this is a commute"),
    },
    createActivityAnnotations,
    async (params) => ({
      content: [
        {
          type: "text",
          text: JSON.stringify(await client.post("/activities", params)),
        },
      ],
    }),
  );

  server.tool(
    "update_activity",
    "Update an existing activity",
    {
      activity_id: z.number().describe("Activity ID to update"),
      name: z.string().optional().describe("New activity name"),
      sport_type: z.string().optional().describe("New sport type"),
      description: z.string().optional().describe("New description"),
      trainer: z.boolean().optional().describe("Set trainer/indoor flag"),
      commute: z.boolean().optional().describe("Set commute flag"),
      gear_id: z
        .string()
        .optional()
        .describe("Gear ID to associate (e.g. 'b12345'), or 'none' to remove"),
      hide_from_home: z
        .boolean()
        .optional()
        .describe("Mute activity from appearing in followers' feeds"),
    },
    updateActivityAnnotations,
    async ({ activity_id, ...body }) => ({
      content: [
        {
          type: "text",
          text: JSON.stringify(
            await client.put(`/activities/${activity_id}`, body),
          ),
        },
      ],
    }),
  );

  server.tool(
    "star_segment",
    "Star or unstar a segment",
    {
      segment_id: z.number().describe("Segment ID"),
      starred: z.boolean().describe("true to star, false to unstar"),
    },
    starSegmentAnnotations,
    async ({ segment_id, starred }) => ({
      content: [
        {
          type: "text",
          text: JSON.stringify(
            await client.put(`/segments/${segment_id}/starred`, { starred }),
          ),
        },
      ],
    }),
  );
}
