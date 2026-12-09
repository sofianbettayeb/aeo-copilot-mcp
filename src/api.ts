export type ApiFetch = (
  path: string,
  options?: { method?: string; body?: unknown }
) => Promise<unknown>;

export interface ApiClientOptions {
  /** e.g. https://aeo-copilot.com, no trailing slash needed. */
  baseUrl: string;
  /** The caller's credential: an aeo_ API key or an OAuth access token. Called on every request. */
  getToken: () => string;
  /** Appended to 401 errors: how this caller fixes a bad credential. */
  authHelp: string;
}

// Turns an API error body into one readable sentence. The API answers
// { error } or { error, message } JSON; anything else is passed through, cut short.
function errorDetail(body: string): string {
  try {
    const parsed = JSON.parse(body) as { error?: unknown; message?: unknown };
    const message = typeof parsed.message === "string" ? parsed.message : undefined;
    const error = typeof parsed.error === "string" ? parsed.error : undefined;
    if (message && error && error !== message) return `${message} (${error})`;
    if (message || error) return (message || error) as string;
  } catch {
    // not JSON
  }
  return body.trim().slice(0, 500);
}

export function createApiFetch({ baseUrl, getToken, authHelp }: ApiClientOptions): ApiFetch {
  const root = baseUrl.replace(/\/$/, "");

  return async (path, options = {}) => {
    const token = getToken();
    const method = options.method ?? "GET";

    let res: Response;
    try {
      res = await fetch(`${root}${path}`, {
        method,
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      });
    } catch (err) {
      throw new Error(
        `Could not reach AEO Copilot at ${root} (${(err as Error).message}). Check the connection and try again.`
      );
    }

    if (!res.ok) {
      const detail = errorDetail(await res.text().catch(() => ""));
      if (res.status === 401) {
        throw new Error(`AEO Copilot refused the credential (401)${detail ? `: ${detail}` : ""}. ${authHelp}`);
      }
      if (res.status >= 500) {
        throw new Error(
          `AEO Copilot had a server error (${res.status})${detail ? `: ${detail}` : ""}. Try again in a minute.`
        );
      }
      throw new Error(`AEO Copilot API error ${res.status}${detail ? `: ${detail}` : ""}`);
    }

    return res.json();
  };
}
