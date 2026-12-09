(() => {
  "use strict";
  const IDENTITY_URL = "https://fkiokwwztbyztleeuwks.supabase.co";
  const IDENTITY_KEY = "sb_publishable_4DCXObCqPUoNnI8ANOo8dA_nRAg0y5_";
  const API_URL = "https://rtrqvxurtcefxxbuqjgf.supabase.co/functions/v1/aqx-advertiser-api";
  const $ = id => document.getElementById(id);
  const money = value => value == null || value === "" ? "—" :
    new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Number(value)) + " USD";
  const statuses = {
    draft: "مسودة", pending_review: "قيد المراجعة", approved: "معتمدة",
    scheduled: "مجدولة", active: "نشطة", paused: "متوقفة مؤقتًا",
    completed: "مكتملة", rejected: "مرفوضة", archived: "مؤرشفة"
  };
  let busy = false;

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
        INVALID_LANDING_URL: "رابط الوجهة يجب أن يبدأ بـ https://",
        ADVERTISER_NOT_APPROVED: "يجب إكمال مراجعة واعتماد حساب المعلن أولًا.",
        BILLING_PROFILE_NOT_VERIFIED: "أكمل بيانات الفوترة وانتظر اعتمادها قبل إرسال الحملة.",
        CAMPAIGN_TARGETING_AND_PLACEMENTS_REQUIRED: "حدد الجمهور والمواضع الإعلانية للحملة أولًا.",
        APPROVED_CREATIVE_REQUIRED: "يجب اعتماد مادة إعلانية واحدة على الأقل قبل إرسال الحملة.",
        CAMPAIGN_BUDGET_OR_SCHEDULE_INVALID: "راجع الميزانية والمزايدة وموعد البداية والنهاية؛ يجب أن تكون المواعيد مستقبلية وصحيحة.",
        CAMPAIGN_NOT_SUBMITTABLE: "حالة الحملة الحالية لا تسمح بإرسالها للمراجعة."
      };
      throw new Error(map[result.error] || result.error || "تعذر الاتصال بخدمة المعلنين.");
    }
    return result;
  }
  function renderRows(rows) {
    const body = $("campaign-rows");
    if (!Array.isArray(rows) || !rows.length) {
      body.innerHTML = '<tr><td colspan="6" class="empty">لا توجد حملات حتى الآن. أنشئ أول حملة كمسودة للبدء.</td></tr>';
      return;
    }
    body.replaceChildren();
    for (const row of rows) {
      const tr = document.createElement("tr");
      const cells = [
        row.campaign_name || "—",
        ({awareness:"الوعي",traffic:"الزيارات",leads:"العملاء المحتملون",sales:"المبيعات",app_installs:"تثبيت التطبيقات",engagement:"التفاعل"})[row.objective] || row.objective || "—",
        money(row.total_budget || row.daily_budget),
        statuses[row.status] || row.status || "—",
        row.created_at ? new Date(row.created_at).toLocaleDateString("ar-EG") : "—"
      ];
      for (const value of cells) {
        const td = document.createElement("td");
        td.textContent = value;
        tr.appendChild(td);
      }
      const actionCell = document.createElement("td");
      if (["draft", "paused"].includes(row.status)) {
        const submit = document.createElement("button");
        submit.type = "button";
        submit.className = "campaign-action";
        submit.textContent = "إرسال للمراجعة";
        submit.addEventListener("click", () => submitCampaign(row.id, submit));
        actionCell.appendChild(submit);
      } else {
        actionCell.textContent = "—";
      }
      tr.appendChild(actionCell);
      body.appendChild(tr);
    }
  }
  async function loadCampaigns() {
    const body = $("campaign-rows");
    body.innerHTML = '<tr><td colspan="5" class="empty">جارٍ تحميل الحملات…</td></tr>';
    try {
      const result = await api("campaign.list");
      renderRows(result.result);
      $("campaign-count").textContent = Array.isArray(result.result) ? String(result.result.length) : "0";
    } catch (error) {
      body.innerHTML = "";
      const tr = document.createElement("tr"), td = document.createElement("td");
      td.colSpan = 5; td.className = "empty"; td.textContent = error.message;
      tr.appendChild(td); body.appendChild(tr);
    }
  }
  async function submitCampaign(campaignId, button) {
    if (!campaignId || button.disabled) return;
    if (!window.confirm("إرسال هذه الحملة إلى مراجعة AQX؟ لن يبدأ عرض الإعلان تلقائيًا بعد الإرسال.")) return;
    button.disabled = true;
    button.textContent = "جارٍ الإرسال…";
    try {
      const result = await api("campaign.submit", { campaign_id: campaignId });
      if (result.result?.success !== true || result.result?.status !== "pending_review") {
        throw new Error("لم يصل تأكيد إرسال الحملة إلى المراجعة.");
      }
      message("تم إرسال الحملة إلى قائمة المراجعة. لن يبدأ عرض الإعلان قبل اعتماد الحملة والمواد الإعلانية وتفعيلها.", "success");
      await loadCampaigns();
    } catch (error) {
      const known = {
        ADVERTISER_NOT_APPROVED: "يجب اعتماد حساب المعلن أولًا.",
        BILLING_PROFILE_NOT_VERIFIED: "بيانات الفوترة لم تُعتمد بعد.",
        CAMPAIGN_TARGETING_AND_PLACEMENTS_REQUIRED: "أكمل الجمهور والمواضع الإعلانية أولًا.",
        APPROVED_CREATIVE_REQUIRED: "يجب اعتماد مادة إعلانية واحدة على الأقل.",
        CAMPAIGN_BUDGET_OR_SCHEDULE_INVALID: "راجع الميزانية والمزايدة ومواعيد الحملة المستقبلية.",
        CAMPAIGN_OWNERSHIP_REQUIRED: "هذه الحملة غير مرتبطة بحسابك.",
        CAMPAIGN_NOT_SUBMITTABLE: "حالة الحملة لا تسمح بالإرسال حاليًا."
      };
      message(known[error.message] || error.message || "تعذر إرسال الحملة للمراجعة.", "error");
      button.disabled = false;
      button.textContent = "إعادة المحاولة";
    }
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
    const startValue = String(data.get("starts_at") || "");
    const endValue = String(data.get("ends_at") || "");
    if (!!startValue !== !!endValue) {
      message("أدخل موعد البداية والنهاية معًا، أو اتركهما فارغين لحفظ المسودة فقط.", "error");
      return;
    }
    if (startValue && endValue) {
      const startDate = new Date(startValue);
      const endDate = new Date(endValue);
      if (!Number.isFinite(startDate.getTime()) || !Number.isFinite(endDate.getTime()) ||
          startDate <= new Date() || endDate <= startDate) {
        message("موعد البداية يجب أن يكون في المستقبل، وموعد النهاية بعده.", "error");
        return;
      }
      payload.starts_at = startDate.toISOString();
      payload.ends_at = endDate.toISOString();
    } else {
      payload.starts_at = null;
      payload.ends_at = null;
    }
    if ([payload.daily_budget,payload.total_budget,payload.bid_amount].some(v => v !== null && (!Number.isFinite(v) || v < 0 || Math.round(v*100)!==v*100))) {
      message("أدخل مبالغ صحيحة بدقة منزلتين عشريتين.", "error"); return;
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
  init().catch(error => message(error.message || "تعذر تهيئة لوحة الحملات.", "error"));
})();