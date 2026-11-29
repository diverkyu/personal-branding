export const AUDIT_LIMITS = { pages: 100, bytes: 2 * 1024 * 1024, requestMs: 20_000, totalMs: 600_000, redirects: 0, retries: 0 } as const;
export type ReadResult = { status: number | null; text: string | null; xRobots: string; error: "timeout" | "network" | "size" | "content-type" | "http" | null };

/** No credentials, retries or redirects. Bound decoded bytes as well as Content-Length. */
export async function readAuditResource(url: string, kind: "html" | "xml" | "robots", options: { fetcher?: typeof fetch; signal: AbortSignal; requestMs?: number; maxBytes?: number }): Promise<ReadResult> {
  const max = options.maxBytes ?? AUDIT_LIMITS.bytes;
  const signal = AbortSignal.any([options.signal, AbortSignal.timeout(options.requestMs ?? AUDIT_LIMITS.requestMs)]);
  let status: number | null = null, xRobots = "";
  try {
    const response = await (options.fetcher ?? fetch)(url, { signal, redirect: "manual", credentials: "omit", headers: { "User-Agent": "DIVERKYU-SEO-Audit/1.2" } });
    status = response.status;
    xRobots = response.headers.get("x-robots-tag") ?? "";
    const failure = async (error: ReadResult["error"]): Promise<ReadResult> => { await response.body?.cancel(); return { status, text: null, xRobots, error }; };
    if (status !== 200) return await failure("http");
    const type = response.headers.get("content-type") ?? "";
    const allowed = kind === "html" ? /^(text\/html|application\/xhtml\+xml)\b/i : kind === "xml" ? /^(application\/xml|text\/xml)\b/i : /^text\/plain\b/i;
    if (!allowed.test(type)) return await failure("content-type");
    if (Number(response.headers.get("content-length")) > max) return await failure("size");
    const reader = response.body?.getReader();
    if (!reader) return { status, text: "", xRobots, error: null };
    const chunks: Uint8Array[] = [];
    let size = 0;
    try {
      while (true) {
        signal.throwIfAborted();
        const { done, value } = await reader.read();
        if (done) break;
        size += value.byteLength;
        if (size > max) { await reader.cancel(); return { status, text: null, xRobots, error: "size" }; }
        chunks.push(value);
      }
    } finally { reader.releaseLock(); }
    const bytes = new Uint8Array(size);
    let offset = 0;
    for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.length; }
    return { status, text: new TextDecoder().decode(bytes), xRobots, error: null };
  } catch { return { status, text: null, xRobots, error: signal.aborted ? "timeout" : "network" }; }
}
