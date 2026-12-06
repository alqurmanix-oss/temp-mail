(() => {
  "use strict";
  const API="https://rtrqvxurtcefxxbuqjgf.supabase.co/functions/v1/aqx-advertiser-api";
  const $=id=>document.getElementById(id);
  const token=()=>{try{return sessionStorage.getItem("aqx_advertising_service_session")||""}catch(_){return""}};
  async function api(action,data={}){
    const t=token();if(t.length<40||t.length>200)throw new Error("جلسة الإعلانات غير متاحة. أعد تسجيل الدخول.");
    const r=await fetch(API,{method:"POST",headers:{"Content-Type":"application/json","x-aqx-service-session":t},body:JSON.stringify({action,...data}),cache:"no-store",credentials:"omit"});
    const j=await r.json().catch(()=>({}));if(!r.ok||j.success!==true)throw new Error(j.error||"API_FAILED");return j;
  }
  function notify(id,text,kind="info"){const e=$(id);e.textContent=text;e.dataset.kind=kind;e.hidden=false}
  function split(id){return ($(id)?.value||"").split(/[,\n،]+/).map(x=>x.trim()).filter(Boolean)}
  async function setup(){
    if(!window.supabase?.createClient||!window.AQXAdvertisingSessionGuard)throw new Error("تعذر تحميل حارس جلسة الإعلانات.");
    if(!await window.AQXAdvertisingSessionGuard.start(true))return;
    if(!token())throw new Error("جلسة خدمة الإعلانات غير موجودة. سجّل الدخول مرة أخرى.");
    const r=await api("campaign.list"),rows=Array.isArray(r.result)?r.result:[];
    const selects=["creative-campaign","target-campaign"];
    for(const id of selects){
      const el=$(id);if(!el)continue;
      el.replaceChildren();
      const first=document.createElement("option");first.value="";first.textContent="اختر الحملة";el.appendChild(first);
      for(const row of rows){const o=document.createElement("option");o.value=row.id;o.textContent=row.campaign_name+" — "+(row.status||"draft");el.appendChild(o)}
    }
    if($("creative-campaign"))await loadCreatives();
  }
  async function loadCreatives(){
    const campaignId=$("creative-campaign").value,body=$("creative-rows");if(!body)return;
    if(!campaignId){body.innerHTML='<tr><td colspan="4" class="empty">اختر حملة لعرض موادها الإعلانية.</td></tr>';return}
    body.innerHTML='<tr><td colspan="4" class="empty">جارٍ تحميل المواد…</td></tr>';
    try{
      const r=await api("creative.list",{campaign_id:campaignId}),rows=Array.isArray(r.result)?r.result:[];
      body.replaceChildren();
      if(!rows.length){body.innerHTML='<tr><td colspan="4" class="empty">لا توجد مواد إعلانية لهذه الحملة.</td></tr>';return}
      for(const row of rows){
        const tr=document.createElement("tr");
        for(const val of [row.creative_name,row.creative_type,row.review_status==="pending"?"قيد المراجعة":row.review_status,row.created_at?new Date(row.created_at).toLocaleDateString("ar-EG"):"—"]){
          const td=document.createElement("td");td.textContent=val||"—";tr.appendChild(td)
        }body.appendChild(tr)
      }
    }catch(e){body.innerHTML="";const tr=document.createElement("tr"),td=document.createElement("td");td.colSpan=4;td.className="empty";td.textContent=e.message;tr.appendChild(td);body.appendChild(tr)}
  }
  if($("creative-campaign"))$("creative-campaign").addEventListener("change",loadCreatives);
  if($("creative-form"))$("creative-form").addEventListener("submit",async e=>{
    e.preventDefault();const form=e.currentTarget;if(!form.reportValidity())return;
    const d=new FormData(form),btn=$("creative-submit");btn.disabled=true;btn.textContent="جارٍ تسجيل المادة…";
    try{
      const payload={
        campaign_id:String(d.get("campaign_id")||""),
        creative_name:String(d.get("creative_name")||"").trim(),
        creative_type:String(d.get("creative_type")||"image"),
        asset_url:String(d.get("asset_url")||"").trim()||null,
        click_url:String(d.get("click_url")||"").trim()||null,
        headline:String(d.get("headline")||"").trim()||null,
        body_text:String(d.get("body_text")||"").trim()||null,
        call_to_action:String(d.get("call_to_action")||"").trim()||null,
        width_px:d.get("width_px")?Number(d.get("width_px")):null,
        height_px:d.get("height_px")?Number(d.get("height_px")):null,
        duration_seconds:d.get("duration_seconds")?Number(d.get("duration_seconds")):null
      };
      const r=await api("creative.submit",payload);
      if(!r.result?.creative?.id)throw new Error("لم يصل تأكيد تسجيل المادة.");
      notify("creative-message","تم تسجيل المادة الإعلانية وإرسالها إلى قائمة المراجعة. لم يتم نشرها تلقائيًا.","success");
      form.reset();await loadCreatives();
    }catch(err){notify("creative-message",err.message,"error")}
    finally{btn.disabled=false;btn.textContent="إرسال المادة للمراجعة"}
  });
  if($("target-form"))$("target-form").addEventListener("submit",async e=>{
    e.preventDefault();const form=e.currentTarget;if(!form.reportValidity())return;
    const d=new FormData(form),btn=$("target-submit");btn.disabled=true;btn.textContent="جارٍ حفظ الاستهداف…";
    const countryCodes=split("target-countries").map(x=>x.toUpperCase());
    if(countryCodes.some(x=>!/^[A-Z]{2}$/.test(x))){notify("target-message","اكتب رموز الدول بصيغة ISO من حرفين، مثل EG, SA, AE.","error");btn.disabled=false;btn.textContent="حفظ إعدادات الاستهداف";return}
    try{
      const r=await api("targeting.save",{
        campaign_id:String(d.get("campaign_id")||""),
        countries:countryCodes,regions:split("target-regions"),languages:split("target-languages"),
        devices:split("target-devices"),platforms:split("target-platforms"),
        categories:split("target-categories"),excluded_categories:split("target-excluded")
      });
      if(r.result?.success!==true)throw new Error("لم يصل تأكيد حفظ إعدادات الاستهداف.");
      notify("target-message","تم حفظ إعدادات الجمهور والاستهداف للحملة المحددة.","success");
    }catch(err){notify("target-message",err.message,"error")}
    finally{btn.disabled=false;btn.textContent="حفظ إعدادات الاستهداف"}
  });
  setup().catch(e=>{
    if($("creative-message"))notify("creative-message",e.message,"error");
    if($("target-message"))notify("target-message",e.message,"error");
  });
})();