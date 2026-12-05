(()=>{"use strict";
const $=s=>document.querySelector(s),panel=$("#auto-action-panel"),tab=$("#auto-action-tab"),frame=$("#auto-action-preview-frame");
if(!panel||!tab||!frame)return;
let picked=false,targetSelector="",targetElement=null,hoverElement=null;
const status=t=>{const el=$("#auto-action-status");if(el)el.textContent=t};
function selectorFor(el){
 if(el.id)return "#"+CSS.escape(el.id);
 const parts=[];let node=el;
 while(node&&node.nodeType===1&&node!==frame.contentDocument.body){
  let part=node.tagName.toLowerCase();
  if(node.id){part+="#"+CSS.escape(node.id);parts.unshift(part);break}
  const parent=node.parentElement;
  if(parent){const same=[...parent.children].filter(x=>x.tagName===node.tagName);if(same.length>1)part+=":nth-of-type("+(same.indexOf(node)+1)+")"}
  parts.unshift(part);node=parent;
 }
 return parts.join(" > ");
}
function addMarkerStyle(){
 const d=frame.contentDocument;if(!d)return;
 if(!d.getElementById("mx-auto-action-style")){const st=d.createElement("style");st.id="mx-auto-action-style";st.textContent="html.mx-auto-action-picking,html.mx-auto-action-picking *{cursor:crosshair!important}.mx-auto-action-hover{outline:2px dashed #7c5cff!important;outline-offset:2px!important}.mx-auto-action-target{outline:3px solid #00c8ff!important;outline-offset:4px!important;box-shadow:0 0 0 6px #00c8ff44!important;position:relative!important;z-index:2147483000!important}";d.head.appendChild(st)}
}
function readout(text){const el=$("#auto-action-target-state");if(el)el.textContent=text}
function markTarget(){try{const d=frame.contentDocument;if(!d)return;addMarkerStyle();d.querySelectorAll(".mx-auto-action-target,.mx-auto-action-hover").forEach(n=>n.classList.remove("mx-auto-action-target","mx-auto-action-hover"));if(targetElement?.isConnected){targetElement.classList.add("mx-auto-action-target");readout(targetElement.tagName.toLowerCase()+(targetElement.id?"#"+targetElement.id:"")+" — selected")}else readout("No target selected")}catch(e){}}
function bindPreview(){
 try{const d=frame.contentDocument;if(!d?.body)return;addMarkerStyle();
  d.addEventListener("pointerdown",e=>{
   if(!picked)return;
   const el=e.target.closest("*");if(!el||el===d.documentElement||el===d.body)return;
   e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();
   picked=false;d.documentElement.classList.remove("mx-auto-action-picking");if(hoverElement)hoverElement.classList.remove("mx-auto-action-hover");hoverElement=null;targetElement=el;targetSelector=selectorFor(el);$("#auto-action-selector").value=targetSelector;
   const type=$("#auto-action-type");if(el.matches("input,textarea,select,[tabindex]:not([tabindex='-1'])"))type.value="focus";else if(el.tagName==="DETAILS")type.value="open-details";else type.value="scroll";
   markTarget();status("Trigger select ho gaya. Preview mein cyan outline se target dikh raha hai. Save karein ya Remove Saved Trigger dabayein.");
  },true);
  d.addEventListener("click",e=>{if(picked){e.preventDefault();e.stopPropagation();e.stopImmediatePropagation()}},true);
 }catch(e){status("Preview selection start nahi ho saka: "+e.message)}
}
function mode(open){
 panel.hidden=!open;tab.setAttribute("aria-pressed",String(open));document.body.classList.toggle("auto-action-workspace",open);
 if(open){picked=false;panel.scrollTop=0;requestAnimationFrame(()=>{if(frame.contentDocument?.readyState==="complete")bindPreview();});load();}
 else{picked=false;targetElement=null;document.querySelectorAll(".auto-action-workspace").forEach(n=>n.classList.remove("auto-action-workspace"));}
}
tab.addEventListener("click",()=>mode(panel.hidden));
$("#auto-action-back").addEventListener("click",()=>mode(false));
document.addEventListener("click",e=>{if(e.target.closest("#auto-action-tab,#auto-action-back"))return;if(e.target.closest("#flash-editor-tab,#music-admin-tab,#downloads-admin-tab,#logo-settings-tab,#design-studio-tab,#analytics-admin-tab,#social-admin-tab,#open-advanced-builder"))mode(false)},true);
$("#auto-action-pick").addEventListener("click",()=>{if(!frame.contentDocument?.body){status("Alag preview load hone ka wait karein.");return}picked=true;frame.contentDocument.documentElement.classList.add("mx-auto-action-picking");if(hoverElement)hoverElement.classList.remove("mx-auto-action-hover");hoverElement=null;status("CURSOR MODE ON: Preview ke kisi bhi element par point karke tap karein. Purple dashed outline hovered target ko dikhati hai.")});
$("#auto-action-clear").addEventListener("click",()=>{picked=false;targetElement=null;targetSelector="";$("#auto-action-selector").value="";frame.contentDocument?.documentElement.classList.remove("mx-auto-action-picking");markTarget();status("Current selection clear ho gaya. Saved trigger abhi remove nahi hua.")});
$("#auto-action-remove").addEventListener("click",async()=>{if(!hubCloud?.ready||!hubCloud.db||!hubCloud.auth?.currentUser){status("Admin login required.");return}try{await hubCloud.db.collection("siteConfig").doc("autoAction").delete();picked=false;targetElement=null;targetSelector="";$("#auto-action-selector").value="";$("#auto-action-enabled").checked=false;frame.contentDocument?.documentElement.classList.remove("mx-auto-action-picking");markTarget();readout("Trigger removed");status("Saved Trigger poori tarah remove ho gaya.")}catch(e){status("Remove failed: "+e.message)}});
frame.addEventListener("load",()=>{if(!panel.hidden){bindPreview();status("Alag User Panel preview ready hai. Select Trigger dabayein.")}});
async function load(){if(!window.hubCloud?.ready||!hubCloud.auth||!hubCloud.db)return;status("Saved setting load ho rahi hai…");try{const snap=await hubCloud.db.collection("siteConfig").doc("autoAction").get(),data=snap.data()||{};targetSelector=String(data.selector||"");$("#auto-action-selector").value=targetSelector;targetElement=null;try{targetElement=targetSelector?frame.contentDocument.querySelector(targetSelector):null}catch(e){}markTarget();$("#auto-action-type").value=["focus","scroll","open-details"].includes(data.action)?data.action:"focus";$("#auto-action-enabled").checked=data.enabled===true;status(data.enabled?"Saved auto action enabled hai.":"Auto action abhi disabled hai.")}catch(e){status("Load failed: "+e.message)}}
function safeConfig(){const action=$("#auto-action-type").value,el=targetElement;if(!targetSelector)throw Error("Pehle alag preview se target select karein.");if(action==="focus"&&(!el||!el.matches("input,textarea,select,[tabindex]:not([tabindex='-1'])")))throw Error("Focus action ke liye input/search/select field select karein.");if(action==="open-details"&&(!el||el.tagName!=="DETAILS"))throw Error("Open details action ke liye details section select karein.");return{schemaVersion:1,selector:targetSelector,action,enabled:true,updatedAt:firebase.firestore.FieldValue.serverTimestamp()}}
async function save(enabled){const b=$("#auto-action-save");if(!window.hubCloud?.ready||!hubCloud.db||!hubCloud.auth||!hubCloud.auth.currentUser){status("Admin login required.");return}try{b.disabled=true;const ref=hubCloud.db.collection("siteConfig").doc("autoAction");if(!enabled){await ref.set({enabled:false,updatedAt:firebase.firestore.FieldValue.serverTimestamp()},{merge:true});$("#auto-action-enabled").checked=false;status("Auto action disabled aur verify ho gaya.");return}$("#auto-action-enabled").checked=true;const config=safeConfig();await ref.set(config);const check=await ref.get(),data=check.data()||{};if(data.selector!==config.selector||data.action!==config.action||data.enabled!==true)throw Error("Firestore verification mismatch.");status("Auto action save aur verify ho gaya.")}catch(e){status("Save failed: "+e.message)}finally{b.disabled=false}}
$("#auto-action-save").addEventListener("click",()=>save($("#auto-action-enabled").checked));$("#auto-action-disable").addEventListener("click",()=>save(false));
if(!panel.hidden)mode(true);
})();