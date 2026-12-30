/* AQX Blogger Popup 300x250
 * Source module for the AQX advertising network.
 * Placement: aqx_blogger_site_popup_300x250
 * Scope: all Blogger pages and posts.
 * Priority: advertiser campaigns -> AQX house ads -> network fallback.
 * UI: isolated Shadow DOM, RTL, 10s display, 600ms initial delay.
 *
 * Public endpoints are intentionally configurable and left blank until the
 * AQX Ads API routes are confirmed. Never place Supabase service-role keys here.
 */
(() => {
  "use strict";

  const CFG = Object.freeze({
    placement: "aqx_blogger_site_popup_300x250",
    duration: 10000,
    openDelay: 600,
    everyMinutes: 0,
    adsUrl: "",
    trackUrl: "",
    whatsapp: "",
    networkKey: "7cb5ee851918983a5f3b3dea1b44d26c",
    networkScript: "https://bauval.org/22/7cb5ee851918983a5f3b3dea1b44d26c",
    width: 300,
    height: 250
  });

  const state = { shown: false, host: null, timer: null, startedAt: 0 };

  function track(eventName, extra = {}) {
    if (!CFG.trackUrl) return;
    const payload = JSON.stringify({
      event: eventName,
      placement: CFG.placement,
      page_url: location.href,
      referrer: document.referrer || "",
      timestamp: new Date().toISOString(),
      ...extra
    });
    try {
      if (navigator.sendBeacon) {
        navigator.sendBeacon(CFG.trackUrl, new Blob([payload], { type: "application/json" }));
      } else {
        fetch(CFG.trackUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: payload,
          keepalive: true,
          mode: "cors"
        }).catch(() => {});
      }
    } catch (_) {}
  }

  async function getCampaign() {
    if (!CFG.adsUrl) return null;
    try {
      const url = new URL(CFG.adsUrl, location.href);
      url.searchParams.set("placement", CFG.placement);
      url.searchParams.set("page_url", location.href);
      const response = await fetch(url.toString(), {
        method: "GET",
        credentials: "omit",
        headers: { "Accept": "application/json" },
        mode: "cors"
      });
      if (!response.ok) return null;
      const data = await response.json();
      // API response contract: { advertiser: {...}, house: {...} }
      return data && typeof data === "object" ? data : null;
    } catch (_) {
      return null;
    }
  }

  function makeNetworkFallback(container) {
    const frame = document.createElement("iframe");
    frame.title = "AQX Advertisement";
    frame.width = String(CFG.width);
    frame.height = String(CFG.height);
    frame.setAttribute("loading", "eager");
    frame.setAttribute("referrerpolicy", "no-referrer-when-downgrade");
    frame.setAttribute("sandbox", "allow-scripts allow-forms allow-popups allow-popups-to-escape-sandbox");
    frame.style.cssText = "display:block;width:300px;height:250px;border:0;background:#fff";
    // The network provider's script is loaded inside a same-origin srcdoc
    // document so it cannot access the Blogger page or the popup controls.
    const safeScript = CFG.networkScript.replace(/&/g, "&amp;").replace(/"/g, "&quot;");
    frame.srcdoc = '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=300,initial-scale=1"></head><body style="margin:0;width:300px;height:250px;overflow:hidden"><script async src="' + safeScript + '"><\/script></body></html>';
    container.appendChild(frame);
  }

  function renderCreative(container, creative) {
    if (!creative || typeof creative !== "object") return false;
    const imageUrl = typeof creative.image_url === "string" ? creative.image_url : "";
    const clickUrl = typeof creative.click_url === "string" ? creative.click_url : "";
    const title = typeof creative.title === "string" ? creative.title : "إعلان";
    if (!imageUrl || !/^https?:\/\//i.test(imageUrl)) return false;

    const link = document.createElement("a");
    link.href = /^https?:\/\//i.test(clickUrl) ? clickUrl : "#";
    link.target = "_blank";
    link.rel = "noopener sponsored";
    link.setAttribute("aria-label", title);
    link.style.cssText = "display:block;width:300px;height:250px;overflow:hidden";
    const image = document.createElement("img");
    image.src = imageUrl;
    image.alt = title;
    image.width = 300;
    image.height = 250;
    image.style.cssText = "display:block;width:300px;height:250px;object-fit:cover;border:0";
    link.appendChild(image);
    link.addEventListener("click", () => track("click", { campaign_id: creative.id || null }));
    container.appendChild(link);
    return true;
  }

  function mountPopup(creative) {
    if (state.shown || !document.body) return;
    state.shown = true;
    state.startedAt = Date.now();

    const host = document.createElement("div");
    host.id = "aqx-popup-host";
    host.style.cssText = "position:fixed;inset:0;z-index:2147483646;display:flex;align-items:center;justify-content:center;padding:12px;background:rgba(12,18,32,.58);direction:rtl";
    const shadow = host.attachShadow({ mode: "closed" });

    const style = document.createElement("style");
    style.textContent = `
      @import url('https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800&family=Reem+Kufi:wght@500;600;700&display=swap');
      *{box-sizing:border-box}
      .panel{width:300px;max-width:calc(100vw - 24px);background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 18px 60px rgba(0,0,0,.28);font-family:Cairo,Arial,sans-serif;position:relative}
      .top{height:34px;display:flex;align-items:center;justify-content:space-between;padding:0 11px;color:#1b2440;background:#f7f8fc;font-size:11px;font-weight:800}
      .brand{font-family:'Reem Kufi',Cairo,sans-serif;letter-spacing:.4px}
      .close{border:0;background:transparent;color:#35405c;font-size:20px;line-height:1;cursor:pointer;padding:2px 5px}
      .creative{width:300px;height:250px;max-width:100%;overflow:hidden;background:#f2f4f8}
      .creative iframe{max-width:100%;border:0}
      .bottom{height:31px;padding:0 10px;display:flex;align-items:center;justify-content:space-between;color:#68718a;font-size:10px;background:#fff}
      .bar{height:3px;background:#e8ebf3;overflow:hidden}
      .progress{height:100%;width:100%;background:linear-gradient(90deg,#13b8a6,#5578ed);transform-origin:right;transform:scaleX(1)}
      .cta{color:#5066a8;text-decoration:none;font-weight:700}
    `;
    const panel = document.createElement("section");
    panel.className = "panel";
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-label", "إعلان AQX");
    panel.setAttribute("aria-modal", "true");

    const top = document.createElement("div");
    top.className = "top";
    top.innerHTML = '<span class="brand">AQX</span><span>مساحة إعلانية</span>';
    const close = document.createElement("button");
    close.className = "close";
    close.type = "button";
    close.setAttribute("aria-label", "إغلاق الإعلان");
    close.textContent = "×";
    top.appendChild(close);

    const creativeBox = document.createElement("div");
    creativeBox.className = "creative";
    if (!renderCreative(creativeBox, creative)) makeNetworkFallback(creativeBox);

    const bottom = document.createElement("div");
    bottom.className = "bottom";
    const label = document.createElement("span");
    label.textContent = "إعلان";
    const cta = document.createElement("a");
    cta.className = "cta";
    cta.textContent = "AQX";
    if (CFG.whatsapp) {
      cta.href = "https://wa.me/" + CFG.whatsapp.replace(/[^0-9]/g, "");
      cta.target = "_blank";
      cta.rel = "noopener";
    } else {
      cta.href = "https://alqurmanix.com/";
      cta.target = "_blank";
      cta.rel = "noopener";
    }
    bottom.append(label, cta);

    const bar = document.createElement("div");
    bar.className = "bar";
    const progress = document.createElement("div");
    progress.className = "progress";
    bar.appendChild(progress);

    panel.append(top, creativeBox, bottom, bar);
    shadow.append(style, panel);
    document.body.appendChild(host);
    state.host = host;

    const started = Date.now();
    const tick = () => {
      const remaining = Math.max(0, 1 - (Date.now() - started) / CFG.duration);
      progress.style.transform = "scaleX(" + remaining + ")";
      if (remaining <= 0) closePopup("timeout");
      else state.timer = requestAnimationFrame(tick);
    };
    state.timer = requestAnimationFrame(tick);

    function closePopup(reason) {
      if (!state.host) return;
      if (state.timer) cancelAnimationFrame(state.timer);
      track("close", { reason, visible_ms: Date.now() - state.startedAt });
      state.host.remove();
      state.host = null;
    }
    close.addEventListener("click", () => closePopup("user"));
    host.addEventListener("click", event => {
      if (event.composedPath && event.composedPath()[0] === host) closePopup("backdrop");
    });
    track("impression", { campaign_id: creative && creative.id || null });
  }

  async function start() {
    if (state.shown) return;
    const response = await getCampaign();
    // Strict priority: paid advertiser campaign, then AQX house creative,
    // then the configured network fallback.
    const creative = response && (response.advertiser || response.house) || null;
    mountPopup(creative);
  }

  function schedule() {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", () => setTimeout(start, CFG.openDelay), { once: true });
    } else {
      setTimeout(start, CFG.openDelay);
    }
  }

  schedule();
})();