(() => {
  "use strict";
  const API="https://rtrqvxurtcefxxbuqjgf.supabase.co/functions/v1/aqx-advertiser-api";
  const token=()=>{try{return sessionStorage.getItem("aqx_advertising_service_session")||""}catch(_){return""}};
  const $=id=>document.getElementById(id);
  const fmt=n=>new Intl.NumberFormat("en-US",{minimumFractionDigits:2,maximumFractionDigits:2}).format(Number(n)||0)+" USD";
  async function init(){
    if(!window.supabase?.createClient||!window.AQXAdvertisingSessionGuard)throw new Error("تعذر تحميل جلسة الإعلانات.");
    if(!await window.AQXAdvertisingSessionGuard.start(true))return;
    const t=token();if(t.length<40||t.length>200)throw new Error("جلسة خدمة الإعلانات غير موجودة.");
    const r=await fetch(API,{method:"POST",headers:{"Content-Type":"application/json","x-aqx-service-session":t},body:JSON.stringify({action:"billing.summary"}),cache:"no-store",credentials:"omit"});
    const j=await r.json().catch(()=>({}));if(!r.ok||j.success!==true)throw new Error(j.error||"BILLING_SUMMARY_FAILED");
    const v=j.result||{};
    $("billing-available").textContent=fmt(v.available_balance);
    $("billing-spend").textContent=fmt(v.ledger_spend);
    $("billing-reserved").textContent=fmt(v.reserved_unspent);
    $("billing-deposits").textContent=fmt(v.deposited_total);
    const body=$("billing-ledger");
    const rows=Array.isArray(v.ledger)?v.ledger:[];
    body.replaceChildren();
    if(!rows.length){body.innerHTML='<tr><td colspan="4" class="empty">لا توجد معاملات مالية مسجلة حتى الآن.</td></tr>';return}
    const labels={deposit:"تمويل",reservation:"حجز ميزانية",spend:"إنفاق",refund:"استرداد",adjustment:"تسوية",release:"تحرير مبلغ محجوز"};
    for(const row of rows){
      const tr=document.createElement("tr");
      const vals=[labels[row.entry_type]||row.entry_type,fmt(row.amount),row.reference_key||"—",row.occurred_at?new Date(row.occurred_at).toLocaleString("ar-EG"):"—"];
      for(const value of vals){const td=document.createElement("td");td.textContent=value;tr.appendChild(td)}
      body.appendChild(tr)
    }
  }
  init().catch(e=>{const n=$("billing-message");n.textContent="تعذر تحميل البيانات المالية: "+(e.message||"خطأ اتصال");n.hidden=false;n.dataset.kind="error"});
})();