/* Animation Studio UX: guided controls, compact advanced settings, direct preview positioning. */
(function(){
"use strict";
function init(){
 const root=document.getElementById("seasonal-effects-panel");
 if(!root||root.dataset.asSimpleReady==="1")return;
 root.dataset.asSimpleReady="1";
 const $=s=>root.querySelector(s),say=m=>{const s=$("#as-status");if(s)s.textContent=m};
 const firstCard=root.querySelector(".as-layout>.as-card:first-child");
 const secondCard=root.querySelector(".as-layout>.as-card:last-child");
 function details(title,open){const d=document.createElement("details");d.className="as-simple-details";d.open=!!open;const s=document.createElement("summary");s.textContent=title;d.appendChild(s);return d}
 const fields=firstCard?.querySelector(".as-fields");
 if(fields){
  const basic=["as-file","as-name","as-category","as-placement","as-description"];
  const advanced=details("More controls · Position, size, effects and schedule",false);
  const grid=document.createElement("div");grid.className="as-fields";advanced.appendChild(grid);
  [...fields.children].forEach(label=>{const input=label.querySelector("input,select,textarea");if(input&&!basic.includes(input.id))grid.appendChild(label)});
  fields.after(advanced);
 }
 if(secondCard){
  const headings=[...secondCard.querySelectorAll("h3")];
  const presets=secondCard.querySelector(".as-position");
  if(presets){const d=details("Quick placement options",false);presets.before(d);d.appendChild(presets)}
  const jhalar=headings.find(h=>/Decorative Jhalar/i.test(h.textContent));
  if(jhalar){const grid=jhalar.nextElementSibling;if(grid?.classList.contains("as-fields")){const d=details("Jhalar light settings",false);jhalar.after(d);d.appendChild(grid)}jhalar.remove()}
 }
 const editor=$("#as-editor-view");
 if(editor){
  const advanced=details("Advanced timeline and layer tools",false);
  const title=[...editor.querySelectorAll("h3")].find(h=>/timeline/i.test(h.textContent));
  if(title){const nodes=[];let n=title;while(n){const next=n.nextElementSibling;nodes.push(n);n=next;if(!n||n.id==="as-timeline"||n.classList.contains("as-note")){if(n)nodes.push(n);break}}
   title.before(advanced);nodes.forEach(x=>advanced.appendChild(x));
  }
  const addLayer=$("#as-add-layer"),addKey=$("#as-add-keyframe"),undo=$("#as-undo"),redo=$("#as-redo");
  [addLayer,addKey,undo,redo].forEach(b=>{if(b)b.hidden=true});
  const note=editor.querySelector(".as-note");if(note)note.textContent="Advanced timeline controls are being completed. Use Upload, Preview, Save and Publish for the working animation workflow.";
 }
 root.querySelectorAll("[data-as-tab]").forEach(b=>b.addEventListener("click",()=>{
  const map={editor:$("#as-editor-view"),catalog:$("#as-catalog-view"),placement:$("#as-placement-view"),triggers:$("#as-triggers-view")};
  const key=b.dataset.asTab;if(!map[key])return;
  Object.entries(map).forEach(([k,v])=>{if(v)v.hidden=k!==key});
  root.querySelectorAll("[data-as-tab]").forEach(x=>x.setAttribute("aria-pressed",String(x===b)));
  const target=map[key];target?.scrollIntoView({behavior:"smooth",block:"start"});
  say(({editor:"Editor opened. Upload, preview, save and publish here.",catalog:"Asset catalog opened.",placement:"Choose a placement preset.",triggers:"Set start and end dates here."})[key]||"Section opened.");
 }));
 const preview=$("#as-preview");
 function get(id){return $("#as-"+id)}
 function updatePosition(el,clientX,clientY){const r=preview.getBoundingClientRect();const x=Math.max(0,Math.min(100,(clientX-r.left)/r.width*100));const y=Math.max(0,Math.min(100,(clientY-r.top)/r.height*100));if(get("x"))get("x").value=Math.round(x);if(get("y"))get("y").value=Math.round(y);get("x")?.dispatchEvent(new Event("input",{bubbles:true}));get("y")?.dispatchEvent(new Event("input",{bubbles:true}))}
 function attachHandles(){
  if(!preview)return;const media=preview.querySelector("img,video");if(!media)return;
  media.style.touchAction="none";media.style.cursor="grab";
  if(preview.querySelector(".as-selection-outline"))return;
  const outline=document.createElement("div");outline.className="as-selection-outline";outline.innerHTML='<span class="as-handle nw"></span><span class="as-handle ne"></span><span class="as-handle sw"></span><span class="as-handle se"></span>';
  preview.appendChild(outline);
  let mode=null,start=null;
  outline.addEventListener("pointerdown",e=>{
   const handle=e.target.closest(".as-handle");mode=handle?"resize":"move";
   start={x:e.clientX,y:e.clientY,left:Number(get("x")?.value||50),top:Number(get("y")?.value||50),width:Number(get("width")?.value||100),height:Number(get("height")?.value||35)};
   outline.setPointerCapture?.(e.pointerId);e.preventDefault();
  });
  outline.addEventListener("pointermove",e=>{
   if(!mode||!start)return;const r=preview.getBoundingClientRect(),dx=(e.clientX-start.x)/r.width*100,dy=(e.clientY-start.y)/r.height*100;
   if(mode==="move"){if(get("x"))get("x").value=Math.max(0,Math.min(100,Math.round(start.left+dx)));if(get("y"))get("y").value=Math.max(0,Math.min(100,Math.round(start.top+dy)))}
   else {const factor=(e.target.classList.contains("nw")||e.target.classList.contains("sw"))?-1:1;if(get("width"))get("width").value=Math.max(5,Math.min(100,Math.round(start.width+dx*factor)));if(get("height"))get("height").value=Math.max(5,Math.min(100,Math.round(start.height+dy*factor)))}
   ["x","y","width","height"].forEach(k=>get(k)?.dispatchEvent(new Event("input",{bubbles:true})));
  });
  const stop=()=>{if(mode)say("Preview position updated. Save Animation to keep the change.");mode=null;start=null};outline.addEventListener("pointerup",stop);outline.addEventListener("pointercancel",stop);
 }
 const observer=new MutationObserver(()=>{if(preview?.querySelector("img,video"))attachHandles()});
 if(preview)observer.observe(preview,{childList:true});
 attachHandles();
 root.querySelectorAll("[data-as-place]").forEach(b=>b.addEventListener("click",()=>{
  const p=b.dataset.asPlace;const presets={top:[50,5,100],bottom:[50,95,100],left:[3,50,30],right:[97,50,30],corners:[50,50,100],fullscreen:[50,50,100],background:[50,50,100],floating:[50,50,60],custom:[50,50,50]};
  const v=presets[p];if(!v)return;
  ["x","y","width"].forEach((k,i)=>{if(get(k))get(k).value=v[i]});
  ["x","y","width"].forEach(k=>get(k)?.dispatchEvent(new Event("input",{bubbles:true})));
  if(get("placement"))get("placement").value=p;
  say("Placement set to "+p+". Preview updated; tap Save Animation to keep it.");
 }));
 const deviceButtons=root.querySelectorAll("[data-as-device]");
 deviceButtons.forEach(b=>b.addEventListener("click",()=>{
  const w={mobile:"390px",tablet:"760px",desktop:"100%"}[b.dataset.asDevice]||"390px";
  if(preview){preview.style.width="100%";preview.style.maxWidth=w}
  deviceButtons.forEach(x=>x.setAttribute("aria-pressed",String(x===b)));
  say(b.dataset.asDevice+" preview selected.");
 }));
 const search=$("#as-search");if(search)search.placeholder="Search by animation name or category";
 const upload=$("#as-upload");if(upload)upload.textContent="Upload file";
 const save=$("#as-save");if(save)save.textContent="Save Draft";
 const publish=$("#as-publish");if(publish)publish.textContent="Publish to User Panel";
 const reload=$("#as-reload");if(reload)reload.textContent="Refresh Library";
 const libraryTitle=[...secondCard?.querySelectorAll("h3")||[]].find(h=>/Animation Library/i.test(h.textContent));
 if(libraryTitle){
  const searchBox=$("#as-search"),library=$("#as-library"),note=library?.nextElementSibling;
  const d=details("My Animation Library",false);
  libraryTitle.before(d);
  [searchBox,library,note].forEach(node=>{if(node)d.appendChild(node)});
  libraryTitle.remove();
 }
 const newBtn=$("#as-new");if(newBtn)newBtn.textContent="＋ New Animation";
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();