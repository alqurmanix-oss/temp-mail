import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.57.4";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") || "https://fkiokwwztbyztleeuwks.supabase.co";
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ||
  (() => { try { return JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") || "{}").default || ""; } catch { return ""; } })();
const ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY") || Deno.env.get("SUPABASE_PUBLISHABLE_KEY") || "";
const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY") || "";
const TELEGRAM_BOT_TOKEN = Deno.env.get("TELEGRAM_BOT_TOKEN") || "";
const TELEGRAM_CHAT_ID = Deno.env.get("TELEGRAM_CHAT_ID") || "";
const ORIGINS = new Set(["https://id.alqurmanix.com", "https://ads.alqurmanix.com"]);
const ORIGIN = "https://id.alqurmanix.com";
const ADVERTISER_API = "https://rtrqvxurtcefxxbuqjgf.supabase.co/functions/v1/aqx-advertiser-api";
const PERSONALITIES_API = "https://eborjgyujhuucnwqcwuu.supabase.co/functions/v1/aqx-personalities-api/v1/dispatch";
const ADVERTISER_TEMPLATE_ID = "d9e9cbf1-4336-4b07-8558-848ddb21b0bf";
const DASHBOARD_URL = "https://ads.alqurmanix.com/advertiser-dashboard.html";

const cors = (origin: string | null) => ({
  "Access-Control-Allow-Origin": origin && ORIGINS.has(origin) ? origin : "null",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-aqx-session, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Max-Age": "600",
  "Vary": "Origin",
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "no-store",
  "Pragma": "no-cache"
});
const reply = (origin: string | null, body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: cors(origin) });
const esc = (v: unknown) => String(v ?? "").replace(/[&<>"']/g, c =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c] || c)
);
const isUuid = (v: unknown): v is string =>
  typeof v === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(v);

function serviceClient() {
  if (!SUPABASE_URL || !SERVICE_KEY) throw new Error("SERVICE_CONFIGURATION_MISSING");
  return createClient(SUPABASE_URL, SERVICE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }
  });
}

async function authenticate(req: Request, admin: ReturnType<typeof createClient>) {
  const auth = req.headers.get("authorization") || "";
  const accessToken = auth.match(/^Bearer\s+(.+)$/i)?.[1] || "";
  const sessionToken = req.headers.get("x-aqx-session") || "";
  if (accessToken.length < 40 || accessToken.length > 8192 ||
      !/^[A-Za-z0-9_-]{30,200}$/.test(sessionToken)) {
    throw new Error("AQX_SESSION_REQUIRED");
  }
  const { data, error } = await admin.auth.getUser(accessToken);
  const user = data?.user;
  if (error || !user?.id || !isUuid(user.id)) throw new Error("AQX_IDENTITY_INVALID");
  if (!user.email_confirmed_at) throw new Error("AQX_EMAIL_UNVERIFIED");

  const check = await fetch(SUPABASE_URL + "/functions/v1/aqx-identity/v1/session/check", {
    method: "POST",
    headers: {
      apikey: ANON_KEY,
      Authorization: "Bearer " + accessToken,
      "Content-Type": "application/json",
      "x-aqx-session": sessionToken
    },
    body: "{}",
    cache: "no-store"
  });
  const proof = await check.json().catch(() => ({}));
  if (!check.ok || proof?.valid !== true) throw new Error("AQX_SESSION_INVALID");
  return { userId: user.id, email: user.email || "", accessToken, sessionToken };
}

async function advertiserCall(sessionToken: string, action: string, extra: Record<string, unknown> = {}) {
  const response = await fetch(ADVERTISER_API, {
    method: "POST",
    headers: {
      Origin: ORIGIN,
      "Content-Type": "application/json",
      "x-aqx-service-session": sessionToken
    },
    body: JSON.stringify({ action, ...extra }),
    cache: "no-store"
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || data?.success !== true) {
    throw new Error(String(data?.error || "ADVERTISER_SERVICE_UNAVAILABLE").slice(0, 100));
  }
  return data;
}

async function personalitiesCall(accessToken: string, sessionToken: string, action: string, payload: Record<string, unknown>) {
  const response = await fetch(PERSONALITIES_API, {
    method: "POST",
    headers: {
      Origin: ORIGIN,
      Authorization: "Bearer " + accessToken,
      "Content-Type": "application/json",
      "x-aqx-session": sessionToken
    },
    body: JSON.stringify({ action, payload }),
    cache: "no-store"
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || data?.success !== true) {
    throw new Error(String(data?.error || data?.code || "PERSONALITIES_SERVICE_UNAVAILABLE").slice(0, 100));
  }
  return data.data;
}

async function ensureAdvertiserPersonality(admin: ReturnType<typeof createClient>, userId: string, accessToken: string, sessionToken: string, account: any) {
  const slug = "aqx-advertiser";
  const listed = await personalitiesCall(accessToken, sessionToken, "list", { limit: 100, offset: 0 });
  const rows = Array.isArray(listed) ? listed : Array.isArray(listed?.items) ? listed.items : [];
  let character = rows.find((x: any) => x?.template_id === ADVERTISER_TEMPLATE_ID || x?.slug === slug) || null;

  if (!character) {
    character = await personalitiesCall(accessToken, sessionToken, "create", {
      template_id: ADVERTISER_TEMPLATE_ID,
      name: "معلن AQX",
      slug
    });
  }
  if (!character?.id || !isUuid(character.id)) throw new Error("ADVERTISER_PERSONALITY_CREATE_FAILED");

  const attributes = {
    ...(character.attributes && typeof character.attributes === "object" ? character.attributes : {}),
    service_key: "aqx_advertisers",
    advertiser_account_id: account.database_id,
    advertiser_id: account.advertiser_id,
    dashboard_url: DASHBOARD_URL,
    managed_by_service: true
  };
  const version = Number(character.profile_version || 1);
  const updated = await personalitiesCall(accessToken, sessionToken, "update", {
    character_id: character.id,
    expected_profile_version: version,
    patch: { attributes }
  });
  const personalityId = updated?.id || character.id;
  await admin.from("aqx_advertiser_activation_events")
    .update({ personality_id: personalityId, updated_at: new Date().toISOString() })
    .eq("advertiser_code", account.advertiser_id);
  return { id: personalityId, name: "معلن AQX", slug };
}

async function ensureNotification(admin: ReturnType<typeof createClient>, userId: string, account: any, personalityId: string) {
  const sourceEventId = "advertiser:activated:" + account.advertiser_id;
  const category = await admin.schema("private").from("aqx_notification_category_catalog").upsert({
    category_key: "business",
    display_name: "المعلنون",
    mandatory: false,
    active: true
  }, { onConflict: "category_key" });
  if (category.error) throw new Error("NOTIFICATION_CATEGORY_SETUP_FAILED");

  const existing = await admin.from("aqx_notifications")
    .select("id")
    .eq("user_id", userId)
    .eq("source_event_id", sourceEventId)
    .maybeSingle();
  if (existing.error) throw new Error("NOTIFICATION_LOOKUP_FAILED");
  if (existing.data?.id) return existing.data.id as string;

  const body = [
    "تم تفعيل حسابك الإعلاني في AQX بنجاح.",
    "معرّف المعلن: " + account.advertiser_id,
    "معرّف سجل الحساب: " + account.database_id,
    "تمت إضافة شخصية «معلن AQX» إلى قسم شخصياتي.",
    "يمكنك الآن فتح لوحة المعلنين وإعداد حملاتك ومتابعة ميزانياتك ونتائجك."
  ].join("\n");

  const inserted = await admin.from("aqx_notifications").insert({
    user_id: userId,
    category: "business",
    title: "تم تفعيل حساب معلن بنجاح",
    body,
    action_url: "/dashboard-aqx.html?openAdvertiser=1",
    payload: {
      event: "advertiser_account_activated",
      advertiser_id: account.advertiser_id,
      advertiser_account_id: account.database_id,
      personality_id: personalityId,
      dashboard_url: DASHBOARD_URL
    },
    source_event_id: sourceEventId
  }).select("id").single();

  if (!inserted.error && inserted.data?.id) return inserted.data.id as string;
  if (inserted.error?.code === "23505") {
    const retry = await admin.from("aqx_notifications")
      .select("id")
      .eq("user_id", userId)
      .eq("source_event_id", sourceEventId)
      .maybeSingle();
    if (retry.data?.id) return retry.data.id as string;
  }
  throw new Error("NOTIFICATION_CREATE_FAILED");
}

async function deliverEmail(admin: ReturnType<typeof createClient>, userId: string, account: any, notificationId: string) {
  const claim = await admin.rpc("aqx_advertiser_activation_claim", {
    p_advertiser_code: account.advertiser_id,
    p_channel: "email"
  });
  if (claim.error || claim.data !== true) return false;
  let success = false, errorCode = "EMAIL_DELIVERY_FAILED";
  try {
    if (!RESEND_API_KEY) throw new Error("EMAIL_PROVIDER_NOT_CONFIGURED");
    const { data, error } = await admin.auth.admin.getUserById(userId);
    const email = data?.user?.email?.trim() || "";
    if (error || !email) throw new Error("RECIPIENT_UNAVAILABLE");
    const target = "https://id.alqurmanix.com/notification-detail.html?id=" + encodeURIComponent(notificationId);
    const subject = "تم تفعيل حساب المعلن الخاص بك في AQX";
    const text = [
      "مرحبًا بك في AQX Advertisers.",
      "تم تفعيل حسابك الإعلاني بنجاح.",
      "معرّف المعلن: " + account.advertiser_id,
      "معرّف سجل الحساب: " + account.database_id,
      "شخصية المعلن: تمت إضافتها إلى قسم شخصياتي.",
      "لوحة المعلنين: " + DASHBOARD_URL,
      "تفاصيل الإشعار: " + target
    ].join("\n");
    const html = '<div dir="rtl" style="font-family:Tahoma,Arial,sans-serif;line-height:2;color:#24213a;text-align:right">' +
      '<h2>تم تفعيل حساب المعلن بنجاح 🎉</h2>' +
      '<p>مرحبًا بك في <b>AQX Advertisers</b>. أصبح حسابك الإعلاني جاهزًا للبدء.</p>' +
      '<p><b>معرّف المعلن:</b> ' + esc(account.advertiser_id) + '<br>' +
      '<b>معرّف سجل الحساب:</b> ' + esc(account.database_id) + '<br>' +
      '<b>شخصياتي:</b> تمت إضافة شخصية «معلن AQX».</p>' +
      '<p><a href="' + esc(DASHBOARD_URL) + '" style="display:inline-block;background:#4d49b8;color:#fff;padding:12px 22px;border-radius:10px;text-decoration:none;font-weight:bold">فتح لوحة المعلنين</a></p>' +
      '<p><a href="' + esc(target) + '">عرض تفاصيل إشعار التفعيل</a></p><hr><small>القرماني إكس AQX</small></div>';
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + RESEND_API_KEY,
        "Content-Type": "application/json",
        "Idempotency-Key": "aqx-advertiser-activation-" + account.advertiser_id
      },
      body: JSON.stringify({
        from: "القرماني إكس AQX <no-reply@mail.alqurmanix.com>",
        to: [email],
        subject,
        text,
        html
      })
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok || typeof result?.id !== "string") throw new Error("RESEND_REJECTED");
    success = true;
  } catch (error) {
    errorCode = error instanceof Error ? error.message : errorCode;
  }
  await admin.rpc("aqx_advertiser_activation_mark", {
    p_advertiser_code: account.advertiser_id,
    p_channel: "email",
    p_success: success,
    p_error_code: errorCode
  });
  return success;
}

async function deliverTelegram(admin: ReturnType<typeof createClient>, userId: string, account: any, personalityId: string) {
  const claim = await admin.rpc("aqx_advertiser_activation_claim", {
    p_advertiser_code: account.advertiser_id,
    p_channel: "telegram"
  });
  if (claim.error || claim.data !== true) return false;
  let success = false, errorCode = "TELEGRAM_DELIVERY_FAILED";
  try {
    if (!TELEGRAM_BOT_TOKEN || !TELEGRAM_CHAT_ID) throw new Error("TELEGRAM_NOT_CONFIGURED");
    const message = [
      "<b>📣 تقرير تفعيل حساب معلن جديد — AQX</b>",
      "<b>الحالة:</b> تم التفعيل بنجاح",
      "<b>معرّف المعلن:</b> <code>" + esc(account.advertiser_id) + "</code>",
      "<b>معرّف قاعدة المعلنين:</b> <code>" + esc(account.database_id) + "</code>",
      "<b>معرّف مستخدم AQX:</b> <code>" + esc(userId) + "</code>",
      "<b>معرّف شخصية المعلن:</b> <code>" + esc(personalityId) + "</code>",
      "<b>وقت التفعيل:</b> " + esc(new Date().toLocaleString("ar-EG", { timeZone: "Africa/Cairo" })),
      "<b>لوحة المعلنين:</b> " + esc(DASHBOARD_URL)
    ].join("\n");
    const response = await fetch("https://api.telegram.org/bot" + TELEGRAM_BOT_TOKEN + "/sendMessage", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: TELEGRAM_CHAT_ID,
        text: message,
        parse_mode: "HTML",
        disable_web_page_preview: true
      })
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok || result?.ok !== true) throw new Error("TELEGRAM_REJECTED");
    success = true;
  } catch (error) {
    errorCode = error instanceof Error ? error.message : errorCode;
  }
  await admin.rpc("aqx_advertiser_activation_mark", {
    p_advertiser_code: account.advertiser_id,
    p_channel: "telegram",
    p_success: success,
    p_error_code: errorCode
  });
  return success;
}

async function ensureActivationEvent(admin: ReturnType<typeof createClient>, userId: string, account: any) {
  const { error } = await admin.from("aqx_advertiser_activation_events").insert({
    advertiser_account_id: account.database_id,
    advertiser_code: account.advertiser_id,
    aqx_user_id: userId
  });
  if (error && error.code !== "23505") throw new Error("ACTIVATION_EVENT_CREATE_FAILED");
}

async function completeActivation(admin: ReturnType<typeof createClient>, auth: any, account: any) {
  await ensureActivationEvent(admin, auth.userId, account);
  const personality = await ensureAdvertiserPersonality(
    admin, auth.userId, auth.accessToken, auth.sessionToken, account
  );
  let notificationId = "";
  try {
    notificationId = await ensureNotification(admin, auth.userId, account, personality.id);
    await admin.from("aqx_advertiser_activation_events")
      .update({ notification_id: notificationId, updated_at: new Date().toISOString() })
      .eq("advertiser_code", account.advertiser_id);
  } catch (error) {
    console.error("advertiser_notification_failed", error instanceof Error ? error.message : "unknown");
  }

  const emailSent = notificationId
    ? await deliverEmail(admin, auth.userId, account, notificationId)
    : false;
  const telegramSent = await deliverTelegram(admin, auth.userId, account, personality.id);
  const { data: event } = await admin.from("aqx_advertiser_activation_events")
    .select("email_status,telegram_status,notification_id")
    .eq("advertiser_code", account.advertiser_id)
    .maybeSingle();

  return {
    personality,
    notification: { created: !!notificationId, id: notificationId || null },
    delivery: {
      email: event?.email_status || (emailSent ? "sent" : "pending"),
      central_notification: !!notificationId,
      telegram: event?.telegram_status || (telegramSent ? "sent" : "pending")
    }
  };
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("origin");
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors(origin) });
  if (!origin || !ORIGINS.has(origin)) return reply(origin, { success: false, error: "ORIGIN_NOT_ALLOWED" }, 403);
  if (req.method !== "POST") return reply(origin, { success: false, error: "METHOD_NOT_ALLOWED" }, 405);

  let input: any;
  try { input = await req.json(); } catch { return reply(origin, { success: false, error: "INVALID_JSON" }, 400); }
  if (!input || typeof input !== "object" || Array.isArray(input) ||
      !["status", "activate"].includes(input.action)) {
    return reply(origin, { success: false, error: "INVALID_ACTION" }, 400);
  }

  try {
    const admin = serviceClient();
    if (!ANON_KEY) throw new Error("IDENTITY_PUBLISHABLE_KEY_MISSING");
    const auth = await authenticate(req, admin);

    if (input.action === "status") {
      const current = await advertiserCall(auth.sessionToken, "account.get");
      const row = current.result || null;
      if (row?.status === "active") {
        const account = {
          database_id: row.id || row.database_id,
          aqx_user_id: row.aqx_user_id,
          advertiser_id: row.advertiser_code || row.advertiser_id,
          display_name: row.display_name,
          status: row.status,
          verification_status: row.verification_status
        };
        // Status is strictly read-only: never create personalities, notifications,
        // or send email/Telegram merely because the user opened this page.
        const { data: activationEvent, error: activationEventError } = await admin
          .from("aqx_advertiser_activation_events")
          .select("personality_id,notification_id,email_status,telegram_status")
          .eq("advertiser_code", account.advertiser_id)
          .maybeSingle();
        if (activationEventError) throw new Error("ACTIVATION_STATUS_LOOKUP_FAILED");
        const completionPending =
          !activationEvent?.personality_id ||
          !activationEvent?.notification_id ||
          activationEvent?.email_status !== "sent" ||
          activationEvent?.telegram_status !== "sent";
        return reply(origin, {
          success: true,
          active: true,
          account: row,
          advertiser_id: account.advertiser_id,
          completion_pending: completionPending,
          delivery: {
            email: activationEvent?.email_status || "pending",
            central_notification: !!activationEvent?.notification_id,
            telegram: activationEvent?.telegram_status || "pending"
          }
        });
      }
      return reply(origin, {
        success: true,
        active: false,
        account: row,
        advertiser_id: row?.advertiser_code || null
      });
    }

    const before = await advertiserCall(auth.sessionToken, "account.get");
    const alreadyActive = before.result?.status === "active";
    const boot = await advertiserCall(auth.sessionToken, "account.bootstrap", { display_name: "معلن AQX" });
    const rawAccount = boot.result?.account || null;
    const advertiserId = rawAccount?.advertiser_id || boot.identifiers?.advertiser_id || "";
    const databaseId = rawAccount?.database_id || boot.identifiers?.database_id || "";
    if (!rawAccount || !isUuid(databaseId) || !/^ADV-[A-F0-9]{16}$/.test(advertiserId) || rawAccount.status !== "active") {
      throw new Error("ADVERTISER_ACCOUNT_ACTIVATION_FAILED");
    }
    const account = { ...rawAccount, database_id: databaseId, advertiser_id: advertiserId };
    const completion = await completeActivation(admin, auth, account);

    return reply(origin, {
      success: true,
      active: true,
      already_active: alreadyActive,
      account,
      personality: completion.personality,
      notification: completion.notification,
      delivery: completion.delivery,
      dashboard_url: DASHBOARD_URL
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "ADVERTISER_ACTIVATION_FAILED";
    const status = /SESSION_REQUIRED|SESSION_INVALID|IDENTITY_INVALID/.test(message) ? 401 :
      /UNVERIFIED/.test(message) ? 403 :
      /NOT_ELIGIBLE|RESTRICTED|SUSPENDED|CLOSED/.test(message) ? 403 : 500;
    console.error("AQX advertiser onboarding failed", message);
    return reply(origin, { success: false, error: message.slice(0, 100) }, status);
  }
});