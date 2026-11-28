(()=>{"use strict";
const $=id=>document.getElementById(id),runBtn=$("run-admin-diagnostics"),reportBtn=$("download-admin-report"),shotsBtn=$("download-admin-screenshots"),status=$("admin-diagnostics-status"),results=$("admin-diagnostics-results");
let lastReport=null,lastShots=[];
const checks=[],errors=[],repairs=[];
function clean(value){return String(value??"").replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\\.[A-Z]{2,}/gi,"[email]").replace(/AIza[0-9A-Za-z_-]{20,}/g,"[redacted-key]").slice(0,500)}
function add(name,state,detail){checks.push({name,state:state===true?"PASS":state===false?"FAIL":state,detail:clean(detail)});}
function render(){results.innerHTML="";for(const c of checks){const item=document.createElement("div");item.className="admin-diagnostic-item";const b=document.createElement("b"),s=document.createElement("small");b.textContent=(c.state==="PASS"?"✓ ":c.state==="WARN"?"! ":"✕ ")+c.name;s.textContent=c.detail;item.append(b,s);results.append(item)}}
function visible(el){if(!el||!el.isConnected||el.hidden||el.closest("[hidden]"))return false;const w=el.ownerDocument?.defaultView,cs=w?.getComputedStyle(el);return !!cs&&cs.display!=="none"&&cs.visibility!=="hidden"&&Number(cs.opacity)!==0&&el.getClientRects().length>0}
function waitImage(img,ms=2200){return new Promise(resolve=>{if(img.complete){resolve();return}let done=false;const finish=()=>{if(done)return;done=true;img.removeEventListener("load",finish);img.removeEventListener("error",finish);resolve()};img.addEventListener("load",finish,{once:true});img.addEventListener("error",finish,{once:true});setTimeout(finish,ms)})}
async function repairPreviewImages(doc){
 const imgs=[...(doc?.images||[])].filter(img=>visible(img)&&!!(img.currentSrc||img.src));
 const broken=[];
 for(const img of imgs){await waitImage(img,1200);if(!img.complete||img.naturalWidth===0)broken.push(img)}
 const details=[];
 for(const img of broken){const src=img.currentSrc||img.src;let outcome="Retry failed";try{img.src=src;await waitImage(img,2200);if(img.complete&&img.naturalWidth>0)outcome="Recovered after retry"}catch(e){outcome="Retry error: "+clean(e.message||e)}details.push({alt:clean(img.alt),src:clean(src),outcome});repairs.push({type:"Preview image retry",target:clean(src),result:outcome})}
 return {checked:imgs.length,brokenBefore:broken.length,details,remaining:broken.filter(img=>!img.complete||img.naturalWidth===0)};
}
async function script(url){return new Promise((resolve,reject)=>{const s=document.createElement("script");s.src=url;s.onload=resolve;s.onerror=()=>reject(Error("Screenshot library load failed"));document.head.append(s)})}
function download(blob,name){const a=document.createElement("a"),url=URL.createObjectURL(blob);a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)}
async function capture(target,label){if(!window.html2canvas)await script("https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js");const canvas=await window.html2canvas(target,{backgroundColor:"#0b1020",scale:Math.min(1.5,window.devicePixelRatio||1),useCORS:true,logging:false,windowWidth:target.scrollWidth||window.innerWidth,windowHeight:target.scrollHeight||window.innerHeight});return new Promise(resolve=>canvas.toBlob(blob=>resolve(blob?{name:label+".png",blob}:null),"image/png"))}
async function run(){
 runBtn.disabled=true;reportBtn.disabled=true;shotsBtn.disabled=true;checks.length=0;errors.length=0;repairs.length=0;lastShots=[];status.textContent="Full check + safe auto-fix chal raha hai…";
 const started=new Date().toISOString(),app=$("admin-app"),user=window.hubCloud?.auth?.currentUser,uid=window.ADMIN_UID;
 add("Admin authentication",!!(user&&uid&&user.uid===uid),user&&uid&&user.uid===uid?"Authorized admin session active.":"Admin session missing or not authorized.");
 add("Firebase initialization",!!(window.hubCloud?.ready&&window.hubCloud?.db),window.hubCloud?.ready?"Firebase client initialized.":"Firebase client not ready.");
 const frame=$("site-preview");let frameDoc=frame?.contentDocument;
 if(!frameDoc?.body&&frame){try{frame.contentWindow.location.reload();await new Promise(resolve=>{let done=false;const finish=()=>{if(done)return;done=true;frame.removeEventListener("load",finish);resolve()};frame.addEventListener("load",finish,{once:true});setTimeout(finish,6500)})}catch(e){}frameDoc=frame.contentDocument}
 add("Website preview",!!(frameDoc?.body),frameDoc?.body?"Preview iframe loaded and same-origin access available.":"Preview iframe not loaded or inaccessible.");
 const required=["save","publish","logout","site-preview","fs-save","site-logo-save","design-studio-tab","analytics-admin-tab","open-advanced-builder","run-admin-diagnostics"];
 const missing=required.filter(id=>!$(id));add("Core controls",missing.length===0,missing.length?"Missing IDs: "+missing.join(", "):required.length+" key controls found.");
 const sections=["flash-editor-panel","logo-settings-panel","design-studio","analytics-admin","advanced-builder","downloads-admin","social-admin"];
 const absent=sections.filter(id=>!$(id));add("Admin workspaces",absent.length===0,absent.length?"Missing sections: "+absent.join(", "):sections.length+" workspace sections found.");
 const styles=[...document.styleSheets].map(s=>s.href).filter(Boolean),localStyles=styles.filter(h=>h.startsWith(location.origin));add("Stylesheets",localStyles.length>=2,localStyles.length+" same-origin stylesheets attached.");
 if(window.hubCloud?.db&&user&&uid&&user.uid===uid){
  for(const [label,path] of [["Public site settings","siteConfig/public"],["Flash logo settings","siteConfig/flashLogo"]]){
   try{const [col,id]=path.split("/"),snap=await window.hubCloud.db.collection(col).doc(id).get();add(label,true,snap.exists?"Read permission OK; document exists.":"Read permission OK; document not created yet.");}
   catch(e){add(label,false,clean(e.code||e.message||e));}
  }
  try{await window.hubCloud.db.collection("downloads").limit(1).get();add("Downloads read access",true,"Read-only query succeeded.");}catch(e){add("Downloads read access",false,clean(e.code||e.message||e));}
  try{await window.hubCloud.db.collection("analyticsEvents").limit(1).get();add("Analytics read access",true,"Admin read-only query succeeded.");}catch(e){add("Analytics read access",false,clean(e.code||e.message||e));}
 }else add("Firestore permission probes",false,"Skipped: authorized admin session is required.");
 const visibleApp=app&&!app.hidden;add("Admin app visibility",!!visibleApp,visibleApp?"Admin workspace is visible.":"Admin workspace is hidden.");
 const imageResult=await repairPreviewImages(frameDoc);
 add("Preview images",imageResult.remaining.length===0,imageResult.checked+" visible image(s) checked; "+imageResult.brokenBefore+" broken before retry; "+imageResult.remaining.length+" still broken after safe retry.");
 const failedResources=performance.getEntriesByType("resource").filter(e=>e.name.startsWith(location.origin)&&e.duration===0);add("Resource timing",true,failedResources.length+" same-origin resource(s) have zero duration (browser timing signal only).");
 try{if(visibleApp){const shot=await capture(app,"admin-panel");if(shot)lastShots.push(shot)}if(frameDoc?.body){const shot=await capture(frameDoc.body,"website-preview");if(shot)lastShots.push(shot)}add("Screenshots",lastShots.length>0,lastShots.length+" screenshot(s) captured.");}catch(e){add("Screenshots",false,clean(e.message||e));}
 add("Runtime errors",errors.length===0,errors.length?errors.length+" browser error(s): "+errors.slice(0,5).join(" | "):"No browser errors detected since diagnostics loaded.");
 lastReport={title:"MY DOWNLOAD HUB Admin Health Check + Safe Auto-Fix",startedAt:started,finishedAt:new Date().toISOString(),note:"Safe auto-fix only retries visibly broken preview images and reloads an unavailable preview frame. It does not edit, delete, publish, or overwrite website content/settings.",checks,repairs,brokenImages:imageResult.details};
 render();const failed=checks.filter(c=>c.state==="FAIL").length,warn=checks.filter(c=>c.state==="WARN").length;status.textContent="Complete: "+(checks.length-failed-warn)+" passed, "+failed+" failed, "+warn+" warning(s). Safe repairs attempted: "+repairs.length+". Download report for exact details.";
 reportBtn.disabled=false;shotsBtn.disabled=lastShots.length===0;runBtn.disabled=false;
}
runBtn.addEventListener("click",()=>run().catch(e=>{status.textContent="Diagnostic failed: "+clean(e.message||e);runBtn.disabled=false}));
reportBtn.addEventListener("click",()=>{if(!lastReport)return;download(new Blob([JSON.stringify(lastReport,null,2)],{type:"application/json"}),"admin-health-report.json")});
shotsBtn.addEventListener("click",()=>lastShots.forEach(s=>download(s.blob,s.name)));
window.addEventListener("error",e=>{if(e.target&&e.target!==window){const src=e.target.src||e.target.href||e.target.tagName||"resource";errors.push("Resource failed: "+clean(String(src).split("/").pop()));}else errors.push(clean(e.message||"Script error"));},true);
window.addEventListener("unhandledrejection",e=>errors.push("Unhandled promise: "+clean(e.reason?.message||e.reason||"unknown")));
})();