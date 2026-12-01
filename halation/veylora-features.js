/* Veylora library and controls layer. Built around the existing Home Deck remote model. */
(() => {
  'use strict';
  const STORE='veylora-library-v1';
  const $=id=>document.getElementById(id);
  const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  let catalogue=[], active=false, focusIndex=0, tab='library';
  let weatherState={status:'idle'}, weatherRequest=0;
  const HOTKEYS={183:{label:'RED',name:'SmartTube',packageName:'com.teamsmart.videomanager.tv'},184:{label:'GREEN',name:'Live TV',liveTv:true},186:{label:'BLUE',name:'Stremio',packageName:'com.stremio.one'}};
  let toastTimer=null;
  function notify(message){let n=$('veyloraHotkeyToast');if(!n){n=document.createElement('div');n.id='veyloraHotkeyToast';n.className='veylora-hotkey-toast';document.body.appendChild(n)}n.textContent=message;n.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>n.classList.remove('show'),2200)}
  function launchHotkey(code){
    const item=HOTKEYS[code];if(!item)return false;
    if(item.tab){open(item.tab);return true}
    const bridge=window.NATIVE;
    if(item.liveTv&&typeof bridge?.openLiveTv==='function'){try{bridge.openLiveTv();return true}catch(_){}}
    if(item.packageName&&typeof bridge?.launch==='function'){
      try{if(bridge.launch(item.packageName))return true}catch(_){}
    }
    notify('Could not open '+item.name+'. Check that it is installed on this TV.');return true;
  }
  const read=()=>{
    try{
      const items=JSON.parse(localStorage.getItem(STORE)||'[]');
      if(!Array.isArray(items))return[];
      const unique=new Map();
      for(const item of items){
        if(!item||typeof item.title!=='string'||!item.title.trim()||!['film','tv'].includes(item.type))continue;
        const key=item.title.trim().toLowerCase();
        if(!unique.has(key))unique.set(key,item);
      }
      return [...unique.values()];
    }catch(_){return[]}
  };
  const write=x=>{try{localStorage.setItem(STORE,JSON.stringify(x))}catch(_){}};
  const root=document.createElement('section');
  root.id='veyloraPanel';root.className='vpanel';root.hidden=true;
  root.innerHTML=`
    <div class="vpanel__shade"></div><div class="vpanel__box" role="dialog" aria-modal="true" aria-label="Veylora">
      <header class="vpanel__head"><div><span class="vpanel__eyebrow">VEYLORA // PERSONAL MEDIA</span><h2 id="vpTitle">Your library</h2></div><button class="vp-close" data-vp="close">CLOSE</button></header>
      <nav class="vp-tabs"><button data-vp="media" class="on">MEDIA CENTRE</button><button data-vp="library">LIBRARY</button><button data-vp="recent">RECENTLY ADDED</button><button data-vp="wallpaper">WALLPAPERS</button><button data-vp="system">QUICK SETTINGS</button><button data-vp="local">LOCAL HUB</button><button data-vp="appearance">APPEARANCE</button></nav>
      <div class="vp-search"><input id="vpSearch" type="search" placeholder="Search your films and TV catalogue…" autocomplete="off"><div class="vp-filter"><button data-filter="all" class="on">ALL</button><button data-filter="film">FILMS</button><button data-filter="tv">TV</button></div></div>
      <div id="vpContent" class="vp-content"></div>
      <footer><span>ARROWS TO NAVIGATE</span><span>OK TO SELECT</span><span>BACK TO CLOSE</span></footer>
    </div>`;
  document.body.appendChild(root);
  const content=$('vpContent'), search=$('vpSearch');
  function saved(){return read().sort((a,b)=>(b.addedAt||0)-(a.addedAt||0))}
  function tile(t,idx,isSaved){return `<article class="vp-item"><div class="vp-kind">${t.type==='tv'?'TELEVISION':'FEATURE FILM'}</div><strong>${esc(t.title)}</strong><button data-save="${idx}">${isSaved?'SAVED':'＋ ADD TO LIBRARY'}</button></article>`}
  let filter='all';
  function renderLibrary(){
    const q=search.value.trim().toLowerCase();
    const items=catalogue.filter(t=>(filter==='all'||t.type===filter)&&(!q||t.title.toLowerCase().includes(q)));
    const savedTitles=new Set(saved().map(item=>item.title.toLowerCase()));
    $('vpTitle').textContent='Your library';
    content.innerHTML=items.length?'<div class="vp-grid">'+items.map(t=>tile(t,catalogue.indexOf(t),savedTitles.has(t.title.toLowerCase()))).join('')+'</div>':'<p class="vp-empty">No matching titles in the catalogue.</p>';
  }
  function renderRecent(){
    $('vpTitle').textContent='Recently added';
    const items=saved();
    content.innerHTML=items.length?'<div class="vp-grid">'+items.map((t,i)=>`<article class="vp-item"><div class="vp-kind">ADDED TO YOUR LIBRARY</div><strong>${esc(t.title)}</strong><button data-remove="${i}">REMOVE</button></article>`).join('')+'</div>':'<p class="vp-empty">Your library is empty. Search the catalogue and add films or series to build it.</p>';
  }
  function renderWallpaper(){
    $('vpTitle').textContent='Wallpaper controls';
    const state=window.WallhavenBackground?.getState?.()||{};
    content.innerHTML=`<div class="vp-grid vp-controls">
      <article class="vp-item"><div class="vp-kind">BACKGROUND</div><strong>Change wallpaper now</strong><button data-action="rotate">ROTATE NOW</button></article>
      <article class="vp-item"><div class="vp-kind">AUTOMATIC ROTATION</div><strong>${state.paused?'Paused':'Running'}</strong><button data-action="pause">${state.paused?'RESUME':'PAUSE'} ROTATION</button></article>
      <article class="vp-item"><div class="vp-kind">ROTATION INTERVAL</div><strong>${state.interval||15} minutes</strong><button data-action="interval">CHANGE INTERVAL</button></article>
      <article class="vp-item"><div class="vp-kind">ARTWORK MIX</div><strong>${state.filter==='film'?'Films only':state.filter==='tv'?'TV only':'Films and TV'}</strong><button data-action="filter">CHANGE MIX</button></article>
      <article class="vp-item"><div class="vp-kind">WALLPAPER PURITY</div><strong>${state.purity==='nsfw'?'NSFW only':'SFW only'}</strong><button data-action="purity">TOGGLE SFW / NSFW</button></article>
      <article class="vp-item"><div class="vp-kind">WALLHAVEN API KEY</div><strong>${state.apiKeyConfigured?'API key encrypted on this TV':'API key not configured'}</strong><input id="vpWallhavenKey" type="password" autocomplete="off" placeholder="Paste Wallhaven API key" /><button data-action="save-api-key">SAVE API KEY</button><button data-action="clear-api-key">CLEAR API KEY</button><span class="vp-note">Yellow remote key switches SFW-only / NSFW-only.</span></article>
      <article class="vp-item"><div class="vp-kind">VISUAL STYLE</div><strong>${state.style==='all'?'All wallpaper styles':'Cinematic only'}</strong><button data-action="style">CHANGE STYLE</button></article>
      <article class="vp-item"><div class="vp-kind">CATALOGUE SCAN</div><strong>${state.scannedTitles||0} / ${state.totalTitles||0} titles</strong><span class="vp-note">${state.scanInProgress?'Searching in the background':(state.scanErrors||0)+' title searches need retry'}</span></article>
      <article class="vp-item"><div class="vp-kind">LOCAL METADATA CACHE</div><strong>${state.cachedImages||0} images indexed</strong><span class="vp-note">${state.cachedTitles||0} titles with results</span><button data-action="clear-index">CLEAR AND RESCAN</button></article>
    </div><p class="vp-note">Wallpapers are loaded progressively. The catalogue index is capped to keep local storage under control; full-resolution images are requested only when selected.</p>`;
  }
  function renderSystem(){
    $('vpTitle').textContent='Quick settings';
    const net=window.NATIVE?.network?.()||{};
    const device=window.NATIVE?.device?.()||{};
    const resolution=device.width&&device.height?(device.width+' × '+device.height+' UI · '+(device.panel||'')+'p panel'):'Display information unavailable';
    content.innerHTML='<div class="vp-grid vp-controls">'+
      '<article class="vp-item"><div class="vp-kind">NETWORK</div><strong>'+esc(String(net.type||'Status unavailable').toUpperCase())+'</strong><span class="vp-note">Connection reported by Android TV</span><button data-action="network">NETWORK SETTINGS</button></article>'+
      '<article class="vp-item"><div class="vp-kind">DEVICE</div><strong>'+esc(device.name||device.model||'Android TV')+'</strong><span class="vp-note">'+esc((device.manufacturer||'')+' '+(device.model||'')+' · Android '+(device.androidVersion||'unknown'))+'</span><span class="vp-note">'+esc(resolution)+'</span></article>'+
      '<article class="vp-item"><div class="vp-kind">PICTURE</div><strong>Display settings</strong><button data-action="picture">OPEN PICTURE SETTINGS</button></article>'+
      '<article class="vp-item"><div class="vp-kind">SOUND</div><strong>Audio settings</strong><button data-action="sound">OPEN SOUND SETTINGS</button></article>'+
      '<article class="vp-item"><div class="vp-kind">ANDROID</div><strong>System settings</strong><button data-action="settings">OPEN ALL SETTINGS</button></article>'+
      '<article class="vp-item"><div class="vp-kind">LAUNCHER</div><strong>Refresh Veylora</strong><button data-action="refresh">REFRESH VIEW</button></article>'+
    '</div><p class="vp-note">System controls open Android settings directly. Availability depends on the TV firmware; Veylora does not simulate unsupported settings.</p>';
  }
  function weatherDescription(code){
    const labels={0:'Clear sky',1:'Mainly clear',2:'Partly cloudy',3:'Overcast',45:'Fog',48:'Rime fog',
      51:'Light drizzle',53:'Drizzle',55:'Heavy drizzle',56:'Freezing drizzle',57:'Heavy freezing drizzle',
      61:'Light rain',63:'Rain',65:'Heavy rain',66:'Freezing rain',67:'Heavy freezing rain',
      71:'Light snow',73:'Snow',75:'Heavy snow',77:'Snow grains',80:'Rain showers',81:'Showers',
      82:'Heavy showers',85:'Snow showers',86:'Heavy snow showers',95:'Thunderstorm',
      96:'Thunderstorm with hail',99:'Thunderstorm with heavy hail'};
    return labels[Number(code)]||'Conditions unavailable';
  }
  function renderLocalContent(){
    const w=weatherState;
    let weatherMarkup='';
    if(w.status==='ready'){
      weatherMarkup='<strong>'+Math.round(w.temperature)+'°C · '+esc(weatherDescription(w.code))+'</strong>'+
        '<span class="vp-note">Feels like '+Math.round(w.feelsLike)+'°C · Wind '+Math.round(w.wind)+' km/h · Humidity '+Math.round(w.humidity)+'%</span>'+
        '<span class="vp-note">Updated '+esc(w.updated)+' · Open-Meteo</span>';
    }else if(w.status==='loading'){
      weatherMarkup='<strong>Getting current conditions…</strong><span class="vp-note">Scunthorpe · Open-Meteo</span>';
    }else{
      weatherMarkup='<strong>Weather unavailable</strong><span class="vp-note">Check the TV internet connection and try again.</span>';
    }
    content.innerHTML='<div class="vp-grid vp-controls">'+
      '<article class="vp-item"><div class="vp-kind">SCUNTHORPE WEATHER</div>'+weatherMarkup+'<button data-action="weather-refresh">REFRESH WEATHER</button></article>'+
      '<article class="vp-item"><div class="vp-kind">SERVICE 4 · BUS ROUTE</div><strong>Scunthorpe Bus Station ↔ Humberside Airport</strong>'+
        '<span class="vp-note">Via Old Brumby, Ashby, Ashby Turn, Lakeside, Brigg Lodge, Broughton, Wressle, Castlethorpe, Silversides, Wrawby, Barnetby Le Wold and Melton Ross.</span>'+
        '<span class="vp-note">North Lincolnshire Council lists this route as operating seven days a week. Check live service changes before travel.</span>'+
        '<button data-action="bus-live">OPEN LIVE BUS TIMES</button><button data-action="bus-map">OPEN OFFICIAL ROUTE MAP</button></article>'+
      '<article class="vp-item"><div class="vp-kind">LOCAL NEWS</div><strong>Scunthorpe and North Lincolnshire</strong>'+
        '<span class="vp-note">Open the council latest local news. Headlines are not copied into Veylora.</span>'+
        '<button data-action="local-news">OPEN LOCAL NEWS</button></article>'+
      '<article class="vp-item"><div class="vp-kind">ROADWATCH</div><strong>Official highways updates</strong>'+
        '<span class="vp-note">Council highways notices and road improvement updates. This is not a live incident feed.</span>'+
        '<button data-action="highways">OPEN HIGHWAYS UPDATES</button></article>'+
      '</div><p class="vp-note">Weather source: Open-Meteo. Bus route and service information: North Lincolnshire Council. Confirm current departures and disruption notices with the operator.</p>';
  }
  async function loadLocalWeather(force=false){
    if(!force&&(weatherState.status==='loading'||(weatherState.status==='ready'&&Date.now()-weatherState.fetchedAt<30*60*1000)))return;
    const request=++weatherRequest;
    weatherState={status:'loading'};
    if(tab==='local')renderLocalContent();
    const url='https://api.open-meteo.com/v1/forecast?latitude=53.5886&longitude=-0.6544&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m&temperature_unit=celsius&wind_speed_unit=kmh&timezone=Europe%2FLondon&forecast_days=1';
    try{
      const response=await fetch(url,{headers:{Accept:'application/json'},cache:'no-store'});
      if(!response.ok)throw new Error('Weather request failed');
      const data=await response.json();
      const c=data.current;
      if(!c||!Number.isFinite(Number(c.temperature_2m)))throw new Error('Weather data incomplete');
      if(request!==weatherRequest)return;
      weatherState={status:'ready',temperature:Number(c.temperature_2m),feelsLike:Number(c.apparent_temperature),
        humidity:Number(c.relative_humidity_2m),wind:Number(c.wind_speed_10m),code:Number(c.weather_code),
        updated:String(c.time||'').replace('T',' '),fetchedAt:Date.now()};
    }catch(_){
      if(request!==weatherRequest)return;
      weatherState={status:'error'};
    }
    if(tab==='local'&&active)renderLocalContent();
  }
  function renderLocal(){
    $('vpTitle').textContent='Local hub';
    renderLocalContent();
    loadLocalWeather(false);
  }
  const APPEARANCE_KEY='veylora-appearance-v1';
  const APPEARANCE={
    accent:{
      cyan:{label:'Cyan',hex:'#5ef6ff',rgb:'94,246,255'},
      violet:{label:'Violet',hex:'#b69cff',rgb:'182,156,255'},
      amber:{label:'Amber',hex:'#ffc477',rgb:'255,196,119'}
    },
    focus:['low','standard','high'],
    layout:['compact','standard','spacious']
  };
  function appearancePreferences(){
    try{
      const value=JSON.parse(localStorage.getItem(APPEARANCE_KEY)||'{}');
      return {
        accent:APPEARANCE.accent[value.accent]?value.accent:'cyan',
        focus:APPEARANCE.focus.includes(value.focus)?value.focus:'standard',
        layout:APPEARANCE.layout.includes(value.layout)?value.layout:'standard'
      };
    }catch(_){return {accent:'cyan',focus:'standard',layout:'standard'}}
  }
  function saveAppearancePreferences(next){
    try{localStorage.setItem(APPEARANCE_KEY,JSON.stringify(next))}catch(_){}
    applyAppearancePreferences(next);
  }
  function applyAppearancePreferences(value=appearancePreferences()){
    const root=document.documentElement,accent=APPEARANCE.accent[value.accent]||APPEARANCE.accent.cyan;
    const glow={low:.45,standard:.8,high:1.25}[value.focus]||.8;
    root.style.setProperty('--acc',accent.hex);
    root.style.setProperty('--acc-rgb',accent.rgb);
    root.style.setProperty('--hd-chrome',accent.hex);
    root.style.setProperty('--hd-chrome-hot',accent.hex);
    root.style.setProperty('--hd-chrome-rgb',accent.rgb);
    root.style.setProperty('--hd-act',accent.hex);
    root.style.setProperty('--hd-act-soft',accent.hex);
    root.style.setProperty('--hd-act-rgb',accent.rgb);
    root.style.setProperty('--hd-focus',accent.hex);
    root.style.setProperty('--hd-glow-strength',String(glow));
    root.style.setProperty('--veylora-focus-strength',String({low:.45,standard:1,high:1.45}[value.focus]||1));
    root.classList.remove('veylora-layout-compact','veylora-layout-standard','veylora-layout-spacious');
    root.classList.add('veylora-layout-'+value.layout);
  }
  function renderAppearance(){
    $('vpTitle').textContent='Appearance';
    const reduced=document.documentElement.classList.contains('veylora-reduced-motion');
    const p=appearancePreferences();
    content.innerHTML=`<div class="vp-grid vp-controls">
      <article class="vp-item"><div class="vp-kind">ACCENT COLOUR</div><strong>${APPEARANCE.accent[p.accent].label}</strong><button data-action="accent">CYCLE ACCENT COLOUR</button><span class="vp-note">Choose cyan, violet or amber for focus and active controls.</span></article>
      <article class="vp-item"><div class="vp-kind">FOCUS INTENSITY</div><strong>${p.focus.toUpperCase()}</strong><button data-action="focus">CHANGE FOCUS INTENSITY</button><span class="vp-note">Adjust the visible remote-navigation glow.</span></article>
      <article class="vp-item"><div class="vp-kind">APP SPACING</div><strong>${p.layout.toUpperCase()}</strong><button data-action="layout">CHANGE HOMEPAGE SPACING</button><span class="vp-note">Choose compact, standard or spacious app tiles.</span></article>
      <article class="vp-item"><div class="vp-kind">MOTION</div><strong>${reduced?'Reduced motion':'Standard motion'}</strong><button data-action="motion">${reduced?'ENABLE ANIMATIONS':'REDUCE ANIMATIONS'}</button></article>
      <article class="vp-item"><div class="vp-kind">RESET</div><strong>Restore default appearance</strong><button data-action="reset-appearance">RESET APPEARANCE</button><span class="vp-note">Restore cyan, standard focus, standard spacing and standard motion.</span></article>
    </div><p class="vp-note">Appearance preferences are saved locally on this TV and restored when Veylora starts.</p>`;
  }
  function applyPreferences(){
    let reduced=false;
    try{reduced=localStorage.getItem('veylora-reduced-motion')==='1'}catch(_){}
    document.documentElement.classList.toggle('veylora-reduced-motion',reduced);
    applyAppearancePreferences();
  }
  function render(){
    root.querySelectorAll('.vp-tabs button').forEach(b=>b.classList.toggle('on',b.dataset.vp===tab));
    root.querySelector('.vp-search').hidden=tab!=='library';
    root.querySelector('.vp-filter').hidden=tab!=='library';
    if(tab==='media')renderMediaCentre();else if(tab==='library')renderLibrary();else if(tab==='recent')renderRecent();else if(tab==='wallpaper')renderWallpaper();else if(tab==='local')renderLocal();else if(tab==='appearance')renderAppearance();else renderSystem();
    focusIndex=0;focusCurrent();
  }
  function focusables(){return [...root.querySelectorAll('button:not([disabled]),input')].filter(x=>!x.closest('[hidden]'))}
  function focusCurrent(){
    const a=focusables();if(!a.length)return;
    focusIndex=Math.max(0,Math.min(focusIndex,a.length-1));
    a.forEach(x=>x.classList.remove('vp-focus'));
    const current=a[focusIndex];current.classList.add('vp-focus');
    if(current!==document.activeElement)current.focus({preventScroll:true});
    current.scrollIntoView({block:'nearest',inline:'nearest'});
  }
  function movePanelFocus(key){
    const a=focusables(),current=a[focusIndex];if(!current||a.length<2)return;
    const r=current.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;
    let best=null,bestScore=Infinity;
    for(const el of a){
      if(el===current)continue;
      const q=el.getBoundingClientRect(),dx=q.left+q.width/2-cx,dy=q.top+q.height/2-cy;
      const main=key==='ArrowLeft'?-dx:key==='ArrowRight'?dx:key==='ArrowUp'?-dy:dy;
      const cross=key==='ArrowLeft'||key==='ArrowRight'?dy:dx;
      if(main<=2)continue;
      const score=main+Math.abs(cross)*2.4;
      if(score<bestScore){best=el;bestScore=score;}
    }
    if(!best){
      best=a.reduce((chosen,el)=>{
        if(el===current)return chosen;
        const q=el.getBoundingClientRect();
        const v=key==='ArrowLeft'?q.left:key==='ArrowRight'?-q.right:key==='ArrowUp'?q.top:-q.bottom;
        const c=chosen&&chosen.getBoundingClientRect();
        const cv=!c?Infinity:(key==='ArrowLeft'?c.left:key==='ArrowRight'?-c.right:key==='ArrowUp'?c.top:-c.bottom);
        return v<cv?el:chosen;
      },null);
    }
    if(best){focusIndex=a.indexOf(best);focusCurrent();}
  }
  function open(nextTab='library'){active=true;root.hidden=false;tab=nextTab;filter='all';search.value='';render();focusIndex=1;focusCurrent();}
  function renderMediaCentre(){
    $('vpTitle').textContent='Media centre';
    const count=saved().length;
    content.innerHTML=`<div class="vp-grid vp-controls">
      <article class="vp-item"><div class="vp-kind">PERSONAL LIBRARY</div><strong>${count} saved titles</strong><button data-goto="library">OPEN LIBRARY</button></article>
      <article class="vp-item"><div class="vp-kind">WALLPAPER GALLERY</div><strong>Cinematic artwork</strong><button data-goto="wallpaper">BROWSE WALLPAPERS</button></article>
      <article class="vp-item"><div class="vp-kind">DISCOVER</div><strong>Films and television</strong><button data-goto="library">BROWSE CATALOGUE</button></article>
      <article class="vp-item"><div class="vp-kind">LOCAL HUB</div><strong>Scunthorpe and surroundings</strong><button data-goto="local">OPEN LOCAL HUB</button></article>
      <article class="vp-item"><div class="vp-kind">VISUAL STYLE</div><strong>Appearance and effects</strong><button data-goto="appearance">OPEN APPEARANCE</button></article>
    </div><p class="vp-note">Your Veylora starting point for saved media, discovery, artwork and local information.</p>`;
  }
  function close(){active=false;root.hidden=true;const b=document.querySelector('#veyloraBtn');if(b)window.TV?.focus(b);}
  function action(name){
    const w=window.WallhavenBackground;
    if(name==='rotate')w?.rotateNow?.();
    if(name==='pause')w?.setPaused?.(!(w.getState?.().paused));
    if(name==='interval')w?.setIntervalMinutes?.(({5:15,15:30,30:60,60:5})[w.getState?.().interval||15]);
    if(name==='filter')w?.setTypeFilter?.(({all:'film',film:'tv',tv:'all'})[w.getState?.().filter||'all']);
    if(name==='style')w?.setStyleFilter?.(w.getState?.().style==='cinematic'?'all':'cinematic');
    if(name==='purity'){const ok=w?.togglePurityMode?.();notify(ok===false?'Add a Wallhaven API key in Wallpaper settings first':(w?.getState?.().purity==='nsfw'?'NSFW ONLY':'SFW ONLY'));}
    if(name==='save-api-key'){const input=$('vpWallhavenKey');const ok=w?.setApiKey?.(input?.value||'');if(ok){if(input)input.value='';notify('Wallhaven API key saved securely on this TV');}else notify('Could not save API key');}
    if(name==='clear-api-key'){const ok=w?.setApiKey?.('');notify(ok?'Wallhaven API key cleared':'Could not clear API key');}
    if(name==='settings')window.NATIVE?.openSettings?.('all');
    if(name==='picture')window.NATIVE?.openSettings?.('picture');
    if(name==='sound')window.NATIVE?.openSettings?.('sound');
    if(name==='network')window.NATIVE?.openSettings?.('network');
    if(name==='weather-refresh')loadLocalWeather(true);
    if(name==='bus-live')window.NATIVE?.openExternalUrl?.('https://northlincsbus.r2p.com/');
    if(name==='bus-map')window.NATIVE?.openExternalUrl?.('https://www.northlincs.gov.uk/roads-paths-and-transport/public-transport-and-amenities/bus-services-and-information/bus-service-maps/');
    if(name==='local-news')window.NATIVE?.openExternalUrl?.('https://www.northlincs.gov.uk/news/tag/scunthorpe/');
    if(name==='highways')window.NATIVE?.openExternalUrl?.('https://www.northlincs.gov.uk/news/tag/highways/');
    if(name==='clear-index')w?.clearIndex?.();
    if(name==='motion'){const next=!document.documentElement.classList.contains('veylora-reduced-motion');document.documentElement.classList.toggle('veylora-reduced-motion',next);try{localStorage.setItem('veylora-reduced-motion',next?'1':'0')}catch(_){}}
    if(name==='reset-appearance'){saveAppearancePreferences({accent:'cyan',focus:'standard',layout:'standard'});document.documentElement.classList.remove('veylora-reduced-motion');try{localStorage.setItem('veylora-reduced-motion','0')}catch(_){}}
    if(['accent','focus','layout'].includes(name)){
      const p=appearancePreferences();
      if(name==='accent'){const keys=Object.keys(APPEARANCE.accent);p.accent=keys[(keys.indexOf(p.accent)+1)%keys.length]}
      if(name==='focus'){p.focus=APPEARANCE.focus[(APPEARANCE.focus.indexOf(p.focus)+1)%APPEARANCE.focus.length]}
      if(name==='layout'){p.layout=APPEARANCE.layout[(APPEARANCE.layout.indexOf(p.layout)+1)%APPEARANCE.layout.length]}
      saveAppearancePreferences(p);
    }
    if(name==='refresh')location.reload();
    render();
  }
  root.addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b)return;
    if(b.dataset.vp==='close'){close();return}
    if(b.dataset.goto){tab=b.dataset.goto;render();return}
    if(['media','library','recent','wallpaper','system','local','appearance'].includes(b.dataset.vp)){tab=b.dataset.vp;render();return}
    if(b.dataset.filter){filter=b.dataset.filter;root.querySelectorAll('[data-filter]').forEach(x=>x.classList.toggle('on',x===b));renderLibrary();return}
    if(b.dataset.save!==undefined){const t=catalogue[Number(b.dataset.save)];if(t&&!saved().some(x=>x.title===t.title)){write([...saved(),{...t,addedAt:Date.now()}]);renderLibrary()}return}
    if(b.dataset.remove!==undefined){const items=saved();items.splice(Number(b.dataset.remove),1);write(items);renderRecent();return}
    if(b.dataset.action){action(b.dataset.action);return}
  });
  search.addEventListener('input',()=>{if(tab==='library')renderLibrary()});
  root.querySelector('.vpanel__shade').addEventListener('click',close);
  document.querySelector('.stage')?.addEventListener('tv:select',e=>{if(e.detail?.id==='veyloraBtn')open();if(e.detail?.id==='veyloraLocalBtn'){open();tab='local';render()}});
  document.addEventListener('keydown',e=>{
    const code=e.keyCode||e.which;
    if(!active&&code===185){e.preventDefault();e.stopImmediatePropagation();const ok=window.WallhavenBackground?.togglePurityMode?.();notify(ok===false?'Set the Wallhaven API key in Media Centre → Wallpapers':(window.WallhavenBackground?.getState?.().purity==='nsfw'?'NSFW ONLY':'SFW ONLY'));return}
    if(!active&&HOTKEYS[code]){e.preventDefault();e.stopImmediatePropagation();launchHotkey(code);return}
    if(!active)return;
    const k=e.key;
    if(k==='Escape'||k==='Backspace'){e.preventDefault();e.stopImmediatePropagation();close();return}
    if(k==='ArrowDown'||k==='ArrowRight'||k==='ArrowUp'||k==='ArrowLeft'){
      if(document.activeElement===search&&k==='ArrowLeft'&&search.selectionStart>0)return;
      if(document.activeElement===search&&k==='ArrowRight'&&search.selectionEnd<search.value.length)return;
      e.preventDefault();e.stopImmediatePropagation();
      movePanelFocus(k);return;
    }
    if(k==='Enter'&&document.activeElement!==search){e.preventDefault();e.stopImmediatePropagation();focusables()[focusIndex]?.click()}
    else if(k==='Enter'&&document.activeElement===search){e.stopImmediatePropagation()}
    else e.stopImmediatePropagation();
  },true);
  async function start(){
    applyPreferences();
    try{const r=await fetch('halation/wallhaven-catalog.json');if(r.ok){const c=await r.json();catalogue=Array.isArray(c.titles)?c.titles:[]}}catch(_){}
    const stage=document.querySelector('.stage');
    if(stage&&!$('veyloraLocalStrip')){
      const strip=document.createElement('div');
      strip.id='veyloraLocalStrip';strip.className='veylora-local-strip';
      strip.innerHTML='<span class="veylora-local-kicker">LOCAL</span><span class="veylora-local-copy">SCUNTHORPE</span><span class="veylora-local-sep">/</span><span class="veylora-local-copy">NUMBER 4 BUS</span><span class="veylora-local-muted">Local information</span><button type="button" id="veyloraLocalBtn" data-f>VIEW</button>';
      stage.appendChild(strip);
      $('veyloraLocalBtn').addEventListener('click',()=>{open();tab='local';render()});
    }
    const nav=document.querySelector('.bar .hd-tabs');
    if(nav&&!$('veyloraBtn')){const b=document.createElement('button');b.type='button';b.id='veyloraBtn';b.className='hd-tab';b.dataset.f='';b.textContent='Veylora';b.style.cssText='background:none;border:0;color:inherit;font:inherit;cursor:pointer';nav.appendChild(b);b.addEventListener('click',open)}
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
