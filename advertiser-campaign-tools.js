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
  function split(id){return [...new Set(($(id)?.value||"").split(/[,\n،]+/).map(x=>x.trim()).filter(Boolean))]}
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
    if($("placement-options"))await loadPlacements();
  }
  async function loadPlacements(){
    const box=$("placement-options");if(!box)return;
    const r=await api("placement.list"),rows=Array.isArray(r.result)?r.result:[];
    box.replaceChildren();
    if(!rows.length){box.textContent="لا توجد مواضع إعلانية متاحة حاليًا.";return}
    for(const row of rows){
      const label=document.createElement("label");label.className="placement-option";
      const input=document.createElement("input");input.type="checkbox";input.name="placement_keys";input.value=row.placement_key;
      const details=document.createElement("span");
      const title=document.createElement("b");title.textContent=row.placement_name+" · "+row.width_px+"×"+row.height_px;
      const desc=document.createElement("small");desc.textContent=(row.description||"")+" — "+(row.price_amount?Number(row.price_amount).toFixed(2)+" "+row.currency+" / "+row.booking_unit:"السعر حسب تفاصيل الحجز");
      details.append(title,desc);label.append(input,details);box.appendChild(label);
    }
  }
  let creativeLoadSequence=0;
  async function loadCreatives(){
    const sequence=++creativeLoadSequence;
    const campaignId=$("creative-campaign").value,body=$("creative-rows");if(!body)return;
    if(!campaignId){body.innerHTML='<tr><td colspan="4" class="empty">اختر حملة لعرض موادها الإعلانية.</td></tr>';return}
    body.innerHTML='<tr><td colspan="4" class="empty">جارٍ تحميل المواد…</td></tr>';
    try{
      const r=await api("creative.list",{campaign_id:campaignId});
      if(sequence!==creativeLoadSequence||campaignId!==$("creative-campaign").value)return;
      const rows=Array.isArray(r.result)?r.result:[];
      body.replaceChildren();
      if(!rows.length){body.innerHTML='<tr><td colspan="4" class="empty">لا توجد مواد إعلانية لهذه الحملة.</td></tr>';return}
      const statusLabels={pending:"قيد المراجعة",approved:"مقبول",rejected:"مرفوض",draft:"مسودة",paused:"متوقف",active:"نشط"};
      const typeLabels={image:"صورة",video:"فيديو",html5:"HTML5",native:"إعلان أصلي",text:"نصي",other:"أخرى"};
      for(const row of rows){
        const tr=document.createElement("tr");
        for(const val of [row.creative_name,typeLabels[row.creative_type]||row.creative_type,statusLabels[row.review_status]||row.review_status,row.created_at?new Date(row.created_at).toLocaleDateString("ar-EG"):"—"]){
          const td=document.createElement("td");td.textContent=val||"—";tr.appendChild(td)
        }body.appendChild(tr)
      }
    }catch(e){if(sequence!==creativeLoadSequence||campaignId!==$("creative-campaign").value)return;body.replaceChildren();const tr=document.createElement("tr"),td=document.createElement("td");td.colSpan=4;td.className="empty";td.textContent=e.message;tr.appendChild(td);body.appendChild(tr)}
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
      const secureUrl=(value,label)=>{
        if(!value)return;
        let parsed;try{parsed=new URL(value)}catch(_){throw new Error("تحقق من "+label+".")}
        if(parsed.protocol!=="https:"||parsed.username||parsed.password)throw new Error(label+" يجب أن يكون رابط HTTPS آمنًا دون بيانات دخول مضمّنة.");
      };
      if(!payload.campaign_id)throw new Error("اختر الحملة أولًا.");
      secureUrl(payload.asset_url,"رابط ملف المادة");secureUrl(payload.click_url,"رابط النقر");
      if((payload.width_px===null)!==(payload.height_px===null))throw new Error("أدخل العرض والارتفاع معًا أو اتركهما فارغين.");
      for(const [label,value] of [["العرض",payload.width_px],["الارتفاع",payload.height_px],["مدة الفيديو",payload.duration_seconds]]){
        if(value!==null&&(!Number.isInteger(value)||value<1||value>(label==="مدة الفيديو"?3600:10000)))throw new Error("قيمة "+label+" غير صحيحة.");
      }
      if(payload.duration_seconds!==null&&payload.creative_type!=="video")throw new Error("مدة الثواني مخصصة للمواد من نوع فيديو فقط.");
      if(["image","video","html5"].includes(payload.creative_type)&&!payload.asset_url)throw new Error("أضف رابط ملف المادة HTTPS لهذا النوع.");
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
      const campaignId=String(d.get("campaign_id")||"");
      if(!campaignId)throw new Error("اختر الحملة أولًا.");
      const placementKeys=[...new Set([...document.querySelectorAll('input[name="placement_keys"]:checked')].map(x=>x.value).filter(Boolean))];
      if(!placementKeys.length)throw new Error("اختر موضعًا إعلانيًا واحدًا على الأقل.");
      const placementResult=await api("placements.save",{campaign_id:campaignId,placement_keys:placementKeys});
      if(placementResult.result?.success!==true)throw new Error("تعذر حفظ مواضع الإعلان.");
      const r=await api("targeting.save",{
        campaign_id:campaignId,
        countries:countryCodes,regions:split("target-regions"),languages:split("target-languages"),
        devices:split("target-devices"),platforms:split("target-platforms"),
        categories:split("target-categories"),excluded_categories:split("target-excluded")
      });
      if(r.result?.success!==true)throw new Error("تم حفظ المواضع، لكن تعذر حفظ بقية إعدادات الاستهداف. أعد المحاولة.");
      notify("target-message","تم حفظ مواضع الإعلان والجمهور والاستهداف للحملة المحددة.","success");
    }catch(err){notify("target-message",err.message,"error")}
    finally{btn.disabled=false;btn.textContent="حفظ إعدادات الاستهداف"}
  });
  setup().catch(e=>{
    if($("creative-message"))notify("creative-message",e.message,"error");
    if($("target-message"))notify("target-message",e.message,"error");
  });
})();