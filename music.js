(()=>{"use strict";
const $=id=>document.getElementById(id);
const toast=$("toast");let toastTimer;
const notify=message=>{toast.textContent=message;toast.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>toast.classList.remove("show"),2400)};
let pendingCoverUri="",activeTrack=null,activeIndex=-1,onlineTracks=[],searchTimer=null;
let liked=(()=>{try{return JSON.parse(localStorage.getItem("mx-music-liked")||"[]")}catch(e){return[]}})();
let recent=(()=>{try{return JSON.parse(localStorage.getItem("mx-music-recent")||"[]")}catch(e){return[]}})();
let localTracks=(()=>{try{return JSON.parse(localStorage.getItem("mx-music-local-tracks")||"[]").filter(t=>t&&typeof t.uri==="string"&&t.uri.startsWith("content://"))}catch(e){return[]} })();
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function persist(){try{localStorage.setItem("mx-music-local-tracks",JSON.stringify(localTracks))}catch(e){notify("Phone storage is full; changes could not be saved.")}}
function showPage(name){document.querySelectorAll(".tab").forEach(b=>b.classList.toggle("active",b.dataset.page===name));document.querySelectorAll(".page").forEach(p=>p.classList.toggle("active",p.id==="page-"+name));window.scrollTo({top:0,behavior:"smooth"})}
function renderTracks(){const box=$("localTrackList");if(!box)return;if(!localTracks.length){box.innerHTML='<span class="muted">No local songs added yet.</span>';return}box.innerHTML=localTracks.map((t,i)=>'<div class="local-track"><div><strong>'+esc(t.name)+'</strong><small>'+esc(t.artist||"On this device")+'</small></div><button type="button" data-local-play="'+i+'">▶ Play</button></div>').join("")}

function showLyrics(){const l=activeTrack?.lyrics||{};const lang=$("lyricLanguage").value;const value=l[lang]||l.original||"";$("lyricsText").textContent=value||"Lyrics are not available for this track.";const map=[["lyricsInputOriginal","original"],["lyricsInputHindi","hi"],["lyricsInputRoman","roman"],["lyricsInputEnglish","en"]];map.forEach(([id,k])=>{if($(id))$(id).value=l[k]||""})}
function stepOnline(direction){if(!onlineTracks.length||!activeTrack||activeTrack.source!=="online")return;const i=onlineTracks.indexOf(activeTrack);playTrack(onlineTracks[(i+direction+onlineTracks.length)%onlineTracks.length])}
function playTrack(t){
 if(!t)return;activeTrack=t;activeIndex=t.source==="online"?onlineTracks.indexOf(t):localTracks.indexOf(t);
 recent=[t.name,...recent.filter(x=>x!==t.name)].slice(0,20);localStorage.setItem("mx-music-recent",JSON.stringify(recent));
 $("recentCount").textContent=recent.length?recent.slice(0,3).join(", "):"No listening history yet";
 $("trackTitle").textContent=t.name;$("trackArtist").textContent=t.artist||"Unknown artist";
 $("trackArt").textContent="♫";$("likeBtn").textContent=liked.includes(t.uri)?"♥":"♡";
 if(t.source==="online"&&window.AndroidFMBridge?.play){window.AndroidFMBridge.play(t.uri,t.name,t.artist||"Creative Commons audio");notify("Playing "+t.name)}
 else if(t.source!=="online"&&window.AndroidFMBridge?.playLocal){window.AndroidFMBridge.playLocal(t.uri,t.name,t.artist||"On this device");notify("Playing "+t.name)}
 else notify("Playback requires the installed Android APK.");
}
window.onNativeAudioSelected=uri=>{if(!uri||!uri.startsWith("content://")){notify("Audio file could not be opened.");return}const name=$("localSongTitle").value.trim()||"Local track "+(localTracks.length+1);const artist=$("localSongArtist").value.trim()||"On this device";const album=$("localSongAlbum").value.trim();const track={uri,name,artist,album,coverUri:pendingCoverUri,lyrics:{}};localTracks.push(track);persist();renderTracks();$("trackTitle").textContent=name;$("trackArtist").textContent=artist;$("localCoverStatus").textContent="No cover image selected";$("localSongTitle").value="";$("localSongArtist").value="";$("localSongAlbum").value="";pendingCoverUri="";notify("Song added to this device.")};
window.onNativeCoverSelected=uri=>{if(!uri||!uri.startsWith("content://")){notify("Cover image could not be opened.");return}pendingCoverUri=uri;$("localCoverStatus").textContent="Cover image selected.";notify("Cover selected for the next song.")};
document.querySelectorAll(".tab").forEach(b=>b.addEventListener("click",()=>showPage(b.dataset.page)));
document.querySelectorAll("[data-goto]").forEach(b=>b.addEventListener("click",()=>showPage(b.dataset.goto)));
$("exploreBtn").addEventListener("click",()=>showPage("search"));
$("themeBtn").addEventListener("click",()=>{document.body.classList.toggle("light");localStorage.setItem("mx-music-theme",document.body.classList.contains("light")?"light":"dark")});
if(localStorage.getItem("mx-music-theme")==="light")document.body.classList.add("light");
let activeSearchId=0;
async function fetchWithTimeout(url,ms=12000){
 const controller=new AbortController(), timer=setTimeout(()=>controller.abort(),ms);
 try{return await fetch(url,{signal:controller.signal})}finally{clearTimeout(timer)}
}
async function searchOpenMusic(term){
 const box=$("onlineResults");if(!box)return;
 const clean=term.trim(), requestId=++activeSearchId;
 if(!clean){box.innerHTML='<p class="muted">Search songs, artists or albums.</p>';return}
 box.innerHTML='<p class="muted">Searching the open music catalogue…</p>';
 try{
  const safe=clean.replace(/[+!^{}\[\]():"]/g," ").replace(/\s+/g," ").trim().slice(0,90);
  const licenceQuery='(licenseurl:http*creativecommons.org/licenses/by/* OR licenseurl:http*creativecommons.org/licenses/by-sa/* OR licenseurl:http*creativecommons.org/publicdomain/* OR licenseurl:http*creativecommons.org/zero/*)';
  const q='mediatype:audio AND (title:"'+safe+'" OR creator:"'+safe+'") AND '+licenceQuery;
  const params=new URLSearchParams({q,rows:"50",page:"1",output:"json"});
  ["identifier","title","creator","licenseurl"].forEach(x=>params.append("fl[]",x));
  const response=await fetchWithTimeout("https://archive.org/advancedsearch.php?"+params.toString(),15000);
  if(!response.ok)throw new Error("Catalogue search failed");
  const docs=(await response.json()).response?.docs||[];
  if(requestId!==activeSearchId)return;
  if(!docs.length){box.innerHTML='<p class="muted">Is naam ke liye open-licensed audio nahi mila. Artist ya song ka doosra naam try karo.</p>';return}
  const candidates=docs.filter(d=>d.identifier).slice(0,35);
  const tracks=(await Promise.all(candidates.map(async d=>{
   try{
    const mr=await fetchWithTimeout("https://archive.org/metadata/"+encodeURIComponent(d.identifier),12000);
    if(!mr.ok)return null;
    const meta=await mr.json(),m=meta.metadata||{};
    const rawLicense=d.licenseurl||m.licenseurl||"";
    const license=String(Array.isArray(rawLicense)?rawLicense[0]:rawLicense).toLowerCase().trim();
    const permitted=/creativecommons\.org\/(licenses\/by(-sa)?\/|publicdomain\/|zero\/)/.test(license);
    if(!permitted)return null;
    const files=(meta.files||[]).filter(f=>/\.(mp3|ogg|flac)$/i.test(f.name||"")&&!String(f.name).includes("__ia_thumb"));
    files.sort((x,y)=>(/\.mp3$/i.test(x.name)?0:1)-(/\.mp3$/i.test(y.name)?0:1));
    if(!files.length)return null;
    const file=files[0],path=file.name.split("/").map(encodeURIComponent).join("/");
    return {source:"online",name:String(m.title||d.title||"Untitled track"),artist:String(m.creator||d.creator||"Unknown artist"),uri:"https://archive.org/download/"+encodeURIComponent(d.identifier)+"/"+path,license,identifier:d.identifier};
   }catch(e){return null}
  }))).filter(Boolean);
  if(requestId!==activeSearchId)return;
  onlineTracks=tracks;
  if(!tracks.length){box.innerHTML='<p class="muted">Open licence wale matches mile, lekin playable MP3/OGG/FLAC file nahi mili. Doosra search try karo.</p>';return}
  box.innerHTML=tracks.map((t,i)=>'<div class="library-track online-track"><div><strong>'+esc(t.name)+'</strong><small>'+esc(t.artist)+' · Open licence</small></div><div class="track-actions"><button type="button" data-online-play="'+i+'">▶ Play</button><a class="secondary" href="'+esc(t.uri)+'" download target="_blank" rel="noopener">↓ Download</a></div></div>').join("");
 }catch(e){
  if(requestId!==activeSearchId)return;
  box.innerHTML='<p class="muted">Catalogue response nahi mila. Internet check karke dobara search karo.</p>';
 }
}
$("songSearch").addEventListener("input",()=>{clearTimeout(searchTimer);searchTimer=setTimeout(()=>searchOpenMusic($("songSearch").value),550)});
$("onlineResults").addEventListener("click",e=>{const b=e.target.closest("[data-online-play]");if(b)playTrack(onlineTracks[Number(b.dataset.onlinePlay)])});

$("creatorForm").addEventListener("submit",e=>{e.preventDefault();const p={name:$("creatorName").value.trim(),bio:$("creatorBio").value.trim(),image:$("creatorImage").value.trim()};if(!p.name){notify("Enter a creator name.");return}try{localStorage.setItem("mx-music-creator-profile",JSON.stringify(p));$("creatorStatus").textContent="Profile saved on this device. Cloud publishing needs creator sign-in and storage.";notify("Creator profile saved.")}catch(e){notify("Could not save profile.")}});
try{const p=JSON.parse(localStorage.getItem("mx-music-creator-profile")||"null");if(p){$("creatorName").value=p.name||"";$("creatorBio").value=p.bio||"";$("creatorImage").value=p.image||""}}catch(e){}
$("pickAudio").addEventListener("click",()=>window.AndroidFMBridge?.pickAudio?window.AndroidFMBridge.pickAudio():notify("Audio picker works in the installed APK."));
$("pickCover").addEventListener("click",()=>window.AndroidFMBridge?.pickCover?window.AndroidFMBridge.pickCover():notify("Cover picker works in the installed APK."));
$("prevBtn").addEventListener("click",()=>stepOnline(-1));
$("nextBtn").addEventListener("click",()=>stepOnline(1));
$("likeBtn").addEventListener("click",()=>{if(!activeTrack){notify("Play a track first.");return}const key=activeTrack.uri;if(liked.includes(key))liked=liked.filter(x=>x!==key);else liked.push(key);localStorage.setItem("mx-music-liked",JSON.stringify(liked));$("likeBtn").textContent=liked.includes(key)?"♥":"♡";$("likedCount").textContent=liked.length+" saved tracks";notify(liked.includes(key)?"Added to favourites.":"Removed from favourites.")});
$("likedCount").textContent=liked.length+" saved tracks";$("recentCount").textContent=recent.length?recent.slice(0,3).join(", "):"No listening history yet";
$("lyricsBtn").addEventListener("click",()=>{$("lyricsSheet").hidden=false;showLyrics()});
$("closeLyrics").addEventListener("click",()=>$("lyricsSheet").hidden=true);
$("lyricLanguage").addEventListener("change",showLyrics);
[["lyricsInputOriginal","original"],["lyricsInputHindi","hi"],["lyricsInputRoman","roman"],["lyricsInputEnglish","en"]].forEach(([id,key])=>$(id).addEventListener("change",()=>{if(!activeTrack){notify("Play one of your local tracks first.");return}activeTrack.lyrics=activeTrack.lyrics||{};activeTrack.lyrics[key]=$(id).value;persist();showLyrics();notify("Lyrics saved on this device.")}));
$("copyLyrics").addEventListener("click",async()=>{const text=$("lyricsText").innerText.trim();if(!text||text.startsWith("Lyrics are not available")){notify("No lyrics available to copy.");return}try{await navigator.clipboard.writeText(text);notify("Lyrics copied.")}catch(e){const area=document.createElement("textarea");area.value=text;document.body.appendChild(area);area.select();try{document.execCommand("copy");notify("Lyrics copied.")}catch(err){notify("Copy unavailable.")}area.remove()}});
$("playBtn").addEventListener("click",()=>{if(!activeTrack){notify("Choose one of your local songs first.");return}if(activeTrack.source==="online"&&window.AndroidFMBridge?.play){window.AndroidFMBridge.play(activeTrack.uri,activeTrack.name,activeTrack.artist||"Open-licensed audio");notify("Playing "+activeTrack.name)}else if(window.AndroidFMBridge?.playLocal){window.AndroidFMBridge.playLocal(activeTrack.uri,activeTrack.name,activeTrack.artist||"On this device");notify("Playing "+activeTrack.name)}else notify("Playback requires the installed Android APK.")});
renderTracks();
})();