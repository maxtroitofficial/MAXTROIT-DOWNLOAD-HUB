(()=>{"use strict";
const $=id=>document.getElementById(id),runBtn=$("run-admin-diagnostics"),reportBtn=$("download-admin-report"),shotsBtn=$("download-admin-screenshots"),status=$("admin-diagnostics-status"),results=$("admin-diagnostics-results");
let lastReport=null,lastShots=[];
const checks=[],errors=[];
function clean(value){return String(value??"").replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\\.[A-Z]{2,}/gi,"[email]").replace(/AIza[0-9A-Za-z_-]{20,}/g,"[redacted-key]").slice(0,500)}
function add(name,state,detail){checks.push({name,state:state===true?"PASS":state===false?"FAIL":state,detail:clean(detail)});}
function render(){results.innerHTML="";for(const c of checks){const item=document.createElement("div");item.className="admin-diagnostic-item";const b=document.createElement("b"),s=document.createElement("small");b.textContent=(c.state==="PASS"?"✓ ":c.state==="WARN"?"! ":"✕ ")+c.name;s.textContent=c.detail;item.append(b,s);results.append(item)}}
async function script(url){return new Promise((resolve,reject)=>{const s=document.createElement("script");s.src=url;s.onload=resolve;s.onerror=()=>reject(Error("Screenshot library load failed"));document.head.append(s)})}
function download(blob,name){const a=document.createElement("a"),url=URL.createObjectURL(blob);a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)}
async function capture(target,label){if(!window.html2canvas)await script("https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js");const canvas=await window.html2canvas(target,{backgroundColor:"#0b1020",scale:Math.min(1.5,window.devicePixelRatio||1),useCORS:true,logging:false,windowWidth:target.scrollWidth||window.innerWidth,windowHeight:target.scrollHeight||window.innerHeight});return new Promise(resolve=>canvas.toBlob(blob=>resolve(blob?{name:label+".png",blob}:null),"image/png"))}
async function run(){
runBtn.disabled=true;reportBtn.disabled=true;shotsBtn.disabled=true;checks.length=0;errors.length=0;lastShots=[];status.textContent="Checks chal rahe hain…";
const started=new Date().toISOString(),app=$("admin-app"),user=window.hubCloud?.auth?.currentUser,uid=window.ADMIN_UID;
add("Admin authentication",!!(user&&uid&&user.uid===uid),user&&uid&&user.uid===uid?"Authorized admin session active.":"Admin session missing or not authorized.");
add("Firebase initialization",!!(window.hubCloud?.ready&&window.hubCloud?.db),window.hubCloud?.ready?"Firebase client initialized.":"Firebase client not ready.");
const frame=$("site-preview"),frameDoc=frame?.contentDocument;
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
}else{add("Firestore permission probes",false,"Skipped: authorized admin session is required.");}
const visible=app&&!app.hidden;add("Admin app visibility",!!visible,visible?"Admin workspace is visible.":"Admin workspace is hidden.");
const brokenImages=[...(frameDoc?.images||[])].filter(img=>img.src&&!img.complete||img.complete&&img.naturalWidth===0);add("Preview images",brokenImages.length===0,brokenImages.length?brokenImages.length+" broken/incomplete image(s) found.":"No broken preview images detected.");
const failedResources=performance.getEntriesByType("resource").filter(e=>e.name.startsWith(location.origin)&&e.duration===0);add("Resource timing",true,failedResources.length+" same-origin resource(s) have zero duration (browser timing signal only).");
try{if(visible){const shot=await capture(app,"admin-panel");if(shot)lastShots.push(shot)}if(frameDoc?.body){const shot=await capture(frameDoc.body,"website-preview");if(shot)lastShots.push(shot)}add("Screenshots",lastShots.length>0,lastShots.length+" screenshot(s) captured.");}catch(e){add("Screenshots",false,clean(e.message||e));}add("Runtime errors",errors.length===0,errors.length?errors.length+" browser error(s): "+errors.slice(0,5).join(" | "):"No browser errors detected since diagnostics loaded.");
lastReport={title:"MY DOWNLOAD HUB Admin Health Check",startedAt:started,finishedAt:new Date().toISOString(),note:"Read-only diagnostic. No content or settings were changed.",checks};
render();const failed=checks.filter(c=>c.state==="FAIL").length,warn=checks.filter(c=>c.state==="WARN").length;status.textContent="Check complete: "+(checks.length-failed-warn)+" passed, "+failed+" failed, "+warn+" warning(s). Review results and download files.";
reportBtn.disabled=false;shotsBtn.disabled=lastShots.length===0;runBtn.disabled=false;
}
runBtn.addEventListener("click",()=>run().catch(e=>{status.textContent="Diagnostic failed: "+clean(e.message||e);runBtn.disabled=false}));
reportBtn.addEventListener("click",()=>{if(!lastReport)return;download(new Blob([JSON.stringify(lastReport,null,2)],{type:"application/json"}),"admin-health-report.json")});
shotsBtn.addEventListener("click",()=>lastShots.forEach(s=>download(s.blob,s.name)));
window.addEventListener("error",e=>{if(e.target&&e.target!==window){const src=e.target.src||e.target.href||e.target.tagName||"resource";errors.push("Resource failed: "+clean(String(src).split("/").pop()));}else errors.push(clean(e.message||"Script error"));},true);window.addEventListener("unhandledrejection",e=>errors.push("Unhandled promise: "+clean(e.reason?.message||e.reason||"unknown")));
})();