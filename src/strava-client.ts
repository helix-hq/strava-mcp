import { updateEnvTokens } from "./env.js";

const BASE_URL = "https://www.strava.com/api/v3";
const TOKEN_URL = "https://www.strava.com/oauth/token";

export class StravaClient {
  private accessToken: string;
  private refreshToken: string | undefined;
  private clientId: string | undefined;
  private clientSecret: string | undefined;

  constructor() {
    const token = process.env.STRAVA_ACCESS_TOKEN;
    if (!token) {
      throw new Error("STRAVA_ACCESS_TOKEN environment variable is required");
    }
    this.accessToken = token;
    this.refreshToken = process.env.STRAVA_REFRESH_TOKEN;
    this.clientId = process.env.STRAVA_CLIENT_ID;
    this.clientSecret = process.env.STRAVA_CLIENT_SECRET;
  }

  private canRefresh(): boolean {
    return !!(this.refreshToken && this.clientId && this.clientSecret);
  }

  private async refresh(): Promise<void> {
    const res = await fetch(TOKEN_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        client_id: this.clientId,
        client_secret: this.clientSecret,
        grant_type: "refresh_token",
        refresh_token: this.refreshToken,
      }),
    });

    if (!res.ok) {
      const text = await res.text();
      throw new Error(`Token refresh failed (${res.status}): ${text}`);
    }

    const data = (await res.json()) as {
      access_token: string;
      refresh_token: string;
    };
    this.accessToken = data.access_token;
    this.refreshToken = data.refresh_token;

    updateEnvTokens(data);
  }

  private async request(
    method: string,
    path: string,
    params?: Record<string, string | number | boolean | undefined>,
    body?: Record<string, unknown>,
  ): Promise<unknown> {
    const doRequest = async (): Promise<Response> => {
      let url = `${BASE_URL}${path}`;
      if (params) {
        const filtered = Object.entries(params).filter(
          ([, v]) => v !== undefined,
        );
        if (filtered.length > 0) {
          url += "?" + new URLSearchParams(
            filtered.map(([k, v]) => [k, String(v)]),
          ).toString();
        }
      }

      const headers: Record<string, string> = {
        Authorization: `Bearer ${this.accessToken}`,
      };

      const init: RequestInit = { method, headers };
      if (body) {
        headers["Content-Type"] = "application/json";
        init.body = JSON.stringify(body);
      }

      return fetch(url, init);
    };

    let res: Response;
    try {
      res = await doRequest();
    } catch (err) {
      throw new Error(
        `Network error: ${err instanceof Error ? err.message : err}` +
          ` (NODE_TLS_REJECT_UNAUTHORIZED=${process.env.NODE_TLS_REJECT_UNAUTHORIZED ?? "unset"}` +
          `, HTTPS_PROXY=${process.env.HTTPS_PROXY ?? process.env.https_proxy ?? "unset"})`
      );
    }

    if (res.status === 401 && this.canRefresh()) {
      await this.refresh();
      res = await doRequest();
    }

    if (!res.ok) {
      const text = await res.text();
      throw new Error(`Strava API error ${res.status} ${method} ${path}: ${text}`);
    }

    return res.json();
  }

  async get(
    path: string,
    params?: Record<string, string | number | boolean | undefined>,
  ): Promise<unknown> {
    return this.request("GET", path, params);
  }

  async post(
    path: string,
    body?: Record<string, unknown>,
  ): Promise<unknown> {
    return this.request("POST", path, undefined, body);
  }

  async put(
    path: string,
    body?: Record<string, unknown>,
  ): Promise<unknown> {
    return this.request("PUT", path, undefined, body);
  }
}
