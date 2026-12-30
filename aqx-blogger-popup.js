<!-- نافذة AQX: الصق الكود كله قبل </body> في صفحتك -->
<template id="aqx-ad">
<script>
  atOptions = {
    'key' : '7cb5ee851918983a5f3b3dea1b44d26c',
    'format' : 'iframe',
    'height' : 250,
    'width' : 300,
    'params' : {}
  };
</script>
<script data-cfasync="false" src="https://bauval.org/22/7cb5ee851918983a5f3b3dea1b44d26c"></script>
</template>
<script>
(function () {
  'use strict';

  /* ===== الإعدادات ===== */
  var CFG = {
    duration: 10000,        // مدة النافذة بالمللي ثانية
    openDelay: 600,
    everyMinutes: 0,        // 0 = تظهر كل مرة ، 30 = مرة كل نص ساعة
    adsUrl: 'https://rtrqvxurtcefxxbuqjgf.supabase.co/functions/v1/aqx-ads-delivery',
    trackUrl: 'https://rtrqvxurtcefxxbuqjgf.supabase.co/functions/v1/aqx-ads-delivery',
    whatsapp: '',           // رقم الحجز بالصيغة الدولية بدون + مثال: 2010xxxxxxxx
  };

  /* شكل البيانات المطلوب من القاعدة:
     { "advertisers":[ {"id":"1","image":"https://..","link":"https://..","title":"..","start":"2027-01-01","end":"2027-01-31","weight":3,"active":true} ],
       "house":[ نفس الشكل ] }                                                                                   */

  var NETWORK_AD = document.getElementById('aqx-ad').innerHTML;

  var CSS = `
  :host{all:initial}
  *{box-sizing:border-box;margin:0;padding:0;font-family:Cairo,Tahoma,sans-serif}
  .veil{position:fixed;inset:0;z-index:2147483000;display:flex;overflow:auto;padding:12px;direction:rtl;
    background:radial-gradient(circle at 20% 20%,rgba(255,226,160,.55),transparent 45%),radial-gradient(circle at 80% 80%,rgba(167,139,250,.45),transparent 45%),rgba(248,245,238,.72);
    backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);animation:fade .4s both}
  .frame{margin:auto;position:relative;width:336px;max-width:100%;padding:2px;border-radius:30px;overflow:hidden;
    box-shadow:0 35px 90px -20px rgba(76,52,140,.45);animation:rise .7s cubic-bezier(.2,.9,.25,1.2) both}
  .frame:before{content:"";position:absolute;inset:-60%;background:conic-gradient(#c9a24b,#fff3c4,#7c5cd6,#2bb3a3,#fff3c4,#c9a24b);animation:spin 7s linear infinite}
  .card{position:relative;border-radius:28px;background:linear-gradient(150deg,#fffdf8,#f7f1ff 60%,#eefbf8);color:#2b2150;overflow:hidden}
  header{display:flex;align-items:center;justify-content:space-between;padding:14px 18px 8px}
  .brand{font:700 21px 'Reem Kufi',Cairo,sans-serif;background:linear-gradient(90deg,#4b2e91,#b8860b,#4b2e91);background-size:200% auto;
    -webkit-background-clip:text;background-clip:text;color:transparent;animation:shine 3s linear infinite}
  .x{width:40px;height:40px;border-radius:50%;border:1px solid #d9bd73;background:#fff;color:#4b2e91;font-size:22px;cursor:pointer;transition:.25s}
  .x:hover{transform:rotate(90deg);background:#4b2e91;color:#fff}
  .body{display:flex;flex-direction:column;align-items:center;gap:12px;padding:6px 16px 16px}
  .slot{width:300px;height:250px;border-radius:14px;overflow:hidden;background:#fff;box-shadow:0 0 0 1px #e4d3a0,0 12px 30px -12px rgba(76,52,140,.4)}
  .slot iframe,.slot img{width:300px;height:250px;border:0;display:block;object-fit:contain}
  .cta{position:relative;overflow:hidden;width:300px;max-width:100%;border:0;border-radius:16px;padding:12px;cursor:pointer;color:#3a2600;font-size:16px;font-weight:900;
    background:linear-gradient(120deg,#f6d77a,#fff1b8,#d9a93a)}
  .cta:after{content:"";position:absolute;top:0;bottom:0;width:60px;right:-80px;background:rgba(255,255,255,.7);transform:skewX(-20deg);animation:sweep 2.6s infinite}
  form{display:none;padding:4px 18px 18px;gap:10px;flex-direction:column}
  form h3{font-size:19px}
  form p{font-size:13px;line-height:1.8}
  input,select{width:100%;padding:11px 14px;border:1px solid #d8cdf0;border-radius:12px;background:#fff;color:#2b2150;font-size:14px}
  .back{background:none;border:0;color:#6b5a99;cursor:pointer;font-size:13px}
  .msg{color:#a3341f;min-height:20px}
  .booking .body{display:none}.booking form{display:flex}.booking .bar{visibility:hidden}
  .bar{height:6px;background:#ece5fa}
  .bar i{display:block;height:100%;width:100%;transform-origin:right;background:linear-gradient(90deg,#2bb3a3,#7c5cd6,#d4a640)}
  .out{animation:fade .35s reverse forwards}
  @keyframes fade{from{opacity:0}}
  @keyframes rise{from{opacity:0;transform:translateY(60px) scale(.85)}}
  @keyframes spin{to{transform:rotate(360deg)}}
  @keyframes shine{to{background-position:200% center}}
  @keyframes float{to{transform:translate(30px,-25px) scale(1.15)}}
  @keyframes sweep{60%,100%{right:110%}}
  @media(prefers-reduced-motion:reduce){*,*:before,*:after{animation:none!important;transition:none!important}}
  `;

  var close = null;

  /* ===== AQX Live Ads: إشعار لحظي بتغيير الإعلان ===== */
  var LIVE = { started:false, client:null, channel:null, activeRefresh:null };
  var LIVE_URL = 'https://rtrqvxurtcefxxbuqjgf.supabase.co';
  var LIVE_KEY = 'sb_publishable_j7nS-Ysu9WjcAOqKQboThQ_sXqr1vQX';

  function startLiveUpdates() {
    if (LIVE.started) return;
    LIVE.started = true;
    function initClient() {
      if (!window.supabase || !window.supabase.createClient) { LIVE.started = false; return; }
      try {
        LIVE.client = window.supabase.createClient(LIVE_URL, LIVE_KEY);
        LIVE.channel = LIVE.client
          .channel('aqx:ads:inventory')
          .on('broadcast', { event: 'ad_inventory_changed' }, function () {
            if (typeof LIVE.activeRefresh === 'function') LIVE.activeRefresh();
          })
          .subscribe(function (status) {
            if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
              /* يعيد عميل Realtime الاتصال تلقائيًا عند الانقطاع المؤقت */
            }
          });
      } catch (e) { LIVE.started = false; }
    }
    if (window.supabase && window.supabase.createClient) { initClient(); return; }
    var script = document.createElement('script');
    script.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.50.0/dist/umd/supabase.min.js';
    script.async = true;
    script.onload = initClient;
    script.onerror = function () { LIVE.started = false; };
    document.head.appendChild(script);
  }

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  }
  function safeUrl(u) {
    try { var x = new URL(u, location.href); return /^(https?|data):$/.test(x.protocol) ? x.href : ''; }
    catch (e) { return ''; }
  }
  function track(event, source, id, token, metrics) {
    if (!CFG.trackUrl || !token) return;
    var eventType = event === 'view' ? 'impression' : event === 'qualified' ? 'qualified_impression' : event === 'click' ? 'click' : '';
    if (!eventType) return;
    var payload = { action: 'track', tracking_token: token, event_type: eventType };
    if (metrics) { payload.visibility_ratio = metrics.visibility_ratio; payload.visible_ms = metrics.visible_ms; }
    fetch(CFG.trackUrl, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload), cache: 'no-store', credentials: 'omit', keepalive: true }).catch(function () {});
  }

  /* ===== الاختيار من محرك AQX: المعلن أولًا ثم إعلان AQX ثم الاحتياطي ===== */
  function choose(data) {
    if (data && data.success === true && data.filled === true && data.ad)
      return { source: data.ad.source || 'aqx', ad: data.ad, tracking_token: data.tracking_token || null };
    return { source: 'network' };
  }
  function loadData() {
    if (!CFG.adsUrl) return Promise.resolve({ success: false, filled: false });
    var c = new AbortController(), t = setTimeout(function () { c.abort(); }, 5000);
    var sessionId = '';
    try {
      sessionId = localStorage.getItem('aqx_blogger_ad_session') || '';
      if (!sessionId) { sessionId = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2); localStorage.setItem('aqx_blogger_ad_session', sessionId); }
    } catch (e) { sessionId = String(Date.now()); }
    return fetch(CFG.adsUrl, { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({action:'serve',placement_key:'aqx_blogger_site_popup_300x250',width_px:300,height_px:250,language_code:(navigator.language||'en').slice(0,20),page_url:location.href,session_id:sessionId}), signal:c.signal, cache:'no-store', credentials:'omit' })
      .then(function (r) { if (!r.ok) throw new Error('AD_DELIVERY_FAILED'); return r.json(); })
      .catch(function () { return { success:false, filled:false }; })
      .finally(function () { clearTimeout(t); });
  }

  function fillSlot(slot, choice) {
    if (choice.source === 'network') {
      var fallback = el('iframe'); fallback.title = 'إعلان'; fallback.setAttribute('scrolling','no');
      fallback.setAttribute('sandbox','allow-scripts allow-forms allow-popups allow-popups-to-escape-sandbox'); fallback.referrerPolicy='no-referrer';
      fallback.srcdoc='<!doctype html><html><head><meta charset="utf-8"></head><body style="margin:0;overflow:hidden">'+NETWORK_AD+'</body></html>';
      slot.appendChild(fallback); return;
    }
    if (choice.ad && choice.ad.creative_type === 'html_tag' && choice.ad.embed_code) {
      var tagFrame=el('iframe'); tagFrame.title='إعلان'; tagFrame.setAttribute('scrolling','no');
      tagFrame.setAttribute('sandbox','allow-scripts allow-forms allow-popups allow-popups-to-escape-sandbox'); tagFrame.referrerPolicy='no-referrer';
      tagFrame.srcdoc='<!doctype html><html><head><meta charset="utf-8"></head><body style="margin:0;overflow:hidden">'+choice.ad.embed_code+'</body></html>';
      slot.appendChild(tagFrame); return;
    }
    var imageUrl=safeUrl(choice.ad&&(choice.ad.image_url||choice.ad.asset_url||choice.ad.image)||'');
    var linkUrl=safeUrl(choice.ad&&(choice.ad.click_url||choice.ad.destination_url||choice.ad.link)||'');
    if(!imageUrl){slot.textContent='';fillSlot(slot,{source:'network'});return;}
    var a=el('a'),img=el('img');img.src=imageUrl;img.alt=choice.ad.title||'إعلان';
    img.onerror=function(){slot.textContent='';fillSlot(slot,{source:'network'});};
    a.href=linkUrl||'#';a.target='_blank';a.rel='noopener sponsored';
    a.onclick=function(){track('click',choice.source,choice.ad.ad_id||choice.ad.id,choice.tracking_token);};
    a.appendChild(img);slot.appendChild(a);
  }

  function render(choice) {
    if (close) close(true);
    var host = el('div'), root = host.attachShadow({ mode: 'open' });
    root.appendChild(el('style', '', CSS));
    var veil = el('div', 'veil'), frame = el('div', 'frame'), card = el('div', 'card');
    frame.setAttribute('role', 'dialog');
    frame.setAttribute('aria-modal', 'true');
    frame.setAttribute('aria-label', 'عروض القرمانى إكس AQX');
    card.innerHTML =
      '<header><div class="brand">القرمانى إكس AQX</div><button class="x" type="button" aria-label="إغلاق">×</button></header>' +
      '<div class="body"><div class="slot"></div><button class="cta" type="button">✨ مكان إعلانك هنا.. احجزه الآن</button></div>' +
      '<form><h3>جاهز تخطف الأنظار؟ ✨</h3><p>سيب بياناتك، وإعلانك بمقاس 300×250 ممكن يكون هنا.</p>' +
      '<input name="who" placeholder="اسمك أو اسم نشاطك" required maxlength="60">' +
      '<select name="plan"><option>يوم واحد</option><option>أسبوع</option><option>شهر</option></select>' +
      '<input name="link" placeholder="رابط موقعك أو صفحتك (اختياري)" maxlength="200">' +
      '<button class="cta">إرسال طلب الحجز عبر واتساب</button><p class="msg" role="status"></p>' +
      '<button class="back" type="button">رجوع للعروض</button></form>' +
      '<div class="bar"><i></i></div>';
    frame.appendChild(card); veil.appendChild(frame); root.appendChild(veil);

    var $ = function (s) { return root.querySelector(s); };

    var oldFocus = document.activeElement, oldOverflow = document.body.style.overflow;
    document.body.appendChild(host);
    fillSlot($('.slot'), choice);
    document.body.style.overflow = 'hidden';
    var viewStartedAt=performance.now();
    track('view',choice.source,choice.ad&&(choice.ad.ad_id||choice.ad.id),choice.tracking_token);
    setTimeout(function(){
      var r=$('.slot').getBoundingClientRect(),area=Math.max(1,r.width*r.height);
      var w=Math.max(0,Math.min(r.right,window.innerWidth)-Math.max(r.left,0));
      var h=Math.max(0,Math.min(r.bottom,window.innerHeight)-Math.max(r.top,0));
      var ratio=(w*h)/area;
      if(!document.hidden&&ratio>=0.5)track('qualified',choice.source,choice.ad&&(choice.ad.ad_id||choice.ad.id),choice.tracking_token,{visibility_ratio:Math.min(1,ratio),visible_ms:Math.max(1000,Math.floor(performance.now()-viewStartedAt))});
    },1300);
    $('.x').focus();

    var used = 0, last = performance.now(), raf, holding = false, booking = false, done = false;
    function tick(now) {
      // التوقف أثناء الحجز أو الوقوف على الإعلان أو ترك التبويب
      if (!holding && !booking && !document.hidden) used += Math.min(now - last, 100);
      last = now;
      $('.bar i').style.transform = 'scaleX(' + Math.max(0, 1 - used / CFG.duration) + ')';
      if (used >= CFG.duration) return close(false, 'timeout');
      raf = requestAnimationFrame(tick);
    }
    function onKey(e) { if (e.key === 'Escape') close(false, 'escape'); }

    close = function (instant, why) {
      if (done) return;
      done = true;
      if (LIVE.activeRefresh === refreshVisibleAd) LIVE.activeRefresh = null;
      cancelAnimationFrame(raf);
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = oldOverflow;
      if (why) track(why, choice.source, choice.ad && choice.ad.id);
      if (instant) return host.remove();
      veil.classList.add('out');
      setTimeout(function () { host.remove(); if (oldFocus && oldFocus.focus) oldFocus.focus(); }, 350);
    };

    var refreshBusy = false, refreshPending = false;
    function applyLiveChoice(nextChoice) {
      if (done) return;
      choice = nextChoice;
      var liveSlot = $('.slot');
      liveSlot.textContent = '';
      fillSlot(liveSlot, choice);
      track('view', choice.source, choice.ad && (choice.ad.ad_id || choice.ad.id), choice.tracking_token);
    }
    function refreshVisibleAd() {
      if (done) return;
      if (refreshBusy) { refreshPending = true; return; }
      refreshBusy = true;
      loadData().then(function (latest) {
        if (!done) applyLiveChoice(choose(latest || {}));
      }).finally(function () {
        refreshBusy = false;
        if (refreshPending && !done) { refreshPending = false; refreshVisibleAd(); }
      });
    }
    LIVE.activeRefresh = refreshVisibleAd;

    $('.x').onclick = function () { close(false, 'close'); };
    $('.slot').onpointerenter = function () { holding = true; };
    $('.slot').onpointerleave = function () { holding = false; };
    $('.body .cta').onclick = function () { booking = true; card.classList.add('booking'); $('input').focus(); track('book_open', choice.source); };
    $('.back').onclick = function () { booking = false; card.classList.remove('booking'); };
    $('form').onsubmit = function (e) {
      e.preventDefault();
      if (!CFG.whatsapp) { $('.msg').textContent = 'رقم الحجز لسه مش مضاف في الإعدادات.'; return; }
      var f = e.target;
      var text = 'طلب حجز مساحة إعلانية - AQX\nالاسم: ' + f.elements.who.value + '\nالمدة: ' + f.elements.plan.value + '\nالرابط: ' + f.elements.link.value;
      window.open('https://wa.me/' + CFG.whatsapp + '?text=' + encodeURIComponent(text), '_blank', 'noopener');
      track('book_send', choice.source);
    };
    document.addEventListener('keydown', onKey);
    raf = requestAnimationFrame(tick);
  }

  function open(data) {
    (data ? Promise.resolve(data) : loadData()).then(function (d) { render(choose(d || {})); });
  }

  function auto() {
    startLiveUpdates();
    var font = el('link');
    font.rel = 'stylesheet';
    font.href = 'https://fonts.googleapis.com/css2?family=Cairo:wght@400;700;900&family=Reem+Kufi:wght@700&display=swap';
    document.head.appendChild(font);
    try {
      var last = +localStorage.getItem('aqx_popup_at') || 0;
      if (CFG.everyMinutes && Date.now() - last < CFG.everyMinutes * 60000) return;
      localStorage.setItem('aqx_popup_at', Date.now());
    } catch (e) {}
    setTimeout(function () { open(); }, CFG.openDelay);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', auto); else auto();
})();
</script>
