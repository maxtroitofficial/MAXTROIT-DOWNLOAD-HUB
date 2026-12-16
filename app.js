
function syncPwaBrandIcon(logo){
 if(!logo||!("serviceWorker" in navigator))return;
 const img=new Image();
 img.onload=async()=>{
  try{
   const reg=await navigator.serviceWorker.ready;
   const worker=navigator.serviceWorker.controller||reg.active;
   if(!worker)return;
   const icons={};
   for(const size of [192,512]){
    const canvas=document.createElement("canvas");canvas.width=size;canvas.height=size;
    const ctx=canvas.getContext("2d");ctx.fillStyle="#12091f";ctx.fillRect(0,0,size,size);
    const scale=Math.max(size/img.width,size/img.height);
    const w=img.width*scale,h=img.height*scale;
    ctx.save();ctx.beginPath();ctx.rect(0,0,size,size);ctx.clip();ctx.drawImage(img,(size-w)/2,(size-h)/2,w,h);ctx.restore();
    icons[size]=canvas.toDataURL("image/png");
   }
   worker.postMessage({type:"UPDATE_PWA_LOGO",icons});
  }catch(error){console.warn("PWA logo sync failed",error)}
 };
 img.onerror=()=>console.warn("PWA logo could not be loaded");
 img.src=logo;
}
function setupPwaInstall(){
 const button=document.querySelector("#pwa-install-button");
 if(!button||button.dataset.ready)return;
 button.dataset.ready="1";
 let installPrompt=null;
 window.addEventListener("beforeinstallprompt",event=>{
  event.preventDefault();
  installPrompt=event;
  button.hidden=false;
  button.textContent="Install App";
 });
 window.addEventListener("appinstalled",()=>{
  installPrompt=null;
  button.textContent="App Installed";
  button.disabled=true;
 });
 button.addEventListener("click",async()=>{
  if(!installPrompt){
   alert("Direct installation is not available in this browser right now. Open this website in a browser that supports PWA installation and try again.");
   return;
  }
  const prompt=installPrompt;
  installPrompt=null;
  try{
   await prompt.prompt();
   const choice=await prompt.userChoice;
   if(choice?.outcome==="accepted"){button.textContent="Installing…"}
   else{button.textContent="Install App";installPrompt=prompt}
  }catch(error){button.textContent="Install App";console.warn("PWA install prompt failed",error)}
 });
}
setupPwaInstall();
function publicTemplateBridge(){return String.raw`<script>
/* MAXTROIT_BRIDGE_V2 */
(function(){function send(type,extra){try{parent.postMessage(Object.assign({type:type},extra||{}),"*")}catch(e){}}function esc(v){return String(v==null?"":v).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}var current=[],query="",category="";function filtered(){return current.filter(function(x){return (!query||(String(x.title||"")+" "+String(x.description||"")+" "+String(x.category||"")).toLowerCase().indexOf(query)>=0)&&(!category||String(x.category||"")===category)})}function render(){var host=document.querySelector("[data-maxtroit-downloads]")||document.querySelector("#downloads")||document.querySelector("#grid")||document.querySelector(".downloads-grid")||document.querySelector(".grid");if(!host){host=document.createElement("section");host.setAttribute("data-maxtroit-downloads","");(document.querySelector("main")||document.body).appendChild(host)}host.innerHTML=filtered().map(function(x){var img=/^(https?:\/\/|data:image\/)/i.test(String(x.thumbnail||""))?'<img loading="lazy" src="'+esc(x.thumbnail)+'" alt="">':"";return '<article class="maxtroit-download-card">'+img+'<small>'+esc(x.category||"Download")+'</small><h3>'+esc(x.title||"Download")+'</h3><p>'+esc(x.description||"")+'</p><button type="button" data-maxtroit-download-id="'+esc(x.id)+'">View details / Download</button></article>'}).join("")||"<p>No downloads match this search.</p>"}async function init(d){current=Array.isArray(d.items)?d.items:[];document.querySelectorAll("[data-maxtroit-brand]").forEach(function(el){el.textContent=d.brandName||"MY DOWNLOAD HUB"});var social=document.querySelector("[data-maxtroit-social]");if(social){social.replaceChildren();(d.socialLinks||[]).forEach(function(x){var a=document.createElement("a");a.href=x.url;a.textContent=x.label;a.target="_blank";a.rel="noopener noreferrer";social.appendChild(a)})}render();try{if(document.fonts&&document.fonts.ready)await document.fonts.ready;var imgs=Array.from(document.images).filter(function(img){return !img.loading||img.loading!=="lazy"});await Promise.all(imgs.map(function(img){if(img.complete)return Promise.resolve();return new Promise(function(resolve){img.addEventListener("load",resolve,{once:true});img.addEventListener("error",resolve,{once:true});setTimeout(resolve,2200)})}))}catch(e){}await new Promise(function(resolve){requestAnimationFrame(function(){requestAnimationFrame(resolve)})});send("MAXTROIT_RENDERED")}document.addEventListener("input",function(e){if(e.target.matches("[data-maxtroit-search]")){query=e.target.value.trim().toLowerCase();render()}});document.addEventListener("change",function(e){if(e.target.matches("[data-maxtroit-category]")){category=e.target.value;render()}});document.addEventListener("submit",function(e){if(e.target.matches("[data-maxtroit-search-form]")){e.preventDefault();var q=e.target.querySelector("[data-maxtroit-search]");query=(q?q.value:"").trim().toLowerCase();render()}});document.addEventListener("click",function(e){var dl=e.target.closest("[data-maxtroit-download-id]");if(dl){e.preventDefault();send("MAXTROIT_NAVIGATE_DOWNLOAD",{id:dl.getAttribute("data-maxtroit-download-id")});return}var el=e.target.closest("[data-maxtroit-action]");if(!el)return;var action=el.getAttribute("data-maxtroit-action");if(action==="downloads"||action==="search"||action==="download"){var host=document.querySelector("[data-maxtroit-downloads]")||document.querySelector("#downloads")||document.querySelector("#grid");if(host)host.scrollIntoView({behavior:"smooth"});else send("MAXTROIT_NAVIGATE",{path:"index.html#collection"})}else if(action==="home"){window.scrollTo({top:0,behavior:"smooth"})}else if(action==="open-url"){var url=el.getAttribute("data-url")||el.getAttribute("href")||"";if(/^https:\/\//i.test(url)){e.preventDefault();send("MAXTROIT_OPEN_URL",{url:url})}}});window.addEventListener("message",function(e){if(e.data&&e.data.type==="MAXTROIT_INIT")init(e.data)});if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",function(){send("MAXTROIT_TEMPLATE_READY")});else send("MAXTROIT_TEMPLATE_READY")})();
</script>`};
function preparePublicTemplate(html){const source=String(html||"");if(source.includes("MAXTROIT_BRIDGE_V2"))return source;const bridge=publicTemplateBridge();return /<\/body\s*>/i.test(source)?source.replace(/<\/body\s*>/i,bridge+"</body>"):source+bridge}
function unmountUploadedTemplate(){const root=document.querySelector("#max-uploaded-template-root");if(root)root.remove();document.querySelectorAll("body>[data-mx-uploaded-hidden=\"1\"]").forEach(el=>{el.style.display=el.dataset.mxUploadedPreviousDisplay||"";delete el.dataset.mxUploadedPreviousDisplay;delete el.dataset.mxUploadedHidden})}
function mountUploadedTemplate(items){const tpl=window.__MAXTROIT_UPLOADED_TEMPLATE;if(!tpl||!tpl.html)return Promise.resolve();document.querySelectorAll("body>header,body>main,body>footer").forEach(el=>{if(el.dataset.mxUploadedHidden!=="1"){el.dataset.mxUploadedPreviousDisplay=el.style.display;el.dataset.mxUploadedHidden="1"}el.style.display="none"});let root=document.querySelector("#max-uploaded-template-root");if(!root){root=document.createElement("div");root.id="max-uploaded-template-root";root.style.cssText="position:fixed;inset:0;z-index:9999;background:transparent";document.body.appendChild(root)}const frame=document.createElement("iframe");frame.title=tpl.name;frame.setAttribute("sandbox","allow-scripts allow-forms allow-popups allow-downloads");frame.style.cssText="width:100%;height:100%;border:0;display:block;opacity:0;transition:opacity .18s ease";root.replaceChildren(frame);const payload={type:"MAXTROIT_INIT",items:items.map(x=>({id:x.id,title:x.title||"Download",description:x.description||"",category:x.category||"Other",thumbnail:imageSrc(x.thumbnail),url:x.url||""})),brandName:window.__MAXTROIT_SITE_SETTINGS?.brandName||"MY DOWNLOAD HUB",socialLinks:window.__MAXTROIT_SITE_SETTINGS?.socialLinks||[]};return new Promise(resolve=>{let done=false,ready=false;const finish=()=>{if(done)return;done=true;frame.style.opacity="1";window.removeEventListener("message",onMessage);resolve()};const send=()=>{if(!ready)return;try{frame.contentWindow.postMessage(payload,"*")}catch(e){}};const onMessage=e=>{if(e.source!==frame.contentWindow||!e.data)return;if(e.data.type==="MAXTROIT_TEMPLATE_READY"){ready=true;send()}if(e.data.type==="MAXTROIT_RENDERED")finish();if(e.data.type==="MAXTROIT_NAVIGATE_DOWNLOAD"&&e.data.id)location.href="download.html?id="+encodeURIComponent(e.data.id);if(e.data.type==="MAXTROIT_OPEN_URL"&&/^https:\/\//i.test(String(e.data.url||"")))window.open(e.data.url,"_blank","noopener");if(e.data.type==="MAXTROIT_NAVIGATE"&&e.data.path==="index.html#downloads")location.href="index.html#collection"};window.addEventListener("message",onMessage);frame.addEventListener("load",()=>{if(!tpl.html.includes("MAXTROIT_BRIDGE_V2")){ready=true;send()}},{once:true});frame.srcdoc=preparePublicTemplate(tpl.html);setTimeout(finish,12000)})}
document.querySelector(".brand")?.addEventListener("click",e=>{e.preventDefault();window.scrollTo({top:0,behavior:"smooth"});});
window.__maxTroitStartupStartedAt=Date.now();
const grid=document.querySelector("#grid");
function esc(s=""){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function imageSrc(s=""){const v=String(s||"");return /^(https?:\/\/|data:image\/[a-z0-9.+-]+;base64,)/i.test(v)?v:""}
function timeValue(v){if(v&&typeof v.toMillis==="function")return v.toMillis();if(v instanceof Date)return v.getTime();return Number(v)||0}
async function getItems(){if(!window.hubCloud?.ready)throw new Error("Cloud database is not connected. Refresh and check Firebase configuration.");try{const s=await hubCloud.db.collection("downloads").get();return s.docs.map(d=>({id:d.id,...d.data()})).filter(x=>x.isPublished!==false).sort((a,b)=>timeValue(b.created)-timeValue(a.created))}catch(e){console.error("Downloads could not load from Firestore:",e);throw e}}
function setBrand(el,name){if(!el)return;const value=String(name||"MY DOWNLOAD HUB").trim(),m=value.match(/^(.*?)(\s+OFFICIAL)$/i);el.innerHTML=m?esc(m[1])+' <b>OFFICIAL</b>':esc(value)}
function applyTemplate(id,pack){const allowed=["midnight","clean","neon","editorial","ocean","sunset","minimal","creator","market","arcade","custom"];const chosen=allowed.includes(id)?id:"midnight";document.documentElement.dataset.template=chosen;document.body.dataset.template=chosen;if(chosen==="custom"&&pack&&pack.schemaVersion===1){const root=document.documentElement,keys={background:"--bg",panel:"--panel",text:"--text",muted:"--muted",accent:"--cyan",secondary:"--violet"};for(const [key,varName] of Object.entries(keys)){const value=pack.colors?.[key];if(/^#[0-9a-fA-F]{6}$/.test(String(value||"")))root.style.setProperty(varName,value)}root.style.setProperty("--template-radius",Math.max(0,Math.min(28,Number(pack.radius)||0))+"px");root.style.setProperty("--template-grid-columns",["grid-2","grid-3","grid-4"].includes(pack.layout)?pack.layout.slice(-1):"3");root.dataset.customTheme=pack.theme==="light"?"light":"dark";document.body.dataset.customTheme=root.dataset.customTheme;}else{document.documentElement.style.removeProperty("--template-radius");document.documentElement.style.removeProperty("--template-grid-columns");delete document.documentElement.dataset.customTheme;delete document.body.dataset.customTheme}}
function paramsTemplatePreview(){try{const raw=new URLSearchParams(location.search).get("templateData");return raw?JSON.parse(raw):null}catch(e){return null}}
function applyVisualEdits(edits){
 if(!edits||typeof edits!=="object")return;
 window.__MAXTROIT_PUBLISHED_VISUAL_EDITS=edits;
 window.__MAXTROIT_VISUAL_EDITS=edits;
 const allowed=["color","backgroundColor","fontSize","fontWeight","fontFamily","fontStyle","textDecoration","padding","borderRadius","textAlign","width","maxWidth","margin","opacity","letterSpacing","lineHeight","boxShadow","display","animation","filter","textTransform","transform","position","zIndex","border","borderWidth","borderStyle","borderColor","minHeight","minWidth","height","backgroundImage","backgroundSize","backgroundPosition","cursor","clipPath","aspectRatio","objectFit","overflow","translate"];
 const resolve=(selector,target)=>{
  let el=null;try{el=document.querySelector(selector)}catch(e){}
  const meta=target&&typeof target==="object"?target:{};
  // A selector can still match after the public page is rebuilt, but point to
  // a different sibling. Validate the saved element fingerprint before using it.
  if(el&&meta.tag){
   const sameTag=el.tagName.toLowerCase()===meta.tag;
   const sameId=!meta.id||el.id===meta.id;
   const attrsToCheck=meta.attrs&&typeof meta.attrs==="object"?Object.entries(meta.attrs):[];
   const sameAttrs=attrsToCheck.every(([name,value])=>el.getAttribute(name)===value);
   const sameClasses=!Array.isArray(meta.classes)||!meta.classes.length||meta.classes.every(name=>el.classList.contains(name));
   if(sameTag&&sameId&&sameAttrs&&sameClasses)return el;
   el=null;
  }else if(el&&!target)return el;
  const attrs=meta.attrs&&typeof meta.attrs==="object"?meta.attrs:{};
  for(const [attr,value] of Object.entries(attrs)){if(!value)continue;const candidates=[...document.querySelectorAll("["+attr+"]")].filter(node=>node.getAttribute(attr)===value&&(!meta.tag||node.tagName.toLowerCase()===meta.tag));if(candidates.length===1)return candidates[0];if(candidates.length>1&&meta.classes?.length){const match=candidates.find(node=>meta.classes.every(c=>node.classList.contains(c)));if(match)return match}}
  if(meta.id){el=document.getElementById(meta.id);if(el&&(!meta.tag||el.tagName.toLowerCase()===meta.tag))return el}
  if(meta.tag&&Array.isArray(meta.classes)&&meta.classes.length){const candidates=[...document.querySelectorAll(meta.tag)].filter(node=>meta.classes.some(c=>node.classList.contains(c)));if(candidates.length===1)return candidates[0];if(candidates.length>1&&meta.text){const match=candidates.find(node=>node.children.length===0&&String(node.textContent||"").trim().slice(0,100)===meta.text);if(match)return match}}
  // Last-resort stable match: if the public page rebuilt an element with different classes,
  // use its original leaf text only when that text identifies exactly one element of the same tag.
  if(meta.tag&&meta.text){const matches=[...document.querySelectorAll(meta.tag)].filter(node=>node.children.length===0&&String(node.textContent||"").trim().slice(0,100)===meta.text);if(matches.length===1)return matches[0]}
  // Stable structural fallback also resolves images, empty sections and containers with no text.
  if(Array.isArray(meta.path)&&meta.path.length){let node=document.body;for(const part of meta.path){if(!node)break;const children=[...node.children].filter(child=>child.tagName.toLowerCase()===part.tag);node=children[part.index]||null;if(node&&part.id&&node.id!==part.id)node=null;}if(node&&(!meta.tag||node.tagName.toLowerCase()===meta.tag))return node;}
  if(selector===" #hero-art-logo"||String(selector).includes("hero-art-logo"))return document.getElementById("hero-art-logo");
  if(String(selector).includes("hero-logo-icon"))return document.getElementById("hero-logo-icon");
  return null;
 };
 const apply=()=>{
  // Always read the latest published payload. The observer is long-lived and
  // must not retain the empty/old object captured by the first Firestore event.
  const current=window.__MAXTROIT_PUBLISHED_VISUAL_EDITS||edits;
  let applied=0,missing=0;
  for(const [selector,patch] of Object.entries(current.elements||{})){
   if(!patch)continue;
   const el=resolve(selector,patch.__target);if(!el){missing++;continue;}/* Keep Admin Logo Settings as the source for logo content, but do not block legitimate Website Editor layout/style changes such as moving or resizing the logo. */const logoSelector="#brand-mark,#hero-logo-icon,#hero-art-logo,#hero-logo-badge,.brand-mark,.hero-logo";const protectedLogo=el.matches(logoSelector)||!!el.closest(logoSelector);const logoRegion=protectedLogo||!!el.querySelector(logoSelector);applied++;
   if(typeof patch.text==="string"&&!el.matches("img,svg,video,canvas")&&el.children.length===0&&el.textContent!==patch.text)el.textContent=patch.text;
   if(!protectedLogo&&typeof patch.src==="string"){
    const image=el.matches("img")?el:el.querySelector?.("img");
    if(image&&image.getAttribute("src")!==patch.src)image.src=patch.src;
   }
   if(!protectedLogo&&typeof patch.href==="string"&&el.matches("a")&&el.getAttribute("href")!==patch.href)el.href=patch.href;
   if(!logoRegion&&typeof patch.hidden==="boolean"&&el.hidden!==patch.hidden)el.hidden=patch.hidden;
   if(typeof patch.animation==="string"){
    const classes=["es-anim-glow","es-anim-pulse","es-anim-flash","es-anim-float"];
    if(classes.some(c=>el.classList.contains(c))||["es-glow","es-pulse","es-flash","es-float"].includes(patch.animation)){
     el.classList.remove(...classes);
     if(["es-glow","es-pulse","es-flash","es-float"].includes(patch.animation))el.classList.add(patch.animation.replace("es-","es-anim-"));
    }
   }
   for(const key of allowed){if(logoRegion&&["display","opacity","transform","clipPath","position","zIndex","filter","overflow"].includes(key))continue;const value=patch.style?.[key];if(typeof value==="string"&&value.length<100&&el.style[key]!==value)el.style[key]=value}
  }
  window.__MAXTROIT_VISUAL_EDIT_REPORT={updatedAt:Date.now(),applied,missing,total:Object.keys(current.elements||{}).length};
  for(const [parentSelector,order] of Object.entries(current.orders||{})){
   const parent=resolve(parentSelector);if(!parent||!Array.isArray(order))continue;
   for(const selector of order){const child=resolve(selector);if(child&&child.parentElement===parent&&parent.lastElementChild!==child)parent.appendChild(child)}
  }
 };
 apply();
 if(!window.__MAXTROIT_VISUAL_OBSERVER&&document.body&&new URLSearchParams(location.search).get("visualEditorPreview")!=="1"){
  let queued=false;
  window.__MAXTROIT_VISUAL_OBSERVER=new MutationObserver(()=>{if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;apply()})});
  // Reapply after either DOM reconstruction or later scripts changing element
  // attributes. apply() compares current values first, so this cannot loop.
  window.__MAXTROIT_VISUAL_OBSERVER.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:["class","style","src","href","hidden"]});
 }
}

function applyHubAnimations(settings){
  const config=settings&&typeof settings==="object"?settings:{enabled:true,logo:true};
  const enabled=config.enabled!==false;
  const root=document.documentElement;
  const preset=["cyber","energy","dimension"].includes(config.preset)?config.preset:"cyber";
  root.dataset.hubAnimations=enabled?"on":"off";
  root.dataset.hubPreset=preset;
  root.style.setProperty("--hub-bg-1",/^#[0-9a-f]{6}$/i.test(config.bg1||"")?config.bg1:"#122d68");root.style.setProperty("--hub-bg-2",/^#[0-9a-f]{6}$/i.test(config.bg2||"")?config.bg2:"#7c2ca8");root.style.setProperty("--hub-bg-3",/^#[0-9a-f]{6}$/i.test(config.bg3||"")?config.bg3:"#087e83");root.style.setProperty("--hub-bg-speed",Math.max(6,Math.min(60,Number(config.speed)||18))+"s");root.style.setProperty("--hub-bg-intensity",String(Math.max(10,Math.min(100,Number(config.intensity??75)))/100));root.style.setProperty("--hub-glass-opacity",String(Math.max(20,Math.min(95,Number(config.glassOpacity??72)))/100));root.style.setProperty("--hub-glass-blur",Math.max(0,Math.min(30,Number(config.glassBlur??16))+"px"));root.style.setProperty("--hub-logo-glass",String(Math.max(20,Math.min(100,Number(config.logoGlass??82)))/100));
  const flags=["background","logo","cards","buttons","transitions","loader"];
  for(const key of flags){const defaultOn=key==="logo"||key==="background";const legacyConfig=!Number(config.glassThemeVersion);const isOn=legacyConfig&&key==="background"?true:(config[key]===undefined?defaultOn:config[key]!==false);root.dataset["anim"+key.charAt(0).toUpperCase()+key.slice(1)]=enabled&&isOn?"on":"off";}

  if(window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches)root.dataset.hubReducedMotion="on";else delete root.dataset.hubReducedMotion;
}

function applySiteBackground(config){
 const c=config&&typeof config==="object"?config:{},root=document.documentElement;
 const image=String(c.image||"");
 root.style.setProperty("--site-bg-image",image?'url("'+image.replace(/["\\]/g,"%22")+'")':"none");
 root.style.setProperty("--site-bg-opacity",String(Math.max(0,Math.min(100,Number(c.opacity??35)))/100));
 root.style.setProperty("--site-bg-blur",Math.max(0,Math.min(24,Number(c.blur)||0))+"px");
 root.style.setProperty("--site-bg-position",["center","top","bottom","left","right"].includes(c.position)?c.position:"center");
 root.style.setProperty("--site-bg-fit",["cover","contain","auto"].includes(c.fit)?c.fit:"cover");
 root.style.setProperty("--site-bg-overlay",String(c.overlayColor||"#070b16"));
 root.style.setProperty("--site-bg-overlay-opacity",Math.max(0,Math.min(100,Number(c.overlayOpacity??55))/100));
}
function applyHeroArtwork(config){
 const c=config&&typeof config==="object"?config:{},box=document.querySelector("#hero-art");if(!box)return;
 const banner=String(c.banner||""),mode=c.mode==="banner"&&banner;
 box.classList.toggle("has-custom-banner",!!mode);
 if(mode){box.style.backgroundImage='url("'+banner.replace(/["\\]/g,"%22")+'")';box.style.backgroundSize=["cover","contain"].includes(c.fit)?c.fit:"cover";box.style.backgroundPosition="center";box.style.borderRadius=Math.max(0,Math.min(40,Number(c.radius)||18))+"px";}
 else{box.style.backgroundImage="";box.style.backgroundSize="";box.style.borderRadius="";}
 /* A custom hero banner replaces the decorative artwork, not the uploaded brand logo. Hiding .hero-logo here made the logo disappear whenever applySite() re-ran after refresh/listener updates. */for(const selector of [".orb-one",".orb-two",".art-caption"]){const el=box.querySelector(selector);if(el)el.hidden=!!mode;}const logo=box.querySelector(".hero-logo,#hero-art-logo");if(logo)logo.hidden=false;
}


/* Lightweight public seasonal canvas. No user-facing controls; settings are admin-published. */
let seasonalFrame=0,seasonalCanvas=null,seasonalResizeHandler=null;
function applySeasonalEffects(settings){
 const cfg=settings&&typeof settings==="object"?settings:{};
 const reduced=window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches;
 const presetName=String(cfg.preset||"").toLowerCase();
 const today=new Date(),month=today.getMonth(),day=today.getDate();
 const christmasWindow=month===11&&day>=20&&day<=26;
 const withinSchedule=(!cfg.startAt||!Number.isFinite(Date.parse(cfg.startAt))||Date.now()>=Date.parse(cfg.startAt))&&(!cfg.endAt||!Number.isFinite(Date.parse(cfg.endAt))||Date.now()<=Date.parse(cfg.endAt));
 if(cfg.enabled!==true||reduced||!withinSchedule||(presetName==="christmas"&&!christmasWindow)){
  if(seasonalFrame)cancelAnimationFrame(seasonalFrame);seasonalFrame=0;
  if(seasonalCanvas)seasonalCanvas.remove();seasonalCanvas=null;
  if(seasonalResizeHandler){removeEventListener("resize",seasonalResizeHandler);seasonalResizeHandler=null}
  return;
 }
 if(!seasonalCanvas){
  seasonalCanvas=document.createElement("canvas");seasonalCanvas.id="max-seasonal-effects";
  Object.assign(seasonalCanvas.style,{position:"fixed",inset:"0",width:"100%",height:"100%",pointerEvents:"none",zIndex:"40"});
  seasonalCanvas.setAttribute("aria-hidden","true");document.body.appendChild(seasonalCanvas);
 }
 const canvas=seasonalCanvas,ctx=canvas.getContext("2d",{alpha:true});if(!ctx)return;
 const preset=["winter","christmas","holi","diwali","eid","sankranti","independence","newyear","valentines"].includes(cfg.preset)?cfg.preset:"winter";
 const level=cfg.intensity==="low"?0:cfg.intensity==="high"?2:1;
 const count=[24,38,54][level],rand=(a,b)=>a+Math.random()*(b-a);
 let w=0,h=0,dpr=1,particles=[],last=0,elapsed=0;
 const palettes={holi:["#ff3b8d","#ffd43b","#24c8ff","#8b5cf6","#22c55e","#ff7a18"],independence:["#ff9933","#ffffff","#138808"],newyear:["#facc15","#fb7185","#60a5fa","#34d399","#c084fc"],valentines:["#fb7185","#f472b6","#fda4af"]};
 const resize=()=>{
  dpr=Math.min(devicePixelRatio||1,1.35);w=innerWidth;h=innerHeight;
  canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);
  particles=Array.from({length:count},()=>({x:rand(0,w),y:rand(0,h),r:rand(2,6),v:rand(.45,1.5),drift:rand(-.55,.55),phase:rand(0,6.28),rotation:rand(0,6.28),size:rand(13,25),color:0}));
 };
 if(seasonalResizeHandler)removeEventListener("resize",seasonalResizeHandler);
 seasonalResizeHandler=resize;addEventListener("resize",resize,{passive:true});resize();
 const text=(value,x,y,size,alpha=1)=>{
  ctx.save();ctx.globalAlpha=alpha;ctx.font=size+"px system-ui, 'Apple Color Emoji','Segoe UI Emoji',sans-serif";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(value,x,y);ctx.restore();
 };
 const glowDot=(x,y,r,color,alpha)=>{
  ctx.save();ctx.globalAlpha=alpha;ctx.fillStyle=color;ctx.shadowColor=color;ctx.shadowBlur=r*5;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();ctx.restore();
 };
 const drawSnow=(p)=>{
  ctx.save();ctx.globalAlpha=.48+Math.sin(p.phase)*.18;ctx.fillStyle="#f4fbff";ctx.shadowColor="#b9e8ff";ctx.shadowBlur=p.r*3;
  ctx.beginPath();ctx.arc(p.x,p.y,p.r*.75,0,Math.PI*2);ctx.fill();ctx.restore();
  if(p.r>4.5){ctx.save();ctx.globalAlpha=.35;ctx.strokeStyle="#fff";ctx.lineWidth=1;for(let a=0;a<6;a++){const t=a*Math.PI/3;ctx.beginPath();ctx.moveTo(p.x-Math.cos(t)*p.r,p.y-Math.sin(t)*p.r);ctx.lineTo(p.x+Math.cos(t)*p.r,p.y+Math.sin(t)*p.r);ctx.stroke()}ctx.restore()}
 };
 const drawFirework=(x,y,r,color,phase)=>{
  ctx.save();ctx.globalAlpha=Math.max(0,.8-phase*.22);ctx.strokeStyle=color;ctx.lineWidth=2;ctx.shadowColor=color;ctx.shadowBlur=12;
  for(let k=0;k<12;k++){const a=k*Math.PI/6,rr=r*(.45+phase*.28);ctx.beginPath();ctx.moveTo(x+Math.cos(a)*r*.18,y+Math.sin(a)*r*.18);ctx.lineTo(x+Math.cos(a)*rr,y+Math.sin(a)*rr);ctx.stroke()}ctx.restore();
 };

 const drawChristmasScene=(originX,baseY,scale)=>{
  ctx.save();ctx.translate(originX,baseY);ctx.scale(scale,scale);
  // Moonlit, softly glowing flight trail.
  ctx.save();ctx.globalAlpha=.22;ctx.strokeStyle="#c8e9ff";ctx.lineWidth=3;ctx.setLineDash([5,10]);ctx.beginPath();ctx.moveTo(-20,18);ctx.quadraticCurveTo(-115,42,-195,8);ctx.stroke();ctx.restore();
  // Draw two reindeer as a connected team, facing right.
  const deer=(x,y,s)=>{
   ctx.save();ctx.translate(x,y);ctx.scale(s,s);
   ctx.fillStyle="#8b5737";ctx.strokeStyle="#70452f";ctx.lineWidth=3;ctx.lineCap="round";ctx.lineJoin="round";
   // body, neck, head
   ctx.beginPath();ctx.ellipse(0,0,27,13,0,0,Math.PI*2);ctx.fill();
   ctx.beginPath();ctx.moveTo(15,-5);ctx.quadraticCurveTo(22,-23,30,-26);ctx.lineTo(39,-22);ctx.quadraticCurveTo(35,-10,27,-5);ctx.closePath();ctx.fill();
   ctx.beginPath();ctx.ellipse(42,-25,10,8,-.25,0,Math.PI*2);ctx.fill();
   ctx.fillStyle="#2a1b18";ctx.beginPath();ctx.arc(45,-28,1.8,0,Math.PI*2);ctx.fill();
   ctx.fillStyle="#b86b5b";ctx.beginPath();ctx.ellipse(51,-22,4,2,0,0,Math.PI*2);ctx.fill();
   // legs with a gentle running pose
   ctx.strokeStyle="#70452f";ctx.lineWidth=4;
   [[-16,8,-20,31],[-5,9,-2,31],[13,8,19,29],[23,5,31,26]].forEach(a=>{ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(a[2],a[3]);ctx.stroke()});
   // antlers
   ctx.strokeStyle="#e8d5b5";ctx.lineWidth=3;
   ctx.beginPath();ctx.moveTo(35,-31);ctx.lineTo(31,-44);ctx.lineTo(24,-50);ctx.moveTo(31,-44);ctx.lineTo(34,-53);ctx.moveTo(39,-31);ctx.lineTo(44,-43);ctx.lineTo(51,-48);ctx.moveTo(44,-43);ctx.lineTo(43,-52);ctx.stroke();
   // red harness
   ctx.strokeStyle="#b91c35";ctx.lineWidth=2.5;ctx.beginPath();ctx.moveTo(-18,-8);ctx.lineTo(29,-12);ctx.stroke();
   ctx.restore();
  };
  deer(-118,8,.78);deer(-55,0,.92);
  // Reins connect the reindeer team to the sleigh.
  ctx.save();ctx.strokeStyle="#d8bd8b";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-25,-14);ctx.quadraticCurveTo(8,-38,42,-23);ctx.stroke();ctx.restore();
  // Sleigh runners and curved body.
  ctx.save();ctx.lineCap="round";ctx.lineJoin="round";
  ctx.strokeStyle="#e7c56e";ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(33,38);ctx.quadraticCurveTo(92,54,143,36);ctx.quadraticCurveTo(157,31,159,18);ctx.stroke();
  ctx.strokeStyle="#a91f32";ctx.lineWidth=11;ctx.beginPath();ctx.moveTo(38,20);ctx.quadraticCurveTo(90,45,139,17);ctx.lineTo(157,-2);ctx.stroke();
  ctx.fillStyle="#c9283e";ctx.strokeStyle="#7e1729";ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(35,-4);ctx.quadraticCurveTo(75,13,116,2);ctx.lineTo(151,-14);ctx.lineTo(140,12);ctx.quadraticCurveTo(91,37,44,16);ctx.closePath();ctx.fill();ctx.stroke();
  ctx.strokeStyle="#f5d17b";ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(45,0);ctx.quadraticCurveTo(89,20,137,-2);ctx.stroke();
  ctx.restore();
  // Santa seated in the sleigh: coat, face, beard, hat and belt.
  ctx.save();ctx.translate(88,-7);
  ctx.fillStyle="#c82338";ctx.beginPath();ctx.moveTo(-24,17);ctx.quadraticCurveTo(-26,-8,-7,-13);ctx.lineTo(19,-10);ctx.quadraticCurveTo(31,2,30,20);ctx.closePath();ctx.fill();
  ctx.fillStyle="#fff";ctx.beginPath();ctx.ellipse(5,5,20,16,0,0,Math.PI*2);ctx.fill();
  ctx.fillStyle="#f2c39b";ctx.beginPath();ctx.arc(3,-20,16,0,Math.PI*2);ctx.fill();
  ctx.fillStyle="#fff";ctx.beginPath();ctx.moveTo(-13,-15);ctx.quadraticCurveTo(-5,-28,5,-12);ctx.quadraticCurveTo(20,-25,20,-10);ctx.quadraticCurveTo(15,9,2,7);ctx.quadraticCurveTo(-13,5,-13,-15);ctx.fill();
  ctx.fillStyle="#2b2020";ctx.beginPath();ctx.arc(-2,-22,1.6,0,Math.PI*2);ctx.arc(9,-22,1.6,0,Math.PI*2);ctx.fill();
  ctx.strokeStyle="#8c3d30";ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(4,-16,4,.2,Math.PI-.2);ctx.stroke();
  ctx.fillStyle="#d82439";ctx.beginPath();ctx.moveTo(-13,-28);ctx.quadraticCurveTo(-12,-54,5,-53);ctx.quadraticCurveTo(23,-51,20,-27);ctx.closePath();ctx.fill();
  ctx.fillStyle="#fff";ctx.beginPath();ctx.ellipse(4,-29,18,5,0,0,Math.PI*2);ctx.fill();ctx.beginPath();ctx.arc(20,-49,5,0,Math.PI*2);ctx.fill();
  ctx.fillStyle="#e3b94f";ctx.fillRect(-10,14,24,4);
  ctx.restore();
  // Foreground sleigh rim overlaps Santa's lower coat so he visibly sits inside it.
  ctx.save();ctx.strokeStyle="#8f1729";ctx.lineWidth=9;ctx.lineCap="round";
  ctx.beginPath();ctx.moveTo(48,-1);ctx.quadraticCurveTo(91,17,137,-3);ctx.stroke();
  ctx.strokeStyle="#f1c96e";ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(50,-4);ctx.quadraticCurveTo(91,12,135,-6);ctx.stroke();ctx.restore();
  // A few tiny sparkling stars around the travelling scene.
  [[-168,-38],[5,-67],[166,-45]].forEach(([x,y],i)=>{ctx.save();ctx.globalAlpha=.55+.25*Math.sin(elapsed*.04+i);ctx.fillStyle="#ffe7a1";ctx.shadowColor="#ffe7a1";ctx.shadowBlur=9;ctx.beginPath();ctx.arc(x,y,2.4,0,Math.PI*2);ctx.fill();ctx.restore()});
  ctx.restore();
 };
 const draw=now=>{
  if(!canvas.isConnected){seasonalFrame=0;return}
  if(document.hidden){last=now;seasonalFrame=requestAnimationFrame(draw);return}
  const dt=last?Math.min((now-last)/16.67,2):1;last=now;elapsed+=dt;
  ctx.clearRect(0,0,w,h);
  particles.forEach((p,i)=>{
   p.phase+=.018*dt;p.rotation+=.012*dt;
   if(preset==="winter"||preset==="christmas"){
    p.y+=p.v*dt;p.x+=(p.drift+Math.sin(p.phase)*.35)*dt;
    if(p.y>h+14){p.y=-14;p.x=rand(0,w)}if(p.x>w+10)p.x=-10;if(p.x< -10)p.x=w+10;
    drawSnow(p);
   }else if(preset==="holi"){
    p.y+=p.v*.65*dt;p.x+=Math.sin(p.phase)*.8*dt;if(p.y>h+30){p.y=-20;p.x=rand(0,w)}
    const colors=palettes.holi;ctx.save();ctx.globalAlpha=.22+Math.sin(p.phase)*.08;ctx.fillStyle=colors[i%colors.length];ctx.shadowColor=ctx.fillStyle;ctx.shadowBlur=18;
    ctx.beginPath();ctx.arc(p.x,p.y,p.r*2.2,0,Math.PI*2);ctx.fill();ctx.restore();
    if(i%5===0)glowDot(p.x,p.y,2.2,colors[i%colors.length],.7);
   }else if(preset==="diwali"){
    p.y+=p.v*.45*dt;p.x+=Math.sin(p.phase)*.35*dt;if(p.y>h+10){p.y=-10;p.x=rand(0,w)}
    if(i%3===0)text("✦",p.x,p.y,p.size*.8,.7);else glowDot(p.x,p.y,2.3,"#ffb84d",.7);
   }else if(preset==="eid"){
    p.y+=p.v*.42*dt;p.x+=Math.sin(p.phase)*.35*dt;if(p.y>h+20){p.y=-20;p.x=rand(0,w)}
    text(i%4===0?"☾":i%3===0?"🏮":"✦",p.x,p.y,p.size,.8);
   }else if(preset==="sankranti"){
    p.y+=p.v*.55*dt;p.x+=Math.sin(p.phase)*.8*dt;if(p.y>h+45){p.y=-40;p.x=rand(0,w)}
    const colors=["#ff7043","#29b6f6","#ab47bc","#ffca28","#26a69a"];
    ctx.save();ctx.translate(p.x,p.y);ctx.rotate(Math.sin(p.phase)*.2);ctx.fillStyle=colors[i%colors.length];ctx.globalAlpha=.88;
    ctx.beginPath();ctx.moveTo(0,-p.size*.55);ctx.lineTo(p.size*.42,0);ctx.lineTo(0,p.size*.55);ctx.lineTo(-p.size*.42,0);ctx.closePath();ctx.fill();
    ctx.strokeStyle="#fff";ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(0,-p.size*.55);ctx.lineTo(0,p.size*.55);ctx.moveTo(-p.size*.42,0);ctx.lineTo(p.size*.42,0);ctx.stroke();
    ctx.strokeStyle="#ddd";ctx.beginPath();ctx.moveTo(p.size*.1,p.size*.55);ctx.lineTo(p.size*.18,p.size*1.7);ctx.stroke();ctx.restore();
   }else if(preset==="independence"||preset==="newyear"){
    p.y+=p.v*dt;p.x+=p.drift*dt;if(p.y>h+12){p.y=-12;p.x=rand(0,w)}
    const colors=palettes[preset];ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.rotation);ctx.fillStyle=colors[i%colors.length];ctx.globalAlpha=.85;
    ctx.fillRect(-p.r,p.r*-1,p.r*1.8,p.r*1.8);ctx.restore();
    if(preset==="newyear"&&i%9===0)drawFirework(p.x,p.y,12+Math.sin(p.phase)*5,colors[i%colors.length],(Math.sin(p.phase)+1)*.5);
   }else{
    p.y+=p.v*.5*dt;p.x+=Math.sin(p.phase)*.5*dt;if(p.y>h+16){p.y=-16;p.x=rand(0,w)}
    text("♥",p.x,p.y,p.size,preset==="valentines"?.72:.6);
   }
  });
  if(preset==="christmas"){
   const scale=Math.min(1,Math.max(.58,w/520));
   const span=w+460,progress=(elapsed*.9)%span,x=progress-230,y=Math.max(100,Math.min(h*.22,170));
   drawChristmasScene(x,y,scale);
   // Warm festive garland, kept subtle so it does not cover page content.
   ctx.save();ctx.strokeStyle="rgba(255,220,130,.38)";ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(0,8);ctx.quadraticCurveTo(w*.5,35,w,8);ctx.stroke();
   for(let x0=14;x0<w;x0+=34)glowDot(x0,13+Math.sin(x0*.03)*8,2.2,["#ff4d6d","#ffd166","#5eead4"][Math.floor(x0/34)%3],.72);ctx.restore();
  }
  if(preset==="diwali"){
   text("🪔",Math.max(28,w*.12),h-44,32,.92);text("🪔",Math.min(w-28,w*.88),h-44,32,.92);
  }
  if(preset==="eid"){
   text("☾",Math.max(35,w*.13),Math.max(65,h*.15),42,.9);text("🏮",Math.min(w-35,w*.86),Math.max(80,h*.24),30,.8);
  }
  if(preset==="holi"){
   // Soft colored powder clouds rise from the lower corners.
   const cols=palettes.holi;for(let k=0;k<6;k++){const x=k%2===0?w*.08:w*.92,y=h-20-Math.sin(elapsed*.025+k)*22;glowDot(x+(k%3)*10,y,10+k%3*3,cols[k%cols.length],.18)}
  }
  if(preset==="valentines"){text("♥",w*.12,h*.2,34,.55);text("♥",w*.88,h*.32,30,.5)}
  seasonalFrame=requestAnimationFrame(draw);
 };
 if(seasonalFrame)cancelAnimationFrame(seasonalFrame);
 seasonalFrame=requestAnimationFrame(draw);
}
/* Public renderer for admin-published Animation Studio assets. Only raster images and video are rendered; no uploaded code is executed. */
function applyPublishedAnimationStudio(items){
 document.querySelectorAll("[data-mydh-published-animation]").forEach(n=>n.remove());
 if(!Array.isArray(items)||!items.length)return;
 const root=document.createElement("div");root.dataset.mydhPublishedAnimation="1";const style=document.createElement("style");style.textContent="@keyframes mydh-fall{0%{transform:translateY(-8vh)}100%{transform:translateY(14vh)}}@keyframes mydh-glow{0%,100%{opacity:.55;filter:drop-shadow(0 0 2px #ffd36a)}50%{opacity:1;filter:drop-shadow(0 0 14px #ffd36a)}}@keyframes mydh-drift{0%{transform:translate(-50%,-50%) rotate(-8deg)}100%{transform:translate(-50%,50%) rotate(8deg)}}";root.appendChild(style);
 Object.assign(root.style,{position:"fixed",inset:"0",zIndex:"39",pointerEvents:"none",overflow:"hidden"});
 items.slice(0,8).forEach((item,index)=>{
  if(!item||typeof item.url!=="string"||!( /^https:\/\//i.test(item.url)||/^data:image\/(gif|webp|png|jpeg|avif|apng|svg\+xml);base64,/i.test(item.url)||item.type==="video"&&/^data:video\/(mp4|webm);base64,/i.test(item.url)))return;
  const wrap=document.createElement("div");wrap.style.position="absolute";wrap.style.left=(Number.isFinite(Number(item.x))?Math.max(0,Math.min(100,Number(item.x))):50)+"%";wrap.style.top=(Number.isFinite(Number(item.y))?Math.max(0,Math.min(100,Number(item.y))):item.position==="top"?15:item.position==="bottom"?80:50)+"%";wrap.style.transform="translate(-50%,-50%)";wrap.style.width=Math.max(20,Math.min(180,Number(item.size)||100))+"vw";wrap.style.maxWidth="100vw";wrap.style.height="42vh";wrap.style.display="flex";wrap.style.alignItems="center";wrap.style.justifyContent="center";wrap.style.zIndex=String(item.layer||10);wrap.style.pointerEvents="none";const m=item.motion||"none";const allowed=["left-right","right-left","top-bottom","bottom-top","diagonal","rise","fall","float","drift","bounce","wave","swing","spin","pulse","glow","flicker","orbit","zoom-in","zoom-out"];if(allowed.includes(m))wrap.style.animation="as-motion-"+m+" "+Math.max(.5,Number(item.duration)||5)+"s ease-in-out infinite alternate";const media=item.type==="video"?document.createElement("video"):document.createElement("img");media.src=item.url;media.alt=item.type==="video"?"":"";if(item.type==="video"){media.autoplay=true;media.muted=true;media.loop=true;media.playsInline=true;media.playbackRate=Math.max(.25,Math.min(2,(Number(item.speed)||100)/100))}Object.assign(media.style,{display:"block",width:"100%",height:"100%",maxWidth:"100%",maxHeight:"42vh",objectFit:"contain",opacity:String((item.opacity??100)/100),zIndex:String(item.layer||10),mixBlendMode:item.blend||"normal",transform:"rotate("+(item.rotation||0)+"deg)",filter:item.effect==="glow"?"drop-shadow(0 0 14px #ffe58a)":item.effect==="shadow"?"drop-shadow(0 8px 12px #000)":item.effect==="grayscale"?"grayscale(1)":item.effect==="sepia"?"sepia(1)":item.effect==="rainbow"?"hue-rotate(90deg) saturate(1.7)":"none"});if(item.type==="video")media.loop=item.loop!==false;wrap.appendChild(media);root.appendChild(wrap);
 });
 if(root.childNodes.length)document.body.appendChild(root);
}
function applyHubCustomAnimations(config){
 if(window.__MAXTROIT_ANIMATION_STUDIO_CLEANUP){window.__MAXTROIT_ANIMATION_STUDIO_CLEANUP();window.__MAXTROIT_ANIMATION_STUDIO_CLEANUP=null;}
 document.querySelectorAll("[data-max-animation-studio]").forEach(node=>node.remove());
}
async function applySiteOnce(){if(!window.hubCloud?.ready)throw new Error("Cloud database is not connected.");try{const [publicResult,logoResult,visualResult]=await Promise.allSettled([hubCloud.db.collection("siteConfig").doc("public").get(),hubCloud.db.collection("siteConfig").doc("publicLogo").get(),hubCloud.db.collection("siteConfig").doc("visualEditor").get()]);if(publicResult.status!=="fulfilled")throw publicResult.reason;const d=publicResult.value,logoReadOk=logoResult.status==="fulfilled",logoConfigSnap=logoReadOk?logoResult.value:null,visualSnap=visualResult.status==="fulfilled"?visualResult.value:{data:()=>({})};const x=d.exists?d.data():{};const logoConfig=logoConfigSnap&&logoConfigSnap.exists?(logoConfigSnap.data()||{}):null;const cachedTheme=(()=>{try{return JSON.parse(localStorage.getItem("maxTroitStartupTheme")||"null")||{}}catch(e){return {}}})();const hasSavedLogo=!!(logoConfig&&Object.prototype.hasOwnProperty.call(logoConfig,"logo"));const logoRemoved=!!(logoConfig&&logoConfig.logoRemoved===true);const configuredLogo=logoReadOk?(hasSavedLogo?imageSrc(logoConfig.logo):imageSrc(x.logo)):"";const cachedHeaderLogo=imageSrc(localStorage.getItem("maxTroitHeaderLogoCache")||"");const logo=logoRemoved?"":(logoReadOk?configuredLogo:(imageSrc(cachedTheme.logo)||cachedHeaderLogo||imageSrc(x.logo)));window.__MAXTROIT_STARTUP_CONFIG=x.startupScreen||{};/* Startup logo is rendered only by syncStartupScreen(), so Firebase/cache updates cannot race and replace its animation. */const startupLabel=document.querySelector("#site-startup-label");if(startupLabel)startupLabel.textContent=String(x.startupScreen?.label||"MAXTROIT OFFICIAL");const preview=new URLSearchParams(location.search).get("templatePreview"),brand="MAXTROIT OFFICIAL";try{if(logo)localStorage.setItem("maxTroitHeaderLogoCache",logo);else if(logoRemoved||logoReadOk)localStorage.removeItem("maxTroitHeaderLogoCache");const nextTheme={brandName:brand,logo:logo||"",startupScreen:x.startupScreen||null,templateId:x.templateId||"midnight",customTemplate:x.customTemplate||null};localStorage.setItem("maxTroitStartupTheme",JSON.stringify(nextTheme))}catch(cacheError){}const previewPack=paramsTemplatePreview();window.__MAXTROIT_SITE_SETTINGS={brandName:brand,socialLinks:[]};if(x.templateId==="uploaded"&&!preview&&Array.isArray(x.uploadedTemplates)){const picked=x.uploadedTemplates.find(t=>t.id===x.activeUploadedTemplateId&&t.kind==="html");window.__MAXTROIT_UPLOADED_TEMPLATE=picked&&picked.html?{name:picked.name,html:picked.html}:null}else window.__MAXTROIT_UPLOADED_TEMPLATE=null;applyTemplate(preview||x.templateId||"midnight",preview==="custom"?(previewPack||x.customTemplate):x.customTemplate);setBrand(document.querySelector("#brand-name"),brand);setBrand(document.querySelector(".footer-brand"),brand);const heroKicker=document.querySelector("#hero-kicker");if(heroKicker)heroKicker.textContent=x.kicker??"MY DOWNLOAD HUB PRESENTS";const heroTitle=document.querySelector("#hero-title");if(heroTitle&&!document.querySelector("#latest-upload-title"))heroTitle.textContent=String(x.heroTitle||"Your digital world. One download hub.");const heroDescription=document.querySelector("#hero-description");if(heroDescription&&!document.querySelector("#latest-upload-title"))heroDescription.textContent=String(x.heroDescription||"Discover useful apps, games, tools and creator resources — all in one place.");syncPwaBrandIcon(logo);const mark=document.querySelector("#brand-mark"),heroLogoIcon=document.querySelector("#hero-logo-icon"),heroLogoName=document.querySelector("#hero-logo-name"),heroArtLogo=document.querySelector("#hero-art-logo");const siteLogoSize=Math.max(32,Math.min(120,Number(logoConfig?logoConfig.siteLogoSize:x.siteLogoSize)||64));const rootStyle=document.documentElement.style;applySiteBackground(x.siteBackground||{});applyHeroArtwork(x.heroArtwork||{});if(logo){rootStyle.setProperty("--brand-wallpaper",'url("'+logo.replace(/"/g,"%22")+'")');rootStyle.setProperty("--brand-wallpaper-opacity",".10")}else{rootStyle.removeProperty("--brand-wallpaper");rootStyle.removeProperty("--brand-wallpaper-opacity")}const heroBadge=document.querySelector("#hero-logo-badge");if(logo){mark.innerHTML='<img src="'+esc(logo)+'" alt="">';if(heroLogoIcon)heroLogoIcon.innerHTML='<img src="'+esc(logo)+'" alt="">';if(heroArtLogo)heroArtLogo.innerHTML='<img src="'+esc(logo)+'" alt="'+esc(brand)+'">';for(const holder of [mark,heroLogoIcon,heroArtLogo]){const image=holder?.querySelector("img");if(image){image.style.width=holder===mark?"100%":siteLogoSize+"px";image.style.height=holder===mark?"100%":siteLogoSize+"px";image.style.maxWidth="100%";image.style.maxHeight="100%";image.style.display="block";image.style.objectFit="contain";image.style.boxSizing="border-box"}}if(heroBadge)heroBadge.classList.add("has-uploaded-logo")}else{mark.textContent=brand.slice(0,1)||"M";if(heroLogoIcon)heroLogoIcon.textContent=brand.slice(0,1)||"M";if(heroArtLogo)heroArtLogo.textContent=brand.slice(0,1)||"M";if(heroBadge)heroBadge.classList.remove("has-uploaded-logo");}if(heroLogoName)heroLogoName.textContent=brand;document.documentElement.removeAttribute("data-cached-brand-logo");document.documentElement.style.removeProperty("--cached-brand-logo");document.body.removeAttribute("data-brand-logo-pending");const textMap=[[".header-link","navLabel"],[".hero-actions .button","heroButton"],[".hero-actions .text-link","heroSecondaryButton"],[".collection .eyebrow","collectionEyebrow"],[".collection h2","collectionTitle"],[".collection .section-sub","collectionSubtitle"],["footer p","footerDescription"]];for(const [sel,key] of textMap){const el=document.querySelector(sel);if(el&&x[key]!==undefined)el.textContent=x[key]}const setSafeLink=(selector,value,fallback)=>{const el=document.querySelector(selector);if(!el)return;const v=String(value||fallback||"").trim();el.href=(v.startsWith("#")||/^https:\/\//i.test(v))?v:(fallback||"#collection")};setSafeLink(".header-link",x.navUrl,"#collection");setSafeLink(".hero-actions .button",x.heroButtonUrl,"#collection");setSafeLink(".hero-actions .text-link",x.heroSecondaryButtonUrl||x.youtubeUrl,"https://www.youtube.com/@maxtroit_official");document.title=String(x.seoTitle||brand+" | Download Hub");const desc=document.querySelector("#site-meta-description");if(desc&&x.seoDescription)desc.content=String(x.seoDescription).slice(0,160);const footerCopy=document.querySelector("#footer-copyright");if(footerCopy)footerCopy.textContent="© "+new Date().getFullYear()+" "+String(x.footerCopyright||brand);for(const [sel,key] of [[".hero","showHero"],["#collection","showCollection"],["footer","showFooter"]]){const el=document.querySelector(sel);if(el&&x[key]!==undefined)el.hidden=!x[key]}const colorMap={colorBackground:"--bg",colorPanel:"--panel",colorText:"--text",colorAccent:"--cyan",colorSecondary:"--violet"};for(const [key,v] of Object.entries(colorMap))if(/^#[0-9a-fA-F]{6}$/.test(String(x[key]||"")))document.documentElement.style.setProperty(v,x[key]);const main=document.querySelector("main.wrap"),hero=document.querySelector(".hero"),collection=document.querySelector("#collection");const validSections=Array.isArray(x.customSections)?x.customSections:[],customNodes=new Map();for(const item of validSections){if(!item||typeof item.id!=="string"||typeof item.title!=="string")continue;const section=document.createElement("section");section.className="custom-site-section "+(item.type==="cta"?"custom-site-cta":"");section.dataset.sectionId=item.id;const inner=document.createElement("div");inner.className="custom-site-section-inner";const title=document.createElement("h2");title.textContent=item.title;inner.appendChild(title);if(item.body){const para=document.createElement("p");para.textContent=item.body;inner.appendChild(para)}if(item.button&&/^https:\/\//i.test(String(item.link||""))){const link=document.createElement("a");link.className="button";link.href=item.link;link.target="_blank";link.rel="noopener";link.textContent=item.button;inner.appendChild(link)}section.appendChild(inner);customNodes.set(item.id,section)}const nodes={hero,collection};for(const [id,node] of customNodes)nodes[id]=node;const order=Array.isArray(x.sectionOrder)?x.sectionOrder:["hero","collection"];const ordered=[];for(const id of order)if(nodes[id]&&!ordered.includes(nodes[id]))ordered.push(nodes[id]);for(const id of ["hero","collection"])if(nodes[id]&&!ordered.includes(nodes[id]))ordered.push(nodes[id]);for(const [id,node] of customNodes)if(!ordered.includes(node))ordered.push(node);main.replaceChildren(...ordered);const legacySocial=[["YouTube","socialYoutube"],["Instagram","socialInstagram"],["Facebook","socialFacebook"],["Telegram","socialTelegram"],["WhatsApp","socialWhatsapp"],["Discord","socialDiscord"]].map(([name,key])=>({name,url:String(x[key]||"").trim(),enabled:x.socialEnabled?.[key]!==false})).filter(v=>v.enabled&&/^https:\/\//i.test(v.url));if(/^https:\/\//i.test(String(x.heroSecondaryButtonUrl||x.youtubeUrl||""))&&!legacySocial.some(v=>v.name==="YouTube"))legacySocial.push({name:"YouTube",url:String(x.heroSecondaryButtonUrl||x.youtubeUrl).trim(),enabled:true});const configured=Array.isArray(x.customSocialLinks)?x.customSocialLinks:[];const mergedSocial=[...configured,...legacySocial.filter(v=>!configured.some(c=>String(c?.name||"").toLowerCase()===v.name.toLowerCase()))];const links=mergedSocial.filter(v=>v&&v.enabled!==false&&v.name&&/^https:\/\//i.test(String(v.url||""))).map(v=>({label:String(v.name).slice(0,30),url:String(v.url)}));window.__MAXTROIT_SITE_SETTINGS.socialLinks=links;
const socialIcons={YouTube:'<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2 31 31 0 0 0 0 12a31 31 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1A31 31 0 0 0 24 12a31 31 0 0 0-.5-5.8ZM9.6 15.6V8.4l6.3 3.6-6.3 3.6Z"/></svg>',Instagram:'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="17.5" cy="6.8" r="1.2" fill="currentColor"/></svg>',Facebook:'<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M13.5 21v-8h2.7l.4-3.1h-3.1v-2c0-.9.3-1.5 1.6-1.5h1.7V3.6c-.3 0-1.3-.1-2.5-.1-2.5 0-4.2 1.5-4.2 4.3v2.1H7.3V13h2.8v8h3.4Z"/></svg>',Telegram:'<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="m21.8 4.5-3.3 15.1c-.2 1.1-.9 1.4-1.8.9l-5-3.7-2.4 2.3c-.3.3-.5.5-1 .5l.4-5.1 9.3-8.4c.4-.4-.1-.6-.6-.2L6 13.2 1.1 11.7c-1.1-.3-1.1-1.1.2-1.6L20.4 2.7c.9-.3 1.7.2 1.4 1.8Z"/></svg>',WhatsApp:'<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a9.7 9.7 0 0 0-8.3 14.8L2.4 22l5.3-1.4A9.9 9.9 0 1 0 12 2Zm0 17.8a8 8 0 0 1-4.1-1.1l-.3-.2-3.1.8.8-3-.2-.3A8 8 0 1 1 12 19.8Zm4.4-6c-.2-.1-1.4-.7-1.6-.8s-.4-.1-.5.1-.6.8-.8.9-.3.2-.5.1a6.5 6.5 0 0 1-1.9-1.2 7 7 0 0 1-1.3-1.6c-.1-.2 0-.3.1-.4l.4-.5.2-.4c.1-.1 0-.3 0-.4l-.7-1.7c-.2-.4-.4-.4-.5-.4h-.5c-.2 0-.4.1-.6.3s-.8.8-.8 1.9.8 2.2.9 2.3a9 9 0 0 0 3.5 3.1c.5.2.9.4 1.2.5.5.2 1 .2 1.4.1.4-.1 1.4-.6 1.6-1.1s.2-1 .2-1.1-.2-.2-.4-.3Z"/></svg>',Discord:'<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M19.7 5.2A18 18 0 0 0 15.3 4l-.5 1a16 16 0 0 0-5.6 0l-.5-1a18 18 0 0 0-4.4 1.2C1.5 9.3.7 13.3 1.1 17.3a18 18 0 0 0 5.4 2.7l1.2-2a11 11 0 0 1-1.9-.9l.5-.4a13 13 0 0 0 11.4 0l.5.4-1.9.9 1.2 2a18 18 0 0 0 5.4-2.7c.5-4.6-.8-8.5-3.2-12.1ZM8.7 14.8c-1 0-1.8-.9-1.8-2s.8-2 1.8-2 1.8.9 1.8 2-.8 2-1.8 2Zm6.6 0c-1 0-1.8-.9-1.8-2s.8-2 1.8-2 1.8.9 1.8 2-.8 2-1.8 2Z"/></svg>'};
socialIcons.X='<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M18.9 2H22l-6.8 7.8L23.2 22h-6.3l-5-7.4L5.4 22H2.2l7.3-8.4L1.8 2h6.5l4.5 6.8L18.9 2Zm-1.1 18h1.7L7.3 3.9H5.5L17.8 20Z"/></svg>';socialIcons.Snapchat=socialIcons.Instagram;socialIcons.Website=socialIcons.Discord;socialIcons.X=socialIcons.Discord;socialIcons.Snapchat=socialIcons.Instagram;socialIcons.Website=socialIcons.Discord;const socialAnimation=["none","float","pulse","bounce","spin","glow","wobble"].includes(x.socialAnimation)?x.socialAnimation:"none";document.documentElement.dataset.socialAnimation=socialAnimation;
const host=document.querySelector("#site-social-links");
if(host){host.replaceChildren();for(const item of links){const a=document.createElement("a");a.href=item.url;a.target="_blank";a.rel="noopener noreferrer";a.setAttribute("aria-label",item.label);a.title=item.label;a.innerHTML=socialIcons[item.label]||'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M3 12h18M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>';host.appendChild(a)}}
const headerSocial=document.querySelector("#header-social-links");if(headerSocial&&host)headerSocial.replaceChildren(...Array.from(host.children).map(node=>node.cloneNode(true)));
const youtubeButton=document.querySelector(".hero-actions .text-link");if(youtubeButton){const youtubeUrl=String(x.heroSecondaryButtonUrl||"").trim();let handle="";if(youtubeUrl.includes("youtube.com/@"))handle=youtubeUrl.split("youtube.com/@")[1].split(/[/?#]/)[0];else if(youtubeUrl.includes("youtube.com/"))handle=youtubeUrl.split("youtube.com/")[1].split(/[/?#]/)[0];youtubeButton.hidden=!youtubeUrl;youtubeButton.href=/^https:\/\//i.test(youtubeUrl)?youtubeUrl:"#";youtubeButton.target="_blank";youtubeButton.rel="noopener noreferrer";youtubeButton.innerHTML='<svg class="youtube-mark" viewBox="0 0 24 24" aria-hidden="true"><path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2 31 31 0 0 0 0 12a31 31 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1A31 31 0 0 0 24 12a31 31 0 0 0-.5-5.8ZM9.6 15.6V8.4l6.3 3.6-6.3 3.6Z"/></svg><span>'+esc(x.heroSecondaryButton||("YouTube "+(handle?"@"+handle:"channel")+" ↗"))+'</span>'}const heroSection=document.querySelector(".hero");if(heroSection){const banner=imageSrc(x.banner);heroSection.style.backgroundImage=banner?'linear-gradient(90deg,rgba(8,10,26,.92),rgba(8,10,26,.70)),url("'+banner.replace(/"/g,"%22")+'")':"";heroSection.style.backgroundSize="cover";heroSection.style.backgroundPosition="center";heroSection.style.backgroundRepeat="no-repeat"}const footerMark=document.querySelector("#footer-brand-mark"),footerName=document.querySelector("#footer-brand-name");if(footerName)setBrand(footerName,brand);if(footerMark){const managedYoutube=links.find(v=>v.label.toLowerCase()==="youtube");footerMark.hidden=!managedYoutube; if(managedYoutube){footerMark.href=managedYoutube.url;footerMark.target="_blank";footerMark.rel="noopener noreferrer";}}const visualData=visualSnap.data()||{};window.__MAXTROIT_PUBLISHED_VISUAL_EDITS=visualData.publishedVisualEdits||x.visualEdits||{elements:{},orders:{}};applyVisualEdits(window.__MAXTROIT_PUBLISHED_VISUAL_EDITS);applyHubAnimations(x.animations);applyHubAppearanceEffects(x.effects);applySeasonalEffects(x.seasonalEffects);applyPublishedAnimationStudio(x.animationStudio)}catch(e){console.error("Site settings could not load:",e);try{const cached=JSON.parse(localStorage.getItem("maxTroitStartupTheme")||"null")||{},cachedLogo=imageSrc(cached.logo)||"",cachedBrand=String(cached.brandName||"MY DOWNLOAD HUB"),cachedSize=64,mark=document.querySelector("#brand-mark"),heroLogoIcon=document.querySelector("#hero-logo-icon"),heroLogoName=document.querySelector("#hero-logo-name"),heroArtLogo=document.querySelector("#hero-art-logo"),heroBadge=document.querySelector("#hero-logo-badge");if(cachedLogo){for(const holder of [mark,heroLogoIcon,heroArtLogo])if(holder){holder.innerHTML='<img src="'+esc(cachedLogo)+'" alt="">';const image=holder.querySelector("img");if(image){image.style.width=holder===mark?"100%":cachedSize+"px";image.style.height=holder===mark?"100%":cachedSize+"px";image.style.maxWidth="100%";image.style.maxHeight="100%";image.style.display="block";image.style.objectFit="contain";image.style.boxSizing="border-box"}}if(heroBadge)heroBadge.classList.add("has-uploaded-logo")}else{if(mark)mark.textContent=cachedBrand.slice(0,1)||"M";if(heroLogoIcon)heroLogoIcon.textContent=cachedBrand.slice(0,1)||"M";if(heroArtLogo)heroArtLogo.textContent=cachedBrand.slice(0,1)||"M";if(heroBadge)heroBadge.classList.remove("has-uploaded-logo")}if(heroLogoName)heroLogoName.textContent=cachedBrand}catch(cacheFallbackError){console.error("Cached logo fallback failed:",cacheFallbackError)}finally{document.body.removeAttribute("data-brand-logo-pending")}throw e}}
let applySiteQueue=Promise.resolve();function applySite(){applySiteQueue=applySiteQueue.catch(()=>{}).then(()=>applySiteOnce());return applySiteQueue}
function youtubeVideoId(raw){try{const u=new URL(raw);if(u.hostname==="youtu.be")return u.pathname.split("/").filter(Boolean)[0]||"";if(["youtube.com","www.youtube.com","m.youtube.com","youtube-nocookie.com","www.youtube-nocookie.com"].includes(u.hostname)){if(u.pathname==="/watch")return u.searchParams.get("v")||"";const m=u.pathname.match(/^\/(embed|shorts|live)\/([^/?]+)/);return m?m[2]:""}}catch(e){}return ""}
function previewEmbed(raw){try{const u=new URL(raw);if(u.protocol!=="https:")return "";const host=u.hostname.toLowerCase().replace(/^www\./,"");let id=youtubeVideoId(raw);if(id)return "https://www.youtube-nocookie.com/embed/"+encodeURIComponent(id)+"?controls=1&mute=0&playsinline=1";if(host==="soundcloud.com"||host==="on.soundcloud.com"||host==="m.soundcloud.com"){return "https://w.soundcloud.com/player/?url="+encodeURIComponent(u.href)+"&auto_play=false&hide_related=true&show_comments=false&show_user=true&show_reposts=false&visual=true"}if(host==="instagram.com"){const m=u.pathname.match(/^\/(p|reel|tv)\/([^/?#]+)/);if(m)return "https://www.instagram.com/"+m[1]+"/"+encodeURIComponent(m[2])+"/embed/"}if(host==="tiktok.com"||host==="m.tiktok.com"){const m=u.pathname.match(/\/@[^/]+\/(video|photo)\/(\d+)/);if(m&&m[1]==="video")return "https://www.tiktok.com/embed/v2/"+m[2]}if(host==="facebook.com"||host==="m.facebook.com"||host==="fb.watch"){if(/\/(watch|reel|videos)\b/.test(u.pathname)||host==="fb.watch")return "https://www.facebook.com/plugins/video.php?href="+encodeURIComponent(u.href)+"&show_text=false&width=560"}if(host==="vimeo.com"){const m=u.pathname.match(/\/(\d+)/);if(m)return "https://player.vimeo.com/video/"+m[1]}if(host==="dailymotion.com"||host==="dai.ly"){const m=host==="dai.ly"?u.pathname.match(/^\/([^/?]+)/):u.pathname.match(/\/video\/([^_/?]+)/);if(m)return "https://www.dailymotion.com/embed/video/"+m[1]}if(host==="streamable.com"){const m=u.pathname.match(/^\/([a-zA-Z0-9]+)/);if(m)return "https://streamable.com/e/"+m[1]}if(host==="drive.google.com"){const m=u.pathname.match(/\/file\/d\/([^/]+)/);if(m)return "https://drive.google.com/file/d/"+m[1]+"/preview"}if(host==="twitch.tv"){const c=u.pathname.match(/\/clip\/([^/?]+)/);if(c)return "https://clips.twitch.tv/embed?clip="+c[1]+"&parent=d-hub.web.app";const v=u.pathname.match(/^\/videos\/(\d+)/);if(v)return "https://player.twitch.tv/?video="+v[1]+"&parent=d-hub.web.app"}return u.href}catch(e){return ""}}function cardMedia(x){if(x.previewVideo&&/^https:\/\//i.test(x.previewVideo)){if(/\.(mp4|webm|ogg|m4v)(\?|#|$)/i.test(x.previewVideo))return '<video src="'+esc(x.previewVideo)+'" '+(x.thumbnail?'poster="'+esc(x.thumbnail)+'" ':'')+'muted autoplay loop playsinline preload="metadata"></video>';const src=previewEmbed(x.previewVideo);if(src)return '<iframe src="'+esc(src)+'" title="'+esc(x.title||"Video preview")+'" loading="lazy" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>'}const external=previewEmbed(x.youtubeUrl||"");if(external)return '<iframe src="'+esc(external)+'" title="'+esc(x.title||"External video preview")+'" loading="lazy" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>';const src=imageSrc(x.thumbnail);return src?'<img loading="lazy" src="'+esc(src)+'" alt="'+esc(x.title||"Download")+'" data-zoom-src="'+esc(src)+'">':'<span class="thumb-placeholder">MAXTROIT</span>'}if(grid){const search=document.querySelector("#search"),category=document.querySelector("#category"),empty=document.querySelector("#empty"),count=document.querySelector("#count");document.querySelector("#year").textContent=new Date().getFullYear();let all=[];function renderLatestUploads(){const latest=document.querySelector("#latest-grid");if(!latest)return;const newest=all[0];latest.innerHTML=newest?'<article class="card latest-moved-card"><a class="card-image" href="download.html?id='+encodeURIComponent(newest.id)+'" aria-label="Open '+esc(newest.title||"download")+' details">'+cardMedia(newest)+'</a><div class="card-body"><span class="tag">'+esc(newest.category||"General")+'</span><h3>'+esc(newest.title||"Untitled")+'</h3><p>'+esc(newest.description||"Explore this download.")+'</p><a class="card-link" href="download.html?id='+encodeURIComponent(newest.id)+'">View details <span>↗</span></a></div></article>':'<p class="muted latest-empty">No downloads published yet.</p>'}function filterAndRender(){const q=search.value.trim().toLowerCase(),shown=all.slice(1).filter(x=>(!category.value||x.category===category.value)&&(!q||(String(x.title||"")+" "+String(x.description||"")+" "+String(x.category||"")).toLowerCase().includes(q)));renderLatestUploads();grid.innerHTML=shown.map(x=>{const src=imageSrc(x.thumbnail);return '<article class="card"><a class="card-image" href="download.html?id='+encodeURIComponent(x.id)+'" aria-label="Open '+esc(x.title||"download")+' details">'+cardMedia(x)+'</a><div class="card-body"><span class="tag">'+esc(x.category||"General")+'</span><h3>'+esc(x.title||"Untitled")+'</h3><p>'+esc(x.description||"Explore this download.")+"</p><a class=\"card-link\" href=\"download.html?id="+encodeURIComponent(x.id)+"\">View details <span>↗</span></a></div></article>"}).join("");count.textContent=shown.length+" items";empty.hidden=shown.length!==0||all.length===0;empty.textContent="No downloads match your search."}async function render(){grid.innerHTML='<p class="muted">Loading downloads from cloud…</p>';try{const [_,items]=await Promise.all([applySite(),getItems()]);all=items;if(window.__MAXTROIT_UPLOADED_TEMPLATE)await mountUploadedTemplate(all);else unmountUploadedTemplate();const cats=[...new Set(all.map(x=>String(x.category||"").trim()).filter(Boolean))].sort((a,b)=>a.localeCompare(b));category.innerHTML='<option value="">All categories</option>'+cats.map(c=>'<option value="'+esc(c)+'">'+esc(c)+'</option>').join("");filterAndRender();applyVisualEdits(window.__MAXTROIT_PUBLISHED_VISUAL_EDITS||{});requestAnimationFrame(()=>applyVisualEdits(window.__MAXTROIT_PUBLISHED_VISUAL_EDITS||{}))}catch(e){console.error("Public site initialization failed:",e);grid.innerHTML='<p class="muted">'+esc(!navigator.onLine?"You are offline. Reconnect and refresh to load downloads.":"Could not load the live site settings or download list. Please refresh later.")+'</p>';count.textContent="";empty.hidden=true}finally{if(window.__MAXTROIT_STARTUP_READY)await window.__MAXTROIT_STARTUP_READY;if(window.__maxTroitPuzzlePromise)await window.__maxTroitPuzzlePromise;const firstVisit=document.documentElement.dataset.startupReturning!=="true";const baseMinimum=window.__maxTroitPuzzlePromise?(firstVisit?2200:1600):(firstVisit?1800:1000);const displayMinimum=Math.max(1500,Math.min(15000,Number(window.__MAXTROIT_STARTUP_CONFIG?.displayDuration)||4)*1000);const minimum=Math.max(baseMinimum,displayMinimum);const elapsed=Date.now()-(window.__maxTroitStartupStartedAt||Date.now());if(elapsed<minimum)await new Promise(resolve=>setTimeout(resolve,minimum-elapsed));document.documentElement.classList.remove("site-loading");const splash=document.querySelector(".site-startup");if(splash)splash.style.display="none"}}
search.addEventListener("input",filterAndRender);category.addEventListener("change",filterAndRender);const lightbox=document.querySelector("#image-lightbox"),lightboxImage=document.querySelector("#lightbox-image");function openImagePreview(src,alt){if(!src||!lightbox||!lightboxImage)return;lightboxImage.src=src;lightboxImage.alt=alt||"Expanded image";lightbox.hidden=false;document.body.classList.add("lightbox-open")}function closeImagePreview(){if(!lightbox)return;lightbox.hidden=true;lightboxImage.removeAttribute("src");document.body.classList.remove("lightbox-open")}document.addEventListener("click",e=>{const image=e.target.closest("[data-zoom-src]");if(image){e.preventDefault();e.stopPropagation();openImagePreview(image.getAttribute("data-zoom-src"),image.alt);return}const logo=e.target.closest(".zoomable-logo");if(logo){const img=logo.querySelector("img");if(img){e.preventDefault();openImagePreview(img.src,"MY DOWNLOAD HUB logo")}return}if(e.target===lightbox||e.target.closest("#lightbox-close"))closeImagePreview()});document.addEventListener("keydown",e=>{if(e.key==="Escape")closeImagePreview();if((e.key==="Enter"||e.key===" ")&&e.target.matches(".zoomable-logo")){const img=e.target.querySelector("img");if(img){e.preventDefault();openImagePreview(img.src,"MY DOWNLOAD HUB logo")}}});render();
/* Keep the public website live-connected to Admin Studio changes. */
const isEditorPreview=new URLSearchParams(location.search).get("visualEditorPreview")==="1";
if(window.hubCloud?.ready){const builderHost=document.querySelector("#builder-published-content"),legacyHero=document.querySelector("main.wrap > .hero");let publishedBuilderTree=null;function renderPublishedBuilder(){if(!builderHost||!window.MAXTROITBuilderRenderer||!Array.isArray(publishedBuilderTree)||!publishedBuilderTree.length)return;const device=window.innerWidth<768?"mobile":window.innerWidth<1024?"tablet":"desktop";window.MAXTROITBuilderRenderer.renderTree(publishedBuilderTree,builderHost,device,null);builderHost.hidden=false;if(legacyHero)legacyHero.hidden=true;if(!isEditorPreview){const reapplyPublishedVisualEdits=()=>applyVisualEdits(window.__MAXTROIT_PUBLISHED_VISUAL_EDITS||{elements:{},orders:{}});reapplyPublishedVisualEdits();requestAnimationFrame(()=>requestAnimationFrame(reapplyPublishedVisualEdits));}const publishedEdits=window.__MAXTROIT_PUBLISHED_VISUAL_EDITS||{elements:{},orders:{}};applyVisualEdits(publishedEdits);requestAnimationFrame(()=>applyVisualEdits(publishedEdits));}if(builderHost&&window.MAXTROITBuilderRenderer){hubCloud.db.collection("sites").doc("maxtroit").collection("publicPages").doc("home").onSnapshot(snap=>{const published=snap.exists?snap.data()?.publishedTree:null;if(Array.isArray(published)&&published.length){publishedBuilderTree=published;renderPublishedBuilder();}else{publishedBuilderTree=null;builderHost.replaceChildren();builderHost.hidden=true;if(legacyHero)legacyHero.hidden=false;}},error=>console.error("Published builder page listener:",error));window.addEventListener("resize",renderPublishedBuilder,{passive:true});}let firstConfigSnapshot=true,lastPublicConfig=null;const withoutEditorDraft=value=>{const copy={...(value||{})};delete copy.editorStudioDraft;return JSON.stringify(copy)};const withoutVisualEditorData=value=>{const copy={...(value||{})};delete copy.editorStudioDraft;delete copy.visualEdits;delete copy.visualEditsUpdated;return JSON.stringify(copy)};const startupOverlay=document.querySelector(".site-startup");function syncStartupScreen(config){if(window.__MAXTROIT_STARTUP_RENDERED)return;window.__MAXTROIT_STARTUP_RENDERED=true;if(new URLSearchParams(location.search).get("autoActionPreview")==="1"){if(startupOverlay)startupOverlay.style.display="none";document.documentElement.classList.remove("site-loading");return}const c=config&&config.startupScreen||{};if(c.enabled===false){if(startupOverlay)startupOverlay.style.display="none";document.documentElement.classList.remove("site-loading");return}if(startupOverlay){startupOverlay.style.display="flex";startupOverlay.style.position="fixed";startupOverlay.style.inset="0";startupOverlay.style.zIndex="99999";startupOverlay.style.alignItems="center";startupOverlay.style.justifyContent="center";startupOverlay.style.flexDirection="column";startupOverlay.style.gap="16px";startupOverlay.style.color=c.textColor||"#ffffff";startupOverlay.style.background=(c.backgroundMode||(c.background&&c.background!=="#16091f"?"solid":"gradient"))==="solid"?c.background||"#16091f":"radial-gradient(ellipse at 50% 0%,#4a174b 0%,#24102f 36%,#16091f 78%)";const label=document.querySelector("#site-startup-label");if(label){label.textContent=c.label||"MAXTROIT OFFICIAL";label.style.color=c.textColor||"#ffffff";label.style.position="absolute";label.style.left=Math.max(3,Math.min(97,Number(c.labelX??50)))+"%";label.style.top=Math.max(5,Math.min(95,Number(c.labelY??72)))+"%";label.style.translate="-50% -50%";label.style.textAlign="center";label.style.whiteSpace="nowrap";label.style.width="max-content";label.style.maxWidth="calc(100vw - 24px)";label.style.fontSize=Math.min(48,Math.max(12,Math.min(Number(c.fontSize)||22,window.innerWidth*.058)))+"px";label.getAnimations().forEach(a=>a.cancel());label.style.animation="none";label.style.opacity="1";label.style.transform="none";label.style.translate="-50% -50%";const fontStacks={system:"system-ui,sans-serif",arial:"Arial,Helvetica,sans-serif",montserrat:"Montserrat,Arial,sans-serif",georgia:"Georgia,serif",impact:"Impact,Haettenschweiler,sans-serif",monospace:"ui-monospace,monospace",trebuchet:"Trebuchet MS,sans-serif",cursive:"cursive"};label.style.fontFamily=fontStacks[c.font]||fontStacks.system;label.style.fontWeight=String(c.fontWeight||700);label.style.fontSize=Math.max(12,Math.min(48,Number(c.fontSize)||24))+"px";label.style.letterSpacing=Math.max(0,Math.min(10,Number(c.letterSpacing)||0))+"px";label.style.textAlign=c.textAlign||"center";label.style.textShadow=c.textEffect==="glow"?"0 0 8px currentColor,0 0 18px currentColor":c.textEffect==="neon"?"0 0 4px currentColor,0 0 12px currentColor,0 0 24px currentColor":c.textEffect==="shadow"?"0 3px 8px rgba(0,0,0,.75)":"none";const textMode=c.textAnimation||"fade",textFrames={fade:[{opacity:0},{opacity:1}],rise:[{opacity:0,transform:"translateY(16px)"},{opacity:1,transform:"translateY(0)"}],pop:[{opacity:0,transform:"scale(.5)"},{opacity:1,transform:"scale(1.08)",offset:.8},{opacity:1,transform:"scale(1)"}],type:[{opacity:1,clipPath:"inset(0 100% 0 0)"},{opacity:1,clipPath:"inset(0)"}],glow:[{opacity:0,filter:"blur(8px) brightness(2)"},{opacity:1,filter:"blur(0) brightness(1)"}],slideleft:[{opacity:0,transform:"translateX(-60px)"},{opacity:1,transform:"translateX(0)"}],slideright:[{opacity:0,transform:"translateX(60px)"},{opacity:1,transform:"translateX(0)"}],blur:[{opacity:0,filter:"blur(18px)",transform:"scale(1.15)"},{opacity:1,filter:"blur(0)",transform:"scale(1)"}],flip:[{opacity:0,transform:"perspective(500px) rotateX(90deg)"},{opacity:1,transform:"perspective(500px) rotateX(0)"}],wave:[{opacity:0,transform:"translateY(18px) skewY(8deg)"},{opacity:1,transform:"translateY(0) skewY(0)"}],bounce:[{opacity:0,transform:"scale(.35)"},{opacity:1,transform:"scale(1.12)",offset:.7},{opacity:1,transform:"scale(1)"}],neon:[{opacity:0,filter:"brightness(3) drop-shadow(0 0 16px currentColor)"},{opacity:1,filter:"brightness(1) drop-shadow(0 0 5px currentColor)"},{opacity:1,filter:"brightness(2) drop-shadow(0 0 16px currentColor)"},{opacity:1,filter:"brightness(1) drop-shadow(0 0 5px currentColor)"}],tracking:[{opacity:0,letterSpacing:"18px"},{opacity:1,letterSpacing:(Number(c.letterSpacing)||1)+"px"}],word:[{opacity:0,transform:"translateY(24px)",filter:"blur(6px)"},{opacity:1,transform:"translateY(0)",filter:"blur(0)"}]};if(textMode!=="none"){const textAnim=label.animate([{opacity:0},{opacity:1}],{duration:Math.max(250,Number(c.duration)||2200)/Math.max(.3,Math.min(4,Number(c.speed)||.8)),easing:c.easing||"ease-out",delay:Math.max(0,Number(c.delay)||0),fill:"both"});textAnim.onfinish=()=>{label.style.opacity="1";label.style.transform="none";label.style.translate="-50% -50%";label.style.left=Math.max(3,Math.min(97,Number(c.labelX??50)))+"%";label.style.top=Math.max(5,Math.min(95,Number(c.labelY??72)))+"%"}}}const mark=document.querySelector("#site-startup-mark");if(mark){let shine=mark.querySelector(".startup-logo-shine");if(!shine){shine=document.createElement("span");shine.className="startup-logo-shine";mark.appendChild(shine)}shine.style.display=c.shineEnabled===false||Number(c.shineBrightness??75)<=0?"none":"block";shine.style.setProperty("--shine-color",/^#[0-9a-fA-F]{6}$/.test(String(c.shineColor||""))?c.shineColor:"#ffffff");shine.style.setProperty("--shine-duration",Math.max(400,Math.min(4000,Number(c.shineSpeed)||1300))+"ms");shine.style.setProperty("--shine-alpha",String(Math.max(0,Math.min(100,Number(c.shineBrightness??75)))/100));shine.style.setProperty("--shine-width",Math.max(5,Math.min(60,Number(c.shineWidth)||22))+"%");const glowColor=/^#[0-9a-fA-F]{6}$/.test(String(c.glowColor||""))?c.glowColor:"#ff4bcd",glowPower=Math.max(0,Math.min(100,Number(c.glowIntensity??65)))/100,glowSize=Math.max(5,Math.min(80,Number(c.glowSize)||35));mark.style.setProperty("--startup-glow-color",glowColor);mark.style.setProperty("--startup-glow-alpha",String(glowPower));mark.style.setProperty("--startup-glow-size",glowSize+"px");mark.style.setProperty("--startup-logo-size",Math.max(100,Math.min(300,Number(c.logoSize)||210))+"px");mark.classList.toggle("startup-glow-disabled",c.glowEnabled===false||glowPower<=0);mark.classList.toggle("startup-glow-active",c.glowEnabled!==false&&glowPower>0);const softGlowAlpha=(0.055+glowPower*0.075).toFixed(3);mark.style.filter="none";mark.style.position="absolute";const logoSide=Math.min(58,Math.max(20,Number(c.logoSize)||210)/Math.max(1,window.innerWidth)*100),logoHalfX=Math.min(29,logoSide/2),logoHalfY=Math.min(40,(Math.max(20,Number(c.logoSize)||210)/Math.max(1,window.innerHeight)*100)/2);mark.style.left=Math.max(logoHalfX,Math.min(100-logoHalfX,Number(c.logoX??50)))+"%";mark.style.top=Math.max(logoHalfY,Math.min(100-logoHalfY,Number(c.logoY??43)))+"%";mark.style.translate="-50% -50%";if(window.maxTroitStartup){mark.dataset.startupConfigApplied="1";window.__MAXTROIT_STARTUP_CONFIG=c;window.__maxTroitPuzzlePromise=window.maxTroitStartup(mark,c.logoRemoved===true?"":(window.__MAXTROIT_FLASH_LOGO_DATA||c.logo||window.__MAXTROIT_PUBLIC_LOGO_DATA||(function(){try{return imageSrc(JSON.parse(localStorage.getItem("maxTroitStartupTheme")||"{}").logo)}catch(e){return ""}})()||config.logo||""),c)}}}}window.__MAXTROIT_STARTUP_READY=Promise.all([hubCloud.db.collection("siteConfig").doc("flashLogo").get(),hubCloud.db.collection("siteConfig").doc("publicLogo").get(),hubCloud.db.collection("siteConfig").doc("public").get()]).then(([flashSnap,publicLogoSnap,publicSnap])=>{window.__MAXTROIT_FLASH_LOGO_DATA=flashSnap.data()?.dataUrl||"";const publicLogoData=publicLogoSnap.data()?.logo||"";window.__MAXTROIT_PUBLIC_LOGO_DATA=imageSrc(publicLogoData)||"";syncStartupScreen(publicSnap.data()||{});return window.__maxTroitPuzzlePromise}).catch(error=>{console.error("Flash Screen config:",error)});hubCloud.db.collection("siteConfig").doc("flashLogo").onSnapshot(snap=>{window.__MAXTROIT_FLASH_LOGO_DATA=snap.data()?.dataUrl||"";},error=>console.error("Flash logo listener:",error));let firstPublicLogoSnapshot=true;hubCloud.db.collection("siteConfig").doc("publicLogo").onSnapshot(snap=>{window.__MAXTROIT_PUBLIC_LOGO_DATA=imageSrc(snap.data()?.logo)||"";;if(firstPublicLogoSnapshot){firstPublicLogoSnapshot=false;return}if(!isEditorPreview)applySite().catch(error=>console.error("Live public logo update failed:",error))},error=>console.error("Public logo listener:",error));hubCloud.db.collection("siteConfig").doc("visualEditor").onSnapshot(snap=>{const data=snap.data()||{};window.__MAXTROIT_PUBLISHED_VISUAL_EDITS=data.publishedVisualEdits||{elements:{},orders:{}};if(!isEditorPreview){applyVisualEdits(window.__MAXTROIT_PUBLISHED_VISUAL_EDITS);requestAnimationFrame(()=>applyVisualEdits(window.__MAXTROIT_PUBLISHED_VISUAL_EDITS));}},error=>console.error("Published visual edits listener:",error));hubCloud.db.collection("siteConfig").doc("public").onSnapshot(async snap=>{const next=snap.data()||{};if(firstConfigSnapshot){firstConfigSnapshot=false;lastPublicConfig=next;return}const previous=lastPublicConfig||{};lastPublicConfig=next;if(withoutEditorDraft(previous)===withoutEditorDraft(next))return;if(withoutVisualEditorData(previous)===withoutVisualEditorData(next)){/* Legacy public-config marker only. Published visual edits now come exclusively from siteConfig/visualEditor; never overwrite that newer state with stale legacy visualEdits. */return}syncStartupScreen(next);try{await applySite();if(window.__MAXTROIT_UPLOADED_TEMPLATE)await mountUploadedTemplate(all);else unmountUploadedTemplate()}catch(error){console.error("Live site settings update failed:",error)}},error=>console.error("Site settings listener:",error));hubCloud.db.collection("downloads").onSnapshot(snapshot=>{all=snapshot.docs.map(doc=>({id:doc.id,...doc.data()})).filter(x=>x.isPublished!==false).sort((a,b)=>timeValue(b.created)-timeValue(a.created));const cats=[...new Set(all.map(x=>String(x.category||"").trim()).filter(Boolean))].sort((a,b)=>a.localeCompare(b));const selected=category.value;category.innerHTML='<option value="">All categories</option>'+cats.map(c=>'<option value="'+esc(c)+'">'+esc(c)+'</option>').join("");category.value=cats.includes(selected)?selected:"";filterAndRender()},error=>console.error("Downloads live listener:",error))}
/* Initialize the public configuration on every real User Panel load, then reapply the latest published editor payload after the page settings have finished rendering. */
if(!isEditorPreview){applySite().then(()=>{const latest=()=>window.__MAXTROIT_PUBLISHED_VISUAL_EDITS||{elements:{},orders:{}};applyVisualEdits(latest());requestAnimationFrame(()=>applyVisualEdits(latest()));requestAnimationFrame(()=>requestAnimationFrame(()=>applyVisualEdits(latest())))}).catch(error=>console.error("Initial public site configuration failed:",error))}
}


function applyHubAppearanceEffects(config){
 const root=document.documentElement;
 const value=config&&typeof config==="object"?config:{};
 const glow=Math.max(0,Math.min(100,Number(value.glow??55)));
 const neon=Math.max(0,Math.min(100,Number(value.neon??35)));
 root.dataset.hubGlow=String(glow);root.dataset.hubNeon=String(neon);root.style.setProperty("--hub-glow-alpha",String(glow/100));root.style.setProperty("--hub-neon-alpha",String(neon/100));
 root.dataset.hubButtonGlow=value.buttonGlow===false?"off":"on";
 root.dataset.hubCardGlow=value.cardGlow===false?"off":"on";
 root.dataset.hubFlash=value.flash===true?"on":"off";
 root.dataset.hubFlashSpeed=["slow","medium","fast"].includes(value.flashSpeed)?value.flashSpeed:"slow";
}
