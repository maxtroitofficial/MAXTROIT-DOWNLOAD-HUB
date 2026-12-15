(()=>{const $=s=>document.querySelector(s),login=$("#login-screen"),app=$("#admin-app"),form=$("#login-form"),status=$("#login-status"),frame=$("#site-preview"),say=t=>$("#editor-status").textContent=t,uid=window.ADMIN_UID;let doc=null,selected=null,editingText=false,edits={elements:{},orders:{}},history=[],future=[],drag=null;const visualTargetBaselines=new WeakMap();const authOk=u=>!!u&&!!uid&&u.uid===uid;let selectionEnabled=true;async function runVisualEditorAction(publish,button){
 if(button?.disabled)return;
 if(!window.hubCloud?.ready||!window.hubCloud?.db||!window.hubCloud?.auth){say("SAVE/PUBLISH FAILED: Firebase service ready nahi hai. Page refresh karke admin login karein.");return}
 if(!authOk(window.hubCloud.auth.currentUser)){say("SAVE/PUBLISH FAILED: Admin login required.");return}
 if(publish&&!confirm("Current editor changes ko public User Panel par publish karein?"))return;
 const actionButtons=[...document.querySelectorAll("#save,#publish,.we-save-action,.we-publish-action")];
 actionButtons.forEach(b=>{b.disabled=true;b.setAttribute("aria-busy","true")});
 say(publish?"Publish ho raha hai — please wait…":"Draft Firestore mein save ho raha hai…");
 try{
  const savedDraft=await saveDraft();
  const stamp=savedDraft.stamp;
  if(publish){
   const ref=hubCloud.db.collection("siteConfig").doc("visualEditor");
   // Publish the exact fingerprint-enriched payload that was saved and verified.
   // Publishing raw edits here discarded __target, preventing public fallback resolution.
   await editorFirestoreWait(()=>ref.set({publishedVisualEdits:savedDraft.draft,publishedUpdatedAt:stamp},{merge:true}),"Public publish write");
   await editorFirestoreWait(()=>hubCloud.db.collection("siteConfig").doc("public").set({visualEditsUpdated:stamp},{merge:true}),"Public publish compatibility marker");
   const check=await editorFirestoreWait(()=>ref.get(),"Public publish verification"),saved=check.data()||{};
   if(saved.publishedUpdatedAt!==stamp||stableJson(saved.publishedVisualEdits)!==stableJson(savedDraft.draft))throw Error("Public publish verification failed. Saved data match nahi hua.");
   visualPublishDirty=false;buttons();say("PUBLISH SAVED: Changes Firestore mein publish aur verify ho gaye. Preview ab naye published version ke saath reload ho raha hai.");refresh();
  }else{
   // Saving a draft must never consume the pending public publish action.
   // Keep Publish enabled until the published document is successfully verified.
   visualPublishDirty=true;
   buttons();
   say("SAVE SUCCESS: Draft Firestore mein save aur verify ho gaya. Publish to User Panel abhi bhi ready hai.");
  }
 }catch(e){say((publish?"PUBLISH FAILED: ":"SAVE FAILED: ")+editorError(e))}
 finally{actionButtons.forEach(b=>{b.removeAttribute("aria-busy")});actionButtons.forEach(b=>{if(b.id!=="publish"&&b.dataset.editorAction!=="publish")b.disabled=false});buttons()}
}
document.addEventListener("click",event=>{
 const button=event.target.closest("#save,#publish,[data-editor-action]");
 if(!button)return;
 event.preventDefault();event.stopImmediatePropagation();
 const publish=button.id==="publish"||button.dataset.editorAction==="publish";
 runVisualEditorAction(publish,button);
},true);

async function loadDraft(){try{const [snap,legacy]=await Promise.all([hubCloud.db.collection("siteConfig").doc("visualEditor").get(),hubCloud.db.collection("siteConfig").doc("public").get()]);const data=snap.data()||{},old=legacy.data()||{},draft=data.draftVisualEdits||old.editorStudioDraft?.visualEdits||old.visualEdits;if(draft&&typeof draft==="object"){edits={elements:draft.elements||{},orders:draft.orders||{}};visualPublishDirty=stableJson(edits)!==stableJson(data.publishedVisualEdits||{elements:{},orders:{}});buttons();if(doc)applyEdits();say("Saved draft load ho gaya. Publish karne par public website update hogi.");}else{edits={elements:{},orders:{}};visualPublishDirty=false;buttons();}}catch(e){say("Draft load nahi hua: "+(e.message||e));}}
function showLoginStatus(message){status.textContent=message;status.style.display="block";status.style.visibility="visible";status.style.minHeight="22px";status.setAttribute("aria-live","assertive")}
function renderAuth(u){if(!u){login.hidden=false;app.hidden=true;return}if(!authOk(u)){login.hidden=false;app.hidden=true;showLoginStatus("This account is not authorised.");hubCloud.auth.signOut().catch(()=>{});return}login.hidden=true;app.hidden=false;if(typeof loadDraft==="function")loadDraft();loadStartupSwitch()}
try{if(window.hubCloud?.ready&&hubCloud.auth){hubCloud.auth.onAuthStateChanged(renderAuth,error=>showLoginStatus("Authentication error: "+(error?.message||"Please try again.")))}else{const b=form.querySelector("button");b.disabled=false;showLoginStatus("Login service unavailable. Please refresh and try again.")}}catch(initError){showLoginStatus("Login setup error: "+(initError?.message||"Please refresh the page."))}
form.addEventListener("submit",async e=>{e.preventDefault();const d=new FormData(form),b=form.querySelector("button");if(!window.hubCloud?.ready||!hubCloud.auth){showLoginStatus("Login service unavailable. Please refresh the page.");return}b.disabled=true;showLoginStatus("Signing in…");try{const result=await hubCloud.auth.signInWithEmailAndPassword(String(d.get("email")||"").trim(),String(d.get("password")||""));if(!authOk(result.user)){showLoginStatus("This account is not authorised.");await hubCloud.auth.signOut()}}catch(err){const messages={"auth/invalid-credential":"Email or password is incorrect.","auth/user-not-found":"Email or password is incorrect.","auth/wrong-password":"Email or password is incorrect.","auth/too-many-requests":"Too many attempts. Wait a while and try again.","auth/network-request-failed":"Network error. Check your internet connection.","auth/operation-not-allowed":"Email/password sign-in is disabled in Firebase Authentication."};showLoginStatus(messages[err?.code]||("Login failed: "+(err?.message||err?.code||"Unknown error")))}finally{b.disabled=false}});
$("#logout").onclick=()=>hubCloud.auth.signOut().catch(()=>{});
function keyFor(el){
 const parts=[];let node=el;
 const unique=selector=>{try{return doc.querySelectorAll(selector).length===1}catch(e){return false}};
 const segment=n=>{
  const tag=n.tagName.toLowerCase();
  // Builder node IDs survive a fresh public render; prefer them over transient IDs/classes.
  for(const attr of ["data-node-id","data-section-id","data-download-id","data-id","name","aria-label"]){
   const value=n.getAttribute(attr);if(!value)continue;
   const candidate=tag+"["+attr+"="+JSON.stringify(value)+"]";
   if(unique(candidate))return candidate;
  }
  if(n.id){const candidate="#"+CSS.escape(n.id);if(unique(candidate))return candidate}
  const classes=[...n.classList].filter(c=>!c.startsWith("mx-")).sort();
  if(classes.length){for(let count=classes.length;count>0;count--){const candidate=tag+classes.slice(0,count).map(c=>"."+CSS.escape(c)).join("");if(unique(candidate))return candidate}}
  const siblings=n.parentElement?[...n.parentElement.children].filter(x=>x.tagName===n.tagName):[];
  return tag+(siblings.length>1?":nth-of-type("+(siblings.indexOf(n)+1)+")":"");
 };
 while(node&&node.nodeType===1&&node!==doc.body&&parts.length<12){
  parts.unshift(segment(node));
  const candidate=parts.join(" > ");
  if(unique(candidate))return candidate;
  node=node.parentElement;
 }
 return parts.join(" > ");
}
function valid(el){return el&&el.nodeType===1&&!el.closest(".mx-editor-ui")&&!["HTML","BODY","SCRIPT","STYLE","META","LINK","IFRAME","OPTION"].includes(el.tagName)&&!el.closest(".site-startup")&&!el.closest("#image-lightbox")}
let visualPublishDirty=false;
function snapshot(){history.push(JSON.stringify(edits));if(history.length>40)history.shift();future=[];visualPublishDirty=true;buttons()}
function buttons(){$("#undo").disabled=!history.length;$("#redo").disabled=!future.length;document.querySelectorAll("#save,.we-save-action").forEach(button=>{button.disabled=false;button.removeAttribute("aria-disabled")});document.querySelectorAll("#publish,.we-publish-action").forEach(button=>{button.disabled=!visualPublishDirty;button.setAttribute("aria-disabled",String(!visualPublishDirty))})}
function choose(el){if(selected){selected.classList.remove("mx-picked","mx-editing");selected.removeAttribute("contenteditable")}if(el&&!visualTargetBaselines.has(el))visualTargetBaselines.set(el,visualTargetFingerprint(el));editingText=false;selected=el;el.classList.add("mx-picked");$("#selected-label").textContent=el.tagName.toLowerCase()+(el.id?" #"+el.id:"")+" — selected";$("#delete").disabled=false;$("#reset").disabled=false;$("#edit-text").disabled=el.matches("img,svg,video,canvas")||el.children.length>0||!el.textContent.trim();$("#replace-image").disabled=!el.matches("img")}function updateInspector(el){$("#we-selected-name").textContent=el.tagName.toLowerCase()+(el.id?" #"+el.id:"");const cs=frame.contentWindow.getComputedStyle(el);$("#we-text-color").value=toHex(cs.color,"#111111");$("#we-bg-color").value=toHex(cs.backgroundColor,"#ffffff");$("#we-font-size").value=Math.max(10,Math.min(64,parseInt(cs.fontSize)||16));$("#we-radius").value=Math.max(0,Math.min(100,parseInt(cs.borderRadius)||0))}function toHex(v,f){const m=String(v).match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);return m?"#"+m.slice(1,4).map(x=>Number(x).toString(16).padStart(2,"0")).join(""):(/^#[0-9a-f]{6}$/i.test(v)?v:f)}
function clearPick(){if(doc?.querySelector(".mx-editor-ui"))doc.querySelector(".mx-editor-ui").style.display="none";if(selected){selected.classList.remove("mx-picked","mx-editing");selected.removeAttribute("contenteditable")}editingText=false;selected=null;$("#selected-label").textContent="Website par kisi element ko tap karo";$("#delete").disabled=true;$("#reset").disabled=true;$("#edit-text").disabled=true;$("#replace-image").disabled=true}
function applyEdits(){if(!doc)return;for(const [key,p] of Object.entries(edits.elements||{})){let el;try{el=doc.querySelector(key)}catch(e){}if(!el)continue;const keepHomepageHero=el.matches("main.wrap > .hero,#builder-published-content");if(typeof p.text==="string"&&!el.matches("img,svg,video,canvas")&&el.children.length===0)el.textContent=p.text;if(typeof p.src==="string"&&el.matches("img"))el.src=p.src;if(p.style)for(const [k,v] of Object.entries(p.style)){if(keepHomepageHero&&k==="display"&&v==="none")continue;el.style[k]=v}if(p.hidden===true&&!keepHomepageHero)el.hidden=true;if(p.hidden===false)el.hidden=false}for(const [parentKey,order] of Object.entries(edits.orders||{})){let parent;try{parent=doc.querySelector(parentKey)}catch(e){}if(!parent)continue;for(const key of order){let el;try{el=doc.querySelector(key)}catch(e){}if(el&&el.parentElement===parent)parent.appendChild(el)}}}
function enable(){try{doc=frame.contentDocument;if(!doc?.body)throw Error();let st=doc.getElementById("mx-editor-style");if(!st){st=doc.createElement("style");st.id="mx-editor-style";st.textContent=".mx-select-mode body,.mx-select-mode body *{-webkit-user-select:none!important;user-select:none!important;-webkit-touch-callout:none!important;cursor:crosshair!important;touch-action:pan-y!important}.mx-editor-ui,.mx-editor-ui *{pointer-events:auto!important;touch-action:pan-y!important;cursor:auto!important}img{-webkit-user-drag:none!important}.mx-hover{outline:2px dashed #7059ed!important;outline-offset:2px}.mx-picked{outline:3px solid #f59e0b!important;outline-offset:2px}.mx-editing{-webkit-user-select:text!important;user-select:text!important;cursor:text!important;outline:3px solid #22c55e!important}";st.textContent+= "@media(min-width:900px){.mx-editor-ui{left:auto!important;right:18px!important;top:18px!important;bottom:18px!important;width:330px!important;max-width:calc(100vw - 36px)!important;max-height:none!important;height:auto!important;border-radius:16px!important;padding:14px!important;background:#111827!important;border:1px solid #46536d!important;box-shadow:0 16px 48px #05091455!important}.mx-editor-ui .mx-editor-head{display:grid!important;grid-template-columns:1fr auto auto;gap:8px!important;padding-bottom:12px;border-bottom:1px solid #334155}.mx-editor-ui .mx-editor-head b{grid-column:1/-1;color:#a78bfa;font-size:11px;letter-spacing:1px}.mx-editor-ui .mx-editor-head span{grid-column:1/-1;font-size:14px;font-weight:700}.mx-editor-ui .mx-editor-bar{display:grid!important;grid-template-columns:1fr!important;overflow-y:auto!important;max-height:calc(100% - 76px)!important;padding:12px 2px!important}.mx-editor-ui .mx-tool-group{background:#182235!important;border-color:#35445d!important;padding:10px!important}.mx-editor-ui .mx-tool-group label{justify-content:space-between!important;min-height:34px}.mx-editor-ui .mx-tool-group input[type=range]{max-width:145px}.mx-editor-ui .mx-shape-gallery{grid-template-columns:repeat(3,minmax(0,1fr))!important}}@media(max-width:899px){.mx-editor-ui{left:8px!important;right:8px!important;bottom:calc(8px + env(safe-area-inset-bottom))!important;top:auto!important;width:auto!important;max-height:25dvh!important;overflow:auto!important;border-radius:14px!important;padding:8px!important;background:#17152b!important;border:1px solid #9b7af5!important;box-shadow:0 8px 28px #0008!important}.mx-editor-ui .mx-editor-head{display:grid!important;grid-template-columns:minmax(0,1fr) auto!important;gap:6px!important;align-items:center!important}.mx-editor-ui .mx-editor-head b{font-size:10px!important}.mx-editor-ui .mx-editor-head span{min-width:0!important;overflow:hidden!important;text-overflow:ellipsis!important;white-space:nowrap!important;font-size:12px!important}.mx-editor-ui .mx-editor-head button{min-height:40px!important;padding:7px 10px!important;font-size:12px!important}.mx-editor-ui .mx-editor-bar{grid-template-columns:minmax(0,1fr)!important;max-height:20dvh!important;overflow:auto!important}.mx-editor-ui button{min-height:42px!important}}";st.textContent+=".mx-editor-ui .mx-editor-bar[hidden]{display:none!important}.mx-editor-ui.mx-tools-open{max-height:68dvh!important;height:68dvh!important}.mx-editor-ui.mx-tools-open .mx-editor-bar{display:grid!important;max-height:calc(68dvh - 76px)!important;min-height:0!important;overflow-y:auto!important;overscroll-behavior:contain!important;-webkit-overflow-scrolling:touch!important}";st.textContent+=".mx-editor-ui{visibility:visible!important;pointer-events:auto!important}.mx-editor-ui[hidden]{display:none!important}";doc.head.appendChild(st)}
const win=doc.defaultView;
const ui=doc.createElement("div");ui.className="mx-editor-ui";ui.innerHTML='<div class="mx-editor-head"><b>SELECTED</b><span data-name>Tap an element</span><button type="button" data-act="move">Move element</button><button type="button" data-act="expand" aria-expanded="false">More tools</button><button type="button" data-act="close">Done</button></div><div class="mx-editor-bar" hidden><div class="mx-tool-group"><b>Content</b><button type="button" data-act="text">Edit text</button><button type="button" data-act="image">Replace image</button><button type="button" data-act="delete">Delete</button><button type="button" data-act="reset">Reset</button></div><div class="mx-tool-group"><b>Size & shape</b><label>Width <input data-style="width" type="range" min="10" max="100" value="100"></label><label>Height <input data-style="height" type="range" min="20" max="600" value="100"></label><label>Corner <input data-style="borderRadius" type="range" min="0" max="100" value="0"></label><div class="mx-shape-gallery"><button type="button" data-shape="square"><i class="mx-shape-preview sq"></i>Square</button><button type="button" data-shape="round"><i class="mx-shape-preview rd"></i>Rounded</button><button type="button" data-shape="pill"><i class="mx-shape-preview pill"></i>Pill</button><button type="button" data-shape="circle"><i class="mx-shape-preview circle"></i>Circle</button><button type="button" data-shape="oval"><i class="mx-shape-preview oval"></i>Oval</button><button type="button" data-shape="arch"><i class="mx-shape-preview arch"></i>Arch</button><button type="button" data-shape="blob"><i class="mx-shape-preview blob"></i>Blob</button><button type="button" data-shape="slant"><i class="mx-shape-preview slant"></i>Slant</button><button type="button" data-shape="diamond"><i class="mx-shape-preview diamond"></i>Diamond</button><button type="button" data-shape="hex"><i class="mx-shape-preview hex"></i>Hexagon</button><button type="button" data-shape="ticket"><i class="mx-shape-preview ticket"></i>Ticket</button><button type="button" data-shape="squircle"><i class="mx-shape-preview squircle"></i>Squircle</button></div></div><div class="mx-tool-group"><b>Appearance</b><label>Font <input data-style="fontSize" type="range" min="10" max="64" value="16"></label><label>Padding <input data-style="padding" type="range" min="0" max="60" value="12"></label><label>Opacity <input data-style="opacity" type="range" min="10" max="100" value="100"></label><div class="mx-tool-group mx-color-controls"><b>Colors</b><label class="mx-color-row"><span>Text color</span><input data-style="color" type="color" value="#ffffff"><output data-color-value="color">#FFFFFF</output></label><label class="mx-color-row"><span>Background color</span><input data-style="backgroundColor" type="color" value="#252044"><output data-color-value="backgroundColor">#252044</output></label></div><label>Image fit <select data-style="objectFit"><option value="cover">Cover</option><option value="contain">Contain</option><option value="fill">Fill</option></select></label></div><div class="mx-tool-group"><b>Text Design</b><label>Font style <select data-style="fontFamily"><option value="Arial, sans-serif">Modern Sans</option><option value="Georgia, serif">Elegant Serif</option><option value="&quot;Courier New&quot;, monospace">Tech Mono</option><option value="&quot;Trebuchet MS&quot;, sans-serif">Rounded</option><option value="cursive">Cursive / Handwriting</option><option value="&quot;Brush Script MT&quot;, cursive">Brush Script</option><option value="&quot;Comic Sans MS&quot;, cursive">Casual Script</option></select></label><label>Font weight <select data-style="fontWeight"><option value="400">Regular</option><option value="500">Medium</option><option value="600">Semi Bold</option><option value="700">Bold</option><option value="800">Extra Bold</option><option value="900">Black</option></select></label><label>Text style <select data-style="fontStyle"><option value="normal">Normal</option><option value="italic">Italic</option></select></label><label>Decoration <select data-style="textDecoration"><option value="none">None</option><option value="underline">Underline</option><option value="line-through">Strike through</option></select></label><label>Alignment <select data-style="textAlign"><option value="left">Left</option><option value="center">Center</option><option value="right">Right</option><option value="justify">Justify</option></select></label><label>Letter spacing <input data-style="letterSpacing" type="range" min="-2" max="12" step="0.5" value="0"></label><label>Line height <input data-style="lineHeight" type="range" min="0.8" max="2.5" step="0.1" value="1.4"></label></div><input data-file type="file" accept="image/*" hidden></div>'
ui.style.cssText="position:fixed;z-index:2147483647;left:8px;right:8px;bottom:calc(8px + env(safe-area-inset-bottom));top:auto;width:auto;height:auto;max-height:30dvh;overflow:hidden;font:14px Arial;color:#fff;background:#171329;border:1px solid #8b75ff;border-radius:14px;padding:10px;box-shadow:0 8px 30px #0008;display:none;flex-direction:column;touch-action:pan-y";
ui.querySelector(".mx-editor-bar").style.cssText="display:none;flex:1 1 auto;min-height:0;max-height:100%;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:8px;align-content:start;padding:10px 2px 4px;overflow-x:hidden;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;touch-action:pan-y";ui.querySelectorAll(".mx-tool-group").forEach(g=>g.style.cssText="display:flex;flex-wrap:wrap;align-items:center;gap:5px;padding:7px;border:1px solid #4c3e78;border-radius:8px;min-width:0");ui.querySelectorAll(".mx-tool-group>b").forEach(b=>b.style.cssText="width:100%;font-size:10px;letter-spacing:.5px;color:#c9bfff");ui.querySelector(".mx-editor-head").style.cssText="display:flex;align-items:center;gap:7px;min-height:32px;flex-wrap:wrap";ui.querySelector(".mx-editor-head span").style.cssText="flex:1;min-width:55px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#d8d0ff";
ui.querySelectorAll("button").forEach(b=>b.style.cssText="background:#392b69;color:white;border:1px solid #a99aff;border-radius:9px;padding:10px 12px;font:14px Arial;min-height:42px;touch-action:manipulation");ui.querySelector(".mx-shape-gallery").style.cssText="display:grid;grid-template-columns:repeat(3,minmax(72px,1fr));gap:8px;width:100%";ui.querySelectorAll(".mx-shape-gallery button").forEach(b=>{b.style.cssText+=";display:flex;flex-direction:column;align-items:center;gap:4px;font-size:10px"});ui.querySelectorAll(".mx-shape-preview").forEach(x=>x.style.cssText="display:block;width:42px;height:27px;background:linear-gradient(135deg,#e8dfff,#8b75ff);border:1px solid #fff8");ui.querySelector(".mx-shape-preview.sq").style.borderRadius="0";ui.querySelector(".mx-shape-preview.rd").style.borderRadius="8px";ui.querySelector(".mx-shape-preview.arch").style.borderRadius="50% 50% 4px 4px";ui.querySelector(".mx-shape-preview.oval").style.borderRadius="50%";ui.querySelector(".mx-shape-preview.blob").style.borderRadius="38% 62% 63% 37% / 40% 45% 55% 60%";ui.querySelector(".mx-shape-preview.slant").style.clipPath="polygon(12% 0,100% 0,88% 100%,0 100%)";ui.querySelector(".mx-shape-preview.pill").style.borderRadius="999px";ui.querySelector(".mx-shape-preview.circle").style.width="27px";ui.querySelector(".mx-shape-preview.circle").style.borderRadius="50%";ui.querySelector(".mx-shape-preview.diamond").style.clipPath="polygon(50% 0,100% 50%,50% 100%,0 50%)";ui.querySelector(".mx-shape-preview.hex").style.clipPath="polygon(25% 0,75% 0,100% 50%,75% 100%,25% 100%,0 50%)";ui.querySelector(".mx-shape-preview.ticket").style.clipPath="polygon(0 0,100% 0,100% 35%,90% 50%,100% 65%,100% 100%,0 100%,0 65%,10% 50%,0 35%)";ui.querySelector(".mx-shape-preview.squircle").style.borderRadius="35%";
ui.querySelectorAll("label").forEach(b=>b.style.cssText="display:flex;align-items:center;gap:3px;color:white");ui.querySelectorAll(".mx-color-row").forEach(row=>row.style.cssText="display:grid;grid-template-columns:minmax(90px,1fr) 52px 76px;align-items:center;gap:10px;width:100%;min-height:52px;padding:8px 10px;background:#101827;border:1px solid #53627c;border-radius:10px;color:#fff;font-weight:600");ui.querySelectorAll(".mx-color-row input[type=color]").forEach(input=>input.style.cssText="display:block;width:48px;height:40px;padding:3px;border:2px solid #dbeafe;border-radius:9px;background:#fff;cursor:pointer");ui.querySelectorAll(".mx-color-row output").forEach(out=>out.style.cssText="font:12px monospace;color:#e2e8f0;text-align:right");
ui.style.display="none";
doc.body.appendChild(ui);
 doc.documentElement.classList.add("mx-select-mode");
let uiTarget=null,moveMode=false,activeDrag=null;
function cssColorHex(value,fallback){const m=String(value||"").match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);if(m)return "#"+m.slice(1,4).map(v=>Number(v).toString(16).padStart(2,"0")).join("").toUpperCase();if(/^#[0-9a-f]{6}$/i.test(value))return value.toUpperCase();return fallback}function showInline(el){uiTarget=el;const name=ui.querySelector("[data-name]");if(name)name.textContent=el.tagName.toLowerCase()+(el.id?" #"+el.id:"")+" — selected";ui.style.display="flex";ui.style.visibility="visible";ui.style.pointerEvents="auto";ui.style.flexDirection="column";ui.style.overflow="hidden";}
ui.addEventListener("pointerdown",e=>e.stopPropagation(),true);ui.addEventListener("click",e=>{e.stopPropagation();e.preventDefault();const b=e.target.closest("button");if(!b)return;if(b.dataset.act==="move"){moveMode=!moveMode;b.textContent=moveMode?"Stop moving":"Move element";say(moveMode?"Move mode on: selected element ko drag karo.":"Move mode off: website scroll aur element selection normal.");return;}if(b.dataset.act==="expand"){const bar=ui.querySelector(".mx-editor-bar");const open=bar.hidden||bar.style.display==="none";bar.hidden=!open;bar.style.display=open?"grid":"none";ui.classList.toggle("mx-tools-open",open);b.textContent=open?"Hide tools":"More tools";b.setAttribute("aria-expanded",String(open));ui.style.height=open?"min(68dvh,680px)":"auto";ui.style.maxHeight=open?"min(68dvh,680px)":"30dvh";ui.style.display="flex";ui.style.flexDirection="column";ui.style.overflow="hidden";say(open?"Editing tools open. Toolbox ko scroll karke saare controls use karo.":"Toolbox band.");return;}if(b.dataset.act==="text"&&uiTarget&&!uiTarget.matches("img,svg,video,canvas")){editingText=true;uiTarget.setAttribute("contenteditable","true");uiTarget.style.userSelect="text";uiTarget.focus()}if(b.dataset.act==="image")ui.querySelector("[data-file]").click();if(b.dataset.act==="delete"&&uiTarget){snapshot();const k=keyFor(uiTarget);edits.elements[k]={...(edits.elements[k]||{}),hidden:true};uiTarget.hidden=true;ui.style.display="none"}if(b.dataset.act==="reset"&&uiTarget){snapshot();delete edits.elements[keyFor(uiTarget)];uiTarget=null;selected=null;refresh();say("Selected element reset. Save ya Publish dabao.")}if(b.dataset.act==="close")ui.style.display="none";if(b.dataset.shape&&uiTarget){snapshot();const shapes={square:{borderRadius:"0",clipPath:"none"},round:{borderRadius:"22px",clipPath:"none"},pill:{borderRadius:"999px",clipPath:"none"},circle:{borderRadius:"50%",clipPath:"none",aspectRatio:"1 / 1"},arch:{borderRadius:"50% 50% 10px 10px",clipPath:"none"},oval:{borderRadius:"50%",clipPath:"none"},blob:{borderRadius:"38% 62% 63% 37% / 40% 45% 55% 60%",clipPath:"none"},slant:{borderRadius:"0",clipPath:"polygon(12% 0,100% 0,88% 100%,0 100%)"},diamond:{borderRadius:"0",clipPath:"polygon(50% 0,100% 50%,50% 100%,0 50%)"},hex:{borderRadius:"0",clipPath:"polygon(25% 0,75% 0,100% 50%,75% 100%,25% 100%,0 50%)"},ticket:{borderRadius:"0",clipPath:"polygon(0 0,100% 0,100% 35%,90% 50%,100% 65%,100% 100%,0 100%,0 65%,10% 50%,0 35%)"},squircle:{borderRadius:"35%",clipPath:"none"}};const p=shapes[b.dataset.shape];if(p){for(const [k,v] of Object.entries(p)){uiTarget.style[k]=v;storeStyle(uiTarget,k,v)}say("Shape apply hua. Preview mein check karo.")}}},true);
function storeStyle(el,key,value){const k=keyFor(el);edits.elements[k]={...(edits.elements[k]||{}),style:{...(edits.elements[k]?.style||{}),[key]:value}}}
ui.querySelectorAll("[data-style]").forEach(input=>input.addEventListener("input",()=>{if(!uiTarget)return;let key=input.dataset.style,val=input.value;if(key==="width")val=val+"%";else if(key==="height"||key==="borderRadius"||key==="fontSize"||key==="padding"||key==="letterSpacing")val=val+"px";else if(key==="lineHeight")val=String(Number(val));else if(key==="opacity")val=String(Number(val)/100);snapshot();uiTarget.style[key]=val;storeStyle(uiTarget,key,val)}));ui.querySelectorAll(".mx-color-row input[type=color]").forEach(input=>input.addEventListener("input",()=>{const out=ui.querySelector(`[data-color-value="${input.dataset.style}"]`);if(out)out.textContent=input.value.toUpperCase()}));
ui.querySelector("[data-file]").addEventListener("change",e=>{const file=e.target.files?.[0];if(!file||!uiTarget?.matches("img"))return;const reader=new FileReader();reader.onload=()=>{snapshot();const k=keyFor(uiTarget);edits.elements[k]={...(edits.elements[k]||{}),src:String(reader.result)};uiTarget.src=String(reader.result)};reader.readAsDataURL(file);e.target.value=""});
doc.addEventListener("input",e=>{const el=e.target;if(el?.isContentEditable){const k=keyFor(el);edits.elements[k]={...(edits.elements[k]||{}),text:el.innerText??el.textContent};visualPublishDirty=true;buttons();say("Text change record ho raha hai. Save ya Publish dabao.")}},true);doc.addEventListener("focusout",e=>{const el=e.target;if(el?.isContentEditable){const k=keyFor(el);edits.elements[k]={...(edits.elements[k]||{}),text:el.innerText??el.textContent};el.removeAttribute("contenteditable");el.classList.remove("mx-editing");editingText=false;visualPublishDirty=true;buttons();say("Text preview update hua. Ab Save ya Publish dabao.")}},true);
const block=e=>{if(activeDrag&&(e.type==="pointerup"||e.type==="pointercancel"))return;if(!selectionEnabled)return;const path=typeof e.composedPath==="function"?e.composedPath():[e.target];const el=path.find(n=>n&&n.nodeType===1)||e.target?.closest?.("*");if(!valid(el))return;if(editingText&&selected&&(el===selected||selected.contains(el))&&["click","keydown","keyup","input","beforeinput","compositionstart","compositionend","pointerdown","pointerup"].includes(e.type)){e.stopPropagation();return}e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();};
["click","dblclick","auxclick","contextmenu","submit","change","input","keydown","keyup","mousedown","mouseup","pointerup","pointercancel","dragstart"].forEach(type=>{win.addEventListener(type,block,true);doc.addEventListener(type,block,true)});win.addEventListener("focusin",e=>{if(selectionEnabled&&valid(e.target)&&!editingText){e.target.blur();e.preventDefault();e.stopImmediatePropagation()}},true);
win.addEventListener("pointerdown",e=>{if(!selectionEnabled)return;let el=e.target.closest("*");try{const range=doc.caretRangeFromPoint?.(e.clientX,e.clientY);const textNode=range?.startContainer?.nodeType===3?range.startContainer:null;let textEl=textNode?.parentElement||null;if(textEl){while(textEl&&valid(textEl)&&textEl.children.length>0){const directText=[...textEl.childNodes].some(n=>n.nodeType===3&&n.textContent.trim());if(directText)break;const next=textNode.parentElement===textEl?null:textNode.parentElement;if(!next)break;textEl=next;}if(valid(textEl))el=textEl;}}catch(_){}if(!valid(el))return;if(window.__MAXTROIT_AUTO_ACTION_PICKER&&window.__MAXTROIT_AUTO_ACTION_PICKER(el,keyFor(el))){e.stopPropagation();e.stopImmediatePropagation();e.preventDefault();return;}if(editingText&&selected&&(el===selected||selected.contains(el)))return;choose(el);updateInspector(el);showInline(el);e.stopPropagation();e.stopImmediatePropagation();e.preventDefault();if(moveMode){e.preventDefault();const tr=win.getComputedStyle(el).translate||el.style.translate||"0px 0px";const parts=tr.split(/\\s+/);activeDrag={el,id:e.pointerId,x:e.clientX,y:e.clientY,bx:parseFloat(parts[0])||0,by:parseFloat(parts[1])||0,oldTouchAction:el.style.getPropertyValue("touch-action"),oldTouchPriority:el.style.getPropertyPriority("touch-action")};el.style.setProperty("touch-action","none","important");try{e.target.setPointerCapture(e.pointerId)}catch(_){}}},true);;;
win.addEventListener("pointermove",e=>{if(!activeDrag||e.pointerId!==activeDrag.id)return;e.preventDefault();e.stopPropagation();const dx=e.clientX-activeDrag.x,dy=e.clientY-activeDrag.y;const tx=activeDrag.bx+dx,ty=activeDrag.by+dy;activeDrag.el.style.translate=tx+"px "+ty+"px";},{capture:true});win.addEventListener("pointerup",e=>{if(!activeDrag||e.pointerId!==activeDrag.id)return;const drag=activeDrag,el=drag.el;const val=el.style.translate||win.getComputedStyle(el).translate||"0px 0px";el.style.setProperty("touch-action",drag.oldTouchAction,drag.oldTouchPriority);if(!drag.oldTouchAction)el.style.removeProperty("touch-action");snapshot();storeStyle(el,"translate",val);activeDrag=null;say("Element position updated. Save ya Publish dabao.");},{capture:true});win.addEventListener("pointercancel",()=>{if(activeDrag){const drag=activeDrag,el=drag.el;const val=el.style.translate||win.getComputedStyle(el).translate||"0px 0px";el.style.setProperty("touch-action",drag.oldTouchAction,drag.oldTouchPriority);if(!drag.oldTouchAction)el.style.removeProperty("touch-action");snapshot();storeStyle(el,"translate",val);activeDrag=null;say("Element move saved in editor.");}},{capture:true});win.addEventListener("mouseover",e=>{if(!selectionEnabled)return;const el=e.target.closest("*");if(valid(el))el.classList.add("mx-hover")},true);win.addEventListener("mouseout",e=>{if(selectionEnabled)e.target.closest("*")?.classList.remove("mx-hover")},true);
applyEdits();ui.style.overflowY="auto";ui.style.webkitOverflowScrolling="touch";ui.style.overscrollBehavior="contain";ui.style.touchAction="pan-y";ui.querySelector(".mx-editor-bar").style.overflow="visible";say("EDIT MODE ON: Preview sirf editing ke liye hai. Website ke original buttons/actions disabled hain.");}catch(e){say("Preview load nahi hua. Refresh dabao.")}}
frame.addEventListener("load",async()=>{try{const w=frame.contentWindow;if(w?.__MAXTROIT_STARTUP_READY)await Promise.race([w.__MAXTROIT_STARTUP_READY,new Promise(resolve=>setTimeout(resolve,9000))]);const started=Date.now();while(Date.now()-started<9000&&!w?.__MAXTROIT_VISUAL_EDIT_REPORT)await new Promise(resolve=>setTimeout(resolve,100));await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));}catch(e){}enable();});
function refresh(){clearPick();frame.contentWindow.location.reload();say("Preview reload ho raha hai…")}const expandPreview=$("#expand-site-preview"),previewArea=document.querySelector(".preview-area");function setPreviewExpanded(on){previewArea.classList.toggle("preview-expanded",on);expandPreview.setAttribute("aria-pressed",String(on));expandPreview.textContent=on?"Restore editor view":"Expand preview";}expandPreview?.addEventListener("click",()=>setPreviewExpanded(!previewArea.classList.contains("preview-expanded")));document.addEventListener("keydown",e=>{if(e.key==="Escape"&&previewArea.classList.contains("preview-expanded"))setPreviewExpanded(false)});$("#reload").onclick=refresh;
$("#edit-text").onclick=()=>{if(!selected||selected.matches("img,svg,video,canvas")||selected.children.length>0||!selected.textContent.trim())return;editingText=true;selected.classList.add("mx-editing");selected.setAttribute("contenteditable","true");selected.focus();say("Ab preview ke andar text type karo. Editing complete karne ke liye doosri jagah tap karo.")};
frame.addEventListener("load",()=>{});
$("#replace-image").onclick=()=>{if(selected?.matches("img"))$("#image-file").click()};function inspectorStyle(id,key,unit=""){const input=$(id);input.addEventListener("input",()=>{if(!selected)return;snapshot();const value=input.value+(unit||"");selected.style[key]=value;const k=keyFor(selected);edits.elements[k]={...(edits.elements[k]||{}),style:{...(edits.elements[k]?.style||{}),[key]:value}}})}inspectorStyle("#we-text-color","color");inspectorStyle("#we-bg-color","backgroundColor");inspectorStyle("#we-font-size","fontSize","px");inspectorStyle("#we-radius","borderRadius","px");document.addEventListener("click",event=>{const control=event.target.closest(".we-nav,.we-action");if(!control)return;const action=control.dataset.weAction;if(control.dataset.weMode==="select"){selectionEnabled=true;say("Select mode: preview mein element tap karein.");return;}if(!action)return;event.preventDefault();if(action==="undo"){$("#undo").click();return}if(action==="redo"){$("#redo").click();return}if(action==="refresh"){refresh();return}if(!selected){say("Pehle website preview mein element select karein.");return}if(action==="move"){moveMode=true;say("Move mode on: selected element ko preview mein drag karein.");return}if(action==="text"){if(selected.matches("img,svg,video,canvas")||selected.children.length>0||!selected.textContent.trim()){say("Is element ka text directly edit nahi ho sakta.");return}editingText=true;selected.classList.add("mx-editing");selected.setAttribute("contenteditable","true");selected.focus();say("Preview mein text edit karein; complete karne ke liye doosri jagah tap karein.");return}if(action==="image"){if(selected.matches("img"))$("#image-file").click();else say("Image replace karne ke liye image select karein.");return}if(action==="delete"){$("#delete").click();return}if(action==="reset"){$("#reset").click();return}},true);document.querySelectorAll("[data-editor-shape]").forEach(b=>b.addEventListener("click",()=>{if(!selected){say("Pehle preview mein element select karo.");return}const shapes={square:["0","none"],round:["22px","none"],pill:["999px","none"],circle:["50%","none"],oval:["50%","none"],diamond:["0","polygon(50% 0,100% 50%,50% 100%,0 50%)"]};const p=shapes[b.dataset.editorShape];if(!p)return;snapshot();selected.style.borderRadius=p[0];selected.style.clipPath=p[1];const k=keyFor(selected);edits.elements[k]={...(edits.elements[k]||{}),style:{...(edits.elements[k]?.style||{}),borderRadius:p[0],clipPath:p[1]}};say("Shape selected element par apply ho gaya. Save ya Publish karo.")}));
$("#image-file").onchange=async e=>{const file=e.target.files?.[0];if(!file||!selected?.matches("img"))return;if(!file.type.startsWith("image/")){say("Image file select karo.");return}const reader=new FileReader();reader.onload=()=>{snapshot();const k=keyFor(selected);edits.elements[k]={...(edits.elements[k]||{}),src:String(reader.result)};selected.src=String(reader.result);say("Image preview update hua. Save ya Publish karo.")};reader.readAsDataURL(file);e.target.value=""};
$("#delete").onclick=()=>{if(!selected)return;snapshot();const k=keyFor(selected);edits.elements[k]={...(edits.elements[k]||{}),hidden:true};selected.hidden=true;clearPick();say("Element preview se hata diya. Save ya Publish karo.")};
$("#reset").onclick=()=>{if(!selected)return;snapshot();const k=keyFor(selected);delete edits.elements[k];selected.hidden=false;clearPick();refresh();say("Element reset hua. Save ya Publish karo.");};
$("#undo").onclick=()=>{if(!history.length)return;future.push(JSON.stringify(edits));edits=JSON.parse(history.pop());visualPublishDirty=true;refresh();buttons()};$("#redo").onclick=()=>{if(!future.length)return;history.push(JSON.stringify(edits));edits=JSON.parse(future.pop());visualPublishDirty=true;refresh();buttons()};
let startupEnabled=false,startupConfig={enabled:false,animation:"fade",textAnimation:"fade",speed:.8,duration:1800,displayDuration:8,delay:0,logoSize:210,glowEnabled:true,glowColor:"#70bfff",glowIntensity:65,glowSize:35,shineEnabled:true,shineColor:"#ffffff",shineSpeed:1300,shineBrightness:75,shineWidth:22,background:"#16091f",backgroundMode:"gradient",textColor:"#ffffff",font:"montserrat",fontWeight:"700",fontSize:22,letterSpacing:1,textAlign:"center",textEffect:"shadow",label:"MAXTROIT OFFICIAL",easing:"ease-out",logo:"",glowEnabled:true,glowColor:"#70bfff",glowIntensity:65,glowSize:35,shineEnabled:true,shineColor:"#ffffff",shineSpeed:1300,shineBrightness:75,shineWidth:22,logoX:50,logoY:43,labelX:50,labelY:72};
function setFlashEditorMode(open){
 const panel=$("#flash-editor-panel"),frame=$("#site-preview"),tab=$("#flash-editor-tab"),title=$("#preview-mode-title");
 panel.hidden=!open;frame.hidden=!!open;
 document.body.classList.toggle("flash-editor-workspace",!!open);
 tab.setAttribute("aria-pressed",String(!!open));
 title.textContent=open?"Flash Screen Preview":"Website Preview";
 if(open){renderFlashPreview();replayFlashPreview();requestAnimationFrame(()=>window.scrollTo({top:0,behavior:"instant"}))}
}
$("#flash-editor-tab").addEventListener("click",()=>setFlashEditorMode($("#flash-editor-panel").hidden));
async function optimizeSiteLogoDataUrl(file){
 const maxBytes=650*1024;
 if(!file||!/^image\/(png|jpeg|webp)$/.test(file.type))throw Error("PNG, JPG ya WebP image select karein.");
 if(!window.createImageBitmap)throw Error("Is browser mein image optimization supported nahi hai. Chrome update karein.");
 const bitmap=await createImageBitmap(file);
 try{
  const scale=Math.min(1,1024/Math.max(bitmap.width,bitmap.height));
  const canvas=document.createElement("canvas");canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
  const ctx=canvas.getContext("2d");ctx.clearRect(0,0,canvas.width,canvas.height);ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
  for(const quality of [.94,.9,.86,.82,.78,.74,.7,.66]){
   const blob=await new Promise(resolve=>canvas.toBlob(resolve,"image/webp",quality));
   if(blob&&blob.size<=maxBytes){
    const dataUrl=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result||""));reader.onerror=()=>reject(new Error("Image read failed"));reader.readAsDataURL(blob)});
    return dataUrl;
   }
  }
  throw Error("Image optimize hone ke baad bhi 650 KB se badi hai. Chhoti image select karein.");
 }finally{bitmap.close?.()}
}
/* Main website logo settings — separate from the Flash Screen logo. */
function setLogoSettingsMode(open){
 const panel=$("#logo-settings-panel"),preview=document.querySelector(".preview-area"),flash=$("#flash-editor-panel"),design=$("#design-studio"),music=$("#fm-admin"),social=$("#social-admin"),dock=document.querySelector(".tool-dock");
 panel.hidden=!open;if(preview)preview.hidden=open;if(flash)flash.hidden=true;if(design)design.hidden=true;if(music)music.hidden=true;if(social)social.hidden=true;if(dock)dock.hidden=open;
 document.body.classList.toggle("logo-settings-workspace",open);
 $("#logo-settings-tab").setAttribute("aria-pressed",String(open));
 ["flash-editor-tab","design-studio-tab","fm-admin-tab","downloads-admin-tab","analytics-admin-tab","social-admin-tab"].forEach(id=>{const el=$("#"+id);if(el)el.setAttribute("aria-pressed","false")});
 if(open)loadLogoSettings();
}
let siteLogoDraft="",siteLogoSavedSize=64,siteLogoFileDraft=null,siteLogoPreviewUrl="";
function renderSiteLogoPreview(){
 const img=$("#site-logo-preview"),fallback=$("#site-logo-fallback"),size=Math.max(32,Math.min(120,Number($("#site-logo-size").value)||64));
 $("#site-logo-size-value").textContent=size+" px";
 img.style.width=size+"px";img.style.height=size+"px";img.style.objectFit="contain";
 if(siteLogoDraft){img.src=siteLogoPreviewUrl||siteLogoDraft;img.hidden=false;fallback.hidden=true}else{img.hidden=true;fallback.hidden=false}
}
async function loadLogoSettings(){
 const out=$("#site-logo-status");out.textContent="Logo settings load ho rahi hain…";
 try{const db=hubCloud.db,logoSnap=await db.collection("siteConfig").doc("publicLogo").get(),legacySnap=await db.collection("siteConfig").doc("public").get(),current=logoSnap.exists?(logoSnap.data()||{}):{},legacy=legacySnap.exists?(legacySnap.data()||{}):{},data={...legacy,...current,logo:String(current.logo||legacy.logo||""),siteLogoSize:Number(current.siteLogoSize)||Number(legacy.siteLogoSize)||64};siteLogoDraft=String(data.logo||"");siteLogoSavedSize=Math.max(32,Math.min(120,Number(data.siteLogoSize)||64));siteLogoFileDraft=null;$("#site-logo-size").value=siteLogoSavedSize;renderSiteLogoPreview();out.textContent=siteLogoDraft?"Saved website logo load ho gaya.":"Abhi custom website logo set nahi hai."}
 catch(e){out.textContent="Logo settings load failed: "+e.message}
}
$("#logo-settings-tab").addEventListener("click",()=>setLogoSettingsMode($("#logo-settings-panel").hidden));
$("#site-logo-size").addEventListener("input",renderSiteLogoPreview);
$("#site-logo-file").addEventListener("change",e=>{
 const file=e.target.files?.[0];if(!file)return;
 if(!/^image\/(png|jpeg|webp)$/.test(file.type)){ $("#site-logo-status").textContent="PNG, JPG ya WebP image select karein.";e.target.value="";return}
 if(file.size>10*1024*1024){$("#site-logo-status").textContent="Original image 10 MB se chhoti honi chahiye; save se pehle optimize hogi.";e.target.value="";return}
 if(siteLogoPreviewUrl)URL.revokeObjectURL(siteLogoPreviewUrl);
 siteLogoFileDraft=file;siteLogoPreviewUrl=URL.createObjectURL(file);siteLogoDraft="pending-upload";
 renderSiteLogoPreview();$("#site-logo-status").textContent="Preview update ho gaya. Website par apply karne ke liye Save & Apply dabayein.";e.target.value="";
});
$("#site-logo-remove").addEventListener("click",()=>{siteLogoFileDraft=null;if(siteLogoPreviewUrl){URL.revokeObjectURL(siteLogoPreviewUrl);siteLogoPreviewUrl=""}siteLogoDraft="";renderSiteLogoPreview();$("#site-logo-status").textContent="Logo remove preview. Save & Apply dabakar confirm karein."});
$("#site-logo-save").addEventListener("click",async()=>{
 const button=$("#site-logo-save"),out=$("#site-logo-status");if(!authOk(hubCloud.auth.currentUser)){out.textContent="Admin login required.";return}
 button.disabled=true;out.textContent="Website logo upload aur save ho raha hai…";
 try{
  const ref=hubCloud.db.collection("siteConfig").doc("publicLogo"),size=Math.max(32,Math.min(120,Number($("#site-logo-size").value)||64));
  let finalLogo=siteLogoDraft;
  if(siteLogoFileDraft)finalLogo=await optimizeSiteLogoDataUrl(siteLogoFileDraft);
  await ref.set({logo:finalLogo,logoRemoved:!finalLogo,siteLogoSize:size,updatedAt:firebase.firestore.FieldValue.serverTimestamp()},{merge:true});
  const check=await ref.get(),saved=check.data()||{};
  if(String(saved.logo||"")!==finalLogo||saved.logoRemoved!==!finalLogo||Number(saved.siteLogoSize)!==size)throw Error("Save verify nahi hua");
  siteLogoDraft=finalLogo;siteLogoFileDraft=null;siteLogoSavedSize=size;try{const cached=JSON.parse(localStorage.getItem("maxTroitStartupTheme")||"{}");localStorage.setItem("maxTroitStartupTheme",JSON.stringify({...cached,logo:finalLogo}))}catch(cacheError){}
  if(siteLogoPreviewUrl){URL.revokeObjectURL(siteLogoPreviewUrl);siteLogoPreviewUrl=""}
  renderSiteLogoPreview();out.textContent="Website logo save, upload aur verify ho gaya. Public website par apply ho gaya.";
  if(frame?.contentWindow)frame.contentWindow.location.reload();
 }catch(e){out.textContent="Logo save failed: "+(e.code?e.code+" — ":"")+(e.message||e)}
 finally{button.disabled=false}
});

/* Website Templates: built-in templates + sandboxed custom HTML import. */
let customDesignSource="",customDesignFileName="";
function setDesignStudioMode(open){
 const panel=$("#design-studio"),preview=document.querySelector(".preview-area"),music=$("#fm-admin"),dock=document.querySelector(".tool-dock");
 panel.hidden=!open;if(preview)preview.hidden=open;if(music)music.hidden=true;if(dock)dock.hidden=open;
 document.body.classList.toggle("design-workspace",open);
 $("#design-studio-tab").setAttribute("aria-pressed",String(open));
 $("#flash-editor-tab").setAttribute("aria-pressed","false");$("#fm-admin-tab").setAttribute("aria-pressed","false");
 if(open)loadDesignStudioState();
}
async function loadDesignStudioState(){
 const out=$("#design-studio-status");
 try{
  const snap=await hubCloud.db.collection("siteConfig").doc("public").get(),data=snap.data()||{},active=data.templateId||"midnight";
  document.querySelectorAll("[data-template]").forEach(b=>b.classList.toggle("active",b.dataset.template===active));
  const templates=Array.isArray(data.uploadedTemplates)?data.uploadedTemplates.filter(t=>t&&t.kind==="html"&&t.id):[];
  const custom=templates.find(t=>t.id===data.activeUploadedTemplateId);
  if(custom)$("#design-name").value=custom.name||"My custom template";
  const list=$("#design-saved-template-list");
  if(list)list.innerHTML=templates.length?templates.map(t=>'<div class="design-saved-template-row"><span><b>'+String(t.name||"Untitled template").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))+'</b>'+(t.id===data.activeUploadedTemplateId?' <small>Active</small>':'')+'</span><button type="button" data-remove-uploaded-template="'+String(t.id).replace(/[^a-zA-Z0-9_-]/g,"")+'">Remove</button></div>').join(""):"<p>No custom templates added yet.</p>";
  out.textContent=custom?"Active custom template: "+(custom.name||"Untitled"):"Current design: "+active+". Choose another design below.";
 }catch(e){out.textContent="Template settings load nahi hui: "+e.message}
}
document.addEventListener("click",async e=>{
 const remove=e.target.closest("[data-remove-uploaded-template]");
 if(!remove)return;
 const id=remove.getAttribute("data-remove-uploaded-template");
 if(!id||!authOk(hubCloud.auth.currentUser)){ $("#design-studio-status").textContent="Admin login required.";return}
 const out=$("#design-studio-status");remove.disabled=true;
 try{
  const ref=hubCloud.db.collection("siteConfig").doc("public"),snap=await ref.get(),data=snap.data()||{},templates=Array.isArray(data.uploadedTemplates)?data.uploadedTemplates:[];
  if(!templates.some(t=>t&&t.id===id&&t.kind==="html"))throw Error("Template nahi mila.");
  const remaining=templates.filter(t=>!(t&&t.id===id));
  const patch={uploadedTemplates:remaining};
  if(data.activeUploadedTemplateId===id){patch.activeUploadedTemplateId=null;patch.templateId="midnight";}
  await ref.set(patch,{merge:true});
  out.textContent="Custom template remove ho gaya.";
  if(data.activeUploadedTemplateId===id)frame.contentWindow?.location?.reload();
  await loadDesignStudioState();
 }catch(err){out.textContent="Template remove failed: "+err.message}
 finally{remove.disabled=false}
});

async function applyPresetDesign(id){
 const allowed=["midnight","clean","neon","editorial","ocean","sunset","minimal","creator","market","arcade"];if(!allowed.includes(id))return;
 const out=$("#design-studio-status"),buttons=[...document.querySelectorAll("[data-template]")];buttons.forEach(b=>b.disabled=true);out.textContent="Template apply ho raha hai…";
 try{const ref=hubCloud.db.collection("siteConfig").doc("public");await ref.set({templateId:id,activeUploadedTemplateId:null},{merge:true});const verify=await ref.get();if(verify.data()?.templateId!==id)throw Error("Template save verify nahi hua");
 buttons.forEach(b=>b.classList.toggle("active",b.dataset.template===id));out.textContent=id+" template save aur apply ho gaya. Public website update ho rahi hai.";frame.contentWindow?.location?.reload();
 }catch(e){out.textContent="Apply failed: "+e.message}finally{buttons.forEach(b=>b.disabled=false)}
}
$("#design-studio-tab").addEventListener("click",()=>setDesignStudioMode($("#design-studio").hidden));
$("#design-studio-close").addEventListener("click",()=>setDesignStudioMode(false));
document.querySelectorAll("[data-template]").forEach(b=>b.addEventListener("click",()=>applyPresetDesign(b.dataset.template)));
$("#design-html-file").addEventListener("change",async e=>{
 const file=e.target.files?.[0];if(!file)return;
 if(!/\.html?$/i.test(file.name)){e.target.value="";$("#design-studio-status").textContent="Sirf .html ya .htm file upload karo.";return}
 if(file.size>180000){e.target.value="";$("#design-studio-status").textContent="HTML file 180 KB se chhoti rakho, kyunki design Firebase mein save hoga.";return}
 try{customDesignSource=await file.text();if(!/<html[\s>]/i.test(customDesignSource)||!/<body[\s>]/i.test(customDesignSource))throw Error("Valid complete HTML document upload karo.");
 customDesignFileName=file.name;$("#design-name").value=file.name.replace(/\.html?$/i,"").slice(0,60);$("#design-preview-custom").disabled=false;$("#design-apply-custom").disabled=false;
 const out=$("#design-studio-status");out.textContent="File ready: "+file.name+" ("+Math.ceil(file.size/1024)+" KB). Preview kar sakte ho.";
 }catch(err){customDesignSource="";$("#design-preview-custom").disabled=true;$("#design-apply-custom").disabled=true;$("#design-studio-status").textContent="File read nahi hui: "+err.message}
});
$("#design-preview-custom").addEventListener("click",()=>{if(!customDesignSource)return;const preview=$("#design-custom-preview");preview.hidden=false;preview.srcdoc=customDesignSource;$("#design-studio-status").textContent="Custom template preview ready. Check karke Save & Apply karo."});
$("#design-apply-custom").addEventListener("click",async()=>{
 if(!customDesignSource||!authOk(hubCloud.auth.currentUser)){ $("#design-studio-status").textContent="Admin login required ya HTML file missing hai.";return}
 const button=$("#design-apply-custom"),out=$("#design-studio-status");button.disabled=true;out.textContent="Custom template save ho rahi hai…";
 try{const ref=hubCloud.db.collection("siteConfig").doc("public"),snap=await ref.get(),data=snap.data()||{},id="custom-"+Date.now(),name=String($("#design-name").value||customDesignFileName||"My custom template").trim().slice(0,60);
 const templates=Array.isArray(data.uploadedTemplates)?data.uploadedTemplates.filter(t=>t&&t.id!==id):[];templates.push({id,name,kind:"html",html:customDesignSource,updatedAt:Date.now()});
 await ref.set({templateId:"uploaded",uploadedTemplates:templates,activeUploadedTemplateId:id},{merge:true});
 const check=await ref.get(),saved=check.data()||{},picked=(saved.uploadedTemplates||[]).find(t=>t.id===id&&t.kind==="html");
 if(saved.templateId!=="uploaded"||saved.activeUploadedTemplateId!==id||picked?.html!==customDesignSource)throw Error("Custom template save verify nahi hua");
 out.textContent="Custom template save aur apply ho gayi. Public website update ho rahi hai.";frame.contentWindow?.location?.reload();
 }catch(e){out.textContent="Custom template save failed: "+e.message}finally{button.disabled=false}
});

function readFlashEditor(){return {...startupConfig,animation:$("#fs-animation").value,textAnimation:$("#fs-text-animation").value,speed:Number($("#fs-speed").value),logoX:Number(startupConfig.logoX??50),logoY:Number(startupConfig.logoY??43),labelX:Number(startupConfig.labelX??50),labelY:Number(startupConfig.labelY??72),duration:Math.max(500,Math.min(12000,Number($("#fs-duration").value)||2200)),displayDuration:Math.max(3,Math.min(30,Number($("#fs-display-duration").value)||8)),delay:Math.max(0,Math.min(5000,Number($("#fs-delay").value)||0)),logoSize:Number($("#fs-size").value),glowEnabled:$("#fs-glow-enabled").value==="true",glowColor:$("#fs-glow-color").value,glowIntensity:Number($("#fs-glow-intensity").value),glowSize:Number($("#fs-glow-size").value),shineEnabled:$("#fs-shine-enabled").value==="true",shineColor:$("#fs-shine-color").value,shineSpeed:Number($("#fs-shine-speed").value),shineBrightness:Number($("#fs-shine-brightness").value),shineWidth:Number($("#fs-shine-width").value),background:$("#fs-background").value,backgroundMode:$("#fs-background-mode").value,textColor:$("#fs-text-color").value,font:$("#fs-font").value,fontWeight:$("#fs-font-weight").value,fontSize:Number($("#fs-font-size").value),letterSpacing:Number($("#fs-letter-spacing").value),textAlign:$("#fs-text-align").value,textEffect:$("#fs-text-effect").value,label:$("#fs-label").value.trim()||"MAXTROIT OFFICIAL",easing:$("#fs-easing").value}}
function fillFlashEditor(){const m={animation:"fs-animation",textAnimation:"fs-text-animation",speed:"fs-speed",duration:"fs-duration",displayDuration:"fs-display-duration",delay:"fs-delay",logoSize:"fs-size",glowEnabled:"fs-glow-enabled",glowColor:"fs-glow-color",glowIntensity:"fs-glow-intensity",glowSize:"fs-glow-size",shineEnabled:"fs-shine-enabled",shineColor:"fs-shine-color",shineSpeed:"fs-shine-speed",shineBrightness:"fs-shine-brightness",shineWidth:"fs-shine-width",background:"fs-background",backgroundMode:"fs-background-mode",textColor:"fs-text-color",font:"fs-font",fontWeight:"fs-font-weight",fontSize:"fs-font-size",letterSpacing:"fs-letter-spacing",textAlign:"fs-text-align",textEffect:"fs-text-effect",label:"fs-label",easing:"fs-easing"};for(const [key,id] of Object.entries(m))$( "#"+id).value=startupConfig[key]??startupConfigDefault[key];}
const startupConfigDefault={animation:"fade",textAnimation:"fade",speed:.8,duration:1800,displayDuration:8,delay:0,logoSize:210,background:"#16091f",backgroundMode:"gradient",textColor:"#ffffff",font:"montserrat",fontWeight:"700",fontSize:22,letterSpacing:1,textAlign:"center",textEffect:"shadow",label:"MAXTROIT OFFICIAL",easing:"ease-out",logoX:50,logoY:43,labelX:50,labelY:72};
function bindFlashStageDrag(){const stage=$("#fs-stage");if(!stage||stage.dataset.dragBound)return;stage.dataset.dragBound="1";for(const el of [$("#fs-preview-logo"),$("#fs-preview-label")]){el.addEventListener("pointerdown",e=>{if(el===$("#fs-preview-label")&&e.detail>1)return;e.preventDefault();e.stopPropagation();const rect=stage.getBoundingClientRect(),er=el.getBoundingClientRect(),startX=e.clientX,startY=e.clientY,left=er.left+er.width/2,top=er.top+er.height/2;el.setPointerCapture?.(e.pointerId);el.style.cursor="grabbing";const move=ev=>{const box=stage.getBoundingClientRect(),w=Math.max(1,box.width),h=Math.max(1,box.height),halfW=Math.min(er.width/2,w/2),halfH=Math.min(er.height/2,h/2);const x=Math.max(halfW,Math.min(w-halfW,(left+ev.clientX-startX)-box.left)),y=Math.max(halfH,Math.min(h-halfH,(top+ev.clientY-startY)-box.top));const px=Math.round(x/w*100),py=Math.round(y/h*100);el.style.left=px+"%";el.style.top=py+"%";if(el.id==="fs-preview-logo"){startupConfig.logoX=px;startupConfig.logoY=py}else{startupConfig.labelX=px;startupConfig.labelY=py}};const up=ev=>{try{el.releasePointerCapture?.(ev.pointerId)}catch(_){}el.style.cursor="grab";el.removeEventListener("pointermove",move);el.removeEventListener("pointerup",up);el.removeEventListener("pointercancel",up);$("#fs-status").textContent="Position update hui. Save Flash Settings dabao."};el.addEventListener("pointermove",move);el.addEventListener("pointerup",up);el.addEventListener("pointercancel",up)});el.style.cursor="grab";el.style.touchAction="none"}const label=$("#fs-preview-label");label.addEventListener("dblclick",()=>{$("#fs-label").focus();$("#fs-label").select()});$("#fs-grid-toggle").addEventListener("change",e=>stage.classList.toggle("fs-grid-on",e.target.checked));stage.classList.toggle("fs-grid-on",$("#fs-grid-toggle").checked)}
function renderFlashPreview(){const c=readFlashEditor(),stage=$("#fs-stage"),img=$("#fs-preview-logo"),label=$("#fs-preview-label");if(!stage)return;bindFlashStageDrag();stage.querySelector(".fs-puzzle-pieces")?.remove();stage.style.background=c.backgroundMode==="solid"?c.background:"radial-gradient(ellipse at 50% 0%,#4a174b 0%,#24102f 36%,#16091f 78%)";stage.style.position="relative";label.style.color=c.textColor||"#ffffff";const fontStacks={system:"system-ui, sans-serif",arial:"Arial, Helvetica, sans-serif",montserrat:"Montserrat, Arial, sans-serif",georgia:"Georgia, serif",impact:"Impact, Haettenschweiler, sans-serif",monospace:"ui-monospace, monospace",trebuchet:"Trebuchet MS, sans-serif",cursive:"cursive"};label.style.fontFamily=fontStacks[c.font]||fontStacks.system;label.style.fontWeight=String(c.fontWeight||700);label.style.fontSize=Math.max(12,Math.min(48,Number(c.fontSize)||24))+"px";label.style.letterSpacing=Math.max(0,Math.min(10,Number(c.letterSpacing)||0))+"px";label.style.textAlign=c.textAlign||"center";label.style.textShadow=c.textEffect==="glow"?"0 0 8px currentColor,0 0 18px currentColor":c.textEffect==="neon"?"0 0 4px currentColor,0 0 12px currentColor,0 0 24px currentColor":c.textEffect==="shadow"?"0 3px 8px rgba(0,0,0,.75)":"none";if(document.activeElement!==label)label.textContent=c.label;img.style.width=Math.min(300,c.logoSize)+"px";img.style.height=Math.min(300,c.logoSize)+"px";img.style.maxWidth="calc(100% - 16px)";img.style.maxHeight="calc(100% - 16px)";img.style.objectFit="contain";img.style.objectPosition="center";img.style.boxSizing="border-box";img.style.transformOrigin="center center";img.style.visibility="visible";img.style.filter=c.glowEnabled?("drop-shadow(0 0 "+Math.max(0,Number(c.glowSize)||35)+"px "+c.glowColor+") drop-shadow(0 0 "+Math.max(0,Number(c.glowSize)||35)*.45+"px "+c.glowColor+")"):"none";img.style.opacity="1";let shine=stage.querySelector(".fs-logo-shine");if(!shine){shine=document.createElement("span");shine.className="fs-logo-shine";shine.style.position="absolute";stage.appendChild(shine)}if(c.logo){img.src=c.logo;img.hidden=false}else img.hidden=true;shine.style.display=c.shineEnabled&&Number(c.shineBrightness)>0&&!!c.logo?"block":"none";shine.style.setProperty("--shine-color",/^#[0-9a-fA-F]{6}$/.test(String(c.shineColor||""))?c.shineColor:"#ffffff");if(c.logo)shine.style.setProperty("--shine-mask",'url("'+String(c.logo).replace(/"/g,"%22")+'")');else shine.style.removeProperty("--shine-mask");shine.style.setProperty("--shine-duration",Math.max(400,Number(c.shineSpeed)||1300)+"ms");shine.style.setProperty("--shine-alpha",String(Math.max(0,Math.min(100,Number(c.shineBrightness)||0))/100));shine.style.setProperty("--shine-width",Math.max(5,Math.min(60,Number(c.shineWidth)||22))+"%");shine.style.left=(Number(c.logoX??50))+"%";shine.style.top=(Number(c.logoY??43))+"%";shine.style.transform="translate(-50%,-50%)";shine.style.width=Math.min(300,c.logoSize)+"px";shine.style.height=Math.min(300,c.logoSize)+"px";for(const [el,x,y] of [[img,c.logoX,c.logoY],[label,c.labelX,c.labelY]]){el.style.position="absolute";el.style.left=x+"%";el.style.top=y+"%";el.style.transform="translate(-50%,-50%)";el.style.touchAction="none";el.style.cursor=el===label?"text":"grab";el.style.opacity="1";if(el!==img)el.style.filter="none";el.getAnimations().forEach(a=>a.cancel())}}
function animatePuzzleTiles(img,c,mode,duration,loop){const stage=$("#fs-stage");stage.querySelector(".fs-puzzle-pieces")?.remove();if(!img.complete||!img.naturalWidth){img.onload=()=>{if(!$("#fs-stage").hidden)replayFlashPreview()};return}const box=img.getBoundingClientRect(),sr=stage.getBoundingClientRect();if(!box.width||!box.height)return;const cols=3,rows=3,grid=document.createElement("span");grid.className="fs-puzzle-pieces";Object.assign(grid.style,{position:"absolute",left:(box.left-sr.left)+"px",top:(box.top-sr.top)+"px",width:box.width+"px",height:box.height+"px",display:"grid",gridTemplateColumns:"repeat(3,minmax(0,1fr))",gridTemplateRows:"repeat(3,minmax(0,1fr))",gap:"0",overflow:"visible",pointerEvents:"none",zIndex:"4"});for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){const n=row*cols+col,tile=document.createElement("span"),dx=mode==="onebyone"?0:mode==="shatter"?(col-1)*115+(row%2?34:-34):(col-1)*38+(row%2?18:-18),dy=mode==="onebyone"?(-110-n*9):mode==="shatter"?(row-1)*125+(col%2?28:-28):(row-1)*48+(col%2?16:-16),rot=mode==="onebyone"?0:mode==="shatter"?(n%2?95:-95):(n%2?24:-24);tile.className="startup-puzzle-piece";tile.style.cssText="display:block;min-width:0;min-height:0;width:100%;height:100%;box-sizing:border-box;border:0;outline:0;animation:none;filter:none;background-image:url("+JSON.stringify(img.currentSrc||img.src)+");background-repeat:no-repeat;background-size:302% 302%;background-position:"+(col*50)+"% "+(row*50)+"%;opacity:0";grid.appendChild(tile);tile.animate([{opacity:0,transform:"translate("+dx+"px,"+dy+"px) rotate("+rot+"deg) scale(.72)"},{opacity:1,transform:"translate(0,0) rotate(0) scale(1)"}],{duration:Math.max(260,duration*.45),delay:c.delay+Math.round(n*(duration*.13)),easing:c.easing||"cubic-bezier(.2,.8,.25,1)",fill:"both",iterations:loop?Infinity:1})}stage.appendChild(grid);img.style.visibility="hidden";const finish=()=>{if(!loop){grid.remove();img.style.visibility="visible"}};if(!loop)setTimeout(finish,duration+c.delay+duration*.45+duration*.13*8+180)}
function replayFlashPreview(){const loop=$("#fs-loop-preview")?.checked===true,c=readFlashEditor(),img=$("#fs-preview-logo"),label=$("#fs-preview-label"),duration=Math.max(200,Math.min(40000,c.duration/c.speed)),presets={fade:[{opacity:0},{opacity:1}],zoom:[{opacity:0,transform:"translate(-50%,-50%) scale(.15)"},{opacity:1,transform:"translate(-50%,-50%) scale(1.08)",offset:.82},{transform:"translate(-50%,-50%) scale(1)"}],rotate:[{opacity:0,transform:"translate(-50%,-50%) rotate(-220deg) scale(.2)"},{opacity:1,transform:"translate(-50%,-50%) rotate(0) scale(1)"}],flip:[{opacity:0,transform:"translate(-50%,-50%) perspective(700px) rotateY(100deg)"},{opacity:1,transform:"translate(-50%,-50%) perspective(700px) rotateY(0)"}],circle:[{opacity:0,clipPath:"circle(0 at 50% 50%)"},{opacity:1,clipPath:"circle(75% at 50% 50%)"}],slide:[{opacity:0,transform:"translate(-50%,-50%) translateY(150px) scale(.86)",filter:"blur(10px)"},{opacity:1,transform:"translate(-50%,-50%) translateY(-8px) scale(1.02)",filter:"blur(0)",offset:.82},{opacity:1,transform:"translate(-50%,-50%) translateY(0) scale(1)",filter:"blur(0)"}],bounce:[{opacity:0,transform:"translate(-50%,-50%) scale(.3) translateY(-80px)"},{opacity:1,transform:"translate(-50%,-50%) scale(1.08)",offset:.78},{transform:"translate(-50%,-50%) scale(1)"}],spiral:[{opacity:0,transform:"translate(-50%,-50%) rotate(-900deg) scale(.05)"},{opacity:1,transform:"translate(-50%,-50%) rotate(540deg) scale(1.08)",offset:.82},{opacity:1,transform:"translate(-50%,-50%) rotate(720deg) scale(1)"}],shatter:[{opacity:0,transform:"translate(-50%,-50%) scale(.2) rotate(35deg)",filter:"blur(14px)"},{opacity:1,transform:"translate(-50%,-50%) scale(1) rotate(0)",filter:"blur(0)"}],scan:[{opacity:0,clipPath:"inset(0 0 100% 0)"},{opacity:1,clipPath:"inset(0 0 0 0)"}],glow:[{opacity:0,filter:"brightness(3) blur(12px)",transform:"translate(-50%,-50%) scale(.7)"},{opacity:1,filter:"brightness(1) blur(0)",transform:"translate(-50%,-50%) scale(1)"}],wave:[{opacity:0,transform:"translate(-50%,-50%) translateY(45px) skewY(12deg)"},{opacity:1,transform:"translate(-50%,-50%) translateY(0) skewY(0)"}]};for(const el of [img,label])el.getAnimations().forEach(a=>a.cancel());$("#fs-stage").querySelector(".fs-puzzle-pieces")?.remove();img.style.visibility="visible";const logoMode=c.animation;if(!img.hidden&&["puzzle","onebyone","shatter"].includes(logoMode))animatePuzzleTiles(img,c,logoMode,duration,loop);else if(!img.hidden)img.animate(presets[logoMode]||presets.fade,{duration,easing:c.easing,delay:c.delay,fill:"both",iterations:loop?Infinity:1});const textModes={fade:[{opacity:0},{opacity:1}],rise:[{opacity:0,transform:"translateY(16px)"},{opacity:1,transform:"translateY(0)"}],pop:[{opacity:0,transform:"scale(.5)"},{opacity:1,transform:"scale(1.08)",offset:.8},{opacity:1,transform:"scale(1)"}],type:[{opacity:1,clipPath:"inset(0 100% 0 0)"},{opacity:1,clipPath:"inset(0)"}],glow:[{opacity:0,filter:"blur(8px) brightness(2)"},{opacity:1,filter:"blur(0) brightness(1)"}],slideleft:[{opacity:0,transform:"translateX(-60px)"},{opacity:1,transform:"translateX(0)"}],slideright:[{opacity:0,transform:"translateX(60px)"},{opacity:1,transform:"translateX(0)"}],blur:[{opacity:0,filter:"blur(18px)",transform:"scale(1.15)"},{opacity:1,filter:"blur(0)",transform:"scale(1)"}],flip:[{opacity:0,transform:"perspective(500px) rotateX(90deg)"},{opacity:1,transform:"perspective(500px) rotateX(0)"}],wave:[{opacity:0,transform:"translateY(18px) skewY(8deg)"},{opacity:1,transform:"translateY(0) skewY(0)"}],bounce:[{opacity:0,transform:"scale(.35)"},{opacity:1,transform:"scale(1.12)",offset:.7},{opacity:1,transform:"scale(1)"}],neon:[{opacity:0,filter:"brightness(3) drop-shadow(0 0 16px currentColor)"},{opacity:1,filter:"brightness(1) drop-shadow(0 0 5px currentColor)"},{opacity:1,filter:"brightness(2) drop-shadow(0 0 16px currentColor)"},{opacity:1,filter:"brightness(1) drop-shadow(0 0 5px currentColor)"}],tracking:[{opacity:0,letterSpacing:"18px"},{opacity:1,letterSpacing:(Number(c.letterSpacing)||1)+"px"}],word:[{opacity:0,transform:"translateY(24px)",filter:"blur(6px)"},{opacity:1,transform:"translateY(0)",filter:"blur(0)"}]};if(c.textAnimation==="none"){label.getAnimations().forEach(a=>a.cancel());label.style.opacity="1"}else{const textFrames=(textModes[c.textAnimation]||textModes.fade).map(frame=>frame.transform?{...frame,transform:"translate(-50%,-50%) "+frame.transform}:frame);label.animate(textFrames,{duration,easing:c.easing,delay:c.delay,fill:"both",iterations:loop?Infinity:1})}}
function setupFlashDrag(){const label=$("#fs-preview-label");label.contentEditable="true";label.spellcheck=false;label.setAttribute("aria-label","Flash Screen text — click and type to edit");label.style.cursor="text";label.addEventListener("click",e=>{e.stopPropagation();label.focus()});label.addEventListener("input",()=>{startupConfig.label=label.textContent;$("#fs-label").value=label.textContent;$("#fs-status").textContent="Text update hua. Save Flash Settings dabao."})}/* Drag is handled once by bindFlashStageDrag; avoid competing pointer handlers. */
async function loadStartupSwitch(){const box=$("#startup-master-switch"),label=$("#startup-switch-status");try{const base=hubCloud.db.collection("siteConfig"),[snap,logoSnap]=await Promise.all([base.doc("public").get(),base.doc("flashLogo").get()]),data=snap.data()||{},saved=data.startupScreen||{},logoData=logoSnap.data()||{};startupConfig={...startupConfigDefault,...saved,animation:saved.animation||startupConfigDefault.animation,textAnimation:saved.textAnimation||startupConfigDefault.textAnimation,easing:saved.easing||startupConfigDefault.easing,backgroundMode:saved.backgroundMode||(saved.background&&saved.background!=="#16091f"?"solid":"gradient"),logo:logoData.dataUrl||(saved.logoRemoved===true?"":(saved.logo||data.logo||""))};startupEnabled=startupConfig.enabled===true;box.checked=startupEnabled;label.textContent=startupEnabled?"PUBLIC · Flash Screen website par active hai.":"PRIVATE · Flash Screen website par band hai.";fillFlashEditor();$("#fs-solid-color-wrap").hidden=$("#fs-background-mode").value!=="solid";renderFlashPreview();replayFlashPreview();$("#fs-status").textContent="Flash Screen settings load ho gayi."}catch(e){label.textContent="Flash Screen status load nahi hua: "+e.message;$("#fs-status").textContent="Settings load nahi hui: "+e.message}}
$("#startup-master-switch").addEventListener("change",async e=>{const box=e.currentTarget,label=$("#startup-switch-status"),turnOn=box.checked;box.disabled=true;try{const ref=hubCloud.db.collection("siteConfig").doc("public"),snap=await ref.get(),old=snap.data()?.startupScreen||{};await ref.set({startupScreen:{...old,enabled:turnOn}},{merge:true});const verify=await ref.get();if(verify.data()?.startupScreen?.enabled!==turnOn)throw Error("Switch save verify nahi hua");startupEnabled=turnOn;startupConfig={...startupConfig,enabled:turnOn};label.textContent=turnOn?"PUBLIC · Flash Screen website par active hai.":"PRIVATE · Flash Screen website par band hai."}catch(err){box.checked=!turnOn;label.textContent="Save failed: "+err.message}finally{box.disabled=false}});
["fs-animation","fs-text-animation","fs-speed","fs-duration","fs-display-duration","fs-delay","fs-size","fs-background","fs-background-mode","fs-text-color","fs-font","fs-font-weight","fs-font-size","fs-letter-spacing","fs-text-align","fs-text-effect","fs-easing","fs-glow-enabled","fs-glow-color","fs-glow-intensity","fs-glow-size","fs-shine-enabled","fs-shine-color","fs-shine-speed","fs-shine-brightness","fs-shine-width"].forEach(id=>$("#"+id).addEventListener("input",()=>{const solid=$("#fs-background-mode").value==="solid";$("#fs-solid-color-wrap").hidden=!solid;renderFlashPreview();replayFlashPreview()}));["fs-glow-color","fs-glow-intensity","fs-glow-size","fs-glow-enabled"].forEach(id=>$("#"+id).addEventListener("change",()=>{renderFlashPreview();replayFlashPreview()}));$("#fs-label").addEventListener("input",()=>renderFlashPreview());$("#fs-background-mode").addEventListener("change",()=>{const solid=$("#fs-background-mode").value==="solid";$("#fs-solid-color-wrap").hidden=!solid;renderFlashPreview();replayFlashPreview()});
$("#fs-label").addEventListener("input",()=>{const label=$("#fs-preview-label");label.textContent=$("#fs-label").value;startupConfig.label=$("#fs-label").value;});
let startupLogoFileDraft=null,startupLogoPreviewUrl="";$("#fs-logo").addEventListener("change",e=>{const file=e.target.files?.[0];if(!file)return;if(!/^image\/(png|jpeg|webp|gif)$/.test(file.type)){$("#fs-status").textContent="PNG, JPG, WebP ya GIF image select karein.";e.target.value="";return}if(startupLogoPreviewUrl)URL.revokeObjectURL(startupLogoPreviewUrl);startupLogoFileDraft=file;startupLogoPreviewUrl=URL.createObjectURL(file);startupConfig.logo=startupLogoPreviewUrl;renderFlashPreview();replayFlashPreview();$("#fs-status").textContent="Logo preview ready. Save Flash Settings dabakar upload karein.";e.target.value=""});

async function saveFlashSettings(button){
 const label=$("#fs-status");button.disabled=true;
 const withTimeout=(promise,stage,ms=45000)=>Promise.race([promise,new Promise((_,reject)=>setTimeout(()=>reject(new Error(stage+" mein timeout. Internet/Firebase connection check karke dobara try karein.")),ms))]);
 try{
  label.textContent="Step 1/4: Flash settings read ho rahi hain…";
  const next=readFlashEditor();next.enabled=startupEnabled;
  const base=hubCloud.db.collection("siteConfig"),ref=base.doc("public"),logoRef=base.doc("flashLogo");
  const snap=await withTimeout(ref.get(),"Firestore read"),old=snap.data()?.startupScreen||{};
  let logoDataUrl=null;
  if(startupLogoFileDraft){
   label.textContent="Step 2/4: Flash logo Firestore mein save ho raha hai…";
   if(!authOk(hubCloud.auth.currentUser))throw Error("Admin login required.");
   if(!/^image\/(png|jpeg|webp|gif)$/.test(startupLogoFileDraft.type))throw Error("Unsupported logo format.");
   label.textContent="Step 2/4: Image optimize karke save ho rahi hai…";
   logoDataUrl=await withTimeout(new Promise((resolve,reject)=>{
    const reader=new FileReader();
    reader.onerror=()=>reject(new Error("Image read nahi ho payi."));
    reader.onload=async()=>{
     try{
      const source=String(reader.result||"");
      if(!source.startsWith("data:"+startupLogoFileDraft.type+";base64,"))throw Error("Image format invalid.");
      if(startupLogoFileDraft.type==="image/gif"&&source.length<=820000){resolve(source);return}
      const bitmap=await createImageBitmap(startupLogoFileDraft);
      const scale=Math.min(1,1400/Math.max(bitmap.width,bitmap.height));
      const canvas=document.createElement("canvas");canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
      const ctx=canvas.getContext("2d");if(!ctx)throw Error("Image processor unavailable.");
      ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close?.();
      let quality=.9,encoded=canvas.toDataURL("image/webp",quality);
      while(encoded.length>820000&&quality>.48){quality-=.08;encoded=canvas.toDataURL("image/webp",quality)}
      if(encoded.length>820000)throw Error("Image bahut badi hai. Chhoti image select karein.");
      resolve(encoded);
     }catch(error){reject(error)}
     finally{reader.onload=null}
    };
    reader.readAsDataURL(startupLogoFileDraft);
   }),"Image optimize");
   await withTimeout(logoRef.set({dataUrl:logoDataUrl,contentType:(logoDataUrl.match(/^data:([^;]+)/)||[])[1]||"image/webp",updatedAt:Date.now()},{merge:true}),"Flash logo save");
   const logoCheck=await withTimeout(logoRef.get(),"Flash logo verification");
   if(logoCheck.data()?.dataUrl!==logoDataUrl)throw Error("Flash logo Firestore verification failed.");
   next.logo=logoDataUrl;
  }else{
   const logoSnap=await withTimeout(logoRef.get(),"Flash logo read");
   next.logo=logoSnap.data()?.dataUrl||old.logo||"";
  }
  label.textContent="Step 3/4: Flash settings Firestore mein save ho rahi hain…";
  const settingsToSave={...next,logoRemoved:false};delete settingsToSave.logo;
  await withTimeout(ref.set({startupScreen:{...old,...settingsToSave,enabled:startupEnabled}},{merge:true}),"Firestore save");
  label.textContent="Step 4/4: Save verify ho raha hai…";
  const [check,logoCheck]=await Promise.all([withTimeout(ref.get(),"Firestore verification"),withTimeout(logoRef.get(),"Logo verification")]);
  const saved=check.data()?.startupScreen||{},savedLogo=logoCheck.data()?.dataUrl||"";
  const verifyKeys=["animation","textAnimation","speed","duration","displayDuration","delay","logoSize","background","backgroundMode","textColor","font","fontWeight","fontSize","letterSpacing","textAlign","textEffect","label","easing","logoX","logoY","labelX","labelY","glowEnabled","glowColor","glowIntensity","glowSize","shineEnabled","shineColor","shineSpeed","shineBrightness","shineWidth"];
  const failedKeys=verifyKeys.filter(key=>JSON.stringify(saved[key]??null)!==JSON.stringify(settingsToSave[key]??null));
  if(saved.enabled!==startupEnabled)failedKeys.push("enabled");
  if(savedLogo!==next.logo)failedKeys.push("flashLogo");
  if(failedKeys.length)throw Error("Save verify nahi hua: "+failedKeys.join(", "));
  startupConfig={...next};startupLogoFileDraft=null;
  if(startupLogoPreviewUrl){URL.revokeObjectURL(startupLogoPreviewUrl);startupLogoPreviewUrl=""}
  renderFlashPreview();label.textContent="Flash logo aur settings Firestore mein save aur verify ho gayi. Public Flash Screen par apply ho gaya.";
 }catch(err){label.textContent="Flash save failed: "+(err.code?err.code+" — ":"")+(err.message||err)}
 finally{button.disabled=false}
}
function stableJson(value){if(Array.isArray(value))return "["+value.map(stableJson).join(",")+"]";if(value&&typeof value==="object")return "{"+Object.keys(value).sort().map(k=>JSON.stringify(k)+":"+stableJson(value[k])).join(",")+"}";return JSON.stringify(value)}
function editorError(e){return (e?.code?e.code+" — ":"")+(e?.message||String(e)||"Unknown error")}
async function editorFirestoreWait(task,label,ms=15000){let timer;try{return await Promise.race([Promise.resolve().then(task),new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error(label+" timeout: Firebase se 15 seconds mein response nahi mila. Internet check karke dobara try karein.")),ms)})])}finally{clearTimeout(timer)}}
function visualTargetFingerprint(el){const attrs={};for(const name of ["data-node-id","data-section-id","data-download-id","data-id","name","aria-label"]){const value=el.getAttribute(name);if(value)attrs[name]=value}const path=[];let node=el;while(node&&node.nodeType===1&&node!==doc.body){const siblings=node.parentElement?[...node.parentElement.children].filter(x=>x.tagName===node.tagName):[];path.unshift({tag:node.tagName.toLowerCase(),id:node.id||"",index:siblings.indexOf(node)});node=node.parentElement}return {tag:el.tagName.toLowerCase(),id:el.id||"",attrs,classes:[...el.classList].filter(c=>!c.startsWith("mx-")).slice(0,8),text:(el.children.length===0?String(el.textContent||"").trim():"").slice(0,100),path}}
function commitWebsiteEditorText(){if(!doc)return;const active=doc.activeElement;const candidates=[...(doc.querySelectorAll("[contenteditable=true],[contenteditable=plaintext-only]"))];const el=active?.isContentEditable?active:candidates.find(node=>node.classList.contains("mx-editing"));if(!el)return;const key=keyFor(el);const value=el.innerText??el.textContent??"";edits.elements[key]={...(edits.elements[key]||{}),text:value};el.removeAttribute("contenteditable");el.classList.remove("mx-editing");editingText=false;}
async function saveDraft(){commitWebsiteEditorText();if(!window.hubCloud?.ready||!hubCloud.auth||!hubCloud.db)throw Error("Firebase service not ready. Refresh and sign in again.");if(!authOk(hubCloud.auth.currentUser))throw Error("Admin login required");const ref=hubCloud.db.collection("siteConfig").doc("visualEditor"),snap=await editorFirestoreWait(()=>ref.get(),"Draft read"),stamp=Date.now(),draft=JSON.parse(stableJson(edits));for(const [selector,patch] of Object.entries(draft.elements||{})){try{const target=doc?.querySelector(selector);if(target&&patch){const baseline=visualTargetBaselines.get(target);if(baseline)patch.__target=baseline;else if(!patch.__target)patch.__target=visualTargetFingerprint(target)}}catch(e){}}await editorFirestoreWait(()=>ref.set({draftVisualEdits:draft,draftUpdatedAt:stamp},{merge:true}),"Draft write");const check=await editorFirestoreWait(()=>ref.get(),"Draft verification"),saved=check.data()||{};if(saved.draftUpdatedAt!==stamp||stableJson(saved.draftVisualEdits)!==stableJson(draft))throw Error("Draft save verify failed. Firestore data did not match the saved draft.");return {stamp,draft}}


/* Flash logo actions run inside the same scope as the save state. */
$("#flash-logo-apply")?.addEventListener("click",event=>{event.preventDefault();if(event.currentTarget.disabled)return;saveFlashSettings(event.currentTarget)});
$("#flash-logo-remove")?.addEventListener("click",async()=>{
 const button=document.getElementById("flash-logo-remove"),status=document.getElementById("fs-status");
 if(!window.hubCloud?.ready||!hubCloud.auth||!hubCloud.db){status.textContent="Firebase service ready nahi hai. Refresh karke dobara try karein.";return}
 if(!authOk(hubCloud.auth.currentUser)){status.textContent="Flash logo remove karne ke liye admin login zaroori hai.";return}
 if(!window.confirm("Flash Screen se uploaded logo remove karein? Website ka main logo affect nahi hoga."))return;
 button.disabled=true;
 try{
  const base=hubCloud.db.collection("siteConfig"),publicRef=base.doc("public"),logoRef=base.doc("flashLogo");
  const [snap,oldLogoSnap]=await Promise.all([publicRef.get(),logoRef.get()]);
  const old=snap.data()||{},oldLogo=oldLogoSnap.data()||{};
  const storagePath=String(oldLogo.storagePath||"");
  if(storagePath&&window.firebase?.storage){try{await firebase.storage().ref().child(storagePath).delete()}catch(storageError){if(storageError.code!=="storage/object-not-found")throw storageError}}
  else if(String(oldLogo.dataUrl||"").startsWith("https://")&&window.firebase?.storage){try{await firebase.storage().refFromURL(oldLogo.dataUrl).delete()}catch(storageError){if(storageError.code!=="storage/object-not-found")throw storageError}}
  await logoRef.delete();
  await publicRef.update({"startupScreen.logo":firebase.firestore.FieldValue.delete(),"startupScreen.logoRemoved":true});
  const [logoCheck,settingsCheck]=await Promise.all([logoRef.get(),publicRef.get()]);
  if(logoCheck.exists||Object.prototype.hasOwnProperty.call(settingsCheck.data()?.startupScreen||{},"logo")&&settingsCheck.data()?.startupScreen?.logo)throw Error("Remove verify nahi hua. Firestore data abhi bhi maujood hai.");
  startupLogoFileDraft=null;
  if(startupLogoPreviewUrl){URL.revokeObjectURL(startupLogoPreviewUrl);startupLogoPreviewUrl=""}
  startupConfig={...startupConfig,logo:""};
  const picker=document.getElementById("fs-logo");if(picker)picker.value="";
  renderFlashPreview();
  status.textContent="Flash Screen logo remove aur verify ho gaya. Website ka main logo safe hai.";
 }catch(err){status.textContent="Flash logo remove failed: "+(err.code?err.code+" — ":"")+(err.message||err)}
 finally{button.disabled=false}
});
$("#flash-logo-open-editor")?.addEventListener("click",()=>$("#flash-editor-tab")?.click());

/* Admin SEO settings — stored in the existing public siteConfig document. */
(function(){
 const $=s=>document.querySelector(s),panel=$("#seo-settings-panel"),tab=$("#seo-settings-tab");
 if(!panel||!tab)return;
 const preview=document.querySelector(".preview-area"),dock=document.querySelector(".tool-dock");
 function closeSeo(){panel.hidden=true;if(preview)preview.hidden=false;if(dock)dock.hidden=false;document.body.classList.remove("seo-settings-workspace");tab.setAttribute("aria-pressed","false")}
 async function loadSeo(){
  const out=$("#seo-settings-status");out.textContent="SEO settings load ho rahi hain…";
  try{
   const snap=await hubCloud.db.collection("siteConfig").doc("public").get(),d=snap.data()||{};
   $("#seo-title-input").value=String(d.seoTitle||"MAXTROIT OFFICIAL | Apps, Games & Downloads");
   $("#seo-description-input").value=String(d.seoDescription||"MAXTROIT OFFICIAL is your destination for apps, games, downloads, tools and digital resources.");
   $("#seo-char-count").textContent=$("#seo-description-input").value.length+" / 160";
   out.textContent="Saved SEO settings load ho gayi hain.";
  }catch(e){out.textContent="SEO settings load failed: "+(e.code?e.code+" — ":"")+(e.message||e)}
 }
 tab.addEventListener("click",()=>{
  const open=panel.hidden;
  if(!open){closeSeo();return}
  panel.hidden=false;if(preview)preview.hidden=true;
  ["logo-settings-panel","#flash-editor-panel","#design-studio","#fm-admin","#social-admin"].forEach(s=>{const el=$(s);if(el)el.hidden=true});
  if(dock)dock.hidden=true;
  document.body.classList.add("seo-settings-workspace");
  tab.setAttribute("aria-pressed","true");
  ["flash-editor-tab","fm-admin-tab","downloads-admin-tab","logo-settings-tab","design-studio-tab","analytics-admin-tab","social-admin-tab"].forEach(id=>{const el=$("#"+id);if(el)el.setAttribute("aria-pressed","false")});
  loadSeo();
 });
 ["flash-editor-tab","fm-admin-tab","downloads-admin-tab","logo-settings-tab","design-studio-tab","analytics-admin-tab","social-admin-tab","open-advanced-builder"].forEach(id=>{
  $("#"+id)?.addEventListener("click",()=>{if(!panel.hidden)closeSeo()},true);
 });
 $("#seo-description-input").addEventListener("input",e=>$("#seo-char-count").textContent=e.target.value.length+" / 160");
 $("#seo-settings-reload").addEventListener("click",loadSeo);
 $("#seo-settings-save").addEventListener("click",async()=>{
  const button=$("#seo-settings-save"),out=$("#seo-settings-status");
  if(!window.hubCloud?.ready||!hubCloud.auth||!hubCloud.db){out.textContent="Firebase service ready nahi hai. Refresh karke dobara try karein.";return}
  if(!authOk(hubCloud.auth.currentUser)){out.textContent="Admin login required.";return}
  const title=$("#seo-title-input").value.trim(),description=$("#seo-description-input").value.trim();
  if(!title||!description){out.textContent="Title aur description dono bharna zaroori hai.";return}
  if(title.length>90||description.length>160){out.textContent="Title 90 aur description 160 characters tak rakhein.";return}
  button.disabled=true;out.textContent="SEO settings save ho rahi hain…";
  try{
   const ref=hubCloud.db.collection("siteConfig").doc("public");
   await ref.set({seoTitle:title,seoDescription:description,seoUpdatedAt:firebase.firestore.FieldValue.serverTimestamp()},{merge:true});
   const check=await ref.get(),saved=check.data()||{};
   if(saved.seoTitle!==title||saved.seoDescription!==description)throw Error("Save verification match nahi hua.");
   out.textContent="SEO settings save aur verify ho gayi. Public website par title/description apply honge; Google result apne crawl ke baad update karega.";
   if(frame?.contentWindow)frame.contentWindow.location.reload();
  }catch(e){out.textContent="SEO save failed: "+(e.code?e.code+" — ":"")+(e.message||e)}
  finally{button.disabled=false}
 });
})();


/* Admin-only Seasonal & Festival Effects Manager. */
(function(){
 const $=s=>document.querySelector(s),panel=$("#seasonal-effects-panel"),tab=$("#seasonal-effects-tab");
 if(!panel||!tab)return;
 const preview=document.querySelector(".preview-area"),dock=document.querySelector(".tool-dock");
 const otherPanels=["#logo-settings-panel","#flash-editor-panel","#design-studio","#fm-admin","#social-admin","#seo-settings-panel"];
 function closeSeasonal(){
  panel.hidden=true;if(preview)preview.hidden=false;if(dock)dock.hidden=false;
  document.body.classList.remove("seasonal-effects-workspace");tab.setAttribute("aria-pressed","false");
 }
 async function loadSeasonal(){
  const out=$("#seasonal-status");out.textContent="Seasonal effect settings load ho rahi hain…";
  try{
   const snap=await hubCloud.db.collection("siteConfig").doc("public").get(),cfg=(snap.data()||{}).seasonalEffects||{};
   $("#seasonal-enabled").checked=cfg.enabled===true;
   $("#seasonal-preset").value=["winter","christmas","holi","diwali","eid","sankranti","independence","newyear","valentines"].includes(cfg.preset)?cfg.preset:"winter";
   $("#seasonal-intensity").value=["low","medium","high"].includes(cfg.intensity)?cfg.intensity:"medium";
   out.textContent=cfg.enabled===true?"Saved effect ON hai: "+$("#seasonal-preset").selectedOptions[0].textContent:"Effect OFF hai. Admin ON karke Save karein.";
  }catch(e){out.textContent="Settings load nahi hui: "+(e.code?e.code+" — ":"")+(e.message||e)}
 }
 tab.addEventListener("click",()=>{
  const open=panel.hidden;if(!open){closeSeasonal();return}
  panel.hidden=false;if(preview)preview.hidden=true;if(dock)dock.hidden=true;
  otherPanels.forEach(s=>{const el=$(s);if(el)el.hidden=true});
  document.body.classList.add("seasonal-effects-workspace");tab.setAttribute("aria-pressed","true");
  ["flash-editor-tab","fm-admin-tab","downloads-admin-tab","logo-settings-tab","design-studio-tab","analytics-admin-tab","social-admin-tab","seo-settings-tab"].forEach(id=>{const el=$("#"+id);if(el)el.setAttribute("aria-pressed","false")});
  loadSeasonal();
 });
 ["flash-editor-tab","fm-admin-tab","downloads-admin-tab","logo-settings-tab","design-studio-tab","analytics-admin-tab","social-admin-tab","seo-settings-tab","open-advanced-builder"].forEach(id=>{
  $("#"+id)?.addEventListener("click",()=>{if(!panel.hidden)closeSeasonal()},true);
 });
 $("#seasonal-reload").addEventListener("click",loadSeasonal);
 $("#seasonal-save").addEventListener("click",async()=>{
  const button=$("#seasonal-save"),out=$("#seasonal-status");
  if(!window.hubCloud?.ready||!hubCloud.db||!hubCloud.auth){out.textContent="Firebase ready nahi hai. Refresh karke dobara try karein.";return}
  if(!authOk(hubCloud.auth.currentUser)){out.textContent="Admin login required.";return}
  const cfg={enabled:$("#seasonal-enabled").checked,preset:$("#seasonal-preset").value,intensity:$("#seasonal-intensity").value,updatedAt:firebase.firestore.FieldValue.serverTimestamp()};
  button.disabled=true;out.textContent="Seasonal settings save ho rahi hain…";
  try{
   const ref=hubCloud.db.collection("siteConfig").doc("public");
   await ref.set({seasonalEffects:cfg},{merge:true});
   const check=await ref.get(),saved=(check.data()||{}).seasonalEffects||{};
   if(saved.enabled!==cfg.enabled||saved.preset!==cfg.preset||saved.intensity!==cfg.intensity)throw Error("Save verification match nahi hua.");
   out.textContent=(cfg.enabled?"ON · ":"OFF · ")+$("#seasonal-preset").selectedOptions[0].textContent+" save aur verify ho gaya. Public page refresh/live update hoga.";
   if(frame?.contentWindow)frame.contentWindow.location.reload();
  }catch(e){out.textContent="Save failed: "+(e.code?e.code+" — ":"")+(e.message||e)}
  finally{button.disabled=false}
 });
})();

})();