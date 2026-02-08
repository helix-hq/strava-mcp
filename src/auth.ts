#!/usr/bin/env node

import { createServer } from "node:http";
import { exec } from "node:child_process";
import { loadEnv, updateEnvTokens } from "./env.js";

loadEnv();

const PORT = 7842;
const REDIRECT_URI = `http://localhost:${PORT}/callback`;
const SCOPES = "read_all,profile:read_all,activity:read_all,activity:write";

const clientId = process.env.STRAVA_CLIENT_ID;
const clientSecret = process.env.STRAVA_CLIENT_SECRET;

if (!clientId || !clientSecret) {
  console.error(
    "STRAVA_CLIENT_ID and STRAVA_CLIENT_SECRET must be set in .env before running auth.\n" +
      "1. Go to https://www.strava.com/settings/api and create an app\n" +
      "2. Copy your Client ID and Client Secret into .env",
  );
  process.exit(1);
}

const authUrl =
  `https://www.strava.com/oauth/authorize` +
  `?client_id=${clientId}` +
  `&response_type=code` +
  `&redirect_uri=${encodeURIComponent(REDIRECT_URI)}` +
  `&scope=${SCOPES}` +
  `&approval_prompt=force`;

function openBrowser(url: string): void {
  const cmd =
    process.platform === "darwin"
      ? "open"
      : process.platform === "win32"
        ? "start"
        : "xdg-open";
  exec(`${cmd} "${url}"`);
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url ?? "/", `http://localhost:${PORT}`);

  if (url.pathname !== "/callback") {
    res.writeHead(404);
    res.end("Not found");
    return;
  }

  const code = url.searchParams.get("code");
  const error = url.searchParams.get("error");

  if (error || !code) {
    res.writeHead(400, { "Content-Type": "text/html" });
    res.end(
      `<h2>Authorization failed</h2><p>${error ?? "No code received"}</p>`,
    );
    console.error("Authorization failed:", error ?? "no code received");
    process.exit(1);
  }

  try {
    const tokenRes = await fetch("https://www.strava.com/oauth/token", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        client_id: clientId,
        client_secret: clientSecret,
        code,
        grant_type: "authorization_code",
      }),
    });

    if (!tokenRes.ok) {
      const text = await tokenRes.text();
      throw new Error(`Token exchange failed (${tokenRes.status}): ${text}`);
    }

    const tokens = (await tokenRes.json()) as {
      access_token: string;
      refresh_token: string;
      athlete: { firstname: string; lastname: string };
    };

    updateEnvTokens(tokens);

    res.writeHead(200, { "Content-Type": "text/html" });
    res.end(
      `<h2>Authenticated as ${tokens.athlete.firstname} ${tokens.athlete.lastname}</h2>` +
        `<p>Tokens saved to .env. You can close this tab.</p>`,
    );

    console.log(
      `Authenticated as ${tokens.athlete.firstname} ${tokens.athlete.lastname}`,
    );
    console.log("Tokens written to .env");

    server.close();
  } catch (err) {
    res.writeHead(500, { "Content-Type": "text/html" });
    res.end(`<h2>Token exchange failed</h2><p>${err}</p>`);
    console.error(err);
    process.exit(1);
  }
});

server.listen(PORT, () => {
  console.log(`Opening Strava authorization page...`);
  console.log(`(If the browser doesn't open, visit: ${authUrl})`);
  openBrowser(authUrl);
});
