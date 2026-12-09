(() => {
  "use strict";
  const IDENTITY_URL = "https://fkiokwwztbyztleeuwks.supabase.co";
  const IDENTITY_KEY = "sb_publishable_4DCXObCqPUoNnI8ANOo8dA_nRAg0y5_";
  const API_URL = "https://rtrqvxurtcefxxbuqjgf.supabase.co/functions/v1/aqx-advertiser-api";
  const $ = id => document.getElementById(id);
  const money = (value, currency = "USD") => {
    if (value == null || value === "" || !Number.isFinite(Number(value))) return "—";
    const code = /^[A-Z]{3}$/.test(String(currency || "").toUpperCase()) ? String(currency).toUpperCase() : "USD";
    try { return new Intl.NumberFormat("ar-EG", { style: "currency", currency: code, minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Number(value)); }
    catch (_) { return new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Number(value)) + " " + code; }
  };
  const statuses = {
    draft: "مسودة", pending_review: "قيد المراجعة", approved: "معتمدة",
    scheduled: "مجدولة", active: "نشطة", paused: "متوقفة مؤقتًا",
    completed: "مكتملة", rejected: "مرفوضة", archived: "مؤرشفة"
  };
  let busy = false;
  let allCampaigns = [];
  let campaignLoadSequence = 0;

  function message(text, kind = "info") {
    const el = $("campaign-message");
    el.textContent = text;
    el.dataset.kind = kind;
    el.hidden = false;
  }
  function sessionToken() {
    try { return sessionStorage.getItem("aqx_advertising_service_session") || ""; }
    catch (_) { return ""; }
  }
  async function api(action, data = {}) {
    const token = sessionToken();
    if (token.length < 40 || token.length > 200) throw new Error("جلسة خدمة الإعلانات غير موجودة. أعد تسجيل الدخول من بوابة AQX Advertising.");
    const response = await fetch(API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-aqx-service-session": token
      },
      body: JSON.stringify({ action, ...data }),
      cache: "no-store",
      credentials: "omit"
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok || result.success !== true) {
      const map = {
        AQX_SESSION_INVALID: "جلسة الحساب الموحد غير صالحة. سجّل الدخول مرة أخرى.",
        AQX_SESSION_REQUIRED: "انتهت جلسة الإعلانات. سجّل الدخول مرة أخرى.",
        ADVERTISER_ACCOUNT_NOT_FOUND: "لا يوجد حساب معلن مرتبط بهذه الجلسة.",
        ADVERTISER_ACCOUNT_RESTRICTED: "حالة حساب المعلن لا تسمح بإنشاء حملة.",
        INVALID_CAMPAIGN_NAME: "اكتب اسمًا واضحًا للحملة.",
        INVALID_CAMPAIGN_OBJECTIVE: "اختر هدفًا صحيحًا للحملة.",
        INVALID_BUYING_MODEL: "اختر نموذج شراء صحيحًا.",
        INVALID_BUDGET_VALUE: "تحقق من قيم الميزانية والمزايدة.",
        INVALID_LANDING_URL: "رابط الوجهة يجب أن يبدأ بـ https://"
      };
      throw new Error(map[result.error] || result.error || "تعذر الاتصال بخدمة المعلنين.");
    }
    return result;
  }
  function renderRows(rows) {
    const body = $("campaign-rows");
    if (!Array.isArray(rows) || !rows.length) {
      body.innerHTML = '<tr><td colspan="5" class="empty">لا توجد حملات حتى الآن. أنشئ أول حملة كمسودة للبدء.</td></tr>';
      return;
    }
    body.replaceChildren();
    for (const row of rows) {
      const tr = document.createElement("tr");
      const cells = [
        row.campaign_name || "—",
        ({awareness:"الوعي",traffic:"الزيارات",leads:"العملاء المحتملون",sales:"المبيعات",app_installs:"تثبيت التطبيقات",engagement:"التفاعل"})[row.objective] || row.objective || "—",
        money(row.total_budget ?? row.daily_budget, row.currency),
        statuses[row.status] || row.status || "—",
        row.created_at ? new Date(row.created_at).toLocaleDateString("ar-EG") : "—"
      ];
      for (const value of cells) {
        const td = document.createElement("td");
        td.textContent = value;
        tr.appendChild(td);
      }
      body.appendChild(tr);
    }
  }
  async function loadCampaigns() {
    const sequence = ++campaignLoadSequence;
    const body = $("campaign-rows");
    body.innerHTML = '<tr><td colspan="5" class="empty">جارٍ تحميل الحملات…</td></tr>';
    try {
      const result = await api("campaign.list");
      if (sequence !== campaignLoadSequence) return;
      allCampaigns = Array.isArray(result.result) ? result.result : [];
      applyCampaignFilters();
      $("campaign-count").textContent = String(allCampaigns.length);
    } catch (error) {
      if (sequence !== campaignLoadSequence) return;
      body.innerHTML = "";
      const tr = document.createElement("tr"), td = document.createElement("td");
      td.colSpan = 5; td.className = "empty"; td.textContent = error.message;
      tr.appendChild(td); body.appendChild(tr);
    }
  }
  function applyCampaignFilters() {
    const query = ($("campaign-search")?.value || "").trim().toLocaleLowerCase("ar");
    const status = $("campaign-status-filter")?.value || "";
    const filtered = allCampaigns.filter(row => {
      const searchable = [row.campaign_name, row.objective, statuses[row.status], row.status]
        .filter(Boolean).join(" ").toLocaleLowerCase("ar");
      return (!query || searchable.includes(query)) && (!status || row.status === status);
    });
    renderRows(filtered);
    const count = $("campaign-count");
    if (count) count.textContent = filtered.length === allCampaigns.length
      ? String(allCampaigns.length) : filtered.length + " / " + allCampaigns.length;
  }
  async function init() {
    if (!window.supabase?.createClient) {
      const script = document.createElement("script");
      script.src = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.57.4/dist/umd/supabase.min.js";
      script.onload = init;
      script.onerror = () => message("تعذر تحميل مكتبة جلسة AQX.", "error");
      document.head.appendChild(script);
      return;
    }
    if (!window.AQXAdvertisingSessionGuard) {
      message("تعذر تحميل حارس جلسة الإعلانات. أعد تحميل الصفحة.", "error");
      return;
    }
    const valid = await window.AQXAdvertisingSessionGuard.start(true);
    if (!valid) return;
    if (!sessionToken()) {
      message("جلسة خدمة الإعلانات غير موجودة. افتح بوابة الإعلانات وسجّل الدخول مجددًا.", "error");
      return;
    }
    await loadCampaigns();
  }
  $("campaign-form").addEventListener("submit", async event => {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    if (!form.reportValidity()) return;
    const data = new FormData(form);
    const payload = {
      campaign_name: String(data.get("campaign_name") || "").trim(),
      objective: String(data.get("objective") || "traffic"),
      buying_model: String(data.get("buying_model") || "cpm"),
      daily_budget: data.get("daily_budget") ? Number(data.get("daily_budget")) : null,
      total_budget: data.get("total_budget") ? Number(data.get("total_budget")) : null,
      bid_amount: data.get("bid_amount") ? Number(data.get("bid_amount")) : null,
      landing_url: String(data.get("landing_url") || "").trim() || null
    };
    if (payload.campaign_name.length < 2 || payload.campaign_name.length > 160) {
      message("اسم الحملة يجب أن يكون بين حرفين و160 حرفًا.", "error"); return;
    }
    if (!["awareness","traffic","leads","sales","app_installs","engagement"].includes(payload.objective) || !["cpm","cpc","cpa","cpv","fixed"].includes(payload.buying_model)) {
      message("تحقق من هدف الحملة ونموذج الشراء.", "error"); return;
    }
    if ([payload.daily_budget,payload.total_budget,payload.bid_amount].some(v => v !== null && (!Number.isFinite(v) || v < 0 || !/^\\d+(?:\\.\\d{1,2})?$/.test(String(v))))) {
      message("أدخل مبالغ صحيحة بدقة منزلتين عشريتين كحد أقصى.", "error"); return;
    }
    if (payload.landing_url) {
      try { const url = new URL(payload.landing_url); if (url.protocol !== "https:" || url.username || url.password) throw new Error(); }
      catch (_) { message("رابط الوجهة يجب أن يكون HTTPS صالحًا دون بيانات دخول مضمّنة.", "error"); return; }
    }
    busy = true;
    const button = $("campaign-submit");
    button.disabled = true; button.textContent = "جارٍ حفظ المسودة…";
    try {
      const result = await api("campaign.create", payload);
      const campaign = result.result?.campaign;
      if (!campaign?.id) throw new Error("تم استلام رد غير مكتمل من خدمة إنشاء الحملة.");
      message("تم إنشاء الحملة كمسودة بنجاح. لم يتم تشغيل الإعلان أو خصم أي مبلغ.", "success");
      form.reset();
      await loadCampaigns();
    } catch (error) {
      message(error.message, "error");
    } finally {
      busy = false; button.disabled = false; button.textContent = "حفظ الحملة كمسودة";
    }
  });
  $("campaign-refresh").addEventListener("click", loadCampaigns);
  $("campaign-search")?.addEventListener("input", applyCampaignFilters);
  $("campaign-status-filter")?.addEventListener("change", applyCampaignFilters);
  init().catch(error => message(error.message || "تعذر تهيئة لوحة الحملات.", "error"));
})();