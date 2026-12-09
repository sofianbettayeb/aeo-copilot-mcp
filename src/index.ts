#!/usr/bin/env node
// Local (stdio) entry point: runs on the user's machine with an API key.
// The tools live in tools.ts and are shared with the remote /mcp endpoint.
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { createApiFetch } from "./api.js";
import { registerTools } from "./tools.js";
import { VERSION } from "./version.js";

// AEO_COPILOT_BASE_URL points the server at another instance, such as a
// local dev server. Defaults to production.
const BASE_URL = process.env.AEO_COPILOT_BASE_URL || "https://aeo-copilot.com";

const KEY_HELP =
  "Create one at https://aeo-copilot.com/settings/api (Settings → API → Create API key). " +
  "API keys need a paid plan. In Claude Code, swap the key with: " +
  "claude mcp remove aeo-copilot -s user, then claude mcp add aeo-copilot -s user -e AEO_COPILOT_API_KEY=<your key> -- npx -y aeo-copilot-mcp";

// Placeholders copied from the README or the setup guide, left in by mistake.
function isPlaceholderKey(key: string): boolean {
  return /^(aeo_)?(your|my)_?(api_?)?key(_here)?$|^<.*>$/i.test(key.trim());
}

function getApiKey(): string {
  const key = process.env.AEO_COPILOT_API_KEY;
  if (!key) {
    throw new Error(`AEO_COPILOT_API_KEY environment variable is not set. ${KEY_HELP}`);
  }
  if (isPlaceholderKey(key)) {
    throw new Error(`AEO_COPILOT_API_KEY is still the placeholder "${key}", not a real key. ${KEY_HELP}`);
  }
  return key;
}

const server = new McpServer({ name: "aeo-copilot", version: VERSION });

registerTools(
  server,
  createApiFetch({
    baseUrl: BASE_URL,
    getToken: getApiKey,
    authHelp: KEY_HELP,
  })
);

await server.connect(new StdioServerTransport());
