#!/usr/bin/env node

import { loadEnv } from "./env.js";
loadEnv();

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { StravaClient } from "./strava-client.js";
import { registerReadTools } from "./tools/read.js";
import { registerWriteTools } from "./tools/write.js";

const writeEnabled = process.argv.includes("--write");

const client = new StravaClient();

const server = new McpServer({
  name: "strava",
  version: "1.0.0",
});

registerReadTools(server, client);

if (writeEnabled) {
  registerWriteTools(server, client);
}

const transport = new StdioServerTransport();
await server.connect(transport);
