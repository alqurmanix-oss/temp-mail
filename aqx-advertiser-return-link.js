(()=>{"use strict";
const target="https://id.alqurmanix.com/dashboard-aqx.html";
const characters="https://id.alqurmanix.com/my-characters.html?character=advertiser";
const clean=e=>(e?.textContent||"").replace(/\s+/g," ").trim();
const accountLabel=t=>/^حسابي(?:\s|$)/.test(t);
const returnLabel=t=>t.includes("الرجوع إلى AQX");
function patch(root=document){
  for(const e of root.querySelectorAll?.("a,button,[role=menuitem],[onclick],[data-action],li,div")||[]){
    const t=clean(e);
    if(returnLabel(t)&&t.length<80){
      if(e.tagName==="A"){e.href=target;e.setAttribute("href",target);}
      else e.dataset.aqxReturn="1";
    }
    if(accountLabel(t)&&t.length<40){
      if(e.tagName==="A"){e.href=characters;e.setAttribute("href",characters);}
      else e.dataset.aqxAdvertiserCharacters="1";
    }
  }
}
function destinationFromPath(path){
  for(const node of path){
    if(!(node instanceof Element))continue;
    const chain=[node,...Array.from((function*(e){let p=e.parentElement,n=0;while(p&&n++<6){yield p;p=p.parentElement;}})(node))];
    for(const e of chain){
      const t=clean(e);
      if(e.dataset?.aqxReturn==="1"||(returnLabel(t)&&t.length<80))return target;
      if(e.dataset?.aqxAdvertiserCharacters==="1"||(accountLabel(t)&&t.length<40))return characters;
    }
  }
  return null;
}
document.addEventListener("click",e=>{
  const dest=destinationFromPath(e.composedPath?.()||[e.target]);
  if(!dest)return;
  e.preventDefault();e.stopImmediatePropagation();location.assign(dest);
},true);
const start=()=>{
  patch();
  new MutationObserver(()=>patch()).observe(document.documentElement,{childList:true,subtree:true});
};
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start,{once:true});else start();
})();