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
 $("trackArt").innerHTML=t.cover?'<img src="'+esc(t.cover)+'" alt="">':"♫";$("likeBtn").textContent=liked.includes(t.uri)?"♥":"♡";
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
const OPEN_LICENCE=/creativecommons\.org\/(licenses\/(by|by-sa|by-nc|by-nc-sa)(\/|$)|publicdomain\/|zero\/)/i;
async function archiveItems(query,limit=40){
 const p=new URLSearchParams({q:query,rows:String(limit),page:"1",output:"json",sort:"downloads desc"});
 ["identifier","title","creator","licenseurl","mediatype","collection","subject","year"].forEach(x=>p.append("fl[]",x));
 const r=await fetchWithTimeout("https://archive.org/advancedsearch.php?"+p.toString(),18000);
 if(!r.ok)throw new Error("Catalogue unavailable ("+r.status+")");
 const data=await r.json();
 if(!data.response||!Array.isArray(data.response.docs))throw new Error("Invalid catalogue response");
 return data.response.docs;
}
const isMusicRecord=d=>{
 const meta=[d.title,d.creator,...(Array.isArray(d.subject)?d.subject:[d.subject||""])].join(" ").toLowerCase();
 const bad=/\\b(lecture|sermon|speech|interview|conversation|audiobook|audio book|podcast|radio show|oral history|meeting|conference|classroom|lesson|tutorial|news report|testimony)\\b/i;
 const good=/\\b(song|music|musical|soundtrack|album|single|instrumental|remix|karaoke|cover version|live performance|singer|band|orchestra|piano|guitar|jazz|rock|pop|hip.?hop|classical|folk|devotional|bhajan)\\b/i;
 return !bad.test(meta)&&good.test(meta);
};
async function resolveOpenTrack(d){
 try{
  if(!isMusicRecord(d))return null;
  const mr=await fetchWithTimeout("https://archive.org/metadata/"+encodeURIComponent(d.identifier),14000);
  if(!mr.ok)return null;
  const meta=await mr.json(),m=meta.metadata||{};
  const raw=d.licenseurl||m.licenseurl||m.license||"";
  const license=String(Array.isArray(raw)?raw[0]:raw).trim();
  if(!OPEN_LICENCE.test(license))return null;
  const files=(meta.files||[]).filter(f=>/\\.(mp3|ogg|flac)$/i.test(f.name||"")&&!String(f.name).includes("__ia_thumb"));
  files.sort((x,y)=>(/\\.mp3$/i.test(x.name)?0:1)-(/\\.mp3$/i.test(y.name)?0:1));
  if(!files.length)return null;
  const file=files[0],path=file.name.split("/").map(encodeURIComponent).join("/");
  const imageFile=(meta.files||[]).find(f=>/\\.(jpg|jpeg|png)$/i.test(f.name||"")&&!/thumb|__ia_thumb/i.test(f.name));
  const cover=imageFile?"https://archive.org/download/"+encodeURIComponent(d.identifier)+"/"+imageFile.name.split("/").map(encodeURIComponent).join("/"):"https://archive.org/services/img/"+encodeURIComponent(d.identifier);
  return {source:"online",name:String(m.title||d.title||"Untitled track"),artist:String(m.creator||d.creator||"Unknown artist"),uri:"https://archive.org/download/"+encodeURIComponent(d.identifier)+"/"+path,cover,license,identifier:d.identifier};
 }catch(e){return null}
}
async function resolveMany(docs,max=8){
 const tracks=[];
 for(let i=0;i<docs.length;i+=max){
  const batch=await Promise.all(docs.slice(i,i+max).map(resolveOpenTrack));
  tracks.push(...batch.filter(Boolean));
  if(tracks.length>=12)break;
 }
 return tracks.slice(0,12);
}
function musicQuery(term){
 const safe=term.replace(/[+!^{}\[\]():"]/g," ").replace(/\s+/g," ").trim().slice(0,70);
 return 'mediatype:audio AND licenseurl:(http*by* OR http*zero* OR http*publicdomain*) AND (title:('+safe+') OR creator:('+safe+') OR subject:('+safe+'))';
}
async function searchOpenMusic(term){
 const box=$("onlineResults");if(!box)return;
 const clean=term.trim(),requestId=++activeSearchId;
 if(!clean){box.innerHTML='<p class="muted">Search songs, artists or albums.</p>';return}
 box.innerHTML='<p class="muted">Searching music…</p>';
 try{
  const docs=await archiveItems(musicQuery(clean),100);
  if(requestId!==activeSearchId)return;
  const tracks=await resolveMany(docs.filter(d=>d.identifier),8);
  if(requestId!==activeSearchId)return;
  onlineTracks=tracks;
  if(!tracks.length){box.innerHTML='<p class="muted">No matching music track with a playable audio file was found. Try another artist or song.</p>';return}
  box.innerHTML=tracks.map((t,i)=>'<div class="library-track online-track"><img class="track-cover" src="'+esc(t.cover||"")+'" alt="" loading="lazy" onerror="this.style.display=\\'none\\'"><div><strong>'+esc(t.name)+'</strong><small>'+esc(t.artist)+' · Open licence</small></div><div class="track-actions"><button type="button" data-online-play="'+i+'">▶ Play</button><a class="secondary" href="'+esc(t.uri)+'" download target="_blank" rel="noopener">↓ Download</a></div></div>').join("");
 }catch(e){if(requestId===activeSearchId)box.innerHTML='<p class="muted">Music catalogue unavailable. Check internet and retry.</p>'}
}
async function loadHomeMusic(){
 const shelves=[{id:"homeTrending",q:'mediatype:audio AND licenseurl:(http*by* OR http*zero* OR http*publicdomain*) AND (subject:music OR subject:song OR subject:instrumental)'},{id:"homeHindi",q:'mediatype:audio AND licenseurl:(http*by* OR http*zero* OR http*publicdomain*) AND (subject:hindi OR subject:indian OR subject:bollywood)'},{id:"homeChill",q:'mediatype:audio AND licenseurl:(http*by* OR http*zero* OR http*publicdomain*) AND (subject:instrumental OR subject:ambient OR subject:chill OR subject:relax)'}];
 for(const shelf of shelves){
  const box=$(shelf.id);if(!box)continue;
  box.innerHTML='<p class="muted">Loading tracks…</p>';
  try{
   const docs=await archiveItems(shelf.q,80);
   const tracks=await resolveMany(docs.filter(d=>d.identifier),8);
   box._tracks=tracks;
   box.innerHTML=tracks.length?tracks.map(t=>'<button class="home-track" type="button" data-home-track="'+esc(t.identifier)+'"><img class="home-track-art" src="'+esc(t.cover||"")+'" alt="" loading="lazy" onerror="this.style.display=\\'none\\'"><span class="home-track-copy"><strong>'+esc(t.name)+'</strong><small>'+esc(t.artist)+'</small></span><span>▶</span></button>').join(""):'<p class="muted">No matching music tracks available in this category yet.</p>';
  }catch(e){box.innerHTML='<p class="muted">Could not load this section. Retry later.</p>'}
 }
}
document.addEventListener("click",e=>{
 const item=e.target.closest("[data-home-track]");if(!item)return;
 const id=item.dataset.homeTrack;
 const shelf=item.closest(".home-track-list");
 const track=shelf?._tracks?.find(t=>t.identifier===id);
 if(track){onlineTracks=shelf._tracks;playTrack(track)}
});
$("songSearch").addEventListener("input",()=>{clearTimeout(searchTimer);searchTimer=setTimeout(()=>searchOpenMusic($("songSearch").value),550)});
$("onlineResults").addEventListener("click",e=>{const b=e.target.closest("[data-online-play]");if(b)playTrack(onlineTracks[Number(b.dataset.onlinePlay)])});
loadHomeMusic();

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