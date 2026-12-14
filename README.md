# AEO Copilot MCP Server

Connect [AEO Copilot](https://aeo-copilot.com) to Claude or any MCP-compatible assistant. Ask your AI how ChatGPT, Claude, Perplexity, Gemini and Google AI Overviews answer about your brand, then work through the fixes AEO Copilot finds (Actions) without switching tabs.

## What is AEO Copilot?

AI search engines are eating into traditional search traffic. When someone asks ChatGPT "What's the best tool for X?", your brand either shows up or it doesn't. Unlike Google, there's no ranking page to check.

[AEO Copilot](https://aeo-copilot.com) runs prompts against 4 engines of your choice out of ChatGPT, Claude, Perplexity, Gemini, and Google AI Overviews, and records whether your brand got mentioned, where it ranked, how it was described, and which competitors showed up instead. This MCP server puts that data inside your AI assistant.

## New in 2.4.1

- Listed in the [official MCP Registry](https://registry.modelcontextprotocol.io) as `io.github.sofianbettayeb/aeo-copilot-mcp`. No change to the tools.

## New in 2.4.0

- `update_brand`: edit a brand's name, website, industry, description, products or competitors. Only the fields you send change; lists replace the saved list.

## New in 2.3.0

Nothing changes in how you set it up or which tools you get.

- **Tool labels:** every tool has a readable title and says whether it only reads data or changes it, so your MCP client can ask before a tool edits, deletes or starts a run.
- **Clearer errors:** a failed call returns the API's own message in one sentence, and says when AEO Copilot can't be reached or had a server error.
- **Shared tools:** the tools now live in their own module (`aeo-copilot-mcp/tools`), ready for a remote, OAuth-based connector.

## New in 2.2.0

Your agent can now manage the settings behind a run and read your connected data, without opening the dashboard.

- **Topics:** `create_topic` takes a `searchLocation` (country, region, city), so every prompt in the topic runs from that place. `update_topic` renames a topic or changes its description, pages, keywords or location; `delete_topic` removes it and keeps its prompts.
- **Settings:** `get_engine_settings` and `update_engine_settings` choose the engines and the live web search default for the account. `get_brand_settings` and `update_brand_settings` set a brand's run schedule and live web search, and show how precisely each engine uses a topic's location.
- **Runs:** `get_run_status` tells you whether a run's answers have all arrived, prompt by prompt.
- **Technical scan:** `get_scan_result` reads the last scan without running a new one.
- **Data sources (paid plans):** `list_integrations`, `get_ai_arrivals` (visits from AI engines, from Google Analytics or PostHog), `get_crawler_traffic` (AI crawlers, from Cloudflare) and `get_search_queries` (Search Console and Bing queries, for the site or one page).

## New in 2.1.0

Your agent can now read and act on Site audit > Content, to improve the pages your prompts point to.

- `get_content_audit`: every audited page with its quality, substance, trust and copy scores, and the average over time.
- `get_content_audit_page`: one page's full report (failed checks, copy tells, fixes), its score history, the prompts that point to it and its open actions.
- `set_content_audit_pages` and `run_content_audit`: choose which pages are audited, and rescore them after you edit.

These need the new version of AEO Copilot on the brand.

## New in 2.0.0

Recommendations are now Actions, in the app and here.

- `get_recommendations` is removed, along with `GET /api/v1/brands/:id/recommendations`. Use `list_actions` to read what to fix and `update_action` to accept, dismiss or mark it done.
- `get_insights` keeps its `recommendations` field. It now holds your 3 most urgent open actions.

On 1.x, `get_recommendations` returns a 404. `npx aeo-copilot-mcp` picks up 2.0.0 on its own; if you pinned a version, move to `aeo-copilot-mcp@2`.

## Tools

| Tool | Description |
|------|-------------|
| `list_brands` | List all brands on your account |
| `list_topics` | List topics for a brand (e.g. "Product Comparisons", "Pricing Questions") |
| `get_results` | Per-prompt results for each engine the account tracks (ChatGPT, Claude, Perplexity, Gemini, Google AI Overviews): mention status, position, sentiment, sources, competitors, and the full answer text. Set `engine` to read just one LLM's answers (e.g. Claude) |
| `get_insights` | Overview metrics: % of AI answers that name your brand (per engine, with the change since the last run), share of voice, what changed, who's named instead, reputation, cited sources, topics |
| `list_actions` | Your brand's actions: page fixes, pages to create, sources to win, site fixes, each tied to the prompts it affects, with before/after for done ones |
| `update_action` | Accept, dismiss, mark done or reopen an action; done actions are measured on the next runs of their prompts |
| `get_reputation` | Reputation brands: answers that get your brand wrong (wrong product, outdated, contradicting your facts, engine doesn't know you), by engine, with the quote and the fact it conflicts with |
| `draft_brand_facts` | Draft brand facts from your website for review (nothing is saved) |
| `set_brand_facts` | Save the brand facts answers are checked against, then re-check the latest answers |
| `check_reputation` | Re-check the latest answers against the saved brand facts |
| `create_brand` | Create a new brand (subject to your plan's brand limit) |
| `update_brand` | Edit a brand's name, website, industry, description, products or competitors |
| `create_topic` | Create a topic cluster for a brand, optionally with a search location (country, region, city) its prompts run from |
| `update_topic` | Rename a topic, change its description, pages or keywords, or set, change or clear its search location |
| `delete_topic` | Delete a topic; its prompts and results are kept, ungrouped |
| `add_prompts` | Bulk-add prompts to a brand under a topic (subject to your plan's monthly prompt limit) |
| `list_prompts` | Every prompt of a brand with its id, topic, target page, last run and paused state, including prompts never run |
| `update_prompt` | Edit one prompt's text, topic or target page; past results stay linked |
| `update_prompts` | Edit up to 50 prompts in one call |
| `delete_prompts` | Delete prompts; restorable for 48 hours |
| `list_deleted_prompts` | Recently deleted prompts that can still be restored |
| `restore_prompts` | Undo a deletion |
| `run_brand_prompts` | Run all prompts for a brand (or one topic) across every enabled LLM |
| `get_run_status` | Whether the latest answers have all arrived: per prompt, the engines that answered, are still pending or failed, plus the scheduled run |
| `scan_brand` | Run the technical audit on the brand's website and return the full scan result |
| `get_scan_result` | Read the last technical scan without running a new one |
| `get_engine_settings` | The account's engines, what the plan allows, and the live web search default |
| `update_engine_settings` | Choose the engines runs use and the live web search default |
| `get_brand_settings` | A brand's schedule, live web search, data source, and how precisely each engine uses a topic's location |
| `update_brand_settings` | Change a brand's schedule (weekly, bimonthly, monthly, on or off) and its live web search |
| `list_integrations` | The brand's data sources (Search Console, Bing, Google Analytics, PostHog, Cloudflare) and whether each is connected |
| `get_ai_arrivals` | Visits from AI engines over 90 days, by referrer and page, or for one page (Google Analytics or PostHog) |
| `get_crawler_traffic` | AI crawler visits from Cloudflare: bots by purpose, pages crawled, errors, verified vs spoofed |
| `get_search_queries` | Google and Bing search queries for the site or one page, marked when a prompt already tracks them |
| `get_content_audit` | Site audit > Content: each audited page's quality, substance, trust and copy scores, the last change, prompts pointing to it, and the average over time |
| `get_content_audit_page` | One page's content report (failed checks, copy tells, fixes), score history, matched prompts and open actions, to improve that page |
| `set_content_audit_pages` | Replace the pages added to the content audit (up to 20); new pages are scored right away |
| `run_content_audit` | Rescore the content audit pages now, for example after editing a page |
| `create_index` | Create an industry index (brand-agnostic — every cited entity is captured) |
| `list_indexes` | List all industry indexes on your account |
| `add_index_topic` | Add a topic cluster to an index |
| `add_index_prompts` | Bulk-add prompts to a topic in an index |
| `run_index_prompts` | Run all index prompts on the account's selected engines and store full per-LLM results |
| `get_index_results` | Raw per-prompt results for an index across all LLMs |
| `get_index_share_of_voice` | Ranked entity list by citation frequency + concentration score (top-1 share, HHI) |
| `get_index_sources` | Domains ranked by citation frequency across every LLM response |
| `get_index_whitespace` | Prompts/topics where no entity is consistently cited — opportunity gaps |

## Setup

You need an AEO Copilot account on a paid plan (Startup, Freelancer or Agency). Free accounts can connect, but every tool answers with an upgrade message.

There are 2 ways to connect. Both give the same tools.

| | Remote connector (recommended) | Local server (npm) |
|---|---|---|
| Sign-in | Your AEO Copilot login, approved in the browser | An API key you create |
| Address | `https://aeo-copilot.com/mcp` | Runs on your machine with `npx` |
| Works in | Claude (web, desktop, mobile), Claude Code, any MCP client with OAuth | Claude Code, Claude Desktop, any MCP client that starts local servers |

### Remote connector: Claude (web, desktop and mobile)

1. In Claude, open **Settings → Connectors** and choose **Add custom connector**.
2. Name it **AEO Copilot** and enter `https://aeo-copilot.com/mcp`. Leave the advanced OAuth fields empty: Claude registers itself.
3. Click **Connect**. A tab opens on aeo-copilot.com: sign in if asked, then click **Allow**.
4. In a new chat, ask: "List my AEO Copilot brands."

On a Team or Enterprise plan, only an owner of the organization can add custom connectors.

### Remote connector: Claude Code

```bash
claude mcp add --transport http aeo-copilot https://aeo-copilot.com/mcp
```

Then type `/mcp` in Claude Code, select **aeo-copilot**, choose **Authenticate** and approve in the browser.

### Local server with an API key

1. Log in to [aeo-copilot.com](https://aeo-copilot.com), go to **Settings → API**, click **Create API key** and copy the key. It starts with `aeo_` and is shown only once.
2. Claude Code:

```bash
claude mcp add aeo-copilot -e AEO_COPILOT_API_KEY=aeo_your_key_here -- npx aeo-copilot-mcp
```

3. Claude Desktop: edit `claude_desktop_config.json` (macOS: `~/Library/Application Support/Claude/claude_desktop_config.json`, Windows: `%APPDATA%\Claude\claude_desktop_config.json`), then restart Claude Desktop.

```json
{
  "mcpServers": {
    "aeo-copilot": {
      "command": "npx",
      "args": ["aeo-copilot-mcp"],
      "env": {
        "AEO_COPILOT_API_KEY": "aeo_your_key_here"
      }
    }
  }
}
```

### Permissions, data and disconnecting

- A connected assistant can do what the AEO Copilot API allows on your plan: read your brands, topics, prompts and results, and, when you ask, create or change them or start a tracking run. Runs count toward your plan like runs you start in the app. Tools that change data are marked as such, so Claude asks before using them.
- AEO Copilot receives only the tool requests the assistant sends. It never receives your conversation, the assistant's memory or your files. Details: [privacy policy](https://aeo-copilot.com/privacy).
- To disconnect the remote connector, open **Settings → API** on aeo-copilot.com and click **Disconnect** next to the app under **Connected apps**. Access stops immediately. To stop the local server, revoke its API key on the same page.

### Troubleshooting

| What you see | What to do |
|---|---|
| "MCP access is available on the Startup, Freelancer, and Agency plans" | Upgrade at [aeo-copilot.com/account/billing](https://aeo-copilot.com/account/billing), then try again. Nothing needs reconnecting. |
| "Access token is invalid, expired or revoked" | The connection was disconnected or unused for 30 days. Reconnect: in Claude, open the connector and click **Connect**; in Claude Code, `/mcp` then **Authenticate**. |
| "This connection request expired or was already answered" | The approval page was open for more than 10 minutes. Start the connection again from your app. |
| "Add custom connector" is greyed out in Claude | Your organization's settings block custom connectors. Ask an owner, or use Claude Code or the local server. |
| "Invalid or revoked API key" (local server) | Create a new key in **Settings → API** and update `AEO_COPILOT_API_KEY`. |

Anything else: [hello@aeo-copilot.com](mailto:hello@aeo-copilot.com).

## What you can ask

- "What's my brand's AI visibility score?"
- "Show me exactly what Claude said about my brand"
- "Which prompts mention my competitors but not me?"
- "Show me my visibility trend for the last 30 days"
- "What topics are performing best in AI search?"
- "What should I fix to improve my AI visibility?"
- "Find my lowest-scoring page in the content audit, fix its copy on our site, then rescore it"
- "Go through my new actions, accept the page fixes worth doing, and make them on our site"
- "Which of the actions I finished last month actually got us named more often?"
- "How does my brand compare to [competitor] in AI-generated answers?"
- "What's the sentiment breakdown for my brand mentions?"
- "Draft brand facts for my Reputation brand from our website, and show me what to correct"
- "Which AI answers describe the wrong product, and where did they get it from?"
- "Add a topic searched from India with these 5 prompts, run it, and tell me when every answer is in"
- "Turn on live web search and weekly runs for this brand"
- "Which pages get the most visits from ChatGPT, and which questions do they rank for on Google?"
- "Which AI crawlers fetch our site, and which of our pages do they never reach?"

## API reference

### `list_brands`
```
GET /api/v1/brands
```
Returns all brands on your account: name, website, industry, products, competitors.

### `list_topics`
```
GET /api/v1/brands/:id/topics
```
Topics group related prompts. Each topic has a name, description, target pages, and keywords.

### `get_results`
```
GET /api/v1/brands/:id/results
```
Per-prompt results. Each entry includes mention status, position, sentiment, sources cited, and competitors — broken down by AI engine. Every engine block also carries `response`: the **full answer text** that engine returned for the prompt.

Optional filters:

| Parameter | Type | Description |
|-----------|------|-------------|
| `topicId` | string | Filter by topic |
| `engine` | string | Return only one engine's answers: `chatgpt`, `claude`, `perplexity`, `googleAio`, or `gemini`. Each result is flattened to that engine's block (including its `response` text) and prompts where it wasn't run are omitted. Omit to get every engine |
| `from` | ISO date | Start date, e.g. `2025-01-01` |
| `to` | ISO date | End date |
| `limit` | number | Max results (default 100, max 500) |

> The API has no server-side `engine` filter — it always returns a block per engine (null when that engine didn't run). The MCP server applies the `engine` filter client-side so you get a focused, smaller payload when you only want one LLM (e.g. exactly what Claude said).

### `get_insights`
```
GET /api/v1/brands/:id/insights
```
The same numbers as the Overview page:

- `visibility`: % of answers that name your brand (1 answer = 1 prompt on 1 engine, latest run of each active prompt), with `visibilityDelta` in points and the split by engine
- `shareOfVoice`: your mentions as a share of all mentions of you and your tracked competitors
- `changes`: prompts where an engine stopped or started naming you, and who was named instead
- `competitors`: you and your competitors ranked on the same metric
- `reputation`, `sources`, `topics`
- `recommendations`: your 3 most urgent open actions (id, priority, category, type, title, description, target). `list_actions` returns them all
- Legacy fields kept: sentiment, competitiveShare, visibilityTrend, topTopics, mentionVolume, competitorBreakdown

### `get_reputation`
```
GET /api/v1/brands/:id/reputation
```
For Reputation brands: every answer checked against your saved brand facts. Returns `status`, problems by type and engine, `fixes` (quote, conflicting fact, prompts, engine, cited sources), a prompts × engines `matrix`, `tone` on answers with no problem, `changes`, `sources` and the saved `facts`. "No problem found" means nothing conflicts with your facts, not that the answer is verified.

### `draft_brand_facts`
```
POST /api/v1/brands/:id/brand-facts/draft
```
Drafts aliases and 5 to 8 facts from your website, each with the page it came from. Nothing is saved.

### `set_brand_facts`
```
PUT /api/v1/brands/:id/brand-facts
{ "aliases": ["generic name"], "facts": [{ "id": "f1", "statement": "...", "kind": "identity", "source": null }] }
```
Replaces the facts (the version goes up by 1) and re-checks the latest answers. `kind` is one of identity, indication, regulatory, pricing, availability, other. Needs editor access. Accuracy checks run on paid plans.

### `check_reputation`
```
POST /api/v1/brands/:id/reputation/check
```
Re-checks the latest answers against the current facts in the background. Read the result with `get_reputation`.

### `list_actions`
```
GET /api/v1/brands/:id/actions?status=triage|accepted|done|dismissed
```
Actions for a Visibility-mode brand, high priority and most prompts first. Each has a `type` (`cited_not_named`, `content_gap`, `page_structure`, `content_quality`, `source_opportunity`, `site`), a `target` (page URL, topic, domain or site check), what's wrong (`summary`), what to do (`detail`), `evidence`, and the `prompts` it affects. Done actions carry `baseline` (at accept) and `result` (measured on runs after the change, `measuredAt`). `enabled: false` means Actions isn't switched on for the account yet.

### `update_action`
```
PATCH /api/v1/actions/:id   { "status": "accepted" }
```
Moves: triage → accepted or dismissed; accepted → done or triage; done → accepted; dismissed → triage. A skipped step returns 409. Needs editor access.

### `create_brand`
```
POST /api/v1/brands
```
Create a new brand. Body: `name` (required), `website`, `industry`, `products[]`, `competitors[]`. Returns 402 if you've hit your plan's brand limit.

### `update_brand`
```
PATCH /api/v1/brands/:id   { "competitors": ["Rival A", "Rival B"] }
```
Edit a brand. Body: any of `name`, `website`, `industry`, `description`, `products[]`, `competitors[]`. Only the fields sent change; lists replace the saved list (trimmed, duplicates dropped). Mode can't be changed. Needs editor access.

### `create_topic`
```
POST /api/v1/brands/:id/topics
```
Create a topic cluster. Body: `name` (required), `description`, `pages[]`, `keywords[]`, `searchLocation` (`{ country, region?, city? }`, country as an ISO 3166-1 alpha-2 code such as `IN`). Every prompt in the topic runs from that location.

### `update_topic`
```
PATCH /api/v1/topics/:id
```
Change a topic. Body: any of `name`, `description` (null clears it), `pages[]`, `keywords[]`, `searchLocation` (`{ country, region?, city? }`, or null to clear it). `pages` and `keywords` replace the saved list. Editor access.

### `delete_topic`
```
DELETE /api/v1/topics/:id
```
Delete a topic. Its prompts and their results are kept, ungrouped. Returns `{ id, deleted, promptsUngrouped }`. Editor access.

### `add_prompts`
```
POST /api/v1/brands/:id/prompts
```
Bulk-add prompts under a topic. Body: `topicId` (required), `prompts[]` (required, array of strings). Returns 402 if adding these prompts would exceed your plan's monthly prompt limit.

### `list_prompts`
```
GET /api/v1/brands/:id/prompts
```
Every prompt of the brand with its id, text, topic, target page, last run and paused state. Optional query param `topicId`.

### `update_prompt` / `update_prompts`
```
PATCH /api/v1/prompts/:id
PATCH /api/v1/prompts
```
Edit a prompt's `text`, `topicId` or `recommendationPageUrl`; the bulk form takes `updates[]` (up to 50, each with its `id`). Past results stay linked.

### `delete_prompts` / `list_deleted_prompts` / `restore_prompts`
```
POST /api/v1/prompts/bulk-delete
GET  /api/v1/prompts/deleted?brandId=
POST /api/v1/prompts/bulk-restore
```
Deleted prompts can be restored for 48 hours, by delete batch.

### `run_brand_prompts`
```
POST /api/v1/brands/:id/run
```
Run all prompts across every enabled LLM. Optional query param `topicId` to scope to a single topic. Returns the count of prompts run once the live engines answered.

### `get_run_status`
```
GET /api/v1/brands/:id/run-status
```
Whether the latest answers have all arrived. Some land after a run returns: BYOK tasks still running, or a scheduled Claude batch. Optional query param `topicId`. Returns `complete`, `pendingAnswers`, `neverRun`, `scheduledRun` (`inProgress`, `lastRunAt`, `nextRunAt`) and, per active prompt, `lastRunAt`, `answered[]`, `pending[]` and `failed[]` (engine and reason).

### `scan_brand`
```
POST /api/v1/brands/:id/scan
```
Run the technical audit on the brand's website. Returns the full scan result (schema markup, sitemap, llms.txt, etc.) — same data the dashboard's technical scan view shows.

### `get_scan_result`
```
GET /api/v1/brands/:id/scan
```
The last technical scan, without running a new one. Returns 404 `NO_SCAN` when the brand was never scanned.

### `get_engine_settings` / `update_engine_settings`
```
GET   /api/v1/settings/engines
PATCH /api/v1/settings/engines
```
The account's engines and live web search default, used by every brand the account owns. Returns `enabledEngines`, `allowedEngines`, `planLockedEngines`, `maxSelectedEngines`, `liveWebSearch`, `planAllowsLiveWebSearch`. Body for PATCH: `enabledEngines[]` (from `chatgpt`, `claude`, `perplexity`, `googleaio`, `gemini`; at least 1) and/or `liveWebSearch` (paid plans).

### `get_brand_settings` / `update_brand_settings`
```
GET   /api/v1/brands/:id/settings
PATCH /api/v1/brands/:id/settings
```
A brand's `schedule` (`frequency`, `isEnabled`, `lastRunAt`, `nextRunAt`), `liveWebSearch` (`brand` override, `account` default, `effective`), `dataSource` (`managed`, `openrouter` or `querying`) and `locationSupport`: per engine, how precisely it runs from a topic's location (`city`, `country`, `hint` or `none`). Body for PATCH: `frequency` (`weekly`, `bimonthly`, `monthly`; weekly and bimonthly need a paid plan), `scheduleEnabled`, `liveWebSearch` (true, false, or null to follow the account). Editor access.

## Data sources

Read-only. Connecting a source happens in the web app, since each one needs your own sign-in with the provider. The data reads need a paid plan.

### `list_integrations`
```
GET /api/v1/brands/:id/integrations
```
The brand's sources and their state. Free accounts get the list too, with `locked: true`.

### `get_ai_arrivals`
```
GET /api/v1/brands/:id/arrivals
```
Visits from AI engines over the last 90 days, from Google Analytics or PostHog: totals, by referrer and by landing page. Optional query param `page` (a path such as `/pricing`) for one page, with the site total.

### `get_crawler_traffic`
```
GET /api/v1/brands/:id/crawler-traffic
```
AI crawler visits from Cloudflare: bots grouped by purpose, pages crawled, crawl errors, verified vs spoofed, and the AI bot blocking setting. `traffic` is null when Cloudflare isn't connected.

### `get_search_queries`
```
GET /api/v1/brands/:id/search-queries
```
Search Console and Bing queries the site shows up for, with clicks, impressions and position, grouped by phrasing and marked when a prompt already tracks them. Optional query param `page` for one page's queries.

### `get_content_audit`
```
GET /api/v1/brands/:id/content-audit
```
Audited pages with their scores (`quality`, `substance`, `trust`, `copy`, 0-100), the pages added by URL list (`addedUrls`), the average quality and its history by day. `processing` is true while pages are being scored. `enabled: false` when the brand is not on the new version.

### `get_content_audit_page`
```
GET /api/v1/brands/:id/content-audit/page?url=
```
One page: `page` (scores), `report` (the slop detector's copy and quality reports), `history`, `prompts` pointing to the page, and `actions` about it. 404 when the page hasn't been scored.

### `set_content_audit_pages`
```
PUT /api/v1/brands/:id/content-audit/pages   { "urls": [...] }
```
Replaces the added pages (up to 20, on the brand's site). Returns `saved` and `refused` with the reason. Editor access.

### `run_content_audit`
```
POST /api/v1/brands/:id/content-audit/run
```
Rescores the content audit pages in the background (202). Editor access.

## Industry indexes

Indexes are brand-agnostic: instead of tracking how *your* brand is mentioned, an index tracks **every entity** cited across an industry's prompts. Useful for category mapping, competitive whitespace, and seeing which sources the LLMs lean on.

### `create_index`
```
POST /api/v1/indexes
```
Create an industry index. Body: `name` (required), `industry` (required), `description`.

### `list_indexes`
```
GET /api/v1/indexes
```
List all indexes on your account.

### `add_index_topic`
```
POST /api/v1/indexes/:id/topics
```
Add a topic cluster. Body: `name` (required), `description`.

### `add_index_prompts`
```
POST /api/v1/indexes/:id/prompts
```
Bulk-add prompts under a topic. Body: `topicId` (required), `prompts[]` (required, array of strings).

### `run_index_prompts`
```
POST /api/v1/indexes/:id/run
```
Run every prompt on the engines the account has selected (up to 4 of ChatGPT, Claude, Perplexity, Gemini, Google AI Overviews). All extracted entities are stored as competitors — no brand filter.

### `get_index_results`
```
GET /api/v1/indexes/:id/results
```
Raw per-prompt results across all LLMs. Same shape as `/brands/:id/results` minus the brand-mention fields.

### `get_index_share_of_voice`
```
GET /api/v1/indexes/:id/share-of-voice
```
Ranked entity list by citation frequency, plus a concentration score:

- `top1Share`: the % of mentions held by the most-cited entity
- `hhi`: an HHI-style index (sum of squared shares × 10,000) showing how concentrated mentions are. Higher = more dominated by a few entities.

### `get_index_sources`
```
GET /api/v1/indexes/:id/sources
```
Domains ranked by citation frequency across every LLM response in the index.

### `get_index_whitespace`
```
GET /api/v1/indexes/:id/whitespace
```
Prompts and topics where **no entity is consistently cited** — i.e. fewer than 1 consistent entity appears across at least 50% of runs. These are the gaps where a brand can establish authority before the category solidifies.

## Development

```bash
git clone https://github.com/sofianbettayeb/aeo-copilot-mcp
cd aeo-copilot-mcp
npm install
AEO_COPILOT_API_KEY=aeo_your_key npm run dev
```

To run against another instance, such as a local AEO Copilot dev server, set `AEO_COPILOT_BASE_URL` (default `https://aeo-copilot.com`):

```bash
AEO_COPILOT_BASE_URL=http://localhost:3000 AEO_COPILOT_API_KEY=aeo_your_key npm run dev
```

## License

MIT
