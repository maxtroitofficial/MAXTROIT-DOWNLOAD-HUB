/* Animation Studio interaction repair: tabs, layer timeline, keyframes and history. */
(function(){
"use strict";
function init(){
 const root=document.getElementById("seasonal-effects-panel");if(!root||root.dataset.asInteractionsReady==="1")return;
 root.dataset.asInteractionsReady="1";
 const $=s=>root.querySelector(s),status=$("#as-status"),timeline=$("#as-timeline");
 const views={editor:$("#as-editor-view"),catalog:$("#as-catalog-view"),placement:$("#as-placement-view"),triggers:$("#as-triggers-view")};
 const say=m=>{if(status)status.textContent=m};
 const fields=["name","category","placement","layer","x","y","width","height","opacity","scale","rotation","depth","speed","mobile","desktop","start","end","description","hang","spacing","glow","wave","enabled","loop","target","direction","duration","delay","perspective","zindex","trigger-start","trigger-end","trigger","repeat"];
 let history=[],future=[],layers=[],keyframes=[],activeLayer=null,playing=false,playStart=0,playFrame=0,elapsed=0;
 const readState=()=>{const o={};fields.forEach(k=>{const e=$("#as-"+k);if(e)o[k]=e.type==="checkbox"?e.checked:e.value});return o};
 const applyState=o=>{fields.forEach(k=>{const e=$("#as-"+k);if(e&&o[k]!==undefined){if(e.type==="checkbox")e.checked=!!o[k];else e.value=o[k];e.dispatchEvent(new Event("input",{bubbles:true}))}})};
 function checkpoint(){history.push(readState());if(history.length>40)history.shift();future=[];buttons()}
 function buttons(){const u=$("#as-undo"),r=$("#as-redo");if(u)u.disabled=!history.length;if(r)r.disabled=!future.length}
 function undo(){if(!history.length)return;future.push(readState());applyState(history.pop());buttons();say("Last Animation Studio edit undone.")}
 function redo(){if(!future.length)return;history.push(readState());applyState(future.pop());buttons();say("Animation Studio edit restored.")}
 $("#as-undo")?.addEventListener("click",undo);$("#as-redo")?.addEventListener("click",redo);
 root.querySelectorAll("[data-as-tab]").forEach(b=>b.addEventListener("click",()=>{const key=b.dataset.asTab;if(!views[key])return;Object.entries(views).forEach(([k,v])=>{if(v)v.hidden=k!==key});root.querySelectorAll("[data-as-tab]").forEach(x=>x.setAttribute("aria-pressed",String(x===b)));say(({editor:"Animation Editor opened.",catalog:"Asset Catalog opened.",placement:"Placement Maps opened.",triggers:"Global Triggers & Scheduling opened."})[key]);}));
 const layerNames=["Top Jhalar","Floating Decorations","Background Snowfall","Foreground Effects","Festival Animation"];
 function renderTimeline(){
  if(!timeline)return;
  timeline.innerHTML="";
  const head=document.createElement("div");head.className="as-row";head.style.cssText="display:flex;gap:8px;align-items:center;padding:5px 3px;color:#91a5c5;font-size:10px";
  head.textContent="LAYERS  ·  Select a layer to edit its timeline";timeline.appendChild(head);
  layers.forEach((layer,index)=>{
   const row=document.createElement("div");row.className="as-row";row.dataset.layerId=layer.id;row.style.cssText="display:grid;grid-template-columns:minmax(105px,1fr) minmax(100px,2fr) auto;gap:6px;align-items:center;padding:7px;margin:5px 0;border:1px solid "+(activeLayer===layer.id?"#8378ff":"#29384d")+";border-radius:8px;background:"+(activeLayer===layer.id?"#211d42":"#0d1726");
   const title=document.createElement("button");title.type="button";title.textContent=layer.name;title.style.cssText="text-align:left;overflow:hidden;text-overflow:ellipsis";title.addEventListener("click",()=>{activeLayer=layer.id;renderTimeline();say("Selected layer: "+layer.name)});
   const track=document.createElement("div");track.style.cssText="height:25px;border-radius:6px;background:linear-gradient(90deg,#6258d9 "+Math.max(8,Math.min(100,layer.duration/60*100))+"%,#26364d 0);position:relative;overflow:hidden";
   keyframes.filter(k=>k.layerId===layer.id).forEach(k=>{const dot=document.createElement("i");dot.style.cssText="position:absolute;left:"+Math.max(0,Math.min(100,k.time/60*100))+"%;top:8px;width:9px;height:9px;transform:rotate(45deg);background:#ffd166";track.appendChild(dot)});
   const tools=document.createElement("div");tools.style.cssText="display:flex;gap:3px;flex-wrap:wrap";
   [["◉", "visibility"],["↕","up"],["⧉","duplicate"],["×","delete"]].forEach(([label,action])=>{const b=document.createElement("button");b.type="button";b.textContent=label;b.title=action;b.style.cssText="min-height:28px;padding:3px 7px;font-size:11px";b.addEventListener("click",()=>layerAction(layer.id,action));tools.appendChild(b)});
   row.append(title,track,tools);timeline.appendChild(row);
  });
  if(!layers.length){const empty=document.createElement("p");empty.className="as-note";empty.textContent="No timeline layers yet. Tap Add Layer to create one.";timeline.appendChild(empty)}
  const note=document.createElement("p");note.className="as-note";note.textContent="Layer timeline edits are currently an editor preview; they are not yet part of the published animation data.";timeline.appendChild(note);
 }
 function layerAction(id,action){const i=layers.findIndex(x=>x.id===id);if(i<0)return;checkpoint();const l=layers[i];if(action==="visibility"){l.visible=!l.visible;say(l.name+(l.visible?" visible":" hidden"))}if(action==="up"&&i>0){[layers[i-1],layers[i]]=[layers[i],layers[i-1]];say("Layer order changed.")}if(action==="duplicate"){const copy={...l,id:"layer_"+Date.now(),name:l.name+" Copy"};layers.splice(i+1,0,copy);activeLayer=copy.id;say("Layer duplicated.")}if(action==="delete"){layers.splice(i,1);keyframes=keyframes.filter(k=>k.layerId!==id);if(activeLayer===id)activeLayer=layers[0]?.id||null;say("Layer deleted.")}renderTimeline()}
 $("#as-add-layer")?.addEventListener("click",()=>{checkpoint();const name=layerNames[layers.length%layerNames.length];const layer={id:"layer_"+Date.now(),name,duration:8,visible:true};layers.push(layer);activeLayer=layer.id;renderTimeline();say(name+" added to timeline. Preview only; not yet saved to published data.")});
 $("#as-add-keyframe")?.addEventListener("click",()=>{if(!activeLayer){say("Pehle timeline mein ek layer select karein.");return}checkpoint();const layer=layers.find(x=>x.id===activeLayer);const time=keyframes.filter(x=>x.layerId===activeLayer).length*1.5;keyframes.push({id:"kf_"+Date.now(),layerId:activeLayer,time,state:readState()});renderTimeline();say("Keyframe added at "+time.toFixed(1)+"s. Keyframe playback/publishing is not yet connected.")});
 function previewAction(action){const host=$("#as-preview"),video=host?.querySelector("video"),img=host?.querySelector("img");if(action==="play"){playing=true;playStart=performance.now()-elapsed*1000;if(video)video.play().catch(()=>{});if(img)img.style.animationPlayState="running";tick()}if(action==="pause"){playing=false;elapsed=(performance.now()-playStart)/1000;if(video)video.pause();if(img)img.style.animationPlayState="paused";cancelAnimationFrame(playFrame);const state=$("#as-play-state");if(state)state.textContent="Paused · "+elapsed.toFixed(1)+"s"}if(action==="restart"){elapsed=0;playStart=performance.now();if(video){video.currentTime=0;video.play().catch(()=>{})}if(img){const src=img.src;img.src="";img.src=src;img.style.animationPlayState="running"}playing=true;tick()}}
 function tick(){if(!playing)return;elapsed=(performance.now()-playStart)/1000;const state=$("#as-play-state");if(state)state.textContent="Playing · "+elapsed.toFixed(1)+"s";playFrame=requestAnimationFrame(tick)}
 $("#as-play")?.addEventListener("click",()=>previewAction("play"));$("#as-pause")?.addEventListener("click",()=>previewAction("pause"));$("#as-restart")?.addEventListener("click",()=>previewAction("restart"));
 root.querySelectorAll("#as-preview-play,#as-preview-pause,#as-preview-restart").forEach(b=>{b.addEventListener("click",()=>{const a=b.id.endsWith("play")?"play":b.id.endsWith("pause")?"pause":"restart";previewAction(a)})});
 root.querySelectorAll("#as-preview-full").forEach(b=>b.addEventListener("click",()=>{const el=$("#as-preview");if(el?.requestFullscreen)el.requestFullscreen().catch(()=>say("Fullscreen is not available in this browser."))}));
 $("#as-reload")?.addEventListener("click",()=>{layers=[];keyframes=[];activeLayer=null;renderTimeline()});
 fields.forEach(k=>{const el=$("#as-"+k);if(el){el.addEventListener("change",()=>{checkpoint()})}});
 root.querySelectorAll("[data-as-place]").forEach(b=>b.addEventListener("click",()=>{const p=b.dataset.asPlace;const set=(k,v)=>{const e=$("#as-"+k);if(e){e.value=v;e.dispatchEvent(new Event("input",{bubbles:true}))}};checkpoint();set("placement",p);if(p==="top"){set("x",50);set("y",5);set("width",100)}else if(p==="bottom"){set("x",50);set("y",95);set("width",100)}else if(p==="left"){set("x",3);set("y",50);set("width",30)}else if(p==="right"){set("x",97);set("y",50);set("width",30)}else if(["corners","fullscreen","background"].includes(p)){set("x",50);set("y",50);set("width",100)}say("Placement preset applied: "+p)}));
 renderTimeline();buttons();
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();