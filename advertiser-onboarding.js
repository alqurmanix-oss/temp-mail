(() => {
  "use strict";
  const ENDPOINT = "https://fkiokwwztbyztleeuwks.supabase.co/functions/v1/aqx-advertiser-onboarding";
  const $ = id => document.getElementById(id);
  const panel = $("aqx-advertiser-onboarding");
  const button = $("aqx-onboard-activate");
  const errorBox = $("aqx-onboard-error");
  const statusLabels = { sent: "تم الإرسال", pending: "قيد المحاولة", failed: "تعذر الإرسال" };

  function sessionToken() {
    for (const store of [window.localStorage, window.sessionStorage]) {
      try {
        const value = store.getItem("aqx_session_token") || "";
        if (/^[A-Za-z0-9_-]{30,200}$/.test(value)) return value;
      } catch (_) {}
    }
    return "";
  }
  function showPanel(error) {
    document.body.classList.remove("aqx-onboarding-pending");
    panel.classList.add("show");
    if (error) { errorBox.textContent = error; errorBox.hidden = false; }
  }
  function showApp() {
    panel.classList.remove("show");
    document.body.classList.remove("aqx-onboarding-pending");
  }
  async function credentials() {
    const guard = window.AQXAdvertisingSessionGuard;
    if (!guard?.client) throw new Error("تعذر تحميل جلسة حساب AQX الموحد.");
    const { data, error } = await guard.client.auth.getSession();
    const accessToken = data?.session?.access_token || "";
    const serviceSession = sessionToken();
    if (error || !accessToken || !serviceSession) {
      throw new Error("لم نعثر على جلسة AQX الموحدة كاملة. سجّل الدخول من بوابة AQX ثم افتح لوحة المعلنين.");
    }
    return { accessToken, serviceSession };
  }
  async function call(action) {
    const auth = await credentials();
    const response = await fetch(ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": "Bearer " + auth.accessToken,
        "x-aqx-session": auth.serviceSession
      },
      body: JSON.stringify({ action }),
      cache: "no-store",
      credentials: "omit"
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok || result.success !== true) {
      const map = {
        AQX_SESSION_REQUIRED: "جلسة AQX غير مكتملة.",
        AQX_SESSION_INVALID: "جلسة AQX انتهت أو لم تعد صالحة. أعد تسجيل الدخول.",
        AQX_EMAIL_UNVERIFIED: "يجب تأكيد بريد حساب AQX أولًا.",
        ADVERTISER_ACCOUNT_ACTIVATION_FAILED: "تعذر إنشاء حساب المعلن. حاول مرة أخرى."
      };
      throw new Error(map[result.error] || result.error || "تعذر إكمال طلب التفعيل.");
    }
    return { result, serviceSession: auth.serviceSession };
  }
  function activationSummary(data) {
    const delivery = data?.delivery || {};
    return [
      "تم تفعيل حساب المعلن بنجاح.",
      "معرّف المعلن: " + (data?.account?.advertiser_code || data?.account?.advertiser_id || data?.advertiser_id || "تم إنشاؤه"),
      "البريد الإلكتروني: " + (statusLabels[delivery.email] || delivery.email || "قيد التحقق"),
      "الإشعار المركزي: " + (delivery.central_notification ? "تم إنشاؤه" : "قيد الاستكمال"),
      "تقرير Telegram: " + (statusLabels[delivery.telegram] || delivery.telegram || "قيد التحقق")
    ].join("\n");
  }
  async function initialize() {
    const guard = window.AQXAdvertisingSessionGuard;
    if (!guard) throw new Error("نظام جلسة الإعلانات غير متاح.");
    const valid = await guard.start(true);
    if (!valid) throw new Error("تعذر تأكيد جلسة AQX.");
    const { result, serviceSession } = await call("status");
    if (result.active === true) {
      try { sessionStorage.setItem("aqx_advertising_service_session", serviceSession); } catch (_) {}
      if (result.completion_pending) {
        showPanel("حسابك مفعّل بالفعل، لكن بعض خطوات الإعداد والإشعارات ما زالت قيد الاستكمال. اضغط تأكيد التفعيل لإعادة المحاولة بأمان.");
        button.textContent = "استكمال إعداد حساب المعلن";
        return;
      }
      showApp();
      return;
    }
    showPanel();
  }
  button.addEventListener("click", async () => {
    button.disabled = true;
    button.textContent = "جارٍ تفعيل الحساب…";
    errorBox.hidden = true;
    try {
      const { result, serviceSession } = await call("activate");
      if (result.active !== true) throw new Error("لم يؤكد النظام تفعيل الحساب.");
      try { sessionStorage.setItem("aqx_advertising_service_session", serviceSession); } catch (_) {}
      const message = activationSummary(result);
      showApp();
      window.alert(message);
      window.dispatchEvent(new CustomEvent("aqx:advertiser-activated", { detail: result }));
    } catch (error) {
      errorBox.textContent = error.message || "تعذر التفعيل.";
      errorBox.hidden = false;
      button.textContent = "إعادة المحاولة";
    } finally {
      button.disabled = false;
    }
  });
  window.AQX_ADVERTISER_READY = initialize().catch(error => {
    showPanel(error.message || "تعذر التحقق من حالة حساب المعلن.");
    button.textContent = "إعادة المحاولة";
    button.onclick = async () => {
      button.onclick = null;
      button.disabled = true;
      try { await initialize(); }
      catch (e) { errorBox.textContent = e.message; errorBox.hidden = false; }
      finally { button.disabled = false; }
    };
  });
})();