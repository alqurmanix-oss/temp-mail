(() => {
  "use strict";
  const API="https://rtrqvxurtcefxxbuqjgf.supabase.co/functions/v1/aqx-advertiser-api";
  const token=()=>{try{return sessionStorage.getItem("aqx_advertising_service_session")||""}catch(_){return""}};
  async function call(action){
    const t=token();if(t.length<40||t.length>200)throw new Error("جلسة الإعلانات غير متاحة");
    const r=await fetch(API,{method:"POST",headers:{"Content-Type":"application/json","x-aqx-service-session":t},body:JSON.stringify({action}),cache:"no-store",credentials:"omit"});
    const j=await r.json().catch(()=>({}));if(!r.ok||j.success!==true)throw new Error(j.error||"API_FAILED");return j;
  }
  function set(id,value){const e=document.getElementById(id);if(e)e.textContent=value}
  const fmt=n=>new Intl.NumberFormat("en-US",{maximumFractionDigits:2}).format(Number(n)||0);
  async function init(){
    if(!window.supabase?.createClient||!window.AQXAdvertisingSessionGuard)return;
    if(window.AQX_ADVERTISER_READY && await window.AQX_ADVERTISER_READY !== true)return;
    const valid=await window.AQXAdvertisingSessionGuard.start(true);if(!valid)return;
    try{
      const [reporting,campaignList]=await Promise.all([
        call("campaign.reporting"),
        call("campaign.list")
      ]);
      const rows=Array.isArray(reporting.result)?reporting.result:[];
      const campaigns=Array.isArray(campaignList.result)?campaignList.result:[];
      const totals=rows.reduce((a,r)=>({
        spend:a.spend+(Number(r.spend)||0),
        impressions:a.impressions+(Number(r.impressions)||0),
        clicks:a.clicks+(Number(r.clicks)||0),
        conversions:a.conversions+(Number(r.conversions)||0)
      }),{spend:0,impressions:0,clicks:0,conversions:0});
      set("dashboard-spend",fmt(totals.spend)+" USD");
      set("dashboard-impressions",fmt(totals.impressions));
      set("dashboard-clicks",fmt(totals.clicks));
      set("dashboard-conversions",fmt(totals.conversions));
      set("dashboard-metric-note",rows.length?"إجمالي النتائج المسجلة في نظام القياس":"لا توجد نتائج مسجلة حتى الآن");
      const id=result.identifiers?.advertiser_id;
      if(id)set("advertiser-id-value",id);
      set("dashboard-campaign-count",String(campaigns.length));
    }catch(error){
      set("dashboard-metric-note","تعذر تحميل التقارير: "+(error.message||"خطأ اتصال"));
    }
  }
  init().catch(()=>set("dashboard-metric-note","تعذر تحميل بيانات لوحة المعلن."));
  window.addEventListener("aqx:advertiser-activated",()=>init().catch(()=>set("dashboard-metric-note","تعذر تحميل بيانات لوحة المعلن.")));
})();