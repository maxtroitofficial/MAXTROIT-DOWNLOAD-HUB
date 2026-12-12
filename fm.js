(()=>{"use strict";
const list=document.getElementById("fm-station-list"),audio=document.getElementById("fm-audio"),player=document.getElementById("fm-mini-player");
if(!list||!audio||!player)return;
const nameEl=document.getElementById("fm-now-name"),metaEl=document.getElementById("fm-now-meta"),statusEl=document.getElementById("fm-player-status"),playBtn=document.getElementById("fm-play-toggle"),volume=document.getElementById("fm-volume"),search=document.getElementById("fm-search"),category=document.getElementById("fm-category");
let stations=[],active=null,hls=null,playing=false;
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const validUrl=v=>{try{const u=new URL(String(v||""));return u.protocol==="https:"?u.href:""}catch(e){return""}};
function stopSource(){if(hls){hls.destroy();hls=null}audio.pause();audio.removeAttribute("src");audio.load();playing=false;player.classList.remove("is-playing");playBtn.textContent="▶";playBtn.setAttribute("aria-label","Play station")}
function setStatus(s){statusEl.textContent=s}
function showPlayer(station){player.hidden=false;nameEl.textContent=station.name;metaEl.textContent=[station.frequency,station.language,station.category].filter(Boolean).join(" · ");setStatus("Connecting…")}
function playStation(station){const url=validUrl(station.url);if(!url){setStatus("Station URL invalid hai.");return}
stopSource();active=station;showPlayer(station);const isHls=/\.m3u8(?:$|[?#])/i.test(url);
const start=()=>audio.play().then(()=>{playing=true;player.classList.add("is-playing");playBtn.textContent="Ⅱ";playBtn.setAttribute("aria-label","Pause station");setStatus("LIVE · Playing")}).catch(()=>{setStatus("Play dabakar stream start karein.")});
if(isHls&&window.Hls&&Hls.isSupported()){hls=new Hls({enableWorker:true,lowLatencyMode:true});hls.loadSource(url);hls.attachMedia(audio);hls.on(Hls.Events.MANIFEST_PARSED,start);hls.on(Hls.Events.ERROR,(event,data)=>{if(data&&data.fatal)setStatus("Live stream load nahi hua. Dusra station try karein.")})}
else if(isHls&&audio.canPlayType("application/vnd.apple.mpegurl")){audio.src=url;audio.addEventListener("loadedmetadata",start,{once:true});audio.load()}
else if(isHls){setStatus("Is browser mein ye HLS stream supported nahi hai.");return}
else{audio.src=url;audio.load();start()}
}
function render(){const q=String(search?.value||"").trim().toLowerCase(),cat=category?.value||"";const rows=stations.filter(s=>(!cat||s.category===cat)&&(!q||[s.name,s.frequency,s.language,s.category].join(" ").toLowerCase().includes(q)));
list.innerHTML=rows.map(s=>'<button class="fm-station-card" type="button" data-station="'+esc(s.id)+'"><span class="fm-station-logo">'+(validUrl(s.logo)?'<img src="'+esc(validUrl(s.logo))+'" alt="" loading="lazy">':'<span aria-hidden="true">◉</span>')+'</span><span class="fm-station-copy"><strong>'+esc(s.name)+'</strong><small>'+esc([s.frequency,s.language,s.category].filter(Boolean).join(" · "))+'</small></span><span class="fm-station-play" aria-hidden="true">▶</span></button>').join("");
document.getElementById("fm-empty").hidden=rows.length>0;
}
function updateStations(data){stations=(Array.isArray(data?.fmStations)?data.fmStations:[]).filter(s=>s&&s.enabled!==false&&s.id&&s.name&&validUrl(s.url));const cats=[...new Set(stations.map(s=>s.category).filter(Boolean))].sort();const old=category.value;category.innerHTML='<option value="">All stations</option>'+cats.map(c=>'<option value="'+esc(c)+'">'+esc(c)+'</option>').join("");category.value=cats.includes(old)?old:"";render();if(active&&!stations.some(s=>s.id===active.id)){stopSource();active=null;player.hidden=true}}
list.addEventListener("click",e=>{const b=e.target.closest("[data-station]");if(!b)return;const s=stations.find(x=>x.id===b.dataset.station);if(s)playStation(s)});
search?.addEventListener("input",render);category?.addEventListener("change",render);
playBtn.addEventListener("click",()=>{if(!active)return;if(playing){audio.pause();return}if(!audio.src&&!hls){playStation(active);return}audio.play().then(()=>setStatus("LIVE · Playing")).catch(()=>setStatus("Stream play nahi hua."))});
document.getElementById("fm-stop").addEventListener("click",()=>{stopSource();if(active)setStatus("Stopped")});
volume.addEventListener("input",()=>audio.volume=Number(volume.value)/100);audio.volume=Number(volume.value)/100;
audio.addEventListener("pause",()=>{playing=false;player.classList.remove("is-playing");playBtn.textContent="▶";playBtn.setAttribute("aria-label","Play station")});
audio.addEventListener("play",()=>{playing=true;player.classList.add("is-playing");playBtn.textContent="Ⅱ";playBtn.setAttribute("aria-label","Pause station")});
audio.addEventListener("error",()=>{if(active)setStatus("Stream unavailable. URL ya station abhi kaam nahi kar raha.")});
if(window.hubCloud?.db){window.hubCloud.db.collection("siteConfig").doc("public").onSnapshot(s=>updateStations(s.exists?s.data()||{}:{}),e=>{console.warn("FM stations load failed",e);setStatus("Radio stations load nahi ho paaye.")})}
})();