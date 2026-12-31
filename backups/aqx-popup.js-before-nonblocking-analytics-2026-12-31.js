/* محرك نافذة القرمانى إكس AQX */
(function () {
  'use strict';
  if (window.AQX && window.AQX.destroy) window.AQX.destroy();

  var DURATION = 10000;
  var data = {}, host = null, timer = null, ended = false;
  var flushCurrentViewability = null, popupMessageHandler = null;

  var NETWORK_AD =
    "<script>atOptions = {'key':'7cb5ee851918983a5f3b3dea1b44d26c','format':'iframe','height':250,'width':300,'params':{}};<\/script>" +
    '<script data-cfasync="false" src="https://bauval.org/22/7cb5ee851918983a5f3b3dea1b44d26c"><\/script>';

  var CSS = `
  :host{all:initial}
  *{box-sizing:border-box;margin:0;padding:0;font-family:Cairo,Tahoma,sans-serif}
  .veil{position:fixed;inset:0;z-index:2147483000;display:flex;overflow:auto;padding:34px 8px 12px;direction:rtl;
    background:radial-gradient(circle at 18% 18%,rgba(255,214,120,.65),transparent 45%),radial-gradient(circle at 85% 80%,rgba(170,140,255,.55),transparent 45%),radial-gradient(circle at 80% 15%,rgba(120,230,215,.4),transparent 35%),rgba(252,248,240,.78);
    backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);animation:fade .5s both}
  .spark{position:fixed;width:7px;height:7px;background:#c99a2e;clip-path:polygon(50% 0,62% 38%,100% 50%,62% 62%,50% 100%,38% 62%,0 50%,38% 38%);animation:twinkle 2.4s ease-in-out infinite;pointer-events:none}
  .wrap{margin:auto;position:relative;z-index:1;width:344px;max-width:100%;animation:rise .9s cubic-bezier(.18,.9,.25,1.2) both}
  .crown{position:absolute;z-index:3;top:-27px;left:50%;margin-left:-28px;width:56px;height:56px;border-radius:50%;display:grid;place-items:center;font-size:27px;
    background:linear-gradient(135deg,#fff7d6,#e9bd4f,#fff1b8);box-shadow:0 0 0 4px #fffdf7,0 0 30px rgba(218,165,32,.75);animation:bob 2.6s ease-in-out infinite alternate}
  .frame{position:relative;padding:4px;border-radius:32px;overflow:hidden;box-shadow:0 40px 90px -18px rgba(110,70,170,.55),0 0 45px rgba(232,190,80,.45)}
  .frame:before{content:"";position:absolute;inset:-60%;background:conic-gradient(#b8860b,#fff6cf,#e2b33c,#fffdf2,#8f6ad8,#fff6cf,#b8860b);animation:spin 5s linear infinite}
  .card{position:relative;border-radius:28px;padding:38px 14px 18px;text-align:center;overflow:hidden;
    background:radial-gradient(circle at 50% 0,#fff6d8,transparent 55%),linear-gradient(160deg,#fffefb,#f8f2ff 65%,#f0fcf9)}
  .card:after{content:"";position:absolute;inset:6px;border:1px solid rgba(184,134,11,.45);border-radius:23px;pointer-events:none}
  .brand{position:relative;font:700 24px 'Reem Kufi',Cairo,sans-serif;background:linear-gradient(90deg,#4b2e91,#b8860b,#f0c95c,#b8860b,#4b2e91);background-size:250% auto;
    -webkit-background-clip:text;background-clip:text;color:transparent;animation:shine 4s linear infinite}
  .line{width:150px;height:1px;margin:2px auto 12px;background:linear-gradient(90deg,transparent,#b8860b,transparent)}
  .x{position:absolute;z-index:2;top:12px;left:12px;width:36px;height:36px;border-radius:50%;border:1px solid #d9b45a;background:#fff;color:#4b2e91;font-size:21px;cursor:pointer;transition:.3s}
  .x:hover{transform:rotate(90deg);background:linear-gradient(135deg,#f6d77a,#d9a93a)}
  .slot{position:relative;z-index:1;width:300px;height:250px;margin:0 auto;border-radius:12px;overflow:hidden;background:#fff;
    box-shadow:0 0 0 2px #e6c46c,0 0 0 6px #fffaf0,0 0 0 7px #d9b45a,0 18px 35px -14px rgba(76,52,140,.5)}
  .slot iframe,.slot img{width:300px;height:250px;border:0;display:block;object-fit:contain}
  .say{position:relative;margin:16px 0 10px;color:#4b2e91;font-size:17px;font-weight:900}
  .btns{position:relative!important;z-index:20!important;display:flex!important;visibility:visible!important;opacity:1!important;gap:10px;width:300px;min-height:46px;margin:10px auto 0}
  .btn{position:relative;overflow:hidden;flex:1;padding:11px;border-radius:40px;text-decoration:none;font-size:15px;font-weight:900;transition:.25s}
  .btn:hover{transform:translateY(-3px) scale(1.03)}
  .gold{color:#3a2600;background:linear-gradient(120deg,#e9bd4f,#fff3bd,#d29c2c);box-shadow:0 10px 22px -8px #c99a2e}
  .btn:after{content:"";position:absolute;top:0;bottom:0;width:40px;right:-60px;background:rgba(255,255,255,.55);transform:skewX(-20deg);animation:sweep 2.8s infinite}
  .bar{position:relative;width:300px;height:7px;margin:14px auto 0;border-radius:9px;background:#ece2c8;overflow:hidden}
  .bar i{display:block;height:100%;transform-origin:right;background:linear-gradient(90deg,#8f6ad8,#d9a93a,#fff0a8);box-shadow:0 0 12px #e9bd4f}
  @keyframes fade{from{opacity:0}}
  @keyframes rise{from{opacity:0;transform:perspective(900px) translateY(80px) rotateX(35deg) scale(.75)}}
  @keyframes spin{to{transform:rotate(360deg)}}
  @keyframes shine{to{background-position:250% center}}
  @keyframes bob{to{transform:translateY(-6px) rotate(6deg)}}
  @keyframes twinkle{0%,100%{opacity:0;transform:scale(.3)}50%{opacity:1;transform:scale(1.8) rotate(90deg)}}
  @keyframes sweep{60%,100%{right:115%}}
  @media(prefers-reduced-motion:reduce){*,*:before,*:after{animation:none!important;transition:none!important}}
  `;

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  }
  function safeUrl(u) {
    if (!u) return '';
    try { var x = new URL(u, location.href); return /^https?:$/.test(x.protocol) ? x.href : ''; }
    catch (e) { return ''; }
  }
  var AQX_SESSION_ID = (window.crypto && crypto.randomUUID)
    ? crypto.randomUUID()
    : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(ch){ var r=Math.random()*16|0; return (ch==='x'?r:(r&3|8)).toString(16); });
  var AQX_INTERACTION_COUNT = 0;
  var AQX_CLIENT_METRICS = {
    platform: navigator.platform || '',
    language: navigator.language || '',
    timezone: (Intl.DateTimeFormat().resolvedOptions().timeZone || ''),
    timezone_offset_minutes: new Date().getTimezoneOffset(),
    screen_width: screen.width || 0,
    screen_height: screen.height || 0,
    viewport_width: window.innerWidth || 0,
    viewport_height: window.innerHeight || 0,
    pixel_ratio: window.devicePixelRatio || 1,
    hardware_concurrency: navigator.hardwareConcurrency || null,
    device_memory_gb: navigator.deviceMemory || null,
    max_touch_points: navigator.maxTouchPoints || 0,
    connection_type: navigator.connection && navigator.connection.effectiveType || '',
    connection_downlink_mbps: navigator.connection && navigator.connection.downlink || null,
    connection_rtt_ms: navigator.connection && navigator.connection.rtt || null
  };
  var AQX_CLIENT_METRICS_READY = (navigator.userAgentData && navigator.userAgentData.getHighEntropyValues)
    ? navigator.userAgentData.getHighEntropyValues(['architecture','bitness','model','platform','platformVersion','uaFullVersion','fullVersionList'])
        .then(function(v){ Object.keys(v || {}).forEach(function(k){ AQX_CLIENT_METRICS['ua_'+k] = v[k]; }); return AQX_CLIENT_METRICS; })
        .catch(function(){ return AQX_CLIENT_METRICS; })
    : Promise.resolve(AQX_CLIENT_METRICS);

  function track(event, id, details) {
    if (event !== 'request' && event !== 'view' && event !== 'qualified_impression' && event !== 'click' && event !== 'close' && event !== 'engagement' && event !== 'popup_open' && event !== 'frame_load') return;
    if (event === 'click' && id === 'network') return;
    var payload = {
      event_id: details && details.event_id ? details.event_id : ((window.crypto && crypto.randomUUID)
        ? crypto.randomUUID()
        : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(ch){ var r=Math.random()*16|0; return (ch==='x'?r:(r&3|8)).toString(16); })),
      event_type: event === 'request' ? 'ad_request' : (event === 'view' ? 'impression' : (event === 'close' ? 'popup_close' : event)),
      ad_source: id === 'network' ? 'no_fill' :
        (typeof id === 'string' && id.indexOf('advertiser:') === 0 ? 'advertiser' :
        (typeof id === 'string' && id.indexOf('aqx:') === 0 ? 'aqx' : 'placement')),
      session_id: AQX_SESSION_ID,
      page_url: location.href,
      language_code: (navigator.language || 'en').slice(0,20),
      signals: {
        human_interaction: !!(details && details.human_interaction) || event === 'click' || event === 'close' || event === 'engagement' || AQX_INTERACTION_COUNT > 0,
        interaction_count: Math.max(AQX_INTERACTION_COUNT, event === 'click' || event === 'close' || event === 'engagement' ? 1 : 0),
        webdriver: navigator.webdriver === true,
        headless: /HeadlessChrome|HeadlessFirefox/i.test(navigator.userAgent || '')
      },
      client_metrics: AQX_CLIENT_METRICS
    };
    if (event === 'qualified_impression') {
      payload.visibility_ratio = details && Number.isFinite(Number(details.visibility_ratio))
        ? Number(details.visibility_ratio) : 0.5;
      payload.visible_ms = details && Number.isFinite(Number(details.visible_ms))
        ? Math.floor(Number(details.visible_ms)) : 1000;
    }
    AQX_CLIENT_METRICS_READY.then(function(metrics){
      payload.client_metrics = metrics;
      return fetch('https://rtrqvxurtcefxxbuqjgf.supabase.co/functions/v1/aqx-popup-impression', {
        method: 'POST',
        mode: 'cors',
        credentials: 'omit',
        keepalive: true,
        headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
        body: JSON.stringify(payload)
      });
    }).then(function (response) {
      if (!response.ok) console.warn('[AQX] Popup analytics rejected:', response.status);
    }).catch(function (error) {
      console.warn('[AQX] Popup analytics failed:', error);
    });
  }
  function markHumanInteraction() {
    AQX_INTERACTION_COUNT++;
    if (AQX_INTERACTION_COUNT === 1) track('engagement', 'aqx-popup');
  }
  function trackViewOnce(slot, id) {
    if (!slot || slot.__aqxViewSent) return;
    slot.__aqxViewSent = true;
    track('view', id);
  }

  /* الأولوية: معلن ← إعلان AQX ← إعلان الشبكة */
  function pick(list) {
    var d = new Date();
    var today = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    var live = (list || []).filter(function (a) {
      return a && a.active !== false && safeUrl(a.image) && (!a.start || a.start <= today) && (!a.end || a.end >= today);
    });
    var r = Math.random() * live.reduce(function (s, a) { return s + (+a.weight || 1); }, 0);
    for (var i = 0; i < live.length; i++) { r -= (+live[i].weight || 1); if (r < 0) return live[i]; }
    return null;
  }

  function network(slot) {
    slot.textContent = '';
    var f = el('iframe');
    f.title = 'إعلان';
    f.setAttribute('scrolling', 'no');
    f.addEventListener('load', function(){
      slot.setAttribute('data-aqx-frame-loaded','1');
      slot.setAttribute('data-aqx-loaded','1');
      track('frame_load', 'network');
      if (slot.__aqxObserver) { slot.__aqxObserver.unobserve(slot); slot.__aqxObserver.observe(slot); }
    }, { once: true });
    slot.appendChild(f);
    var d = f.contentWindow.document;
    d.open();
    d.write('<body style="margin:0;overflow:hidden">' + NETWORK_AD + '<script>(function(){function clean(){document.querySelectorAll("a,button,[role=button]").forEach(function(n){var h=(n.getAttribute("href")||"")+" "+(n.textContent||"")+" "+(n.getAttribute("aria-label")||"");if(/whatsapp|wa\\.me|api\\.whatsapp/i.test(h)){n.remove();}})}clean();new MutationObserver(clean).observe(document.documentElement,{childList:true,subtree:true,attributes:true,attributeFilter:["href","aria-label"]});})();<\/script>');
    d.close();
  }
  function fill(slot) {
    var advertiserAd = pick(data.advertisers);
    var houseAd = advertiserAd ? null : pick(data.house);
    var ad = advertiserAd || houseAd;
    var adSource = advertiserAd ? 'advertiser' : 'aqx';
    if (ad) {
      var a = el('a'), img = el('img');
      img.alt = ad.title || 'إعلان';
      img.onload = function () { slot.setAttribute('data-aqx-loaded','1'); if (slot.__aqxObserver) { slot.__aqxObserver.unobserve(slot); slot.__aqxObserver.observe(slot); } };
      img.src = safeUrl(ad.image);
      img.onerror = function () { network(slot); };
      var link = safeUrl(ad.link);
      if (link) { a.href = link; a.target = '_blank'; a.rel = 'noopener sponsored'; a.onclick = function () { track('click', adSource + ':' + ad.id); }; }
      a.appendChild(img); slot.appendChild(a); return Promise.resolve(adSource + ':' + ad.id);
    }
    return fetch('https://rtrqvxurtcefxxbuqjgf.supabase.co/functions/v1/aqx-popup-ad-feed?v=' + Date.now(), {method:'GET', mode:'cors', cache:'no-store', credentials:'omit'})
      .then(function(r){ if(!r.ok) throw new Error('feed'); return r.json(); })
      .then(function(result){
        if (!result || !result.success || !result.ad || !result.ad.embed_code) { network(slot); return 'network'; }
        var frame = el('iframe');
        frame.title = result.ad.title || 'إعلان AQX';
        frame.addEventListener('load', function(){ slot.setAttribute('data-aqx-loaded','1'); if (slot.__aqxObserver) { slot.__aqxObserver.unobserve(slot); slot.__aqxObserver.observe(slot); } }, { once: true });
        frame.setAttribute('sandbox','allow-scripts allow-forms allow-popups allow-popups-to-escape-sandbox');
        frame.setAttribute('referrerpolicy','no-referrer');
        frame.style.cssText='width:300px;height:250px;border:0;display:block';
        var whatsappGuard = '<script>(function(){function clean(){document.querySelectorAll("a,button,[role=button]").forEach(function(n){var h=(n.getAttribute("href")||"")+" "+(n.textContent||"")+" "+(n.getAttribute("aria-label")||"");if(/whatsapp|wa\\.me|api\\.whatsapp/i.test(h)){n.remove();}})}clean();new MutationObserver(clean).observe(document.documentElement,{childList:true,subtree:true,attributes:true,attributeFilter:["href","aria-label"]});})();document.addEventListener("click",function(){parent.postMessage({type:"aqx-popup-ad-click"},"*")},true);<\/script>';
        slot.__aqxFrame = frame;
        frame.srcdoc = '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><base href="https://data527.click/"></head><body style="margin:0;width:300px;height:250px;overflow:hidden">' + result.ad.embed_code + whatsappGuard + '</body></html>';
        slot.appendChild(frame); return 'aqx:admin-house';
      }).catch(function(){ network(slot); return 'network'; });
  }

  function close(userInitiated) {
    if (host) track('close', 'aqx-popup', {human_interaction: !!userInitiated});
    cancelAnimationFrame(timer);
    if (flushCurrentViewability) {
      try { flushCurrentViewability(); } catch (e) { console.warn('[AQX] Viewability flush failed:', e); }
      flushCurrentViewability = null;
    }
    if (popupMessageHandler) {
      window.removeEventListener('message', popupMessageHandler);
      popupMessageHandler = null;
    }
    if (host) host.remove();
    host = null;
  }

  function open() {
    close();
    host = el('div');
    var root = host.attachShadow({ mode: 'open' });
    root.appendChild(el('style', '', CSS));
    var veil = el('div', 'veil');
    veil.innerHTML =
      '<div class="wrap" role="dialog" aria-label="إعلان القرمانى إكس AQX"><div class="crown">👑</div><div class="frame"><div class="card">' +
      '<button class="x" type="button" aria-label="إغلاق">×</button><div class="brand">القرمانى إكس AQX</div><div class="line"></div>' +
      '<div class="slot"></div><div class="say">✨ مكان إعلانك هنا.. خلّي العيون عليك</div><div class="btns"></div>' +
      '<div class="bar"><i></i></div></div></div></div>';
    for (var i = 0; i < 18; i++) {
      var s = el('i', 'spark');
      s.style.cssText = 'left:' + Math.random() * 100 + '%;top:' + Math.random() * 100 + '%;animation-delay:' + Math.random() * 2.4 + 's';
      veil.insertBefore(s, veil.firstChild);
    }
    root.appendChild(veil);
    document.body.appendChild(host);
    ['pointerdown','touchstart','keydown','scroll'].forEach(function(type){
      veil.addEventListener(type, markHumanInteraction, {passive:true, once:true});
    });

    var $ = function (q) { return root.querySelector(q); };
    var btns = $('.btns');
    popupMessageHandler = function (event) {
      var slot = $('.slot');
      if (slot && slot.__aqxFrame && event.source === slot.__aqxFrame.contentWindow &&
          event.data && event.data.type === 'aqx-popup-ad-click') {
        track('click', 'aqx:house');
      }
    };
    window.addEventListener('message', popupMessageHandler);
    function button(cls, text, href, event, target) {
      if (!href) return;
      var a = el('a', 'btn ' + cls, text);
      /* رابط الحجز ثابت ومباشر؛ لا يعتمد على إعدادات بلوجر أو رابط قديم */
      a.href = event === 'book'
        ? 'https://ads.alqurmanix.com/aqx-booking.html'
        : href;
      /* افتح صفحة الحجز كرابط عادي في تبويب مستقل لتجاوز قيود iframe وWebView */
      a.target = event === 'book' ? '_blank' : (target || '_blank');
      a.rel = 'noopener noreferrer';
      a.addEventListener('click', function () {
        if (event === 'book') track('engagement', 'popup-booking');
        else track('engagement', 'popup-cta');
      });
      btns.appendChild(a);
    }
    button('gold', 'احجز الآن', 'https://ads.alqurmanix.com/aqx-booking.html', 'book', '_top');

    track('popup_open', 'aqx-popup');
    fill($('.slot')).then(function(id){
      track('request', id);
      var slot = $('.slot'), viewRaf = 0, qualifiedStarted = false, qualifiedSent = false;
      var totalVisible = 0, lastSample = performance.now(), lastRatio = 0;
      var qualifiedEventId = (window.crypto && crypto.randomUUID)
        ? crypto.randomUUID()
        : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(ch){ var r=Math.random()*16|0; return (ch==='x'?r:(r&3|8)).toString(16); });
      function measureSlot(){
        var rect = slot.getBoundingClientRect();
        var width = Math.max(0, Math.min(rect.right, document.documentElement.clientWidth) - Math.max(rect.left, 0));
        var height = Math.max(0, Math.min(rect.bottom, document.documentElement.clientHeight) - Math.max(rect.top, 0));
        var area = Math.max(0, rect.width) * Math.max(0, rect.height);
        return area > 0 ? (width * height) / area : 0;
      }
      function sampleViewability(){
        var now = performance.now();
        var delta = Math.max(0, Math.min(250, now - lastSample));
        lastSample = now;
        lastRatio = measureSlot();
        var visible = !document.hidden && lastRatio >= 0.5 && slot.isConnected;
        if (visible) {
          trackViewOnce(slot, id);
          totalVisible += delta;
          if (totalVisible >= 1000) qualifiedStarted = true;
        }
        if (host && slot.isConnected) viewRaf = requestAnimationFrame(sampleViewability);
      }
      function flushViewability(){
        if (viewRaf) cancelAnimationFrame(viewRaf);
        viewRaf = 0;
        if (!qualifiedSent && qualifiedStarted && totalVisible >= 1000) {
          qualifiedSent = true;
          track('qualified_impression', id, {
            event_id: qualifiedEventId,
            visible_ms: Math.min(300000, Math.floor(totalVisible)),
            visibility_ratio: Math.max(0.5, Math.min(1, lastRatio))
          });
        }
      }
      flushCurrentViewability = flushViewability;
      /* قياس هندسي مباشر للمساحة داخل نافذة العرض، دون الاعتماد على IntersectionObserver */
      viewRaf = requestAnimationFrame(sampleViewability);
      document.addEventListener('visibilitychange', function(){
        lastSample = performance.now();
      });
    });
    $('.x').onclick = function () { close(true); };

    var used = 0, last = performance.now(), hold = false;
    $('.slot').onpointerenter = function () { hold = true; };
    $('.slot').onpointerleave = function () { hold = false; };
    (function tick(now) {
      now = now || last;
      if (!hold && !document.hidden) used += Math.min(now - last, 100);
      last = now;
      $('.bar i').style.transform = 'scaleX(' + Math.max(0, 1 - used / DURATION) + ')';
      if (used >= DURATION) return close();
      timer = requestAnimationFrame(tick);
    })();
  }

  var font = el('link');
  font.rel = 'stylesheet';
  font.href = 'https://fonts.googleapis.com/css2?family=Cairo:wght@700;900&family=Reem+Kufi:wght@700&display=swap';
  document.head.appendChild(font);

  window.AQX = {
    open: open,
    update: function (next) {
      /* لا تسمح لإعدادات CDN القديمة باستبدال إعدادات GitHub الأحدث */
      data = next || {};
      fetch('https://raw.githubusercontent.com/alqurmanix-oss/temp-mail/main/aqx-ads.json?v=' + Date.now(), { cache: 'no-store' })
        .then(function (response) {
          if (!response.ok) throw new Error('HTTP ' + response.status);
          return response.json();
        })
        .then(function (settings) { data = settings || {}; open(); })
        .catch(function () { open(); });
    },
    destroy: function () { ended = true; close(); font.remove(); }
  };

  /* حمّل إعدادات GitHub أولاً، ثم أنشئ النافذة مرة واحدة بالرابط الصحيح */
  fetch('https://raw.githubusercontent.com/alqurmanix-oss/temp-mail/main/aqx-ads.json?v=' + Date.now(), {
    cache: 'no-store'
  })
    .then(function (response) {
      if (!response.ok) throw new Error('HTTP ' + response.status);
      return response.json();
    })
    .then(function (settings) {
      data = settings || {};
      open();
    })
    .catch(function (error) {
      console.warn('[AQX] Latest settings unavailable; using fallback settings.', error);
      data = { bookingPage: 'https://ads.alqurmanix.com/aqx-booking.html' };
      open();
    });
})();
