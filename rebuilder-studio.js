(function(){
"use strict";
const $=s=>document.querySelector(s), panel=$("#rebuilder-studio-panel"),tab=$("#rebuilder-studio-tab");
if(!panel||!tab)return;
const ids=["rb-enabled","rb-title","rb-message","rb-note","rb-speed","rb-bg","rb-accent","rb-text"];
const fields=()=>({enabled:$("#rb-enabled").checked,title:$("#rb-title").value.trim(),message:$("#rb-message").value.trim(),note:$("#rb-note").value.trim(),style:document.querySelector("[data-rb-style].selected")?.dataset.rbStyle||"scan",speed:$("#rb-speed").value,bg:$("#rb-bg").value,accent:$("#rb-accent").value,text:$("#rb-text").value});
function paint(d=fields()){
 $("#rb-preview").style.background=d.bg||"#08111f";$("#rb-preview").style.color=d.text||"#f4f7fb";
 $("#rb-preview").style.setProperty("--rb-accent",d.accent||"#55aaff");
 $("#rb-preview-title").textContent=d.title||"SYSTEM MAINTENANCE";$("#rb-preview-message").textContent=d.message||"";
 $("#rb-preview-note").textContent=d.note||"";
 const anim=$("#rb-animation");anim.className="rb-animation "+(d.style||"scan");
 anim.style.animationDuration=d.speed==="slow"?"4s":d.speed==="fast"?"1.4s":"2.8s";
}
function setMode(open){
 panel.hidden=!open;const preview=document.querySelector(".preview-area");
 if(preview)preview.hidden=open;
 ["#flash-editor-panel","#logo-settings-panel","#design-studio","#fm-admin","#social-admin","#downloads-admin","#analytics-admin","#seo-settings-panel","#animation-studio-panel"].forEach(s=>{const el=$(s);if(el)el.hidden=true});
 const dock=$(".tool-dock");if(dock)dock.hidden=open;
 tab.setAttribute("aria-pressed",String(open));
 ["flash-editor-tab","animation-studio-tab","fm-admin-tab","downloads-admin-tab","seo-settings-tab","logo-settings-tab","design-studio-tab","analytics-admin-tab","social-admin-tab"].forEach(id=>$("#"+id)?.setAttribute("aria-pressed","false"));
 document.body.classList.toggle("rebuilder-workspace",open);
 if(open)load();
}
tab.addEventListener("click",()=>setMode(panel.hidden));
["flash-editor-tab","animation-studio-tab","fm-admin-tab","downloads-admin-tab","seo-settings-tab","logo-settings-tab","design-studio-tab","analytics-admin-tab","social-admin-tab","open-advanced-builder"].forEach(id=>$("#"+id)?.addEventListener("click",()=>{if(!panel.hidden)setMode(false)},true));
ids.forEach(id=>$("#"+id)?.addEventListener("input",()=>paint()));
document.querySelectorAll("[data-rb-style]").forEach(b=>b.addEventListener("click",()=>{document.querySelectorAll("[data-rb-style]").forEach(x=>x.classList.toggle("selected",x===b));paint()}));
$("#rb-preview-refresh").addEventListener("click",()=>paint());
async function dbRef(){if(!window.hubCloud?.ready||!hubCloud.db||!hubCloud.auth?.currentUser)throw Error("Admin login aur Firebase connection zaroori hai.");return hubCloud.db.collection("siteConfig").doc("rebuilder")}
async function load(){const out=$("#rb-status");out.textContent="Saved settings load ho rahi hain…";try{const snap=await (await dbRef()).get(),d=snap.data()?.draft||snap.data()?.published||{};$("#rb-enabled").checked=!!d.enabled;$("#rb-title").value=d.title||"SYSTEM MAINTENANCE";$("#rb-message").value=d.message||"We’re making a few improvements. Please check back soon.";$("#rb-note").value=d.note||"Thank you for your patience.";$("#rb-speed").value=d.speed||"normal";$("#rb-bg").value=d.bg||"#08111f";$("#rb-accent").value=d.accent||"#55aaff";$("#rb-text").value=d.text||"#f4f7fb";document.querySelectorAll("[data-rb-style]").forEach(b=>b.classList.toggle("selected",b.dataset.rbStyle===(d.style||"scan")));paint(d);out.textContent="Draft / published settings load ho gayi."}catch(e){out.textContent="Load failed: "+e.message}}
async function save(publish){const b=publish?$("#rb-publish"):$("#rb-save"),out=$("#rb-status");b.disabled=true;out.textContent=publish?"User Panel par publish ho raha hai…":"Draft save ho raha hai…";try{const ref=await dbRef(),d=fields(),stamp=Date.now();if(!d.title||!d.message)throw Error("Heading aur message bharna zaroori hai.");if(publish){await ref.set({published:d,publishedAt:stamp},{merge:true})}else{await ref.set({draft:d,draftAt:stamp},{merge:true})}const check=await ref.get(),saved=check.data()||{},actual=publish?saved.published:saved.draft;if(!actual||Object.entries(d).some(([key,value])=>actual[key]!==value))throw Error("Firestore ne saved values wapas match nahi ki. Please retry; agar issue rahe to Firebase rules/deployment check karna hoga.");out.textContent=publish?"PUBLISH VERIFIED: User Panel ke liye settings publish ho gayi.":"DRAFT VERIFIED: Draft save ho gaya; User Panel abhi change nahi hua."}catch(e){out.textContent=(publish?"Publish":"Save")+" failed: "+e.message}finally{b.disabled=false}}
$("#rb-save").addEventListener("click",()=>save(false));$("#rb-publish").addEventListener("click",()=>save(true));
paint();
})();