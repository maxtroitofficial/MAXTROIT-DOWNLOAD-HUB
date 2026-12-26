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

function renderDeviceTracks(){
 const box=$("deviceTrackList");if(!box)return;
 if(!localTracks.length){box.innerHTML='<p class="muted">No music found. Tap Scan or allow audio access.</p>';return}
 box.innerHTML=localTracks.map((t,i)=>'<button class="library-track" type="button" data-device-play="'+i+'"><strong>'+esc(t.name)+'</strong><small>'+esc(t.artist||"Unknown artist")+(t.album?" · "+esc(t.album):"")+'</small></button>').join("");
}
function scanDeviceSongs(){
 if(!window.AndroidFMBridge?.getDeviceSongs){renderDeviceTracks();return}
 try{
  const found=JSON.parse(window.AndroidFMBridge.getDeviceSongs()||"[]");
  const byUri=new Map(localTracks.map(t=>[t.uri,t]));
  found.forEach(t=>{if(t&&t.uri&&t.uri.startsWith("content://"))byUri.set(t.uri,{...(byUri.get(t.uri)||{}),...t,lyrics:(byUri.get(t.uri)||{}).lyrics||{}})});
  localTracks=Array.from(byUri.values());persist();renderTracks();renderDeviceTracks();
  if(found.length)notify(found.length+" phone songs found.");
 }catch(e){renderDeviceTracks();notify("Could not scan phone songs.");}
}
window.onDeviceSongsPermission=granted=>{if(granted)scanDeviceSongs();else notify("Allow music access to show phone songs.");};
function showLyrics(){const l=activeTrack?.lyrics||{};const lang=$("lyricLanguage").value;const value=l[lang]||l.original||"";$("lyricsText").textContent=value||"Lyrics are not available for this track.";const map=[["lyricsInputOriginal","original"],["lyricsInputHindi","hi"],["lyricsInputRoman","roman"],["lyricsInputEnglish","en"]];map.forEach(([id,k])=>{if($(id))$(id).value=l[k]||""})}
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
async function searchOpenMusic(term){
 const box=$("onlineResults");if(!box)return;
 if(!term.trim()){box.innerHTML='<p class="muted">Search Creative Commons and public-domain audio.</p>';return}
 box.innerHTML='<p class="muted">Searching open-licensed audio…</p>';
 try{
  const q='mediatype:audio AND title:('+term.trim().replace(/[()+:"\\]/g," ") +')';
  const url='https://archive.org/advancedsearch.php?'+new URLSearchParams({q,fl:"identifier,title,creator,licenseurl",rows:"18",page:"1",output:"json"});
  const response=await fetch(url);if(!response.ok)throw new Error("Search unavailable");
  const data=await response.json();const docs=data.response?.docs||[];
  const eligible=docs.filter(d=>{const l=String(d.licenseurl||"").toLowerCase();return l.includes("creativecommons.org/licenses/by")||l.includes("creativecommons.org/publicdomain")||l.includes("creativecommons.org/licenses/zero")});
  const tracks=await Promise.all(eligible.slice(0,10).map(async d=>{
   try{
    const mr=await fetch('https://archive.org/metadata/'+encodeURIComponent(d.identifier));if(!mr.ok)return null;
    const meta=await mr.json();const license=String(meta.metadata?.licenseurl||d.licenseurl||"").toLowerCase();
    if(!(license.includes("creativecommons.org/licenses/by")||license.includes("creativecommons.org/publicdomain")||license.includes("creativecommons.org/licenses/zero")))return null;
    const files=(meta.files||[]).filter(f=>/.(mp3|ogg|flac)$/i.test(f.name||"")&&!String(f.source||"").includes("metadata"));
    files.sort((a,b)=>{const rank=f=>/\.mp3$/i.test(f.name)?0:/\.ogg$/i.test(f.name)?1:2;return rank(a)-rank(b)});
    if(!files.length)return null;
    const file=files[0];const encoded=file.name.split("/").map(encodeURIComponent).join("/");
    return {source:"online",name:String(meta.metadata?.title||d.title||"Untitled audio"),artist:String(meta.metadata?.creator||d.creator||"Unknown artist"),uri:'https://archive.org/download/'+encodeURIComponent(d.identifier)+'/'+encoded,license,identifier:d.identifier};
   }catch(e){return null}
  }));
  onlineTracks=tracks.filter(Boolean);
  if(!onlineTracks.length){box.innerHTML='<p class="muted">No playable Creative Commons / public-domain tracks found for this search. Try another title or artist.</p>';return}
  box.innerHTML=onlineTracks.map((t,i)=>'<div class="library-track online-track"><div><strong>'+esc(t.name)+'</strong><small>'+esc(t.artist)+' · Open-licensed audio</small></div><button type="button" data-online-play="'+i+'">▶ Play</button></div>').join("");
 }catch(e){box.innerHTML='<p class="muted">Online catalogue could not be reached. Check internet and try again.</p>'}
}
$("songSearch").addEventListener("input",()=>{clearTimeout(searchTimer);searchTimer=setTimeout(()=>searchOpenMusic($("songSearch").value),550)});
$("onlineResults").addEventListener("click",e=>{const b=e.target.closest("[data-online-play]");if(b)playTrack(onlineTracks[Number(b.dataset.onlinePlay)])});

$("creatorForm").addEventListener("submit",e=>{e.preventDefault();const p={name:$("creatorName").value.trim(),bio:$("creatorBio").value.trim(),image:$("creatorImage").value.trim()};if(!p.name){notify("Enter a creator name.");return}try{localStorage.setItem("mx-music-creator-profile",JSON.stringify(p));$("creatorStatus").textContent="Profile saved on this device. Cloud publishing needs creator sign-in and storage.";notify("Creator profile saved.")}catch(e){notify("Could not save profile.")}});
try{const p=JSON.parse(localStorage.getItem("mx-music-creator-profile")||"null");if(p){$("creatorName").value=p.name||"";$("creatorBio").value=p.bio||"";$("creatorImage").value=p.image||""}}catch(e){}
$("pickAudio").addEventListener("click",()=>window.AndroidFMBridge?.pickAudio?window.AndroidFMBridge.pickAudio():notify("Audio picker works in the installed APK."));
$("pickCover").addEventListener("click",()=>window.AndroidFMBridge?.pickCover?window.AndroidFMBridge.pickCover():notify("Cover picker works in the installed APK."));
$("localTrackList").addEventListener("click",e=>{const b=e.target.closest("[data-local-play]");if(b)playTrack(localTracks[Number(b.dataset.localPlay)])});
$("prevBtn").addEventListener("click",()=>{if(!localTracks.length)return;playTrack(localTracks[(activeIndex-1+localTracks.length)%localTracks.length])});
$("nextBtn").addEventListener("click",()=>{if(!localTracks.length)return;playTrack(localTracks[(activeIndex+1)%localTracks.length])});
$("likeBtn").addEventListener("click",()=>{if(!activeTrack){notify("Play a track first.");return}const key=activeTrack.uri;if(liked.includes(key))liked=liked.filter(x=>x!==key);else liked.push(key);localStorage.setItem("mx-music-liked",JSON.stringify(liked));$("likeBtn").textContent=liked.includes(key)?"♥":"♡";$("likedCount").textContent=liked.length+" saved tracks";notify(liked.includes(key)?"Added to favourites.":"Removed from favourites.")});
$("likedCount").textContent=liked.length+" saved tracks";$("recentCount").textContent=recent.length?recent.slice(0,3).join(", "):"No listening history yet";
$("lyricsBtn").addEventListener("click",()=>{$("lyricsSheet").hidden=false;showLyrics()});
$("closeLyrics").addEventListener("click",()=>$("lyricsSheet").hidden=true);
$("lyricLanguage").addEventListener("change",showLyrics);
[["lyricsInputOriginal","original"],["lyricsInputHindi","hi"],["lyricsInputRoman","roman"],["lyricsInputEnglish","en"]].forEach(([id,key])=>$(id).addEventListener("change",()=>{if(!activeTrack){notify("Play one of your local tracks first.");return}activeTrack.lyrics=activeTrack.lyrics||{};activeTrack.lyrics[key]=$(id).value;persist();showLyrics();notify("Lyrics saved on this device.")}));
$("copyLyrics").addEventListener("click",async()=>{const text=$("lyricsText").innerText.trim();if(!text||text.startsWith("Lyrics are not available")){notify("No lyrics available to copy.");return}try{await navigator.clipboard.writeText(text);notify("Lyrics copied.")}catch(e){const area=document.createElement("textarea");area.value=text;document.body.appendChild(area);area.select();try{document.execCommand("copy");notify("Lyrics copied.")}catch(err){notify("Copy unavailable.")}area.remove()}});
$("playBtn").addEventListener("click",()=>{if(!activeTrack){notify("Choose one of your local songs first.");return}if(activeTrack.source==="online"&&window.AndroidFMBridge?.play){window.AndroidFMBridge.play(activeTrack.uri,activeTrack.name,activeTrack.artist||"Open-licensed audio");notify("Playing "+activeTrack.name)}else if(window.AndroidFMBridge?.playLocal){window.AndroidFMBridge.playLocal(activeTrack.uri,activeTrack.name,activeTrack.artist||"On this device");notify("Playing "+activeTrack.name)}else notify("Playback requires the installed Android APK.")});
renderTracks();renderDeviceTracks();scanDeviceSongs();
})();