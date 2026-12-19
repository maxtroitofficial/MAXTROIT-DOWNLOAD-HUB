(function(){
"use strict";
let started=false;
function render(d){
 d=d||{};
 let root=document.getElementById("mydh-rebuilder-public");
 if(d.enabled!==true){
  if(root)root.remove();
  document.body.style.overflow="";
  return;
 }
 if(!root){
  root=document.createElement("section");
  root.id="mydh-rebuilder-public";
  root.setAttribute("role","status");
  root.innerHTML='<div class="mydh-rb-inner"><div class="mydh-rb-animation"><i></i></div><small>MY DOWNLOAD HUB</small><h1></h1><p class="mydh-rb-message"></p><span class="mydh-rb-state">IMPROVEMENTS IN PROGRESS</span><p class="mydh-rb-note"></p></div>';
  document.body.appendChild(root);
 }
 root.querySelector("h1").textContent=d.title||"SYSTEM MAINTENANCE";
 root.querySelector(".mydh-rb-message").textContent=d.message||"";
 root.querySelector(".mydh-rb-note").textContent=d.note||"";
 root.style.setProperty("--rb-bg",d.bg||"#08111f");
 root.style.setProperty("--rb-text",d.text||"#f4f7fb");
 root.style.setProperty("--rb-accent",d.accent||"#55aaff");
 const a=root.querySelector(".mydh-rb-animation");
 a.className="mydh-rb-animation "+(d.style||"scan");
 a.dataset.speed=d.speed||"normal";
 a.style.animationDuration=d.speed==="slow"?"4s":d.speed==="fast"?"1.4s":"2.8s";
 document.body.style.overflow="hidden";
}
function start(){
 if(started)return;
 const cloud=window.hubCloud;
 if(!cloud?.ready||!cloud.db){
  setTimeout(start,250);
  return;
 }
 started=true;
 const ref=cloud.db.collection("siteConfig").doc("rebuilder");
 ref.get().then(snap=>render(snap.exists?snap.data()?.published:null))
 .catch(e=>console.error("Rebuilder initial config read failed:",e));
 ref.onSnapshot(snap=>render(snap.exists?snap.data()?.published:null),
 e=>console.error("Rebuilder live config listener failed:",e));
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start,{once:true});else start();
})();