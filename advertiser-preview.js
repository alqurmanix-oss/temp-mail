(()=> {
  'use strict';
  const params = new URLSearchParams(window.location.search);
  if (params.get('preview') !== '1') return;

  const normalize = value => String(value || '')
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[\u200E\u200F\u202A-\u202E\u2066-\u2069]/g, '')
    .replace(/[\s·•|–—-]+/g, ' ')
    .trim();

  const isOldNotice = value => {
    const t = normalize(value);
    return t.includes('معاينة') &&
      (t.includes('هكذا يرى الاخرون') || t.includes('ملفك')) &&
      (t.includes('بيانات تجريبية') || t.includes('تجريبية'));
  };

  function removeOldNotice() {
    const all = document.body ? document.body.querySelectorAll('*') : [];
    for (const el of all) {
      if (el.id === 'aqx-preview-only-banner' || el.closest('#aqx-preview-only-banner')) continue;
      if (!isOldNotice(el.textContent)) continue;
      if (Array.from(el.children).some(child => isOldNotice(child.textContent))) continue;
      el.remove();
    }
  }

  function ensureBanner() {
    if (!document.body) return;
    removeOldNotice();
    if (!document.getElementById('aqx-preview-only-banner')) {
      const style = document.createElement('style');
      style.id = 'aqx-preview-only-style';
      style.textContent = '#aqx-preview-only-banner{position:fixed;top:10px;left:50%;transform:translateX(-50%);z-index:2147483647;padding:5px 18px;border:1px solid rgba(109,74,255,.16);border-radius:999px;background:rgba(255,255,255,.42);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);color:#6550a8;font:600 12px/1.5 Cairo,sans-serif;box-shadow:0 4px 18px rgba(50,35,90,.05);pointer-events:none}';
      document.head.appendChild(style);
      const banner = document.createElement('div');
      banner.id = 'aqx-preview-only-banner';
      banner.textContent = 'معاينة';
      document.body.prepend(banner);
    }
  }

  ensureBanner();
  const observer = new MutationObserver(() => ensureBanner());
  observer.observe(document.documentElement, {subtree:true, childList:true, characterData:true});
  document.addEventListener('DOMContentLoaded', ensureBanner, {once:true});
})();