(() => {
  "use strict";
  const API="https://rtrqvxurtcefxxbuqjgf.supabase.co/functions/v1/aqx-advertiser-api";
  const $=id=>document.getElementById(id);
  const fmt=n=>new Intl.NumberFormat("en-US",{maximumFractionDigits:2}).format(Number(n)||0);
  const todayLocal=()=>{const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-")};
  const shiftDate=(value,days)=>{const d=new Date(value+"T12:00:00");d.setDate(d.getDate()+days);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-")};
  async function call(action,extra={}){
    const t=sessionStorage.getItem("aqx_advertising_service_session")||"";
    if(t.length<40||t.length>200)throw new Error("جلسة الإعلانات غير متاحة");
    const r=await fetch(API,{method:"POST",headers:{"Content-Type":"application/json","x-aqx-service-session":t},body:JSON.stringify({action,...extra}),cache:"no-store",credentials:"omit"});
    const j=await r.json().catch(()=>({}));if(!r.ok||j.success!==true)throw new Error(j.error||"REPORTING_FAILED");return j.result;
  }
  function set(id,value){const el=$(id);if(el)el.textContent=value}
  function rows(id,data,cols,emptyText){
    const body=$(id);if(!body)return;body.replaceChildren();
    if(!Array.isArray(data)||!data.length){const tr=document.createElement("tr"),td=document.createElement("td");td.colSpan=cols;td.className="empty";td.textContent=emptyText;tr.appendChild(td);body.appendChild(tr);return}
    for(const item of data){const tr=document.createElement("tr");for(const value of item){const td=document.createElement("td");td.textContent=value==null||value===""?"—":String(value);tr.appendChild(td)}body.appendChild(tr)}
  }
  function localRange(){
    const to=$("report-to").value,from=$("report-from").value;
    if(!from||!to||from>to)throw new Error("اختر فترة صحيحة: تاريخ البداية لا يتجاوز تاريخ النهاية.");
    const start=new Date(from+"T00:00:00"),end=new Date(to+"T00:00:00");
    end.setDate(end.getDate()+1);
    if((end-start)>366*86400000)throw new Error("الحد الأقصى للفترة 366 يومًا.");
    return {from:start.toISOString(),to:end.toISOString()};
  }
  async function load(){
    const button=$("report-apply");button.disabled=true;set("report-status","جارٍ تحميل الأحداث الفعلية من سجل قياس المعلنين…");
    try{
      if(!window.supabase?.createClient||!window.AQXAdvertisingSessionGuard)throw new Error("تعذر تحميل جلسة الإعلانات");
      if(!await window.AQXAdvertisingSessionGuard.start(true))return;
      const range=localRange();
      const result=await call("campaign.placement_reporting",range);
      const t=result?.totals||{};
      set("report-impressions",fmt(t.impressions));
      set("report-clicks",fmt(t.clicks));
      set("report-qualified-impressions",fmt(t.qualified_impressions));
      set("report-unique-visitors",fmt(t.unique_visitors));
      set("report-unique-sessions",fmt(t.unique_sessions));
      set("report-conversions",fmt(t.conversions));
      set("report-spend",fmt(t.actual_billable_spend)+" USD");
      set("report-period-note","الفترة: "+$("report-from").value+" إلى "+$("report-to").value+" · يتم احتساب الإنفاق من الأحداث القابلة للفوترة المسجلة فعليًا.");
      rows("report-campaign-rows",(result.by_campaign||[]).map(r=>[
        r.campaign_name,r.campaign_status,fmt(r.impressions),fmt(r.clicks),fmt(r.conversions),fmt(r.actual_billable_spend)+" USD",
        Number(r.qualified_impressions)>0?fmt((Number(r.clicks)/Number(r.qualified_impressions))*100)+"%":"—"
      ]),7,"لا توجد أحداث حملات فعلية خلال الفترة المختارة.");
      rows("report-placement-rows",(result.by_placement||[]).map(r=>[
        r.placement_key,fmt(r.ad_requests),fmt(r.impressions),fmt(r.qualified_impressions),fmt(r.clicks),fmt(r.conversions),fmt(r.unique_visitors),fmt(r.unique_sessions),fmt(r.actual_billable_spend)+" USD"
      ]),9,"لا توجد أحداث مرتبطة بمساحات خلال الفترة المختارة.");
      rows("report-daily-rows",(result.by_day||[]).map(r=>[
        r.metric_date,fmt(r.impressions),fmt(r.clicks),fmt(r.conversions),fmt(r.actual_billable_spend)+" USD"
      ]),5,"لا توجد أحداث يومية مسجلة خلال الفترة المختارة.");
      rows("report-country-rows",(result.by_country||[]).map(r=>[
        r.country_name||"غير محدد",r.country_code,fmt(r.qualified_impressions),fmt(r.clicks),fmt(r.unique_visitors)
      ]),5,"لا تتوفر بيانات دول فعلية لهذه الفترة.");
      rows("report-city-rows",(result.by_city||[]).map(r=>[
        r.country_name||"—",r.region_name||"—",r.city_name||"—",fmt(r.qualified_impressions),fmt(r.clicks),fmt(r.unique_visitors)
      ]),6,"لا تتوفر بيانات مدن/مناطق فعلية لهذه الفترة.");
      rows("report-site-rows",(result.by_site||[]).map(r=>[r.site_host,fmt(r.qualified_impressions),fmt(r.clicks),fmt(r.unique_visitors)]),4,"لا توجد نطاقات مضيفة مسجلة لهذه الفترة.");
      rows("report-page-rows",(result.by_page||[]).map(r=>[
        r.page_url,fmt(r.qualified_impressions),fmt(r.clicks)
      ]),3,"لا توجد روابط صفحات مسجلة مع أحداث الإعلان.");
      const audience=[];
      for(const [label,key] of [["اللغة","by_language"],["الجهاز","by_device"],["المنصة","by_platform"]]){
        for(const r of result[key]||[])audience.push([label,r.language_code||r.device_type||r.platform,fmt(r.qualified_impressions),fmt(r.clicks)]);
      }
      rows("report-audience-rows",audience,4,"لا تتوفر تفاصيل جمهور فعلية لهذه الفترة.");
      const eventCount=(Number(t.ad_requests)||0)+(Number(t.impressions)||0)+(Number(t.qualified_impressions)||0)+(Number(t.clicks)||0)+(Number(t.conversions)||0);
      const integrity="أحداث مسجلة: "+fmt(eventCount)+" · غير صالحة/مستبعدة: "+fmt(t.invalid_events)+" · مكتملة بيانات الصفحة والجهاز: "+fmt(t.enriched_events)+" · ينقصها الإثراء: "+fmt(t.events_missing_enrichment);
      set("report-status",eventCount?"تم تحميل القياس الفعلي. "+integrity:"لا توجد أحداث إعلانية فعلية مسجلة خلال الفترة المختارة. لن نعرض أرقامًا تقديرية.");
    }catch(e){set("report-status","تعذر تحميل التقارير: "+(e.message||"خطأ اتصال"))}
    finally{button.disabled=false}
  }
  function init(){
    const today=todayLocal();$("report-to").value=today;$("report-from").value=shiftDate(today,-29);
    $("report-apply").addEventListener("click",load);
    load();
  }
  init();
})();