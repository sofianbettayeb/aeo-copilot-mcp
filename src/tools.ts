import type { McpServer, ToolCallback } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { ToolAnnotations } from "@modelcontextprotocol/sdk/types.js";
import { z, type ZodRawShape } from "zod";
import type { ApiFetch } from "./api.js";

// Shared by every entry point: the stdio package (API key) and the remote
// /mcp endpoint (OAuth). Each entry point supplies its own apiFetch, which
// carries the caller's credential; the tools never see it.

// Reads data saved in AEO Copilot; changes nothing.
const READ: ToolAnnotations = { readOnlyHint: true, openWorldHint: false };
// Fetches a public website or asks AI engines, and changes nothing.
const READ_WEB: ToolAnnotations = { readOnlyHint: true, openWorldHint: true };
// Creates, edits, deletes or starts something in AEO Copilot.
const WRITE: ToolAnnotations = { readOnlyHint: false, destructiveHint: true, openWorldHint: false };
// Same, and reaches outside AEO Copilot (AI engines, the brand's website).
const WRITE_WEB: ToolAnnotations = { readOnlyHint: false, destructiveHint: true, openWorldHint: true };

// Title and annotations per tool. Every registered tool must have an entry:
// the Claude Connectors Directory rejects tools without them.
const TOOL_META = {
  list_brands: { title: "List brands", annotations: READ },
  list_topics: { title: "List topics", annotations: READ },
  get_results: { title: "Get prompt results", annotations: READ },
  get_insights: { title: "Get brand overview", annotations: READ },
  get_reputation: { title: "Get reputation check", annotations: READ },
  draft_brand_facts: { title: "Draft brand facts", annotations: READ_WEB },
  set_brand_facts: { title: "Save brand facts", annotations: WRITE },
  check_reputation: { title: "Re-check reputation", annotations: WRITE },
  list_actions: { title: "List actions", annotations: READ },
  update_action: { title: "Move an action", annotations: WRITE },
  create_brand: { title: "Create brand", annotations: WRITE },
  update_brand: { title: "Edit brand", annotations: WRITE },
  create_topic: { title: "Create topic", annotations: WRITE },
  add_prompts: { title: "Add prompts", annotations: WRITE },
  update_prompt: { title: "Edit prompt", annotations: WRITE },
  update_prompts: { title: "Edit prompts in bulk", annotations: WRITE },
  list_prompts: { title: "List prompts", annotations: READ },
  list_deleted_prompts: { title: "List deleted prompts", annotations: READ },
  restore_prompts: { title: "Restore deleted prompts", annotations: WRITE },
  delete_prompts: { title: "Delete prompts", annotations: WRITE },
  run_brand_prompts: { title: "Run brand prompts", annotations: WRITE_WEB },
  scan_brand: { title: "Run technical scan", annotations: WRITE_WEB },
  get_scan_result: { title: "Get technical scan", annotations: READ },
  get_run_status: { title: "Get run status", annotations: READ },
  update_topic: { title: "Edit topic", annotations: WRITE },
  delete_topic: { title: "Delete topic", annotations: WRITE },
  get_engine_settings: { title: "Get engine settings", annotations: READ },
  update_engine_settings: { title: "Change engine settings", annotations: WRITE },
  get_brand_settings: { title: "Get brand settings", annotations: READ },
  update_brand_settings: { title: "Change brand settings", annotations: WRITE },
  list_integrations: { title: "List data sources", annotations: READ },
  get_ai_arrivals: { title: "Get AI referral visits", annotations: READ },
  get_crawler_traffic: { title: "Get AI crawler traffic", annotations: READ },
  get_search_queries: { title: "Get search queries", annotations: READ },
  create_index: { title: "Create industry index", annotations: WRITE },
  list_indexes: { title: "List industry indexes", annotations: READ },
  add_index_topic: { title: "Add index topic", annotations: WRITE },
  add_index_prompts: { title: "Add index prompts", annotations: WRITE },
  run_index_prompts: { title: "Run index prompts", annotations: WRITE_WEB },
  get_index_results: { title: "Get index results", annotations: READ },
  get_index_share_of_voice: { title: "Get index share of voice", annotations: READ },
  get_index_sources: { title: "Get index sources", annotations: READ },
  get_index_whitespace: { title: "Get index whitespace", annotations: READ },
  discover_audit_pages: { title: "Discover audit pages", annotations: READ_WEB },
  run_deep_audit: { title: "Run deep tech audit", annotations: WRITE_WEB },
  get_audit_result: { title: "Get tech audit", annotations: READ },
  get_content_audit: { title: "Get content audit", annotations: READ },
  get_content_audit_page: { title: "Get content audit page", annotations: READ },
  set_content_audit_pages: { title: "Set content audit pages", annotations: WRITE_WEB },
  run_content_audit: { title: "Rescore content audit", annotations: WRITE_WEB },
} satisfies Record<string, { title: string; annotations: ToolAnnotations }>;

export type ToolName = keyof typeof TOOL_META;
export const TOOL_NAMES = Object.keys(TOOL_META) as ToolName[];

export function registerTools(server: McpServer, apiFetch: ApiFetch): void {
  function tool<Args extends ZodRawShape>(
    name: ToolName,
    description: string,
    inputSchema: Args,
    cb: ToolCallback<Args>
  ) {
    const { title, annotations } = TOOL_META[name];
    server.registerTool(name, { title, description, inputSchema, annotations }, cb);
  }

  function text(data: unknown) {
    return { content: [{ type: "text" as const, text: JSON.stringify(data, null, 2) }] };
  }

  const searchLocationInput = z.object({
    country: z.string().length(2).describe("ISO 3166-1 alpha-2 country code, e.g. IN, US, GB"),
    region: z.string().optional().describe("State, province or other subdivision, e.g. Maharashtra"),
    city: z.string().optional().describe("City, e.g. Mumbai"),
  });

  // ── Tool: list_brands ─────────────────────────────────────────────────────────

  tool(
    "list_brands",
    "List all brands you have access to in AEO Copilot.",
    {},
    async () => {
      const data = await apiFetch("/api/v1/brands");
      return text(data);
    }
  );

  // ── Tool: list_topics ─────────────────────────────────────────────────────────

  tool(
    "list_topics",
    "List all topics configured for a brand. Topics group related prompts together (e.g. 'Product Comparisons', 'Feature Questions').",
    {
      brandId: z.string().describe("The brand UUID from list_brands"),
    },
    async ({ brandId }) => {
      const data = await apiFetch(`/api/v1/brands/${brandId}/topics`);
      return text(data);
    }
  );

  // ── Tool: get_results ─────────────────────────────────────────────────────────

  tool(
    "get_results",
    "Get prompt execution results for a brand across AI engines. Each account tracks up to 4 of 5 engines: ChatGPT, Claude, Perplexity, Gemini, Google AI Overviews (simulated). Each result includes a per-engine block for every engine that ran with the full answer text (`response`), plus whether your brand was mentioned, its position, sentiment, sources, and which competitors appeared. Set `engine` to return only one engine's answers — e.g. 'claude' to read exactly what Claude said.",
    {
      brandId: z.string().describe("The brand UUID from list_brands"),
      topicId: z
        .string()
        .optional()
        .describe("Filter results to a specific topic UUID"),
      engine: z
        .enum(["chatgpt", "claude", "perplexity", "googleAio", "gemini"])
        .optional()
        .describe(
          "Return only this engine's answer/response for each prompt (e.g. 'claude' or 'gemini'). Prompts where that engine did not run are left out. Omit to get every engine's block."
        ),
      from: z
        .string()
        .optional()
        .describe("Start date filter in ISO format (e.g. 2025-01-01)"),
      to: z
        .string()
        .optional()
        .describe("End date filter in ISO format (e.g. 2025-03-31)"),
      limit: z
        .number()
        .int()
        .min(1)
        .max(500)
        .optional()
        .describe("Max results to return (default 100, max 500)"),
    },
    async ({ brandId, topicId, engine, from, to, limit }) => {
      const params = new URLSearchParams();
      if (topicId) params.set("topicId", topicId);
      if (from) params.set("from", from);
      if (to) params.set("to", to);
      if (limit !== undefined) params.set("limit", String(limit));

      const query = params.toString() ? `?${params.toString()}` : "";
      const data = (await apiFetch(
        `/api/v1/brands/${brandId}/results${query}`
      )) as { data?: unknown[]; total?: number };

      // The API has no server-side engine filter — it always returns a block
      // per engine (null when that engine didn't run). When the caller asks for one engine, flatten each result
      // to that engine's answer so the payload is focused (and much smaller).
      let payload: unknown = data;
      if (engine && Array.isArray(data?.data)) {
        const filtered = (data.data as Record<string, any>[])
          .map((r) => {
            const block = r[engine];
            if (!block) return null; // engine not run for this prompt
            return {
              promptId: r.promptId,
              promptText: r.promptText,
              topicId: r.topicId,
              topicName: r.topicName,
              runDate: r.runDate,
              engine,
              mentioned: block.mentioned,
              position: block.position,
              sentiment: block.sentiment,
              sources: block.sources,
              competitors: block.competitors,
              response: block.response ?? null,
            };
          })
          .filter(Boolean);
        payload = { data: filtered, total: filtered.length, engine };
      }

      return {
        content: [{ type: "text", text: JSON.stringify(payload, null, 2) }],
      };
    }
  );

  // ── Tool: get_insights ────────────────────────────────────────────────────────

  tool(
    "get_insights",
    "Get the overview metrics for a brand, the same numbers the Overview page shows. `visibility` is the % of answers that name the brand (1 answer = 1 prompt on 1 engine, latest result per active prompt), `visibilityDelta` the change in points against each prompt's previous result, `engines` the split by ChatGPT, Claude, Perplexity, Google AI Overview and Gemini, `shareOfVoice` the brand's mentions as a share of all mentions of the brand and its tracked competitors. Also returns `run` (Baseline or Pulse, last and next run), `changes` (prompts where engines stopped or started naming the brand, and who was named instead), `competitors` (brand and competitors ranked on the same metric), `gap` (answers naming a competitor but not the brand), `reputation` (sentiment on answers that name the brand, with an excerpt), `sources` (cited domains), `topics`, `recommendations` (the brand's 3 most urgent open actions, each with id, priority, category, type, title, description and target; list_actions has them all), plus the legacy fields sentiment, competitiveShare, visibilityTrend, topTopics, mentionVolume and competitorBreakdown.",
    {
      brandId: z.string().describe("The brand UUID from list_brands"),
    },
    async ({ brandId }) => {
      const data = await apiFetch(`/api/v1/brands/${brandId}/insights`);
      return text(data);
    }
  );

  // ── Tool: get_reputation ──────────────────────────────────────────────────────

  tool(
    "get_reputation",
    "For a Reputation-mode brand: whether AI engines get the brand right, checked against the brand facts the owner saved. Returns `status` (graded, grading, no_facts, not_on_plan, no_runs), `problems` by type (wrong_product, contradicts, outdated, not_named, doesnt_know), problems per engine, `fixes` (each with the quoted sentence, the fact it conflicts with, the prompts, the engine and cited sources), a prompts x engines `matrix` of verdicts, `tone` on answers with no problem, `changes` since the previous run, `sources`, and the saved `facts`. 'No problem found' means nothing conflicts with the saved facts, not that the answer is verified.",
    {
      brandId: z.string().describe("The brand UUID from list_brands (must be a Reputation-mode brand)"),
    },
    async ({ brandId }) => {
      const data = await apiFetch(`/api/v1/brands/${brandId}/reputation`);
      return text(data);
    }
  );

  // ── Tools: brand facts (Reputation brands) ───────────────────────────────────

  const FACT_KINDS = ["identity", "indication", "regulatory", "pricing", "availability", "other"] as const;

  tool(
    "draft_brand_facts",
    "Draft brand facts for a Reputation-mode brand from its own website (homepage plus up to 2 product pages). Returns `aliases` and 5-8 `facts`, each with a `kind` and the `source` page it came from. Nothing is saved, and drafted facts are not verified: the user should correct and confirm them before they are saved with set_brand_facts.",
    {
      brandId: z.string().describe("The brand UUID from list_brands (must be a Reputation-mode brand)"),
    },
    async ({ brandId }) => {
      const data = await apiFetch(`/api/v1/brands/${brandId}/brand-facts/draft`, { method: "POST" });
      return text(data);
    }
  );

  tool(
    "set_brand_facts",
    "Save the brand facts that answers are checked against, replacing the current list (the version goes up by 1), then re-check the latest answers in the background. Only save facts the user confirmed are true today. Needs editor access to the brand.",
    {
      brandId: z.string().describe("The brand UUID from list_brands (must be a Reputation-mode brand)"),
      aliases: z.array(z.string()).max(10).describe("Other names engines may use: generic name, former names, product names"),
      facts: z
        .array(
          z.object({
            id: z.string().describe("Short stable id, e.g. f1"),
            statement: z.string().describe("1 plain sentence that is true today"),
            kind: z.enum(FACT_KINDS),
            source: z.string().url().nullable().optional().describe("Page the fact comes from, if any"),
          })
        )
        .min(1)
        .max(15),
    },
    async ({ brandId, aliases, facts }) => {
      const data = await apiFetch(`/api/v1/brands/${brandId}/brand-facts`, { method: "PUT", body: { aliases, facts } });
      return text(data);
    }
  );

  tool(
    "check_reputation",
    "Re-check the latest answers of a Reputation-mode brand against its saved brand facts (answers already checked with the current facts are skipped). Runs in the background; get_reputation shows `status` 'grading' until it's done. Needs editor access.",
    {
      brandId: z.string().describe("The brand UUID from list_brands (must be a Reputation-mode brand)"),
    },
    async ({ brandId }) => {
      const data = await apiFetch(`/api/v1/brands/${brandId}/reputation/check`, { method: "POST" });
      return text(data);
    }
  );

  // ── Tool: list_actions ────────────────────────────────────────────────────────

  tool(
    "list_actions",
    "List a Visibility-mode brand's actions: the work AEO Copilot found in its AI answers and pages, each tied to the prompts it affects. Types: cited_not_named (AI cites your page but names others), content_gap (no page answers the topic), page_structure (a fix on a specific page), source_opportunity (a site AI cites where you're not mentioned), site (site-wide). Statuses: triage (new, to decide), accepted (planned), done (before/after measured on later runs: `baseline` vs `result`, `measuredAt`), dismissed. Statuses change through update_action. If `enabled` is false, Actions isn't switched on for this account yet, so there are no actions to list. Actions can also be `expired` (set by the system, never moved by hand); they appear only when listing without a status filter.",
    {
      brandId: z.string().describe("The brand UUID from list_brands"),
      status: z
        .enum(["triage", "accepted", "done", "dismissed"])
        .optional()
        .describe("Only actions in this status. Omit for all."),
    },
    async ({ brandId, status }) => {
      const query = status ? `?status=${status}` : "";
      const data = await apiFetch(`/api/v1/brands/${brandId}/actions${query}`);
      return text(data);
    }
  );

  // ── Tool: update_action ───────────────────────────────────────────────────────

  tool(
    "update_action",
    "Move an action: triage → accepted (saves the visibility baseline of its prompts) or dismissed; accepted → done (its result is measured on the next runs of its prompts) or back to triage; done → accepted to reopen; dismissed → triage to restore. Mark an action done only once the change is live. Needs editor access; a move that skips a step returns a 409 error.",
    {
      actionId: z.string().describe("The action id from list_actions"),
      status: z.enum(["triage", "accepted", "done", "dismissed"]).describe("The status to move it to"),
    },
    async ({ actionId, status }) => {
      const data = await apiFetch(`/api/v1/actions/${actionId}`, { method: "PATCH", body: { status } });
      return text(data);
    }
  );

  // ── Tool: create_brand ────────────────────────────────────────────────────────

  tool(
    "create_brand",
    "Create a new brand on your AEO Copilot account. Subject to your plan's brand limit — the API will return an error if you've reached it.",
    {
      name: z.string().min(1).describe("Brand name"),
      website: z
        .string()
        .url()
        .optional()
        .describe("Brand website URL (e.g. https://example.com)"),
      industry: z.string().optional().describe("Industry or vertical"),
      products: z
        .array(z.string())
        .optional()
        .describe("List of products or services the brand offers"),
      competitors: z
        .array(z.string())
        .optional()
        .describe("List of competitor names"),
    },
    async ({ name, website, industry, products, competitors }) => {
      const data = await apiFetch("/api/v1/brands", {
        method: "POST",
        body: { name, website, industry, products, competitors },
      });
      return text(data);
    }
  );

  // ── Tool: update_brand ────────────────────────────────────────────────────────

  tool(
    "update_brand",
    "Edit an existing brand: name, website, industry, description, products or competitors. Only the fields you pass change. `products` and `competitors` replace the saved list, so send the full list you want (list_brands shows the current one); pass [] to clear it. Mode can't be changed. Needs editor access to the brand.",
    {
      brandId: z.string().describe("The brand UUID from list_brands"),
      name: z.string().min(1).optional().describe("Brand name"),
      website: z.string().url().optional().describe("Brand website URL (e.g. https://example.com)"),
      industry: z.string().nullable().optional().describe("Industry or vertical (null clears it)"),
      description: z.string().nullable().optional().describe("Short description of the brand (null clears it)"),
      products: z.array(z.string()).optional().describe("Full list of products or services; replaces the saved list"),
      competitors: z.array(z.string()).optional().describe("Full list of competitor names; replaces the saved list"),
    },
    async ({ brandId, ...fields }) => {
      const body = Object.fromEntries(Object.entries(fields).filter(([, v]) => v !== undefined));
      if (Object.keys(body).length === 0) {
        throw new Error("Pass at least one field to change: name, website, industry, description, products or competitors.");
      }
      return text(await apiFetch(`/api/v1/brands/${brandId}`, { method: "PATCH", body }));
    }
  );

  // ── Tool: create_topic ────────────────────────────────────────────────────────

  tool(
    "create_topic",
    "Create a topic cluster for a brand. Topics group related prompts (e.g. 'Pricing Questions', 'Product Comparisons'). Optionally set a search location (country, region, city) that all the topic's prompts run from.",
    {
      brandId: z.string().describe("The brand UUID from list_brands"),
      name: z.string().min(1).describe("Topic name"),
      description: z
        .string()
        .optional()
        .describe("What this topic covers"),
      pages: z
        .array(z.string())
        .optional()
        .describe("Target page URLs that the topic should drive traffic to"),
      keywords: z
        .array(z.string())
        .optional()
        .describe("Keywords associated with this topic"),
      searchLocation: searchLocationInput
        .optional()
        .describe(
          "Where this topic's prompts are searched from. Every prompt in the topic runs from this place, so keep the location out of the prompt text. Omit for the engines' defaults."
        ),
    },
    async ({ brandId, name, description, pages, keywords, searchLocation }) => {
      const data = await apiFetch(`/api/v1/brands/${brandId}/topics`, {
        method: "POST",
        body: { name, description, pages, keywords, searchLocation },
      });
      return text(data);
    }
  );

  // ── Tool: add_prompts ─────────────────────────────────────────────────────────

  tool(
    "add_prompts",
    "Bulk-add prompts to a brand under a specific topic. Subject to your plan's monthly prompt limit — the API will return an error if you've reached it.",
    {
      brandId: z.string().describe("The brand UUID from list_brands"),
      topicId: z
        .string()
        .describe("The topic UUID from list_topics — prompts are grouped under a topic"),
      prompts: z
        .array(z.string().min(1))
        .min(1)
        .describe("Array of prompt strings to add"),
    },
    async ({ brandId, topicId, prompts }) => {
      const data = await apiFetch(`/api/v1/brands/${brandId}/prompts`, {
        method: "POST",
        body: { topicId, prompts: prompts.map((text) => ({ text })) },
      });
      return text(data);
    }
  );

  // ── Tool: update_prompt ───────────────────────────────────────────────────────

  const promptEditFields = {
    text: z
      .string()
      .min(1)
      .optional()
      .describe("New prompt text. Past results stay linked to this prompt; future runs use the new text."),
    llm: z
      .string()
      .optional()
      .describe("LLM engine label (one of: ChatGPT, Claude, Perplexity, Google AIO, Gemini)"),
    topicId: z
      .string()
      .nullable()
      .optional()
      .describe("Move the prompt to another topic UUID (must belong to the same brand), or null to ungroup"),
    recommendationPageUrl: z
      .string()
      .nullable()
      .optional()
      .describe("Target page URL this prompt should drive traffic to, or null to clear"),
  };

  tool(
    "update_prompt",
    "Edit a single prompt: its text, topic, or target page URL. Editing the text keeps all past results linked to the prompt — only future runs use the new wording.",
    {
      promptId: z.string().describe("The prompt UUID (from get_results promptId)"),
      ...promptEditFields,
    },
    async ({ promptId, ...fields }) => {
      const body = Object.fromEntries(
        Object.entries(fields).filter(([, v]) => v !== undefined)
      );
      const data = await apiFetch(`/api/v1/prompts/${promptId}`, {
        method: "PATCH",
        body,
      });
      return text(data);
    }
  );

  // ── Tool: update_prompts ──────────────────────────────────────────────────────

  tool(
    "update_prompts",
    "Bulk-edit up to 50 prompts in one call. Each update needs the prompt's id plus the fields to change (text, llm, topicId, recommendationPageUrl). Items are processed independently — the response reports how many updated and which failed, so you can retry just the failures. Editing text keeps past results linked; only future runs use the new wording.",
    {
      updates: z
        .array(
          z.object({
            id: z.string().describe("The prompt UUID"),
            ...promptEditFields,
          })
        )
        .min(1)
        .max(50)
        .describe("Array of prompt updates (max 50)"),
    },
    async ({ updates }) => {
      const cleaned = updates.map((u) =>
        Object.fromEntries(Object.entries(u).filter(([, v]) => v !== undefined))
      );
      const data = await apiFetch("/api/v1/prompts", {
        method: "PATCH",
        body: { updates: cleaned },
      });
      return text(data);
    }
  );

  // ── Tool: list_prompts ────────────────────────────────────────────────────────

  tool(
    "list_prompts",
    "List all prompts for a brand with their ids, text, topic, target page, last run date, and paused state. Returns the prompt ids that update_prompt, update_prompts and delete_prompts take, including prompts that have never run (get_results only shows prompts with results).",
    {
      brandId: z.string().describe("The brand UUID from list_brands"),
      topicId: z
        .string()
        .optional()
        .describe("Optional topic UUID — if provided, only that topic's prompts are returned"),
    },
    async ({ brandId, topicId }) => {
      const params = new URLSearchParams();
      if (topicId) params.set("topicId", topicId);
      const query = params.toString() ? `?${params.toString()}` : "";
      const data = await apiFetch(`/api/v1/brands/${brandId}/prompts${query}`);
      return text(data);
    }
  );

  // ── Tool: list_deleted_prompts ────────────────────────────────────────────────

  tool(
    "list_deleted_prompts",
    "List recently deleted prompts for a brand that are still restorable (48-hour grace window), grouped by delete batch with sample texts and expiry. A batchId passed to restore_prompts undoes that deletion.",
    {
      brandId: z.string().describe("The brand UUID from list_brands"),
    },
    async ({ brandId }) => {
      const data = await apiFetch(`/api/v1/prompts/deleted?brandId=${encodeURIComponent(brandId)}`);
      return text(data);
    }
  );

  // ── Tool: restore_prompts ─────────────────────────────────────────────────────

  tool(
    "restore_prompts",
    "Restore a batch of recently deleted prompts (undo a delete_prompts call). Works while the batch is still inside the 48-hour grace window; get the batchId from list_deleted_prompts or from the delete_prompts response.",
    {
      batchId: z.string().describe("The delete batch UUID from list_deleted_prompts or delete_prompts"),
    },
    async ({ batchId }) => {
      const data = await apiFetch("/api/v1/prompts/bulk-restore", {
        method: "POST",
        body: { batchId },
      });
      return text(data);
    }
  );

  // ── Tool: delete_prompts ──────────────────────────────────────────────────────

  tool(
    "delete_prompts",
    "Delete 1 to 50 prompts by id. This is a soft delete: the prompts stop collecting data immediately, stay restorable from the web app's Recently deleted view for 48 hours, and are then permanently removed along with their results. Prompts you don't own are skipped and reported back, not failed.",
    {
      promptIds: z
        .array(z.string())
        .min(1)
        .max(50)
        .describe("Prompt UUIDs to delete (from get_results promptId)"),
    },
    async ({ promptIds }) => {
      const data = await apiFetch("/api/v1/prompts/bulk-delete", {
        method: "POST",
        body: { promptIds },
      });
      return text(data);
    }
  );

  // ── Tool: run_brand_prompts ───────────────────────────────────────────────────

  tool(
    "run_brand_prompts",
    "Run all prompts for a brand on the engines the account has selected (up to 4 of ChatGPT, Claude, Perplexity, Gemini, Google AI Overviews). Optionally filter to a single topic. Returns the count of prompts run once the live engines answered; get_run_status shows answers still on their way. Every prompt goes to every selected engine, so confirm with the user before running a brand with many prompts.",
    {
      brandId: z.string().describe("The brand UUID from list_brands"),
      topicId: z
        .string()
        .optional()
        .describe("Optional topic UUID — if provided, only that topic's prompts run"),
    },
    async ({ brandId, topicId }) => {
      const params = new URLSearchParams();
      if (topicId) params.set("topicId", topicId);
      const query = params.toString() ? `?${params.toString()}` : "";

      const data = await apiFetch(`/api/v1/brands/${brandId}/run${query}`, {
        method: "POST",
      });
      return text(data);
    }
  );

  // ── Tool: scan_brand ──────────────────────────────────────────────────────────

  tool(
    "scan_brand",
    "Run a new technical audit on the brand's website. Returns the full scan result — same data the dashboard's technical scan view shows (schema markup, sitemap, llms.txt, etc.). get_scan_result reads the last scan without running a new one.",
    {
      brandId: z.string().describe("The brand UUID from list_brands"),
    },
    async ({ brandId }) => {
      const data = await apiFetch(`/api/v1/brands/${brandId}/scan`, {
        method: "POST",
      });
      return text(data);
    }
  );

  // ── Tool: get_scan_result ─────────────────────────────────────────────────────

  tool(
    "get_scan_result",
    "Read the brand's last technical audit (schema markup, sitemap, robots.txt, llms.txt, readability, issues) without running a new one. Returns a NO_SCAN error when the brand has never been scanned (scan_brand runs one).",
    {
      brandId: z.string().describe("The brand UUID from list_brands"),
    },
    async ({ brandId }) => text(await apiFetch(`/api/v1/brands/${brandId}/scan`))
  );

  // ── Tool: get_run_status ──────────────────────────────────────────────────────

  tool(
    "get_run_status",
    "Check whether a brand's latest answers have all arrived. run_brand_prompts returns once the live engines answered; some answers land later (BYOK tasks still running, a scheduled Claude batch). For each active prompt: when it last ran, which engines answered, which are still pending, and which failed with the reason. `complete` is true when nothing is pending. Also shows the scheduled run: in progress, last and next run. Optionally filter to one topic.",
    {
      brandId: z.string().describe("The brand UUID from list_brands"),
      topicId: z.string().optional().describe("Only this topic's prompts"),
    },
    async ({ brandId, topicId }) => {
      const query = topicId ? `?topicId=${encodeURIComponent(topicId)}` : "";
      return text(await apiFetch(`/api/v1/brands/${brandId}/run-status${query}`));
    }
  );

  // ── Tool: update_topic ────────────────────────────────────────────────────────

  tool(
    "update_topic",
    "Edit a topic: rename it, change its description, target pages or keywords, or set, change or clear its search location. Only the fields you pass change; `pages` and `keywords` replace the saved list. Past results stay. Needs editor access to the brand.",
    {
      topicId: z.string().describe("The topic UUID from list_topics"),
      name: z.string().min(1).optional().describe("New topic name"),
      description: z.string().nullable().optional().describe("What this topic covers (null clears it)"),
      pages: z.array(z.string()).optional().describe("Full list of target page URLs; replaces the saved list"),
      keywords: z.array(z.string()).optional().describe("Full list of keywords; replaces the saved list"),
      searchLocation: searchLocationInput
        .nullable()
        .optional()
        .describe("Where the topic's prompts are searched from; null clears it so the engines use their defaults"),
    },
    async ({ topicId, ...fields }) => {
      const body = Object.fromEntries(Object.entries(fields).filter(([, v]) => v !== undefined));
      if (Object.keys(body).length === 0) {
        throw new Error("Pass at least one field to change: name, description, pages, keywords or searchLocation.");
      }
      return text(await apiFetch(`/api/v1/topics/${topicId}`, { method: "PATCH", body }));
    }
  );

  // ── Tool: delete_topic ────────────────────────────────────────────────────────

  tool(
    "delete_topic",
    "Delete a topic. Its prompts and their results are kept, ungrouped; the response says how many. delete_prompts removes prompts. Needs editor access to the brand.",
    {
      topicId: z.string().describe("The topic UUID from list_topics"),
    },
    async ({ topicId }) => text(await apiFetch(`/api/v1/topics/${topicId}`, { method: "DELETE" }))
  );

  // ── Tool: get_engine_settings ─────────────────────────────────────────────────

  tool(
    "get_engine_settings",
    "Read the account's engine settings: which engines runs use (`enabledEngines`), which the plan allows, the most that can be on at once, and the live web search default. They apply to every brand this account owns.",
    {},
    async () => text(await apiFetch(`/api/v1/settings/engines`))
  );

  // ── Tool: update_engine_settings ──────────────────────────────────────────────

  tool(
    "update_engine_settings",
    "Change which engines the account's runs use and/or the live web search default. `enabledEngines` replaces the selection (at least 1, at most the plan's maximum, from: chatgpt, claude, perplexity, googleaio, gemini). Live web search needs a paid plan; in Managed mode ChatGPT and Claude only search from a topic's location when it is on. Applies to every brand this account owns.",
    {
      enabledEngines: z
        .array(z.enum(["chatgpt", "claude", "perplexity", "googleaio", "gemini"]))
        .min(1)
        .optional()
        .describe("Full list of engines to run"),
      liveWebSearch: z.boolean().optional().describe("Account default for live web search"),
    },
    async ({ enabledEngines, liveWebSearch }) => {
      if (enabledEngines === undefined && liveWebSearch === undefined) {
        throw new Error("Pass enabledEngines, liveWebSearch or both.");
      }
      return text(await apiFetch(`/api/v1/settings/engines`, { method: "PATCH", body: { enabledEngines, liveWebSearch } }));
    }
  );

  // ── Tool: get_brand_settings ──────────────────────────────────────────────────

  tool(
    "get_brand_settings",
    "Read a brand's run settings: its schedule (frequency, on or off, last and next run), live web search (the brand's override, the account default and what runs actually use), the data source (managed or BYOK), and how precisely each engine runs from a topic's search location (city, country, hint or none).",
    {
      brandId: z.string().describe("The brand UUID from list_brands"),
    },
    async ({ brandId }) => text(await apiFetch(`/api/v1/brands/${brandId}/settings`))
  );

  // ── Tool: update_brand_settings ───────────────────────────────────────────────

  tool(
    "update_brand_settings",
    "Change a brand's run schedule and/or its live web search override. Weekly and bimonthly need a paid plan on the brand owner's account. Set liveWebSearch to null to follow the account default. Needs editor access to the brand.",
    {
      brandId: z.string().describe("The brand UUID from list_brands"),
      frequency: z.enum(["weekly", "bimonthly", "monthly"]).optional().describe("How often the prompts run on their own"),
      scheduleEnabled: z.boolean().optional().describe("Turn scheduled runs on or off"),
      liveWebSearch: z.boolean().nullable().optional().describe("Brand override for live web search; null follows the account default"),
    },
    async ({ brandId, ...fields }) => {
      const body = Object.fromEntries(Object.entries(fields).filter(([, v]) => v !== undefined));
      if (Object.keys(body).length === 0) {
        throw new Error("Pass frequency, scheduleEnabled or liveWebSearch.");
      }
      return text(await apiFetch(`/api/v1/brands/${brandId}/settings`, { method: "PATCH", body }));
    }
  );

  // ── Tool: list_integrations ───────────────────────────────────────────────────

  tool(
    "list_integrations",
    "List the brand's data sources (Search Console, Bing Webmaster Tools, Google Analytics, PostHog, Cloudflare) and whether each is connected. Connecting a source is done in the web app. `locked` is true on the free plan, where the data tools below are refused.",
    {
      brandId: z.string().describe("The brand UUID from list_brands"),
    },
    async ({ brandId }) => text(await apiFetch(`/api/v1/brands/${brandId}/integrations`))
  );

  // ── Tool: get_ai_arrivals ─────────────────────────────────────────────────────

  tool(
    "get_ai_arrivals",
    "Visits that came from AI engines (ChatGPT, Perplexity, Claude, Gemini and others) over the last 90 days, from Google Analytics or PostHog: totals, by referrer and by landing page. Pass `page` (a path such as /pricing) for one page, with the site total next to it. `connected` is false when neither source is connected. Paid plans.",
    {
      brandId: z.string().describe("The brand UUID from list_brands"),
      page: z.string().optional().describe("A page path, e.g. /pricing"),
    },
    async ({ brandId, page }) => {
      const query = page ? `?page=${encodeURIComponent(page)}` : "";
      return text(await apiFetch(`/api/v1/brands/${brandId}/arrivals${query}`));
    }
  );

  // ── Tool: get_crawler_traffic ─────────────────────────────────────────────────

  tool(
    "get_crawler_traffic",
    "AI crawler visits to the brand's site from Cloudflare: each bot grouped by what it does (fetching a page someone asked about, building an AI search index, training, classic search), the pages crawled most, crawl errors, verified vs spoofed bots, and Cloudflare's AI bot blocking setting. `traffic` is null when Cloudflare isn't connected. Paid plans.",
    {
      brandId: z.string().describe("The brand UUID from list_brands"),
    },
    async ({ brandId }) => text(await apiFetch(`/api/v1/brands/${brandId}/crawler-traffic`))
  );

  // ── Tool: get_search_queries ──────────────────────────────────────────────────

  tool(
    "get_search_queries",
    "The questions people search on Google (Search Console) and Bing (Webmaster Tools) that the brand's site shows up for, with clicks, impressions and position. Without `page`: every query for the site, grouped by phrasing, marked when a prompt already tracks it and with the topic it would fit. With `page` (a path such as /pricing): that page's queries. Paid plans.",
    {
      brandId: z.string().describe("The brand UUID from list_brands"),
      page: z.string().optional().describe("A page path, e.g. /pricing"),
    },
    async ({ brandId, page }) => {
      const query = page ? `?page=${encodeURIComponent(page)}` : "";
      return text(await apiFetch(`/api/v1/brands/${brandId}/search-queries${query}`));
    }
  );

  // ── Tool: create_index ────────────────────────────────────────────────────────

  tool(
    "create_index",
    "Create an industry index — a brand-agnostic view of an industry that tracks every entity cited across prompts (no single brand is the focus).",
    {
      name: z.string().min(1).describe("Index name"),
      industry: z.string().min(1).describe("Industry or vertical the index covers"),
      description: z
        .string()
        .optional()
        .describe("What this index is tracking"),
    },
    async ({ name, industry, description }) => {
      const data = await apiFetch("/api/v1/indexes", {
        method: "POST",
        body: { name, industry, description },
      });
      return text(data);
    }
  );

  // ── Tool: list_indexes ────────────────────────────────────────────────────────

  tool(
    "list_indexes",
    "List all industry indexes you have access to in AEO Copilot.",
    {},
    async () => {
      const data = await apiFetch("/api/v1/indexes");
      return text(data);
    }
  );

  // ── Tool: add_index_topic ─────────────────────────────────────────────────────

  tool(
    "add_index_topic",
    "Add a topic cluster to an industry index. Topics group related prompts (e.g. 'Pricing Questions', 'Best-of Comparisons').",
    {
      indexId: z.string().describe("The index UUID from list_indexes"),
      name: z.string().min(1).describe("Topic name"),
      description: z
        .string()
        .optional()
        .describe("What this topic covers"),
    },
    async ({ indexId, name, description }) => {
      const data = await apiFetch(`/api/v1/indexes/${indexId}/topics`, {
        method: "POST",
        body: { name, description },
      });
      return text(data);
    }
  );

  // ── Tool: add_index_prompts ───────────────────────────────────────────────────

  tool(
    "add_index_prompts",
    "Bulk-add prompts to a topic in an industry index.",
    {
      indexId: z.string().describe("The index UUID from list_indexes"),
      topicId: z
        .string()
        .describe("The topic UUID — prompts are grouped under a topic"),
      prompts: z
        .array(z.string().min(1))
        .min(1)
        .describe("Array of prompt strings to add"),
    },
    async ({ indexId, topicId, prompts }) => {
      const data = await apiFetch(`/api/v1/indexes/${indexId}/prompts`, {
        method: "POST",
        body: { topicId, prompts: prompts.map((text) => ({ text })) },
      });
      return text(data);
    }
  );

  // ── Tool: run_index_prompts ───────────────────────────────────────────────────

  tool(
    "run_index_prompts",
    "Run all prompts in an index on the engines the account has selected (up to 4 of ChatGPT, Claude, Perplexity, Gemini, Google AI Overviews) and store full per-LLM results. No brand filter: every entity mentioned is captured. Every prompt goes to every selected engine, so confirm with the user before running an index with many prompts.",
    {
      indexId: z.string().describe("The index UUID from list_indexes"),
    },
    async ({ indexId }) => {
      const data = await apiFetch(`/api/v1/indexes/${indexId}/run`, {
        method: "POST",
      });
      return text(data);
    }
  );

  // ── Tool: get_index_results ───────────────────────────────────────────────────

  tool(
    "get_index_results",
    "Get raw per-prompt results for an industry index, with a block per engine that ran. Same shape as get_results minus the brand-mention fields — every cited entity is captured.",
    {
      indexId: z.string().describe("The index UUID from list_indexes"),
    },
    async ({ indexId }) => {
      const data = await apiFetch(`/api/v1/indexes/${indexId}/results`);
      return text(data);
    }
  );

  // ── Tool: get_index_share_of_voice ────────────────────────────────────────────

  tool(
    "get_index_share_of_voice",
    "Get the ranked entity list for an index by citation frequency, plus a concentration score (top-1 share % and HHI-style index showing how concentrated mentions are).",
    {
      indexId: z.string().describe("The index UUID from list_indexes"),
    },
    async ({ indexId }) => {
      const data = await apiFetch(`/api/v1/indexes/${indexId}/share-of-voice`);
      return text(data);
    }
  );

  // ── Tool: get_index_sources ───────────────────────────────────────────────────

  tool(
    "get_index_sources",
    "Get domains ranked by citation frequency across every LLM response in the index — which sources the AI engines lean on most.",
    {
      indexId: z.string().describe("The index UUID from list_indexes"),
    },
    async ({ indexId }) => {
      const data = await apiFetch(`/api/v1/indexes/${indexId}/sources`);
      return text(data);
    }
  );

  // ── Tool: get_index_whitespace ────────────────────────────────────────────────

  tool(
    "get_index_whitespace",
    "Find whitespace opportunities in an index: prompts and topics where no entity is consistently cited (threshold: fewer than 1 consistent entity across at least 50% of runs). These are gaps where a brand could establish authority.",
    {
      indexId: z.string().describe("The index UUID from list_indexes"),
    },
    async ({ indexId }) => {
      const data = await apiFetch(`/api/v1/indexes/${indexId}/whitespace`);
      return text(data);
    }
  );

  // ── Tool: discover_audit_pages ────────────────────────────────────────────────

  tool(
    "discover_audit_pages",
    "Step 1 of the deep AEO tech audit: list the brand site's URLs (sitemap-first, crawl fallback), grouped by source, with the saved selection and a smart default selection. These are the pages run_deep_audit can test.",
    {
      brandId: z.string().describe("The brand UUID from list_brands"),
    },
    async ({ brandId }) => {
      const data = await apiFetch(`/api/v1/brands/${brandId}/audit/discover`, {
        method: "POST",
      });
      return text(data);
    }
  );

  // ── Tool: run_deep_audit ──────────────────────────────────────────────────────

  tool(
    "run_deep_audit",
    "Run the deep AEO tech audit on a brand: every selected page is fetched with 9 AI crawler identities (GPTBot, ClaudeBot, PerplexityBot, etc.) comparing status and response size, robots.txt is parsed per crawler token, and the raw HTML is parsed for structure, metadata, structured data (incl. whether FAQ answers are carried in full), and attribute-JSON payloads. Returns layer verdicts, severity-ranked findings, the access matrix, and per-page parseability. Takes up to 2 minutes. Omit urls to use the brand's saved page selection (or a smart default). Limitation: crawler identities are tested from a regular IP, so IP-verified bot blocking will not show.",
    {
      brandId: z.string().describe("The brand UUID from list_brands"),
      urls: z
        .array(z.string().url())
        .min(1)
        .max(20)
        .optional()
        .describe("Pages to audit (1-20). Omit to use the saved selection, else a smart default (homepage + tracked pages + sitemap sample)"),
    },
    async ({ brandId, urls }) => {
      const data = await apiFetch(`/api/v1/brands/${brandId}/audit/run`, {
        method: "POST",
        body: urls ? { urls } : {},
      });
      return text(data);
    }
  );

  // ── Tool: get_audit_result ────────────────────────────────────────────────────

  tool(
    "get_audit_result",
    "Get the latest stored tech-audit result for a brand without re-running it: layer verdicts (access / rendering / parseability), findings, crawler-access matrix, robots.txt per AI token, and per-page parseability. Deep-audit fields are null if only the legacy quick scan has run.",
    {
      brandId: z.string().describe("The brand UUID from list_brands"),
    },
    async ({ brandId }) => {
      const data = await apiFetch(`/api/v1/brands/${brandId}/audit/result`);
      return text(data);
    }
  );

  // ── Tool: get_content_audit ───────────────────────────────────────────────────

  tool(
    "get_content_audit",
    "Get Site audit > Content for a brand: every audited page with its content scores (quality, substance, trust, copy, all 0-100, higher is better), the last score change, how many prompts point to it, plus the average quality over time and the pages added by URL list. Scores come from the AI slop detector. get_content_audit_page has one page's findings. Answers { enabled: false } when the brand is not on the new version.",
    {
      brandId: z.string().describe("The brand UUID from list_brands"),
    },
    async ({ brandId }) => {
      const data = await apiFetch(`/api/v1/brands/${brandId}/content-audit`);
      return text(data);
    }
  );

  // ── Tool: get_content_audit_page ──────────────────────────────────────────────

  tool(
    "get_content_audit_page",
    "Get everything AEO Copilot knows about one audited page, to improve it: its content scores and history, the full slop-detector report (failed checks, copy tells and suggested fixes), the active prompts that point to the page, and the open actions about it. The page's current copy is not included. Returns a 404 error if the page hasn't been scored; get_content_audit lists the scored pages.",
    {
      brandId: z.string().describe("The brand UUID from list_brands"),
      url: z.string().describe("The page URL, as listed by get_content_audit (any spelling of the URL works)"),
    },
    async ({ brandId, url }) => {
      const data = await apiFetch(
        `/api/v1/brands/${brandId}/content-audit/page?url=${encodeURIComponent(url)}`
      );
      return text(data);
    }
  );

  // ── Tool: set_content_audit_pages ─────────────────────────────────────────────

  tool(
    "set_content_audit_pages",
    "Replace the list of pages added to the brand's content audit (up to 20, on the brand's own site). Pages that prompts point to are scored anyway. New pages are scored right away; pages that can't be audited come back under refused. Pass an empty list to remove all added pages. Needs editor access.",
    {
      brandId: z.string().describe("The brand UUID from list_brands"),
      urls: z.array(z.string()).max(20).describe("The full list of pages to add (replaces the previous list)"),
    },
    async ({ brandId, urls }) => {
      const data = await apiFetch(`/api/v1/brands/${brandId}/content-audit/pages`, {
        method: "PUT",
        body: { urls },
      });
      return text(data);
    }
  );

  // ── Tool: run_content_audit ───────────────────────────────────────────────────

  tool(
    "run_content_audit",
    "Rescore the brand's content audit pages now, for example after you changed a page. Runs in the background; new scores show in get_content_audit and get_content_audit_page after a few minutes. Pages whose copy hasn't changed keep their last report. Needs editor access.",
    {
      brandId: z.string().describe("The brand UUID from list_brands"),
    },
    async ({ brandId }) => {
      const data = await apiFetch(`/api/v1/brands/${brandId}/content-audit/run`, { method: "POST" });
      return text(data);
    }
  );
}
