(() => {
  "use strict";
  const API="https://rtrqvxurtcefxxbuqjgf.supabase.co/functions/v1/aqx-advertiser-api";
  const $=id=>document.getElementById(id);
  const fmt=n=>new Intl.NumberFormat("en-US",{maximumFractionDigits:2}).format(Number(n)||0);
  async function call(action,extra={}){
    const t=sessionStorage.getItem("aqx_advertising_service_session")||"";
    if(t.length<40||t.length>200)throw new Error("جلسة الإعلانات غير متاحة");
    const r=await fetch(API,{method:"POST",headers:{"Content-Type":"application/json","x-aqx-service-session":t},body:JSON.stringify({action,...extra}),cache:"no-store",credentials:"omit"});
    const j=await r.json().catch(()=>({}));if(!r.ok||j.success!==true)throw new Error(j.error||"REPORTING_FAILED");return j.result;
  }
  function cell(tr,value){const td=document.createElement("td");td.textContent=value;tr.appendChild(td)}
  async function init(){
    if(!window.supabase?.createClient||!window.AQXAdvertisingSessionGuard)throw new Error("تعذر تحميل جلسة الإعلانات");
    if(!await window.AQXAdvertisingSessionGuard.start(true))return;
    const [campaignRows,dailyRows]=await Promise.all([call("campaign.reporting"),call("campaign.daily_reporting",{days:30})]);
    const campaigns=Array.isArray(campaignRows)?campaignRows:[];
    const daily=Array.isArray(dailyRows)?dailyRows:[];
    const totals=campaigns.reduce((a,r)=>({
      impressions:a.impressions+(Number(r.impressions)||0),
      clicks:a.clicks+(Number(r.clicks)||0),
      conversions:a.conversions+(Number(r.conversions)||0),
      spend:a.spend+(Number(r.spend)||0)
    }),{impressions:0,clicks:0,conversions:0,spend:0});
    $("report-impressions").textContent=fmt(totals.impressions);
    $("report-clicks").textContent=fmt(totals.clicks);
    $("report-conversions").textContent=fmt(totals.conversions);
    $("report-spend").textContent=fmt(totals.spend)+" USD";
    const body=$("report-campaign-rows");body.replaceChildren();
    if(!campaigns.length)body.innerHTML='<tr><td colspan="7" class="empty">لا توجد بيانات حملات مسجلة حتى الآن.</td></tr>';
    for(const row of campaigns){
      const tr=document.createElement("tr");
      cell(tr,row.campaign_name||"—");cell(tr,row.campaign_status||"—");
      cell(tr,fmt(row.impressions));cell(tr,fmt(row.clicks));cell(tr,fmt(row.conversions));
      cell(tr,fmt(row.spend)+" USD");cell(tr,row.ctr_percent==null?"—":fmt(row.ctr_percent)+"%");
      body.appendChild(tr);
    }
    const db=$("report-daily-rows");db.replaceChildren();
    if(!daily.length)db.innerHTML='<tr><td colspan="6" class="empty">لا توجد مؤشرات يومية مسجلة خلال آخر 30 يومًا.</td></tr>';
    for(const row of daily){
      const tr=document.createElement("tr");
      cell(tr,row.metric_date||"—");cell(tr,row.campaign_name||"—");
      cell(tr,fmt(row.impressions));cell(tr,fmt(row.clicks));
      cell(tr,fmt(row.conversions));cell(tr,fmt(row.spend)+" USD");
      db.appendChild(tr);
    }
    $("report-status").textContent="تم تحميل بيانات التقارير الفعلية من نظام قياس AQX.";
  }
  init().catch(e=>{$("report-status").textContent="تعذر تحميل التقارير: "+(e.message||"خطأ اتصال")});
})();