import assert from "node:assert/strict";
import { afterEach, describe, test } from "node:test";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StravaClient } from "../build/strava-client.js";
import { registerReadTools } from "../build/tools/read.js";
import { registerWriteTools } from "../build/tools/write.js";

process.env.STRAVA_ACCESS_TOKEN ??= "test-token";

/** @type {Record<string, { title: string, readOnlyHint: boolean, openWorldHint: boolean, destructiveHint?: boolean, idempotentHint?: boolean }>} */
const expected = {
  get_athlete: readOnly("Get Athlete"),
  get_athlete_stats: readOnly("Get Athlete Stats"),
  get_athlete_zones: readOnly("Get Athlete Zones"),
  list_activities: readOnly("List Activities"),
  get_activity: readOnly("Get Activity"),
  list_activity_comments: readOnly("List Activity Comments"),
  list_activity_kudoers: readOnly("List Activity Kudoers"),
  list_activity_laps: readOnly("List Activity Laps"),
  get_activity_zones: readOnly("Get Activity Zones"),
  get_activity_streams: readOnly("Get Activity Streams"),
  get_segment: readOnly("Get Segment"),
  explore_segments: readOnly("Explore Segments"),
  list_starred_segments: readOnly("List Starred Segments"),
  get_segment_effort: readOnly("Get Segment Effort"),
  list_segment_efforts: readOnly("List Segment Efforts"),
  get_segment_streams: readOnly("Get Segment Streams"),
  get_segment_effort_streams: readOnly("Get Segment Effort Streams"),
  get_route: readOnly("Get Route"),
  list_athlete_routes: readOnly("List Athlete Routes"),
  get_route_streams: readOnly("Get Route Streams"),
  get_club: readOnly("Get Club"),
  list_athlete_clubs: readOnly("List Athlete Clubs"),
  list_club_members: readOnly("List Club Members"),
  list_club_activities: readOnly("List Club Activities"),
  get_gear: readOnly("Get Gear"),
  create_activity: {
    title: "Create Activity",
    readOnlyHint: false,
    destructiveHint: false,
    idempotentHint: false,
    openWorldHint: true,
  },
  update_activity: {
    title: "Update Activity",
    readOnlyHint: false,
    destructiveHint: true,
    idempotentHint: true,
    openWorldHint: true,
  },
  star_segment: {
    title: "Star Segment",
    readOnlyHint: false,
    destructiveHint: true,
    idempotentHint: true,
    openWorldHint: true,
  },
};

const readToolNames = Object.entries(expected)
  .filter(([, annotations]) => annotations.readOnlyHint)
  .map(([name]) => name);

/** @type {Array<{ close: () => Promise<void> }>} */
const open = [];

afterEach(async () => {
  while (open.length > 0) {
    const session = open.pop();
    await session?.close();
  }
});

describe("tool annotations", () => {
  test("read-only server lists every read tool with readOnlyHint true", async () => {
    const tools = await listTools(false);

    assert.deepEqual(
      tools.map((tool) => tool.name).sort(),
      [...readToolNames].sort(),
    );

    for (const tool of tools) {
      assert.ok(tool.annotations, `${tool.name} is missing annotations`);
      assert.equal(tool.annotations.readOnlyHint, true, tool.name);
      assert.equal(tool.annotations.openWorldHint, true, tool.name);
      assert.deepEqual(tool.annotations, expected[tool.name]);
    }
  });

  test("write-enabled server annotates every tool, including mutating ones", async () => {
    const tools = await listTools(true);
    const byName = new Map(tools.map((tool) => [tool.name, tool]));

    assert.deepEqual(
      [...byName.keys()].sort(),
      Object.keys(expected).sort(),
    );

    for (const [name, annotations] of Object.entries(expected)) {
      const tool = byName.get(name);
      assert.ok(tool, `missing tool ${name}`);
      assert.ok(tool.annotations, `${name} is missing annotations`);
      assert.deepEqual(tool.annotations, annotations);
      if (annotations.readOnlyHint) {
        assert.equal(tool.annotations.readOnlyHint, true, name);
      } else {
        assert.equal(tool.annotations.readOnlyHint, false, name);
      }
    }
  });
});

/**
 * @param {string} title
 */
function readOnly(title) {
  return {
    title,
    readOnlyHint: true,
    openWorldHint: true,
  };
}

/**
 * @param {boolean} write
 */
async function listTools(write) {
  const strava = new StravaClient();
  const server = new McpServer({ name: "strava", version: "1.0.0" });
  registerReadTools(server, strava);
  if (write) registerWriteTools(server, strava);

  const client = new Client({ name: "strava-mcp-test", version: "1.0.0" });
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  await Promise.all([
    client.connect(clientTransport),
    server.connect(serverTransport),
  ]);
  open.push(client, server);

  const result = await client.listTools();
  return result.tools;
}
