// What the programs at Cloudflare answer with, and who they answer at all.
const HEADERS = { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", "X-Robots-Tag": "noindex" };
export const reply = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...HEADERS, "Content-Type": "application/json" } });
/** The same for bytes, which a browser never shows as a page of this site. */
export const parcel = (bytes) => new Response(bytes, { headers: { ...HEADERS, "Content-Type": "application/octet-stream" } });
/** Whether another site asks. Browsers that don't say where a question comes from don't count as one. */
export const foreign = (request) => /^(cross-site|same-site)$/.test(request.headers.get("Sec-Fetch-Site") ?? "");
