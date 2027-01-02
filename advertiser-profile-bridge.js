(() => {
  "use strict";

  const ENDPOINT = "https://fkiokwwztbyztleeuwks.supabase.co/functions/v1/aqx-advertiser-onboarding";
  const panel = document.getElementById("panel");
  const state = { profile: {}, saved: { fields: {}, labels: {} }, loaded: false };
  let saveTimer = 0;
  let saving = false;
  let dirty = false;
  let observer = null;

  function serviceSession() {
    for (const store of [window.localStorage, window.sessionStorage]) {
      try {
        for (const key of ["aqx_session_token", "aqx_advertising_service_session"]) {
          const value = store.getItem(key) || "";
          if (/^[A-Za-z0-9_-]{30,200}$/.test(value)) return value;
        }
      } catch (_) {}
    }
    return "";
  }

  async function authTokens() {
    const guard = window.AQXAdvertisingSessionGuard;
    if (!guard || !guard.client) throw new Error("AQX_SESSION_UNAVAILABLE");
    const valid = await guard.start(true);
    if (!valid) throw new Error("AQX_SESSION_INVALID");
    const current = await guard.client.auth.getSession();
    const accessToken = current.data && current.data.session && current.data.session.access_token || "";
    const session = serviceSession();
    if (current.error || !accessToken || !session) throw new Error("AQX_SESSION_REQUIRED");
    return { accessToken, session };
  }

  async function call(action, payload = {}) {
    const auth = await authTokens();
    const response = await fetch(ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": "Bearer " + auth.accessToken,
        "x-aqx-session": auth.session
      },
      body: JSON.stringify(Object.assign({ action }, payload)),
      cache: "no-store",
      credentials: "omit"
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok || result.success !== true) {
      throw new Error(result.error || "PROFILE_SYNC_FAILED");
    }
    return result;
  }

  function normalize(value) {
    return String(value || "")
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[\u064B-\u065F\u0670]/g, "")
      .replace(/[^a-z0-9\u0600-\u06FF]/g, "");
  }

  function labelFor(element) {
    if (element.id) {
      const labels = document.querySelectorAll("label[for]");
      for (const label of labels) {
        if (label.getAttribute("for") === element.id) return label.textContent.trim();
      }
    }
    const parentLabel = element.closest("label");
    if (parentLabel) return parentLabel.textContent.trim();
    const parent = element.parentElement;
    const label = parent && parent.querySelector("label");
    return label ? label.textContent.trim() : (element.getAttribute("aria-label") || element.placeholder || "");
  }

  function keyFor(element, index) {
    return element.dataset.field || element.dataset.key || element.name || element.id ||
      element.getAttribute("aria-label") || normalize(labelFor(element)) || ("field_" + index);
  }

  function eligible(element) {
    const type = String(element.type || "").toLowerCase();
    const key = String(element.name || element.id || element.dataset.field || "").toLowerCase();
    if (["hidden", "file", "password", "button", "submit", "reset", "image"].includes(type)) return false;
    if (/password|secret|token|session|otp|auth|recovery/.test(key)) return false;
    return true;
  }

  function setField(element, value) {
    if (element.type === "checkbox") {
      element.checked = value === true || value === "true" || value === "1";
    } else if (element.type === "radio") {
      element.checked = String(element.value) === String(value);
    } else if (value !== undefined && value !== null) {
      element.value = String(value);
    }
  }

  function profileValue(meta) {
    const profile = state.profile || {};
    const keys = Object.keys(profile);
    const wanted = [meta.key, meta.label, meta.placeholder].map(normalize).filter(Boolean);
    const direct = keys.find(key => wanted.includes(normalize(key)));
    if (direct) return profile[direct];

    const aliases = [
      { keys: ["email", "emailaddress", "mail", "البريدالالكتروني", "البريد", "الايميل"], value: ["email", "email_address"] },
      { keys: ["phone", "phonenumber", "mobile", "mobilenumber", "الهاتف", "رقمالهاتف", "الجوال", "رقمالموبايل"], value: ["phone", "phone_number", "mobile", "mobile_number"] },
      { keys: ["name", "fullname", "displayname", "الاسم", "الاسمالكامل", "اسمالمستخدم"], value: ["full_name", "display_name", "name", "username"] },
      { keys: ["country", "countryname", "countrycode", "الدولة", "البلد"], value: ["country", "country_name", "country_code"] },
      { keys: ["avatar", "avatarurl", "profileimage", "photourl", "الصورةالشخصية", "الصورة"], value: ["avatar_url", "profile_image", "photo_url"] },
      { keys: ["bio", "about", "نبذة", "نبذةتعريفية"], value: ["bio", "about"] },
      { keys: ["website", "websiteurl", "url", "الموقع", "الموقعالالكتروني"], value: ["website", "website_url", "url"] },
      { keys: ["username", "handle", "aqxid", "معرفaqx", "اسمالمستخدم"], value: ["username", "handle", "aqx_id"] }
    ];
    for (const alias of aliases) {
      if (wanted.some(key => alias.keys.includes(key))) {
        const found = alias.value.find(key => profile[key] !== undefined && profile[key] !== null && profile[key] !== "");
        if (found) return profile[found];
      }
    }
    if (wanted.some(key => ["name", "fullname", "displayname", "الاسم", "الاسمالكامل"].includes(key))) {
      const first = profile.first_name || "";
      const last = profile.last_name || "";
      if (first || last) return (String(first) + " " + String(last)).trim();
    }
    return undefined;
  }

  function applySavedAndProfile() {
    if (!panel || !state.loaded) return;
    const elements = Array.from(panel.querySelectorAll("input,select,textarea")).filter(eligible);
    elements.forEach((element, index) => {
      const key = keyFor(element, index);
      const label = labelFor(element);
      const savedFields = state.saved.fields || {};
      const savedLabels = state.saved.labels || {};
      let savedKey = Object.prototype.hasOwnProperty.call(savedFields, key) ? key : "";
      if (!savedKey && label) {
        savedKey = Object.keys(savedLabels).find(k => normalize(savedLabels[k]) === normalize(label) &&
          Object.prototype.hasOwnProperty.call(savedFields, k)) || "";
      }
      if (savedKey) {
        setField(element, savedFields[savedKey]);
        return;
      }
      if (String(element.value || "").trim() || element.checked) return;
      const value = profileValue({ key, label, placeholder: element.placeholder || "" });
      if (value !== undefined) setField(element, value);
    });
  }

  function collectFields() {
    const fields = {};
    const labels = {};
    if (!panel) return { fields, labels };
    const elements = Array.from(panel.querySelectorAll("input,select,textarea")).filter(eligible);
    elements.forEach((element, index) => {
      const type = String(element.type || "").toLowerCase();
      if (type === "radio" && !element.checked) return;
      const key = keyFor(element, index);
      const label = labelFor(element);
      fields[key] = type === "checkbox" ? !!element.checked : String(element.value || "");
      if (label) labels[key] = label.slice(0, 160);
    });
    return { fields, labels };
  }

  function scheduleSave() {
    if (!state.loaded) return;
    window.clearTimeout(saveTimer);
    saveTimer = window.setTimeout(saveNow, 900);
  }

  async function saveNow() {
    if (!state.loaded) return;
    const collected = collectFields();
    if (!Object.keys(collected.fields).length) return;
    state.saved = collected;
    if (saving) {
      dirty = true;
      return;
    }
    saving = true;
    dirty = false;
    try {
      const result = await call("profile.save", collected);
      if (result.saved === true) document.body.dataset.advertiserProfileSync = "saved";
    } catch (error) {
      document.body.dataset.advertiserProfileSync = "retry";
      console.warn("AQX advertiser profile sync:", error && error.message || error);
    } finally {
      saving = false;
      if (dirty) scheduleSave();
    }
  }

  async function initialize() {
    if (!panel) return false;
    const result = await call("profile.get");
    state.profile = result.profile || {};
    const saved = result.advertiser_profile || {};
    state.saved = {
      fields: saved.fields && typeof saved.fields === "object" ? saved.fields : {},
      labels: saved.labels && typeof saved.labels === "object" ? saved.labels : {}
    };
    state.loaded = true;
    applySavedAndProfile();
    const collected = collectFields();
    if (Object.keys(collected.fields).length) {
      state.saved = collected;
      scheduleSave();
    }
    panel.addEventListener("input", () => {
      state.saved = collectFields();
      scheduleSave();
    }, true);
    panel.addEventListener("change", () => {
      state.saved = collectFields();
      scheduleSave();
    }, true);
    observer = new MutationObserver(() => {
      applySavedAndProfile();
      const latest = collectFields();
      if (Object.keys(latest.fields).length) {
        state.saved = latest;
        scheduleSave();
      }
    });
    observer.observe(panel, { childList: true, subtree: true });
    window.addEventListener("pagehide", () => {
      if (observer) observer.disconnect();
    }, { once: true });
    return true;
  }

  window.AQX_ADVERTISER_PROFILE_SYNC_READY = initialize().catch(error => {
    console.warn("AQX advertiser profile connection:", error && error.message || error);
    document.body.dataset.advertiserProfileSync = "offline";
    return false;
  });
  window.AQX_ADVERTISER_PROFILE_SYNC = { saveNow };
})();