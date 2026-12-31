import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const DB_URL = Deno.env.get("SUPABASE_URL") || "";
const DB_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || (() => {
  try { return JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") || "{}").default || ""; }
  catch { return ""; }
})();
const PLACEMENT = "aqx_blogger_site_popup_300x250";

function allowed(origin: string): boolean {
  try {
    const u = new URL(origin);
    const host = u.hostname.toLowerCase();
    return u.protocol === "https:" && (
      host === "aqx-alqurmani-x.blogspot.com" ||
      host === "aqx-alqurmani.blogspot.com" ||
      host === "alqurmanix.com" ||
      host.endsWith(".alqurmanix.com") ||
      host === "blogspot.com" ||
      host.endsWith(".blogspot.com")
    );
  } catch { return false; }
}
const headers = (origin: string) => ({
  "Access-Control-Allow-Origin": origin,
  "Access-Control-Allow-Headers": "content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Max-Age": "600",
  "Vary": "Origin",
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "no-store"
});
const reply = (origin: string, data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: headers(origin) });

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("origin") || "";
  if (!allowed(origin)) return new Response(JSON.stringify({ success: false, error: "ORIGIN_NOT_ALLOWED" }), {
    status: 403, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" }
  });
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: headers(origin) });
  if (req.method !== "POST") return reply(origin, { success: false, error: "METHOD_NOT_ALLOWED" }, 405);
  if (!DB_URL || !DB_KEY) return reply(origin, { success: false, error: "COLLECTOR_NOT_CONFIGURED" }, 503);
  try {
    const raw = await req.text();
    if (raw.length > 2048) return reply(origin, { success: false, error: "REQUEST_TOO_LARGE" }, 413);
    const body = JSON.parse(raw || "{}");
    const eventType = body?.event_type;
    const source = body?.ad_source;
    const eventId = typeof body?.event_id === "string" ? body.event_id : "";
    if (!/^[0-9a-f-]{36}$/i.test(eventId) ||
        !["impression", "qualified_impression"].includes(eventType) ||
        !["aqx", "no_fill"].includes(source)) {
      return reply(origin, { success: false, error: "INVALID_EVENT" }, 400);
    }
    const ratio = Number(body.visibility_ratio);
    const visibleMs = Number(body.visible_ms);
    if (eventType === "qualified_impression" &&
        (!Number.isFinite(ratio) || ratio < 0.5 || ratio > 1 ||
         !Number.isFinite(visibleMs) || visibleMs < 1000 || visibleMs > 300000)) {
      return reply(origin, { success: false, error: "VIEWABILITY_THRESHOLD_NOT_MET" }, 400);
    }
    const page = req.headers.get("referer") || "";
    let pageUrl: string | null = null;
    try {
      const p = new URL(page);
      if (p.protocol === "https:" && p.origin === origin) pageUrl = (p.origin + p.pathname).slice(0, 2000);
    } catch {}
    const row = {
      event_id: eventId,
      event_type: eventType,
      ad_source: source,
      placement_key: PLACEMENT,
      site_host: new URL(origin).hostname,
      page_url: pageUrl,
      country_code: "ZZ",
      device_type: /mobile|android|iphone/i.test(req.headers.get("user-agent") || "") ? "mobile" : "desktop",
      bot_class: "unknown",
      bot_score: 0,
      visibility_ratio: eventType === "qualified_impression" ? ratio : null,
      visible_ms: eventType === "qualified_impression" ? Math.floor(visibleMs) : null,
      event_time: new Date().toISOString(),
      metadata: {
        collector: "aqx-popup-impression",
        measurement: eventType === "impression" ? "creative_frame_loaded" : "visible_50_percent_for_1_second",
        billing_eligible: false
      }
    };
    const response = await fetch(DB_URL.replace(/\/$/, "") + "/rest/v1/aqx_ad_event_log?on_conflict=event_id", {
      method: "POST",
      headers: {
        apikey: DB_KEY,
        Authorization: "Bearer " + DB_KEY,
        "Content-Type": "application/json",
        Prefer: "resolution=ignore-duplicates,return=minimal",
        "Cache-Control": "no-store"
      },
      body: JSON.stringify(row),
      cache: "no-store"
    });
    if (!response.ok) return reply(origin, { success: false, error: "EVENT_WRITE_FAILED" }, 500);
    return reply(origin, { success: true, recorded: true, event_type: eventType, billable: false });
  } catch {
    return reply(origin, { success: false, error: "COLLECTOR_FAILED" }, 500);
  }
});