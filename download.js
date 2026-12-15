const id=new URLSearchParams(location.search).get("id");
const title=document.querySelector("#title"),description=document.querySelector("#description"),link=document.querySelector("#download"),error=document.querySelector("#error");

async function applyBrandLogo(){
 const mark=document.querySelector(".brand-mark");
 if(!mark)return;
 const showFallback=()=>{mark.textContent="M";mark.style.visibility="visible";};
 if(!window.hubCloud?.ready){showFallback();return;}
 try{
  const [publicSnap,logoSnap]=await Promise.all([
   hubCloud.db.collection("siteConfig").doc("public").get(),
   hubCloud.db.collection("siteConfig").doc("publicLogo").get()
  ]);
  const publicData=publicSnap.exists?publicSnap.data()||{}:{};
  const logoData=logoSnap.exists?logoSnap.data()||{}:{};
  const logo=String(Object.prototype.hasOwnProperty.call(logoData,"logo")?logoData.logo:(publicData.logo||""));
  if(!/^(https:\/\/|data:image\/)/i.test(logo)){showFallback();return;}
  const img=new Image();
  img.alt="MAXTROIT OFFICIAL";
  img.onload=()=>{mark.replaceChildren(img);mark.style.visibility="visible";};
  img.onerror=showFallback;
  img.src=logo;
 }catch(e){console.warn("MAXTROIT brand logo could not load on download page:",e);showFallback();}
}

async function findItem(){
 if(!id) return null;
 if(!window.hubCloud?.ready) throw new Error("Cloud database is not connected.");
 if(id==="__unlock_link_settings__"){const snap=await hubCloud.db.collection("siteConfig").doc("unlockLinkSettings").get();const settings=snap.exists?snap.data():null;const url=String(settings?.destinationUrl||"");if(settings?.enabled===false||!/^https:\/\//i.test(url))return null;return {id,title:"Your Download",description:"Complete the steps below to access your download link.",category:"Other",url,isPublished:true,_virtualUnlockSettings:true};}
 const d=await hubCloud.db.collection("downloads").doc(id).get();
 if(d.exists){const item={id:d.id,...d.data()};const hasMain=typeof item.url==="string"&&/^https?:\/\//i.test(item.url.trim());const hasExtra=Array.isArray(item.downloadLinks)&&item.downloadLinks.some(v=>v&&String(v.label||"").trim()&&/^https:\/\//i.test(String(v.url||"").trim()));if(hasMain||hasExtra)return item;}
 // A stale/removed download ID should still open the admin-configured unlock page when one is saved.
 const settingsSnap=await hubCloud.db.collection("siteConfig").doc("unlockLinkSettings").get();
 const settings=settingsSnap.exists?settingsSnap.data():null;
 const fallbackUrl=String(settings?.destinationUrl||"");
 if(settings?.enabled!==false&&/^https:\/\//i.test(fallbackUrl))return {id,title:"Your Download",description:"Complete the steps below to access your download link.",category:"Other",url:fallbackUrl,isPublished:true,_virtualUnlockSettings:true};
 return null;
}
function actionIcon(task){const platform=String(task?.platform||"").toLowerCase();const icons={"youtube":"youtube","instagram":"instagram","facebook":"facebook","telegram":"telegram","whatsapp":"whatsapp","discord":"discord","x-twitter":"x-twitter","snapchat":"snapchat","website":"globe","other":"link"};const brand=icons[platform]||(()=>{const s=String(task?.title||"").toLowerCase();return s.includes("youtube")||s.includes("subscribe")?"youtube":s.includes("instagram")?"instagram":s.includes("facebook")?"facebook":s.includes("telegram")?"telegram":s.includes("whatsapp")?"whatsapp":s.includes("discord")?"discord":"x-twitter"})();const solid=brand==="globe"||brand==="link";return '<i class="'+(solid?"fa-solid":"fa-brands")+' fa-'+brand+'" aria-hidden="true"></i>'}
function socialButtonLabel(task){
 const raw=String(task?.url||"").trim(),given=String(task?.title||"").trim();
 if(given&&!/^https?:\/\//i.test(given)){const normal={"Remove instagram like":"Instagram Follow","Remove facebook follow":"Facebook Follow","Remove telegram join":"Telegram Join"};return normal[given]||given;}
 try{
  const host=new URL(raw).hostname.toLowerCase().replace(/^www\./,"");
  if(host.includes("youtube")||host==="youtu.be")return "Open YouTube";
  if(host.includes("instagram"))return "Open Instagram";
  if(host.includes("facebook")||host==="fb.watch")return "Open Facebook";
  if(host.includes("t.me")||host.includes("telegram"))return "Join Telegram";
  if(host.includes("whatsapp"))return "Open WhatsApp Channel";
  
  if(host.includes("discord"))return "Join Discord";
  if(host==="x.com"||host.includes("twitter"))return "Open X / Twitter";
  return "Open Social Link";
 }catch(e){return "Open Social Link"}
}
function previewEmbedUrl(raw){try{const u=new URL(raw);if(u.protocol!=="https:")return "";const host=u.hostname.toLowerCase().replace(/^www\./,"");let id=(()=>{if(u.hostname==="youtu.be")return u.pathname.split("/").filter(Boolean)[0]||"";if(["youtube.com","www.youtube.com","m.youtube.com","youtube-nocookie.com","www.youtube-nocookie.com"].includes(u.hostname)){if(u.pathname==="/watch")return u.searchParams.get("v")||"";const m=u.pathname.match(/^\/(embed|shorts|live)\/([^/?]+)/);return m?m[2]:""}return ""})();if(id)return "https://www.youtube-nocookie.com/embed/"+encodeURIComponent(id)+"?controls=1&mute=0&playsinline=1";if(host==="soundcloud.com"||host==="on.soundcloud.com"||host==="m.soundcloud.com"){return "https://w.soundcloud.com/player/?url="+encodeURIComponent(u.href)+"&auto_play=false&hide_related=true&show_comments=false&show_user=true&show_reposts=false&visual=true"}if(host==="instagram.com"){const m=u.pathname.match(/^\/(p|reel|tv)\/([^/?#]+)/);if(m)return "https://www.instagram.com/"+m[1]+"/"+encodeURIComponent(m[2])+"/embed/"}if(host==="tiktok.com"||host==="m.tiktok.com"){const m=u.pathname.match(/\/@[^/]+\/(video|photo)\/(\d+)/);if(m&&m[1]==="video")return "https://www.tiktok.com/embed/v2/"+m[2]}if(host==="facebook.com"||host==="m.facebook.com"||host==="fb.watch"){if(/\/(watch|reel|videos)\b/.test(u.pathname)||host==="fb.watch")return "https://www.facebook.com/plugins/video.php?href="+encodeURIComponent(u.href)+"&show_text=false&width=560"}if(host==="vimeo.com"){const m=u.pathname.match(/\/(\d+)/);if(m)return "https://player.vimeo.com/video/"+m[1]}if(host==="dailymotion.com"||host==="dai.ly"){const m=host==="dai.ly"?u.pathname.match(/^\/([^/?]+)/):u.pathname.match(/\/video\/([^_/?]+)/);if(m)return "https://www.dailymotion.com/embed/video/"+m[1]}if(host==="streamable.com"){const m=u.pathname.match(/^\/([a-zA-Z0-9]+)/);if(m)return "https://streamable.com/e/"+m[1]}if(host==="drive.google.com"){const m=u.pathname.match(/\/file\/d\/([^/]+)/);if(m)return "https://drive.google.com/file/d/"+m[1]+"/preview"}if(host==="twitch.tv"){const c=u.pathname.match(/\/clip\/([^/?]+)/);if(c)return "https://clips.twitch.tv/embed?clip="+c[1]+"&parent=d-hub.web.app";const v=u.pathname.match(/^\/videos\/(\d+)/);if(v)return "https://player.twitch.tv/?video="+v[1]+"&parent=d-hub.web.app"}return u.href}catch(e){return ""}}async function showDownloadPreview(item){const host=document.querySelector("#download-preview");if(!host)return;let node=null;const raw=item.previewVideo||item.youtubeUrl||"";if(raw&&/^https:\/\//i.test(raw)){if(item.previewVideo&&/\.(mp4|webm|ogg|m4v)(\?|#|$)/i.test(raw)){node=document.createElement("video");node.src=raw;node.controls=true;node.playsInline=true;node.preload="metadata";if(item.thumbnail)node.poster=item.thumbnail}else{const src=previewEmbedUrl(raw);if(src){node=document.createElement("iframe");node.src=src;node.title="External video preview";node.allow="accelerometer; autoplay; encrypted-media; picture-in-picture; web-share";node.allowFullscreen=true;node.referrerPolicy="strict-origin-when-cross-origin"}}}if(node){host.replaceChildren(node);host.hidden=false}else host.hidden=true}
(async()=>{
 await applyBrandLogo();
 try{
  const item=await findItem();
  const mainUrl=String(item?.url||"").trim();
  const hasExtra=Array.isArray(item?.downloadLinks)&&item.downloadLinks.some(v=>v&&String(v.label||"").trim()&&/^https:\/\//i.test(String(v.url||"").trim()));
  if(!item||(!/^https?:\/\//i.test(mainUrl)&&!hasExtra)){location.replace("./index.html#collection");return;}
  const parsed=mainUrl?new URL(mainUrl):null;
  if(parsed&&!["http:","https:"].includes(parsed.protocol)) throw new Error("Invalid download link.");
  title.textContent=item.title||"Download";
  await showDownloadPreview(item);
  description.textContent=item.description||"";
  if(parsed){link.href=parsed.href;link.hidden=true;link.style.display="none";}
  document.title=(item.title||"Download")+" · MAXTROIT OFFICIAL";
  await showViewDetailsGate(parsed?parsed.href:"",item);
 }catch(e){
  console.error("Download details:",e);
  title.textContent="Download unavailable";
  description.hidden=true;
  error.hidden=false;
 }
})();

async function showViewDetailsGate(finalUrl,item={}){
 const host=document.createElement("section");host.id="view-details-unlock";host.className="view-details-unlock";
 const style=document.createElement("style");
 style.textContent='.view-details-unlock{margin:28px 0 18px;padding:22px;border:1px solid rgba(177,115,255,.32);border-radius:20px;background:linear-gradient(145deg,rgba(40,24,75,.72),rgba(13,18,38,.94));box-shadow:0 16px 45px rgba(0,0,0,.22);text-align:center}.vdu-shield{width:54px;height:54px;margin:0 auto 12px;display:grid;place-items:center;border-radius:18px;background:rgba(34,197,94,.14);color:#4ade80;font-size:28px}.view-details-unlock h2{margin:0 0 8px;font-size:1.35rem}.view-details-unlock p{margin:8px 0;color:var(--muted,#aab2ca);line-height:1.6}.vdg-timer{font-size:clamp(2rem,8vw,3rem);font-weight:800;letter-spacing:.04em;margin:16px 0;color:var(--text,#fff)}.vdu-actions{display:grid;grid-template-columns:1fr;gap:11px;margin:20px 0}.vdu-step{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:58px;padding:12px 15px;border:1px solid rgba(255,255,255,.13);border-radius:13px;background:rgba(255,255,255,.045);color:#fff;text-decoration:none;text-align:left;font-weight:750}.vdu-icon{display:inline-grid;place-items:center;min-width:25px;width:25px;font-size:20px}.vdu-step:after{content:"↗";font-size:18px;color:#c4b5fd}.vdu-step.is-done{border-color:rgba(34,197,94,.65);background:rgba(34,197,94,.1)}.vdu-step.is-done:after{content:"✓";color:#4ade80;font-size:21px}.vdu-step-status{margin-left:auto;color:#c4b5fd;font-size:18px;font-weight:800}.vdu-step.is-checking .vdu-step-status{font-size:0;width:18px;height:18px;border:2px solid rgba(255,255,255,.25);border-top-color:#a78bfa;border-radius:50%;animation:vdu-spin .7s linear infinite}.vdu-step.is-checking{border-color:rgba(167,139,250,.7)}@keyframes vdu-spin{to{transform:rotate(360deg)}}.vdu-progress{height:9px;margin:10px 0 6px;border-radius:99px;background:rgba(255,255,255,.12);overflow:hidden}.vdu-progress span{display:block;width:0;height:100%;border-radius:inherit;background:linear-gradient(90deg,#22c55e,#86efac);transition:width .2s}.vdu-count{font-size:.9rem;font-weight:750;color:#fff!important}.vdg-main-button{display:block;width:100%;min-height:58px;margin-top:14px;padding:16px 22px;border:0;border-radius:14px;background:linear-gradient(100deg,#16a34a,#22c55e);color:#fff;font-size:1.08rem;font-weight:800;text-align:center;cursor:pointer;text-decoration:none}.vdg-main-button:disabled{opacity:.45;cursor:not-allowed}.vdg-note{font-size:.82rem!important}@media(min-width:560px){.vdu-actions{grid-template-columns:1fr 1fr}.vdu-step{min-height:66px}}';
 document.head.appendChild(style);
 const originalLinkHost=document.createElement("section");originalLinkHost.className="vdu-original-download-link";originalLinkHost.hidden=true;originalLinkHost.style.cssText="display:none;grid-template-columns:1fr;gap:8px;margin:22px 0 8px;text-align:left";
 const originalLinkHeading=document.createElement("h3");originalLinkHeading.textContent="Download Link";originalLinkHeading.style.cssText="margin:0 0 4px;font-size:1.08rem;color:#fff;text-align:left";
 originalLinkHost.append(originalLinkHeading,link);
 link.textContent="Get Download Link ↗";link.style.marginTop="0";
 const allLinksHost=document.createElement("section");allLinksHost.className="vdu-all-links";allLinksHost.hidden=true;
 allLinksHost.style.cssText="display:none;grid-template-columns:1fr;gap:10px;margin:22px 0 8px;text-align:left";
 const linksHeading=document.createElement("h3");linksHeading.textContent="All Links";linksHeading.style.cssText="margin:0 0 4px;font-size:1.08rem;color:#fff;text-align:left";
 const linksDescription=document.createElement("p");linksDescription.textContent="Choose any additional file or version. Each link opens separately.";linksDescription.style.cssText="margin:0 0 8px;text-align:left";
 allLinksHost.append(linksHeading,linksDescription);
 let allLinks=[];
 const showAllLinks=async()=>{message.textContent="Loading your download links…";try{const fresh=await hubCloud.db.collection("downloads").doc(String(item.id||id)).get();const latest=fresh.exists?fresh.data()||{}:item;const raw=Array.isArray(latest.downloadLinks)?latest.downloadLinks:Array.isArray(latest.allLinks)?latest.allLinks:[];allLinks=raw.map(v=>({label:String(v?.label||v?.name||v?.title||"").trim(),url:String(v?.url||v?.link||"").trim()})).filter(v=>v.label&&/^https?:\/\//i.test(v.url));allLinksHost.replaceChildren(linksHeading,linksDescription);allLinks.forEach((entry,index)=>{const card=document.createElement("div");card.className="vdu-link-card";card.style.cssText="display:grid;grid-template-columns:1fr;gap:4px;padding:12px 0 8px;text-align:left";const label=document.createElement("h4");label.className="vdu-link-label";label.textContent=entry.label;label.style.cssText="margin:0;color:#fff;font-size:1rem;font-weight:800;text-align:left";const a=document.createElement("a");a.className="vdg-main-button vdu-download-link";a.href=entry.url;a.target="_blank";a.rel="noopener noreferrer";a.textContent="Open Link ↗";a.setAttribute("aria-label","Open "+entry.label+" download link "+(index+1));card.append(label,a);allLinksHost.append(card)});const hasOriginal=!!destinationUrl;originalLinkHeading.textContent=String(config.destinationLabel||"Download Link").trim()||"Download Link";originalLinkHost.hidden=!hasOriginal;originalLinkHost.style.display=hasOriginal?"grid":"none";if(hasOriginal){link.hidden=false;link.style.display="block";link.href=destinationUrl}allLinksHost.hidden=!allLinks.length;allLinksHost.style.display=allLinks.length?"grid":"none";heading.textContent="Steps Completed";message.textContent=(hasOriginal||allLinks.length)?"Your download links are shown separately below. Choose the one you need.":"Steps completed, but no download links were found in this post. Please check the saved All Links for this download.";}catch(error){console.error("Could not reload this post's All Links:",error);message.textContent="Could not load the saved download links. Please refresh and try again."}};
 const shield=document.createElement("div");shield.className="vdu-shield";shield.textContent="✓";shield.setAttribute("aria-hidden","true");
 const heading=document.createElement("h2");heading.textContent="Complete Steps to Unlock";
 const timer=document.createElement("div");timer.className="vdg-timer";timer.setAttribute("aria-live","polite");
 const message=document.createElement("p");message.setAttribute("role","status");
 const action=document.createElement("button");action.type="button";action.className="vdg-main-button";action.hidden=true;
 const tasksHost=document.createElement("div");tasksHost.className="vdu-actions";tasksHost.hidden=true;
 const count=document.createElement("p");count.className="vdu-count";count.textContent="Steps Completed 0/0";count.hidden=true;
 const progress=document.createElement("div");progress.className="vdu-progress";progress.hidden=true;
 const progressFill=document.createElement("span");progress.append(progressFill);
 host.append(shield,heading,timer,message,action,tasksHost,count,progress,originalLinkHost,allLinksHost);const pageMain=document.querySelector("main")||document.body;pageMain.append(host);
 let config={enabled:true,timerMinutes:1,tasks:[]};
 try{if(window.hubCloud?.ready){const snap=await hubCloud.db.collection("siteConfig").doc("public").get();const saved=snap.exists?snap.data()?.viewDetailsGate:null;if(saved&&typeof saved==="object")config={...config,...saved}}}catch(e){console.warn("View Details unlock settings unavailable:",e)}
 // Link Management System actions are the site-wide default. Per-download gate settings remain higher priority.
 try{if(window.hubCloud?.ready){const snap=await hubCloud.db.collection("siteConfig").doc("unlockLinkSettings").get();const saved=snap.exists?snap.data():null;if(saved&&Array.isArray(saved.tasks)&&saved.tasks.length){config={...config,enabled:saved.enabled!==false,tasks:saved.tasks};if(typeof saved.destinationUrl==="string"&&/^https:\/\//i.test(saved.destinationUrl))config.destinationUrl=saved.destinationUrl}}}catch(e){console.warn("Link Management System settings unavailable:",e)}
 if(item.viewDetailsGate&&typeof item.viewDetailsGate==="object")config={...config,...item.viewDetailsGate};
 const tasks=Array.isArray(config.tasks)?config.tasks.filter(t=>t&&t.enabled!==false&&typeof t.title==="string"&&/^https:\/\//i.test(String(t.url||""))):[];
 const destinationUrl=(()=>{try{const raw=String(config.destinationUrl||"").trim();if(!raw)return "";const u=new URL(raw);return u.protocol==="https:"?u.href:""}catch(e){return ""}})();
 const showSteps=()=>{
  timer.hidden=true;action.hidden=true;message.textContent="Tap each social button to complete its step.";tasksHost.hidden=false;tasksHost.replaceChildren();count.hidden=false;progress.hidden=false;
  const completed=new Set(),pending=new Map();
  let leftForSocial=false,returnCheckTimer=null;
  const showChecking=button=>{
   button.classList.add("is-checking");button.setAttribute("aria-busy","true");
   const status=button.querySelector(".vdu-step-status");if(status)status.textContent="Checking…";
  };
  const finishPending=()=>{
   if(!leftForSocial||document.visibilityState==="hidden"||pending.size===0)return;
   leftForSocial=false;
   if(returnCheckTimer)clearTimeout(returnCheckTimer);
   returnCheckTimer=setTimeout(()=>{
    for(const [index,button] of pending){
     completed.add(index);button.classList.remove("is-checking");button.classList.add("is-done");
     button.removeAttribute("aria-busy");button.setAttribute("aria-label",socialButtonLabel(tasks[index])+" completed");
     const status=button.querySelector(".vdu-step-status");if(status)status.textContent="✓";
    }
    pending.clear();message.textContent="Returned successfully. Step status updated.";updateProgress();
   },750);
  };
  document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="hidden"){leftForSocial=true;if(returnCheckTimer)clearTimeout(returnCheckTimer)}else finishPending()});
  window.addEventListener("focus",finishPending);
  window.addEventListener("pageshow",finishPending);
  tasks.forEach((task,index)=>{
   const button=document.createElement("a");button.className="vdu-step";button.href=task.url;button.target="_blank";button.rel="noopener noreferrer";
   const label=socialButtonLabel(task);const icon=document.createElement("span");icon.className="vdu-icon";icon.innerHTML=actionIcon(task);const text=document.createElement("span");text.textContent=label;const status=document.createElement("span");status.className="vdu-step-status";status.textContent="↗";button.append(icon,text,status);
   button.addEventListener("click",()=>{
    if(completed.has(index)||pending.has(index))return;
    pending.set(index,button);showChecking(button);
    message.textContent="Social app kholkar wapas aao. Wapas aane par step check hoga.";
    // The click only opens the destination; completion is recorded after the visitor returns.
   });
   tasksHost.append(button);
  });
  let linksUnlockStarted=false;
  async function updateProgress(){
   const done=completed.size,total=tasks.length;count.textContent="Steps Completed "+done+"/"+total;progressFill.style.width=(total?done/total*100:100)+"%";
   if(done===total&&!linksUnlockStarted){
    linksUnlockStarted=true;
    message.textContent="All steps completed. Loading your download links…";
    await showAllLinks();
    const hasOriginal=!!destinationUrl;
    const hasExtras=allLinksHost.querySelectorAll("a.vdu-download-link").length>0;
    if(!hasOriginal&&!hasExtras){message.textContent="All steps completed, but no download links were found for this post. Please check the saved links in Admin Panel.";link.hidden=true;link.removeAttribute("href")}
    (originalLinkHost.hidden?allLinksHost:originalLinkHost).scrollIntoView({behavior:"smooth",block:"nearest"});
   }
  }
  updateProgress();
 };
 let started=0,interval=null;
 const beginSteps=async()=>{timer.hidden=true;action.hidden=true;if(tasks.length){showSteps();return;}message.textContent="Loading your download links…";await showAllLinks();const hasExtras=allLinksHost.querySelectorAll("a.vdu-download-link").length>0;if(!destinationUrl&&!hasExtras){heading.textContent="Download Link Not Set";message.textContent="No download URLs were found for this post. Please check the saved links in Admin Panel.";link.hidden=true;link.removeAttribute("href")}else{heading.textContent="Your Links are Ready";message.textContent="Choose the download link you need."}};
 const timer1Enabled=config.enabled!==false,timer2Enabled=config.timer2Enabled===true;
 const getSeconds=value=>Math.min(600,Math.max(1,Math.round(Number(value)*60)||60));
 let nextStage=null;
 const runTimer=(seconds,stage)=>{timer.hidden=false;tasksHost.hidden=true;action.hidden=true;message.textContent=stage===1?"Please wait for the first timer to finish.":"First timer complete. Please wait for the second timer.";const key="maxtroit-view-details-"+stage+":"+encodeURIComponent(id||"");let startTime=0;try{startTime=Number(sessionStorage.getItem(key))||0;if(!startTime||startTime>Date.now()||Date.now()-startTime>seconds*1000+3600000){startTime=Date.now();sessionStorage.setItem(key,String(startTime))}}catch(e){startTime=Date.now()}if(interval)clearInterval(interval);const update=()=>{const remaining=Math.max(0,seconds-Math.floor((Date.now()-startTime)/1000));timer.textContent=Math.floor(remaining/60).toString().padStart(2,"0")+":"+String(remaining%60).padStart(2,"0");if(remaining<=0){clearInterval(interval);interval=null;timer.textContent="00:00";if(stage===1){message.textContent="First timer complete. Tap Continue to start the second timer.";action.textContent="Continue";action.hidden=false;nextStage=()=>{if(timer2Enabled)runTimer(getSeconds(config.timer2Minutes),2);else beginSteps()}}else{beginSteps()}}};update();if(timer.textContent!=="00:00")interval=setInterval(update,250)};
 if(timer1Enabled)runTimer(getSeconds(config.timerMinutes),1);else if(timer2Enabled)runTimer(getSeconds(config.timer2Minutes),2);else beginSteps();

 action.addEventListener("click",()=>{action.hidden=true;const run=nextStage;nextStage=null;if(run)run();else beginSteps()});
}
