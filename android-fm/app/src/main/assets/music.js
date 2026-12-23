(()=>{"use strict";
const $=id=>document.getElementById(id),toast=$("toast");let toastTimer;
function notify(message){toast.textContent=message;toast.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>toast.classList.remove("show"),2600)}
function showPage(name){
const localTracks=[];
function renderLocalTracks(){const box=$("localTrackList");if(!box)return;if(!localTracks.length){box.innerHTML='<span class="muted">No local songs added yet.</span>';return}box.innerHTML=localTracks.map((t,i)=>'<div class="local-track"><div><strong>'+String(t.name).replace(/[&<>"]/g,x=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[x]))+'</strong><small>On this device</small></div><button type="button" data-local-play="'+i+'">▶ Play</button></div>').join("")}
window.onNativeAudioSelected=function(uri){if(!uri||!uri.startsWith("content://")){notify("Audio file could not be opened.");return}const name="Local track "+(localTracks.length+1);localTracks.push({uri,name});persistLocalTracks();renderLocalTracks();$("trackTitle").textContent=name;$("trackArtist").textContent="On this device";notify("Audio added to this device.")};
$("pickAudio")?.addEventListener("click",()=>{if(window.AndroidFMBridge?.pickAudio){window.AndroidFMBridge.pickAudio()}else{notify("Audio picker works in the installed Android APK.")}});
$("localTrackList")?.addEventListener("click",e=>{const b=e.target.closest("[data-local-play]");if(!b)return;const t=localTracks[Number(b.dataset.localPlay)];if(!t)return;if(window.AndroidFMBridge?.playLocal){window.AndroidFMBridge.playLocal(t.uri,t.name,"On this device");$("trackTitle").textContent=t.name;$("trackArtist").textContent="On this device";notify("Playing local audio.")}else notify("Native audio playback works in the Android APK.")});
\ndocument.querySelectorAll(".tab").forEach(b=>b.classList.toggle("active",b.dataset.page===name));document.querySelectorAll(".page").forEach(p=>p.classList.toggle("active",p.id==="page-"+name));window.scrollTo({top:0,behavior:"smooth"})}
document.querySelectorAll(".tab").forEach(b=>b.addEventListener("click",()=>showPage(b.dataset.page)));
document.querySelectorAll("[data-goto]").forEach(b=>b.addEventListener("click",()=>showPage(b.dataset.goto)));
$("exploreBtn").addEventListener("click",()=>showPage("search"));
$("themeBtn").addEventListener("click",()=>{document.body.classList.toggle("light");localStorage.setItem("mx-music-theme",document.body.classList.contains("light")?"light":"dark")});
if(localStorage.getItem("mx-music-theme")==="light")document.body.classList.add("light");
$("songSearch").addEventListener("input",()=>{$("searchMessage").textContent="Catalogue provider not connected yet. Search will activate after a licensed music source is configured."});
$("creatorForm").addEventListener("submit",e=>{e.preventDefault();const profile={name:$("creatorName").value.trim(),bio:$("creatorBio").value.trim(),image:$("creatorImage").value.trim()};if(!profile.name){notify("Enter your creator name.");return}try{localStorage.setItem("mx-music-creator-profile",JSON.stringify(profile));$("creatorStatus").textContent="Profile saved on this device. Online publishing is not enabled yet.";notify("Creator profile saved on this device.")}catch(err){notify("Could not save profile on this device.")}});
try{const p=JSON.parse(localStorage.getItem("mx-music-creator-profile")||"null");if(p){$("creatorName").value=p.name||"";$("creatorBio").value=p.bio||"";$("creatorImage").value=p.image||""}}catch(e){}
$("lyricsBtn").addEventListener("click",()=>$("lyricsSheet").hidden=false);
$("closeLyrics").addEventListener("click",()=>$("lyricsSheet").hidden=true);
$("copyLyrics").addEventListener("click",async()=>{const text=$("lyricsText").innerText.trim();if(!text||text.startsWith("Lyrics will appear")){notify("Lyrics are not available yet.");return}try{await navigator.clipboard.writeText(text);notify("Lyrics copied.")}catch(e){const area=document.createElement("textarea");area.value=text;document.body.appendChild(area);area.select();try{document.execCommand("copy");notify("Lyrics copied.")}catch(err){notify("Copy is not available on this device.")}area.remove()}});
$("lyricLanguage").addEventListener("change",()=>notify("Translated lyrics will appear when an authorized provider supplies that language."));
$("playBtn").addEventListener("click",()=>{if(window.AndroidFMBridge?.pause){window.AndroidFMBridge.pause();notify("Playback paused.")}else notify("Choose a local track in Creator or connect a music catalogue.")});
})();