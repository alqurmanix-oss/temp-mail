import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const DB_URL = Deno.env.get("SUPABASE_URL") || "";
const DB_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ||
  (() => { try { return JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") || "{}")["default"] || ""; } catch { return ""; } })();
const IDENTITY_BRIDGE_URL = "https://fkiokwwztbyztleeuwks.supabase.co/functions/v1/aqx-advertiser-identity-bridge";

const allowedOrigin = (value: string) => /^https:\/\/([a-z0-9-]+\.)+alqurmanix\.com$/.test(value);
const cors = (origin: string) => ({
  "Access-Control-Allow-Origin": origin,
  "Access-Control-Allow-Headers": "content-type, x-aqx-service-session, x-aqx-wallet-session",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Max-Age": "600",
  "Vary": "Origin",
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "no-store",
  "Pragma": "no-cache"
});
const reply = (origin: string, body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: cors(origin) });

async function rpc(name: string, args: Record<string, unknown>) {
  const response = await fetch(DB_URL.replace(/\/$/, "") + "/rest/v1/rpc/" + name, {
    method: "POST",
    headers: { "apikey": DB_KEY, "Authorization": "Bearer " + DB_KEY, "Content-Type": "application/json", "Cache-Control": "no-store" },
    body: JSON.stringify(args),
    cache: "no-store"
  });
  const raw = await response.text();
  let data: unknown = null;
  try { data = raw ? JSON.parse(raw) : null; } catch { data = null; }
  if (!response.ok) {
    const code = (data as any)?.message || (data as any)?.code || "DATABASE_OPERATION_FAILED";
    throw new Error(String(code).slice(0, 100));
  }
  return data;
}

async function rest(path: string, method = "GET", body?: unknown) {
  const response = await fetch(DB_URL.replace(/\/$/, "") + "/rest/v1/" + path, {
    method,
    headers: {
      "apikey": DB_KEY, "Authorization": "Bearer " + DB_KEY,
      "Content-Type": "application/json", "Cache-Control": "no-store",
      ...(method === "GET" ? { "Accept": "application/json" } : { "Prefer": "return=representation" })
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    cache: "no-store"
  });
  const raw = await response.text();
  let data: unknown = null;
  try { data = raw ? JSON.parse(raw) : null; } catch { data = null; }
  if (!response.ok) throw new Error("DATABASE_READ_FAILED");
  return data;
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("origin") || "";
  if (!allowedOrigin(origin)) return new Response(JSON.stringify({ success: false, error: "ORIGIN_NOT_ALLOWED" }), { status: 403, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors(origin) });
  if (req.method !== "POST") return reply(origin, { success: false, error: "METHOD_NOT_ALLOWED" }, 405);
  if (!DB_URL || !DB_KEY) return reply(origin, { success: false, error: "ADVERTISER_API_NOT_CONFIGURED" }, 503);

  const session = req.headers.get("x-aqx-service-session") || "";
  if (session.length < 40 || session.length > 200) return reply(origin, { success: false, error: "AQX_SESSION_REQUIRED" }, 401);

  try {
    const identityResponse = await fetch(IDENTITY_BRIDGE_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-aqx-service-session": session, "x-aqx-service-origin": origin, "Cache-Control": "no-store" },
      body: "{}",
      cache: "no-store"
    });
    const identity = await identityResponse.json();
    if (!identityResponse.ok || identity?.valid !== true || typeof identity?.aqx_user_id !== "string") {
      return reply(origin, { success: false, error: identity?.error || "AQX_SESSION_INVALID" }, identityResponse.status === 503 ? 503 : 401);
    }
    const userId = identity.aqx_user_id;

    const rawBody = await req.text();
    if (rawBody.length > 65536) return reply(origin, { success: false, error: "REQUEST_TOO_LARGE" }, 413);
    let body: any;
    try { body = JSON.parse(rawBody || "{}"); } catch { return reply(origin, { success: false, error: "INVALID_JSON" }, 400); }
    if (!body || typeof body !== "object" || Array.isArray(body) || typeof body.action !== "string") {
      return reply(origin, { success: false, error: "ACTION_REQUIRED" }, 400);
    }

    let result: unknown;
    switch (body.action) {
      case "account.bootstrap": {
        result = await rpc("aqx_advertiser_account_bootstrap_server", {
          p_aqx_user_id: userId,
          p_display_name: typeof body.display_name === "string" ? body.display_name : "AQX Advertiser",
          p_contact_email: identity.email || null,
          p_country_code: typeof body.country_code === "string" ? body.country_code : null
        });
        break;
      }
      case "account.get": {
        const rows = await rest("advertiser_accounts?select=id,database_id:id,aqx_user_id,advertiser_code,account_kind,display_name,status,verification_status,country_code,created_at,updated_at&aqx_user_id=eq." + encodeURIComponent(userId) + "&limit=1");
        result = Array.isArray(rows) ? (rows[0] || null) : null;
        break;
      }
      case "billing.save": {
        result = await rpc("aqx_advertiser_billing_profile_save_server", {
          p_aqx_user_id: userId,
          p_billing_country: body.billing_country ?? null,
          p_billing_name: body.billing_name ?? null,
          p_tax_reference: body.tax_reference ?? null
        });
        break;
      }
      case "campaign.create": {
        result = await rpc("aqx_advertiser_campaign_create_draft_server", {
          p_aqx_user_id: userId,
          p_campaign_name: body.campaign_name,
          p_objective: body.objective,
          p_buying_model: body.buying_model,
          p_daily_budget: body.daily_budget ?? null,
          p_total_budget: body.total_budget ?? null,
          p_bid_amount: body.bid_amount ?? null,
          p_starts_at: body.starts_at ?? null,
          p_ends_at: body.ends_at ?? null,
          p_landing_url: body.landing_url ?? null
        });
        break;
      }
      case "campaign.list": {
        const accounts = await rest("advertiser_accounts?select=id&aqx_user_id=eq." + encodeURIComponent(userId) + "&limit=1");
        const accountId = Array.isArray(accounts) ? accounts[0]?.id : null;
        if (!accountId) { result = []; break; }
        result = await rest("advertiser_campaigns?select=id,campaign_name,objective,buying_model,status,starts_at,ends_at,daily_budget,total_budget,bid_amount,currency,created_at,updated_at&advertiser_id=eq." + encodeURIComponent(accountId) + "&order=created_at.desc&limit=100");
        break;
      }
      case "creative.submit": {
        result = await rpc("aqx_advertiser_creative_submit_server", {
          p_aqx_user_id: userId,
          p_campaign_id: body.campaign_id,
          p_creative_name: body.creative_name,
          p_creative_type: body.creative_type,
          p_asset_url: body.asset_url ?? null,
          p_click_url: body.click_url ?? null,
          p_headline: body.headline ?? null,
          p_body_text: body.body_text ?? null,
          p_call_to_action: body.call_to_action ?? null,
          p_width_px: body.width_px ?? null,
          p_height_px: body.height_px ?? null,
          p_duration_seconds: body.duration_seconds ?? null,
          p_metadata: body.metadata && typeof body.metadata === "object" && !Array.isArray(body.metadata) ? body.metadata : {}
        });
        break;
      }
      case "targeting.save": {
        result = await rpc("aqx_advertiser_targeting_save_server", {
          p_aqx_user_id: userId, p_campaign_id: body.campaign_id,
          p_countries: body.countries ?? [], p_regions: body.regions ?? [],
          p_languages: body.languages ?? [], p_devices: body.devices ?? [],
          p_platforms: body.platforms ?? [], p_categories: body.categories ?? [],
          p_excluded_categories: body.excluded_categories ?? [],
          p_targeting_rules: body.targeting_rules && typeof body.targeting_rules === "object" ? body.targeting_rules : {}
        });
        break;
      }
      case "placements.save": {
        result = await rpc("aqx_advertiser_campaign_placements_save_server", {
          p_aqx_user_id: userId, p_campaign_id: body.campaign_id,
          p_placement_keys: body.placement_keys ?? []
        });
        break;
      }
      case "campaign.submit": {
        result = await rpc("aqx_advertiser_campaign_submit_server", {
          p_aqx_user_id: userId, p_campaign_id: body.campaign_id
        });
        break;
      }
      case "creative.list": {
        if (typeof body.campaign_id !== "string") return reply(origin, { success: false, error: "CAMPAIGN_ID_REQUIRED" }, 400);
        const owners = await rest("advertiser_accounts?select=id&aqx_user_id=eq." + encodeURIComponent(userId) + "&limit=1");
        const ownerId = Array.isArray(owners) ? owners[0]?.id : null;
        if (!ownerId) { result = []; break; }
        const owned = await rest("advertiser_campaigns?select=id&id=eq." + encodeURIComponent(body.campaign_id) + "&advertiser_id=eq." + encodeURIComponent(ownerId) + "&limit=1");
        if (!Array.isArray(owned) || !owned.length) return reply(origin, { success: false, error: "CAMPAIGN_NOT_FOUND" }, 404);
        result = await rest("advertiser_creatives?select=id,campaign_id,creative_name,creative_type,asset_url,click_url,headline,body_text,call_to_action,width_px,height_px,duration_seconds,review_status,rejection_reason,created_at,updated_at&campaign_id=eq." + encodeURIComponent(body.campaign_id) + "&order=created_at.desc&limit=100");
        break;
      }

      case "payment.intent.create": {
        const amount = Number(body.amount);
        const idempotencyKey = typeof body.idempotency_key === "string" ? body.idempotency_key : "";
        if (!Number.isFinite(amount) || amount <= 0 || Math.round(amount * 100) !== amount * 100 ||
            idempotencyKey.length < 16 || idempotencyKey.length > 180) {
          return reply(origin, { success: false, error: "INVALID_FUNDING_REQUEST" }, 400);
        }
        const owners = await rest("advertiser_accounts?select=id,aqx_user_id,advertiser_code&aqx_user_id=eq." + encodeURIComponent(userId) + "&limit=1");
        const owner = Array.isArray(owners) ? owners[0] : null;
        if (!owner) return reply(origin, { success: false, error: "ADVERTISER_ACCOUNT_NOT_FOUND" }, 404);
        const payment = await rpc("aqx_advertiser_payment_intent_create_server", {
          p_advertiser_id: owner.id, p_provider: "aqx_wallet",
          p_amount: amount, p_idempotency_key: idempotencyKey
        });
        result = { ...payment, advertiser_code: owner.advertiser_code };
        break;
      }
      case "payment.wallet.settle": {
        const intentId = typeof body.intent_id === "string" ? body.intent_id : "";
        const transactionId = typeof body.transaction_id === "string" ? body.transaction_id : "";
        const amount = Number(body.amount);
        const walletSession = req.headers.get("x-aqx-wallet-session") || "";
        if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(intentId) ||
            !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(transactionId) ||
            !Number.isFinite(amount) || amount <= 0 || Math.round(amount * 100) !== amount * 100 ||
            !/^[a-f0-9]{64}$/.test(walletSession)) {
          return reply(origin, { success: false, error: "INVALID_WALLET_SETTLEMENT_REQUEST" }, 400);
        }
        const owners = await rest("advertiser_accounts?select=id,advertiser_code&aqx_user_id=eq." + encodeURIComponent(userId) + "&limit=1");
        const owner = Array.isArray(owners) ? owners[0] : null;
        if (!owner) return reply(origin, { success: false, error: "ADVERTISER_ACCOUNT_NOT_FOUND" }, 404);
        const intents = await rest("advertiser_payment_intents?select=id,provider,amount,currency,status,expires_at&id=eq." + encodeURIComponent(intentId) + "&advertiser_id=eq." + encodeURIComponent(owner.id) + "&limit=1");
        const intent = Array.isArray(intents) ? intents[0] : null;
        if (!intent || intent.provider !== "aqx_wallet" || intent.currency !== "USD" ||
            Number(intent.amount) !== amount || !["pending","settled"].includes(intent.status)) {
          return reply(origin, { success: false, error: "PAYMENT_INTENT_MISMATCH" }, 409);
        }
        const verifyResponse = await fetch("https://mdruncdwyinpokevymgf.supabase.co/functions/v1/aqx-wallet-gateway", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Origin": "https://wallet.alqurmanix.com",
            "x-aqx-service-session": session,
            "x-aqx-wallet-session": walletSession,
            "Cache-Control": "no-store"
          },
          body: JSON.stringify({
            action: "verify_advertiser_funding",
            intent_id: intentId,
            advertiser_code: owner.advertiser_code,
            transaction_id: transactionId,
            amount
          }),
          cache: "no-store",
          signal: AbortSignal.timeout(12000)
        });
        const verification = await verifyResponse.json().catch(() => null);
        if (!verifyResponse.ok || verification?.verified !== true) {
          return reply(origin, { success: false, error: verification?.error || "WALLET_DEBIT_NOT_VERIFIED" }, 409);
        }
        const proof = ["AQX-WALLET-ADVERTISER-SETTLEMENT", intentId, owner.advertiser_code, transactionId, amount.toFixed(2), "USD"].join("|");
        const digest = Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(proof))))
          .map(value => value.toString(16).padStart(2, "0")).join("");
        result = await rpc("aqx_advertiser_payment_settle_verified_server", {
          p_intent_id: intentId,
          p_provider_transaction_id: transactionId,
          p_provider_event_id: "aqx-wallet:" + transactionId,
          p_event_type: "wallet_debit_verified",
          p_verified_amount: amount,
          p_verified_currency: "USD",
          p_payload_sha256: digest,
          p_signature_verified: true
        });
        break;
      }
      case "billing.summary": {
        const owners = await rest("advertiser_accounts?select=id&aqx_user_id=eq." + encodeURIComponent(userId) + "&limit=1");
        const ownerId = Array.isArray(owners) ? owners[0]?.id : null;
        if (!ownerId) {
          result = { available_balance: 0, deposited_total: 0, ledger_spend: 0, reserved_unspent: 0, ledger: [], campaigns: [] };
          break;
        }
        const [ledgerRows, reconciliationRows] = await Promise.all([
          rest("advertiser_budget_ledger?select=id,campaign_id,entry_type,amount,currency,reference_key,entry_status,occurred_at&advertiser_id=eq." + encodeURIComponent(ownerId) + "&entry_status=eq.posted&order=occurred_at.desc&limit=5000"),
          rest("aqx_advertiser_financial_reconciliation?select=campaign_id,campaign_name,campaign_status,currency,reserved_total,ledger_spend,released_total,unspent_reserved,metrics_spend,spend_delta,spend_reconciled,reservation_within_limit&advertiser_id=eq." + encodeURIComponent(ownerId) + "&order=campaign_name.asc&limit=500")
        ]);
        const ledger = Array.isArray(ledgerRows) ? ledgerRows : [];
        const campaigns = Array.isArray(reconciliationRows) ? reconciliationRows : [];
        const reservedCampaigns = new Set(ledger.filter(row => row.entry_type === "reservation" && row.campaign_id).map(row => row.campaign_id));
        let available = 0, deposited = 0, spend = 0;
        for (const row of ledger) {
          const amount = Number(row.amount) || 0;
          if (row.entry_type === "deposit") deposited += amount;
          if (row.entry_type === "deposit" || row.entry_type === "refund" || row.entry_type === "adjustment" || row.entry_type === "release") available += amount;
          else if (row.entry_type === "reservation") available -= amount;
          else if (row.entry_type === "spend") {
            spend += amount;
            if (!row.campaign_id || !reservedCampaigns.has(row.campaign_id)) available -= amount;
          }
        }
        result = {
          currency: "USD",
          available_balance: Math.max(0, available),
          deposited_total: deposited,
          ledger_spend: spend,
          reserved_unspent: campaigns.reduce((sum, row) => sum + (Number(row.unspent_reserved) || 0), 0),
          campaigns,
          ledger: ledger.slice(0, 100)
        };
        break;
      }
      case "placement.list": {
        result = await rest("aqx_ad_placements?select=placement_key,placement_name,description,width_px,height_px,placement_scope,pricing_model,price_amount,currency,booking_unit,min_booking_units,max_booking_units,status&status=eq.active&order=placement_name.asc&limit=500");
        break;
      }
      case "campaign.placement_reporting": {
        const fromValue = typeof body.from === "string" ? Date.parse(body.from) : NaN;
        const toValue = typeof body.to === "string" ? Date.parse(body.to) : NaN;
        const placementKey = body.placement_key == null || body.placement_key === "" ? null :
          (typeof body.placement_key === "string" ? body.placement_key : "__invalid__");
        if (!Number.isFinite(fromValue) || !Number.isFinite(toValue) || toValue <= fromValue ||
            toValue - fromValue > 366 * 86400000 ||
            (placementKey !== null && (placementKey === "__invalid__" || placementKey.length > 160))) {
          return reply(origin, { success: false, error: "INVALID_REPORTING_RANGE" }, 400);
        }
        result = await rpc("aqx_advertiser_placement_reporting_range_server", {
          p_aqx_user_id: userId,
          p_from: new Date(fromValue).toISOString(),
          p_to: new Date(toValue).toISOString(),
          p_placement_key: placementKey
        });
        break;
      }
      case "campaign.reporting": {
        const owners = await rest("advertiser_accounts?select=id&aqx_user_id=eq." + encodeURIComponent(userId) + "&limit=1");
        const ownerId = Array.isArray(owners) ? owners[0]?.id : null;
        if (!ownerId) { result = []; break; }
        result = await rest("aqx_advertiser_campaign_reporting?select=campaign_id,campaign_name,objective,buying_model,campaign_status,currency,starts_at,ends_at,impressions,qualified_impressions,clicks,conversions,invalid_events,spend,ctr_percent,cost_per_click,first_metric_date,last_metric_date&advertiser_id=eq." + encodeURIComponent(ownerId) + "&order=last_metric_date.desc.nullslast&limit=200");
        break;
      }
      case "campaign.daily_reporting": {
        const owners = await rest("advertiser_accounts?select=id&aqx_user_id=eq." + encodeURIComponent(userId) + "&limit=1");
        const ownerId = Array.isArray(owners) ? owners[0]?.id : null;
        if (!ownerId) { result = []; break; }
        const days = Math.min(90, Math.max(1, Number.isInteger(body.days) ? body.days : 30));
        const fromDate = new Date(Date.now() - (days - 1) * 86400000).toISOString().slice(0, 10);
        result = await rest("aqx_advertiser_daily_reporting?select=campaign_id,campaign_name,metric_date,currency,impressions,qualified_impressions,clicks,conversions,invalid_events,spend,ctr_percent&advertiser_id=eq." + encodeURIComponent(ownerId) + "&metric_date=gte." + fromDate + "&order=metric_date.desc&limit=5000");
        break;
      }
      default:
        return reply(origin, { success: false, error: "ACTION_NOT_SUPPORTED" }, 400);
    }

    const identifierRows = await rest("advertiser_accounts?select=id,aqx_user_id,advertiser_code&aqx_user_id=eq." + encodeURIComponent(userId) + "&limit=1");
    const identifierAccount = Array.isArray(identifierRows) ? identifierRows[0] : null;
    const identifiers = identifierAccount ? {
      database_id: identifierAccount.id,
      aqx_user_id: identifierAccount.aqx_user_id,
      advertiser_id: identifierAccount.advertiser_code
    } : null;
    return reply(origin, { success: true, aqx_user_id: userId, identifiers, result });
  } catch (error) {
    const message = error instanceof Error ? error.message : "REQUEST_FAILED";
    const status = message === "ADVERTISER_ACCOUNT_NOT_FOUND" ? 404 :
      message.includes("REQUIRED") || message.includes("INVALID") ? 400 : 500;
    return reply(origin, { success: false, error: message }, status);
  }
});