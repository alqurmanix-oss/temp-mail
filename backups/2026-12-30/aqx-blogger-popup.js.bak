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
    adsUrl: '',             // رابط قاعدة البيانات مثال: '/api/popup-ads'
    trackUrl: '',           // رابط الإحصائيات مثال: '/api/popup-track'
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
  function track(event, source, id) {
    if (CFG.trackUrl && navigator.sendBeacon)
      navigator.sendBeacon(CFG.trackUrl, JSON.stringify({ event: event, source: source, id: id || null, at: Date.now() }));
  }

  /* ===== محرك الأولويات: معلن ← إعلان AQX ← الإعلان الاحتياطي ===== */
  function pick(list) {
    var d = new Date();
    var today = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    var live = (list || []).filter(function (a) {
      return a && a.active !== false && safeUrl(a.image || '') && a.image &&
             (!a.start || a.start <= today) && (!a.end || a.end >= today);
    });
    var total = live.reduce(function (s, a) { return s + (+a.weight || 1); }, 0);
    var r = Math.random() * total;
    for (var i = 0; i < live.length; i++) { r -= (+live[i].weight || 1); if (r < 0) return live[i]; }
    return null;
  }
  function choose(data) {
    var ad = pick(data.advertisers);
    if (ad) return { source: 'advertiser', ad: ad };
    ad = pick(data.house);
    if (ad) return { source: 'house', ad: ad };
    return { source: 'network' };
  }
  function loadData() {
    if (!CFG.adsUrl) return Promise.resolve({});
    var c = new AbortController(), t = setTimeout(function () { c.abort(); }, 2000);
    return fetch(CFG.adsUrl, { signal: c.signal })
      .then(function (r) { if (!r.ok) throw 0; return r.json(); })
      .catch(function () { return {}; })
      .finally(function () { clearTimeout(t); });
  }

  function fillSlot(slot, choice) {
    if (choice.source === 'network') {
      var f = el('iframe');
      f.title = 'إعلان';
      f.setAttribute('scrolling', 'no');
      slot.appendChild(f);
      var d = f.contentWindow.document;
      d.open();
      d.write('<body style="margin:0;overflow:hidden">' + NETWORK_AD);
      d.close();
      return;
    }
    var a = el('a'), img = el('img');
    img.src = safeUrl(choice.ad.image);
    img.alt = choice.ad.title || 'إعلان';
    img.onerror = function () { slot.textContent = ''; fillSlot(slot, { source: 'network' }); };
    a.href = safeUrl(choice.ad.link || '') || '#';
    a.target = '_blank';
    a.rel = 'noopener sponsored';
    a.onclick = function () { track('click', choice.source, choice.ad.id); };
    a.appendChild(img);
    slot.appendChild(a);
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
      cancelAnimationFrame(raf);
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = oldOverflow;
      if (why) track(why, choice.source, choice.ad && choice.ad.id);
      if (instant) return host.remove();
      veil.classList.add('out');
      setTimeout(function () { host.remove(); if (oldFocus && oldFocus.focus) oldFocus.focus(); }, 350);
    };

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
    track('view', choice.source, choice.ad && choice.ad.id);
    raf = requestAnimationFrame(tick);
  }

  function open(data) {
    (data ? Promise.resolve(data) : loadData()).then(function (d) { render(choose(d || {})); });
  }

  function auto() {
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
