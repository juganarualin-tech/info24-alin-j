'use strict';
const tabs=[['home','⌂','Acasă','Informația care contează, într-un singur loc.'],['breaking','●','Breaking News',''],['romania','🇷🇴','România','Actualitatea națională din mai multe publicații.'],['international','🌐','Internațional','Evenimente mondiale, din presa în limba română.'],['sport','⚽','Sport','Fotbal, tenis, Formula 1 și alte competiții.'],['weather','☀','Vremea','Prognoza pentru București pe următoarele 7 zile.'],['politics','🏛','Politică','Decizii, instituții și dezbateri publice.'],['economy','▥','Economie','Prețuri, salarii, pensii și mediul de afaceri.'],['fx','€','Curs valutar','Cursuri oficiale BNR, ultima zi publicată.'],['markets','↗','Burse & Crypto','Cotații crypto și știri despre piețele financiare.'],['tech','⌘','Tehnologie','Inteligență artificială, IT și inovații.'],['health','✚','Sănătate','Știri medicale și sănătate publică.'],['entertainment','★','Entertainment','Cultură pop, cinema și muzică.'],['science','⚛','Știință','Descoperiri, cercetare și univers.'],['environment','♧','Mediu','Climă, natură și sustenabilitate.'],['alerts','⚠','Alerte','Știri despre alerte și date seismice; nu înlocuiește RO-ALERT.'],['press','▤','Presa zilei','Titluri din presa românească.'],['trending','↟','Trending','Selecția Google News în ordinea fluxului, nu un clasament al popularității.'],['bucharest','📍','București','Evenimente, administrație și știri locale.'],['digest','✦','Rezumatul zilei','Selecția automată a titlurilor zilei.'],['favorites','☆','Favorite','Articole salvate pe acest dispozitiv.']];
const $=id=>document.getElementById(id), E=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e}, fmt=(n,d=2)=>Number.isFinite(n)?n.toLocaleString('ro-RO',{maximumFractionDigits:d,minimumFractionDigits:d}):'—', date=(v,opts={dateStyle:'medium',timeStyle:'short'})=>{const d=new Date(v);return Number.isNaN(+d)?'':d.toLocaleString('ro-RO',{...opts,timeZone:'Europe/Bucharest'})};
function get(key,fallback){try{return JSON.parse(localStorage.getItem('info24:'+key))??fallback}catch{return fallback}}function put(k,v){try{localStorage.setItem('info24:'+k,JSON.stringify(v))}catch{}}function link(url,text,cls){const a=E('a',cls,text);try{const u=new URL(url,location.origin);if(['http:','https:'].includes(u.protocol)){a.href=u.href;a.target='_blank';a.rel='noopener noreferrer'}}catch{}return a}
let favorites=get('favorites',{}),hidden=get('hidden',[]),current='home',seq=0,searchTerm='',ticker=[],tickerIndex=0,paused=false,seenBreaking=new Set(),toastTimer;const content=$('content');
function toast(s){$('toast').textContent=s;$('toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,3200)}

/* Iconuri categorii (v3.6, stil serios): linie fină uniformă, o singură
   culoare temperată per icon — colorate, dar profesionale, fără forme
   pline/cartoon. SVG inline pentru că glifele text se randau negru pe
   telefonul lui Alin (ca steagul României, care rămâne neschimbat). */
const CAT_ICONS={
home:'<g fill="none" stroke="#4a7fb5" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5L12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M9.5 21v-6h5v6"/></g>',
international:'<g fill="none" stroke="#4a7fb5" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3c2.5 2.6 3.8 5.6 3.8 9S14.5 18.4 12 21c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z"/></g>',
sport:'<g fill="none" stroke="#4c9468" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7.5l3.4 2.5-1.3 4h-4.2L8.6 10z"/><path d="M12 7.5V3.2M15.4 10l4.1-1.3M14.1 14l2.5 3.5M9.9 14l-2.5 3.5M8.6 10L4.5 8.7"/></g>',
weather:'<g fill="none" stroke="#c08a2e" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5 5l1.8 1.8M17.2 17.2L19 19M19 5l-1.8 1.8M6.8 17.2L5 19"/></g>',
politics:'<g fill="none" stroke="#5b6b84" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8.5L12 3l9 5.5"/><path d="M4 21h16M5.5 18h13"/><path d="M6.5 18v-6.5M10.2 18v-6.5M13.8 18v-6.5M17.5 18v-6.5"/></g>',
economy:'<g fill="none" stroke="#4c9468" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 21h18"/><rect x="5" y="12" width="3.4" height="8"/><rect x="10.3" y="8" width="3.4" height="12"/><rect x="15.6" y="4.5" width="3.4" height="15.5"/></g>',
fx:'<g fill="none" stroke="#b07d2b" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><text x="12" y="16.4" text-anchor="middle" font-size="12.5" font-weight="700" fill="#b07d2b" stroke="none" font-family="Arial,sans-serif">€</text></g>',
markets:'<g fill="none" stroke="#6d5ba8" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 17.5l5.5-5.5 4 4L20 8.5"/><path d="M14.5 8H20v5.5"/></g>',
traffic:'<g fill="none" stroke="#a85b3b" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 16l1.5-5.5A2 2 0 0 1 8.4 9h7.2a2 2 0 0 1 1.9 1.5L19 16"/><path d="M4 16h16v3.5H4z"/><circle cx="7.5" cy="19.5" r="1.6"/><circle cx="16.5" cy="19.5" r="1.6"/><path d="M9.1 19.5h5.8"/></g>',
tech:'<g fill="none" stroke="#3d7f8c" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="6.5" y="6.5" width="11" height="11" rx="2"/><rect x="10" y="10" width="4" height="4"/><path d="M9.5 6.5V3.5M14.5 6.5V3.5M9.5 20.5v-3M14.5 20.5v-3M6.5 9.5h-3M6.5 14.5h-3M20.5 9.5h-3M20.5 14.5h-3"/></g>',
health:'<g fill="none" stroke="#b04a5a" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/></g>',
entertainment:'<g fill="none" stroke="#b07d2b" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3.5l2.7 5.4 6 .9-4.3 4.2 1 5.9L12 17.1l-5.4 2.8 1-5.9L3.3 9.8l6-.9z"/></g>',
science:'<g fill="none" stroke="#6d5ba8" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="1.6" fill="#6d5ba8" stroke="none"/><ellipse cx="12" cy="12" rx="9.5" ry="4"/><ellipse cx="12" cy="12" rx="9.5" ry="4" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="9.5" ry="4" transform="rotate(120 12 12)"/></g>',
environment:'<g fill="none" stroke="#4c9468" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M19.5 4.5C12 4.5 5.5 8.5 5.5 15.5c0 1.2.3 2.3.8 3.3C7.5 13 11.5 8.8 17 6.8 12 9.6 8.2 14 6.9 19.4c.9.4 1.9.6 3 .6 6 0 9.6-6.5 9.6-15.5z"/></g>',
alerts:'<g fill="none" stroke="#b07d2b" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4L21 20H3z"/><path d="M12 10v4.5"/><circle cx="12" cy="17.4" r=".4" fill="#b07d2b"/></g>',
press:'<g fill="none" stroke="#4a7fb5" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="5" width="14" height="14" rx="1.5"/><path d="M17.5 9H19a1.5 1.5 0 0 1 1.5 1.5V17a2 2 0 0 1-2 2h-1"/><path d="M6.5 9h8M6.5 12.5h8M6.5 16h5.5"/></g>',
trending:'<g fill="none" stroke="#a85b3b" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3c.5 3.2-1 4.9-2.3 6.5C8.4 11.1 7.2 12.6 7.2 15a4.8 4.8 0 0 0 9.6 0c0-1.6-.6-2.9-1.5-4.1-.4.9-1 1.6-1.9 2.1.4-3.2-.3-6.8-1.4-10z"/></g>',
bucharest:'<g fill="none" stroke="#b04a5a" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s-6.5-5.4-6.5-11a6.5 6.5 0 0 1 13 0c0 5.6-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.4"/></g>',
digest:'<g fill="none" stroke="#6d5ba8" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M11 3.5l1.7 5.8 5.8 1.7-5.8 1.7L11 18.5l-1.7-5.8L3.5 11l5.8-1.7z"/><path d="M18.8 15.8l.8 2.6 2.6.8-2.6.8-.8 2.6-.8-2.6-2.6-.8 2.6-.8z"/></g>',
favorites:'<g fill="none" stroke="#b07d2b" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3.5l2.7 5.4 6 .9-4.3 4.2 1 5.9L12 17.1l-5.4 2.8 1-5.9L3.3 9.8l6-.9z"/></g>'
};
function catIcon(id,glyph){const sp=E('span','catic');sp.setAttribute('aria-hidden','true');if(CAT_ICONS[id])sp.innerHTML='<svg viewBox="0 0 24 24" focusable="false">'+CAT_ICONS[id]+'</svg>';else sp.textContent=glyph;return sp}

/* Buton „Ascultă” (v3.4): difuzor colorat SVG + text, în locul notei muzicale.
   Vorbește în română: alege explicit vocea ro-RO de pe dispozitiv. */
const SPEAKER_SVG='<svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true" focusable="false"><g fill="none" stroke="#4a7fb5" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5v5h3.2L12 18.8V5.2L7.2 9.5H4z"/><path d="M15.2 9.4a3.8 3.8 0 0 1 0 5.2M17.8 7a7.2 7.2 0 0 1 0 10"/></g></svg>';
function starSvg(saved){return '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><path d="M12 3.5l2.7 5.4 6 .9-4.3 4.2 1 5.9L12 17.1l-5.4 2.8 1-5.9L3.3 9.8l6-.9z" fill="'+(saved?'#c08a2e':'none')+'" stroke="#b07d2b" stroke-width="1.8" stroke-linejoin="round"/></svg>'}
function romanianVoice(voices){return voices.find(v=>v.lang&&v.lang.toLowerCase()==='ro-ro')||voices.find(v=>v.lang&&v.lang.toLowerCase().startsWith('ro'))||null}
async function speakTitle(title){
  if(!('speechSynthesis'in window))return toast('Citirea vocală nu este disponibilă pe acest dispozitiv.');
  let voices=speechSynthesis.getVoices();
  if(!voices.length){ /* vocile se încarcă asincron pe unele telefoane */
    voices=await new Promise(res=>{const done=()=>{try{res(speechSynthesis.getVoices())}catch{res([])}};
      speechSynthesis.addEventListener('voiceschanged',done,{once:true});setTimeout(done,900)});
  }
  const voice=romanianVoice(voices);
  speechSynthesis.cancel();
  const u=new SpeechSynthesisUtterance(title);
  u.lang='ro-RO';u.rate=0.97;
  if(voice)u.voice=voice;
  else toast('Vocea în română nu e instalată pe acest dispozitiv. Instalează limba română la Setări → Text-to-speech (Citire cu voce tare).');
  speechSynthesis.speak(u);
}

function nav(){const n=$('nav');n.replaceChildren();tabs.filter(t=>!hidden.includes(t[0])||t[0]==='home').forEach(t=>{const b=E('button',t[0]===current?'active':'');b.dataset.tab=t[0];if(t[0]==='romania'){const im=E('img','flagro');im.src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 3 2'%3E%3Crect width='1' height='2' fill='%23002B7F'/%3E%3Crect x='1' width='1' height='2' fill='%23FCD116'/%3E%3Crect x='2' width='1' height='2' fill='%23CE1126'/%3E%3C/svg%3E";im.alt='';b.append(im,E('span','',t[2]))}else if(t[0]==='breaking'){const d=E('span','breaking-dot');d.setAttribute('aria-hidden','true');b.append(d,E('span','breaking-label',t[2]))}else b.append(catIcon(t[0],t[1]),E('span','',t[2]));if(t[0]===current)b.setAttribute('aria-current','page');n.append(b)})}
function theme(){document.body.classList.toggle('light',get('light',true));$('theme').textContent=document.body.classList.contains('light')?'☾':'☀'}theme();$('theme').onclick=()=>{put('light',!get('light',true));theme()};
function clock(){$('clock').textContent=date(Date.now(),{weekday:'long',day:'numeric',month:'long',hour:'2-digit',minute:'2-digit',second:'2-digit'})+' · București'}clock();setInterval(clock,1000);
function go(id){if(id===current&&location.hash==='#'+id){render();return}location.hash=id}document.addEventListener('click',e=>{const b=e.target.closest('[data-tab]');if(b){go(b.dataset.tab);$('sidebar').classList.remove('open');$('mobileMenu').setAttribute('aria-expanded','false')}});$('mobileMenu').onclick=()=>{const open=$('sidebar').classList.toggle('open');$('mobileMenu').setAttribute('aria-expanded',String(open))};
$('settings').onclick=()=>{const list=$('prefList');list.replaceChildren();tabs.filter(t=>t[0]!=='home').forEach(t=>{const l=E('label'),c=E('input');c.type='checkbox';c.checked=!hidden.includes(t[0]);c.onchange=()=>{hidden=c.checked?hidden.filter(x=>x!==t[0]):[...hidden,t[0]];put('hidden',hidden);nav()};l.append(c,document.createTextNode(t[2]));list.append(l)});$('prefs').showModal()};$('resetPrefs').onclick=()=>{hidden=[];put('hidden',hidden);nav();$('prefList').querySelectorAll('input').forEach(x=>x.checked=true)};
$('notify').onclick=async()=>{if(!('Notification'in window))return toast('Notificările nu sunt disponibile în acest browser.');try{const p=await Notification.requestPermission();put('notifications',p==='granted');if(p==='granted'&&'serviceWorker'in navigator){try{const reg=await navigator.serviceWorker.ready;if(reg.periodicSync)await reg.periodicSync.register('info24-breaking',{minInterval:30*60*1000})}catch{}}toast(p==='granted'?'Notificări silențioase Breaking active, fără sunet.':'Permisiunea nu a fost acordată.')}catch{toast('Notificările nu pot fi activate.')}};
async function silentNotify(a){try{const reg='serviceWorker'in navigator?await navigator.serviceWorker.ready:null;const opts={body:a.title,silent:true,tag:'info24-breaking',renotify:false,icon:'icon.svg',badge:'icon.svg',data:{url:a.url}};if(reg&&reg.showNotification)await reg.showNotification('INFO24 · Breaking News',opts);else new Notification('INFO24 · Breaking News',opts)}catch{}}
async function api(path){const file=path.startsWith('news/')?'data/news-'+path.slice(5)+'.json':'data/'+path+'.json';const r=await fetch(file,{cache:'no-store'});if(!r.ok)throw Error('Sursa nu răspunde momentan.');return r.json()}
const NEWS_CATS=['home','breaking','romania','international','sport','politics','economy','markets','tech','health','entertainment','science','environment','alerts','press','trending','bucharest'];
async function searchArticles(term){const normTxt=v=>String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();const words=normTxt(term).split(/\s+/).filter(w=>w.length>=2);const lists=await Promise.all(NEWS_CATS.map(c=>api('news/'+c).catch(()=>null)));const seen=new Set(),found=[];let updated=null;lists.forEach(res=>{if(!res)return;if(!updated||res.updated>updated)updated=res.updated;(res.data||[]).forEach(a=>{const hay=normTxt(a.title+' '+(a.source||''));if(words.every(w=>hay.includes(w))&&!seen.has(a.id)){seen.add(a.id);found.push(a)}})});found.sort((a,b)=>String(b.published||'').localeCompare(String(a.published||'')));return{data:found.slice(0,100),updated:updated||new Date().toISOString(),stale:false}}
function status(res){return res.stale?'Date din cache · '+date(res.updated):'Preluat '+date(res.updated)}
function errorBox(msg='Sursa nu răspunde momentan.'){const b=E('div','message',msg+' Nu sunt afișate date inventate.');return b}
function title(text,note){const b=E('div','subhead');b.append(E('h2','',text));if(note)b.append(E('span','',note));return b}
function loading(){const b=E('div','cards');for(let i=0;i<6;i++)b.append(E('div','skeleton'));return b}
// INFO24 Photo: curated open-license contextual photographs, not event photographs.
const photoCatalog = {
  "news": {
    "url": "https://upload.wikimedia.org/wikipedia/commons/thumb/d/dd/Bucharest_Skyline.jpg/960px-Bucharest_Skyline.jpg",
    "original": "https://upload.wikimedia.org/wikipedia/commons/d/dd/Bucharest_Skyline.jpg",
    "page": "https://commons.wikimedia.org/wiki/File:Bucharest_Skyline.jpg",
    "title": "Bucharest Skyline.jpg",
    "author": "Dan Mihai Pitea",
    "description": "Panoramă București",
    "license": "CC BY-SA 3.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0/"
  },
  "press": {
    "url": "https://upload.wikimedia.org/wikipedia/commons/2/2c/Zeitungen-01.jpg",
    "original": "https://upload.wikimedia.org/wikipedia/commons/2/2c/Zeitungen-01.jpg",
    "page": "https://commons.wikimedia.org/wiki/File:Zeitungen-01.jpg",
    "title": "Zeitungen-01.jpg",
    "author": "Roland Unger",
    "description": "Ziare",
    "license": "CC BY-SA 3.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0/"
  },
  "romania": {
    "url": "https://upload.wikimedia.org/wikipedia/commons/thumb/d/dd/Bucharest_Skyline.jpg/960px-Bucharest_Skyline.jpg",
    "original": "https://upload.wikimedia.org/wikipedia/commons/d/dd/Bucharest_Skyline.jpg",
    "page": "https://commons.wikimedia.org/wiki/File:Bucharest_Skyline.jpg",
    "title": "Bucharest Skyline.jpg",
    "author": "Dan Mihai Pitea",
    "description": "Panoramă București",
    "license": "CC BY-SA 3.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0/"
  },
  "politics": {
    "url": "https://upload.wikimedia.org/wikipedia/commons/thumb/b/b8/Palace_of_the_Parliament.jpg/960px-Palace_of_the_Parliament.jpg",
    "original": "https://upload.wikimedia.org/wikipedia/commons/b/b8/Palace_of_the_Parliament.jpg",
    "page": "https://commons.wikimedia.org/wiki/File:Palace_of_the_Parliament.jpg",
    "title": "Palace of the Parliament.jpg",
    "author": "Nicolae Sfetcu",
    "description": "Palatul Parlamentului",
    "license": "CC BY-SA 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0/"
  },
  "police": {
    "url": "https://upload.wikimedia.org/wikipedia/commons/d/dd/Romanian_police_car.JPG",
    "original": "https://upload.wikimedia.org/wikipedia/commons/d/dd/Romanian_police_car.JPG",
    "page": "https://commons.wikimedia.org/wiki/File:Romanian_police_car.JPG",
    "title": "Romanian police car.JPG",
    "author": "TheFlyingDutchman",
    "description": "Mașină de poliție, fotografie de arhivă",
    "license": "CC BY 3.0",
    "licenseUrl": "https://creativecommons.org/licenses/by/3.0/"
  },
  "health": {
    "url": "https://upload.wikimedia.org/wikipedia/commons/d/d7/Stethoscope_in_clinic.jpg",
    "original": "https://upload.wikimedia.org/wikipedia/commons/d/d7/Stethoscope_in_clinic.jpg",
    "page": "https://commons.wikimedia.org/wiki/File:Stethoscope_in_clinic.jpg",
    "title": "Stethoscope in clinic.jpg",
    "author": "Fatimah Bello",
    "description": "Stetoscop",
    "license": "CC0 1.0",
    "licenseUrl": "https://creativecommons.org/publicdomain/zero/1.0/"
  },
  "sport": {
    "url": "https://upload.wikimedia.org/wikipedia/commons/thumb/d/d7/Football_pitch.jpg/960px-Football_pitch.jpg",
    "original": "https://upload.wikimedia.org/wikipedia/commons/d/d7/Football_pitch.jpg",
    "page": "https://commons.wikimedia.org/wiki/File:Football_pitch.jpg",
    "title": "Football pitch.jpg",
    "author": "LensEye Media",
    "description": "Teren de fotbal",
    "license": "CC BY-SA 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0/"
  },
  "tech": {
    "url": "https://upload.wikimedia.org/wikipedia/commons/6/68/Computer_motherboard.jpg",
    "original": "https://upload.wikimedia.org/wikipedia/commons/6/68/Computer_motherboard.jpg",
    "page": "https://commons.wikimedia.org/wiki/File:Computer_motherboard.jpg",
    "title": "Computer motherboard.jpg",
    "author": "Kurt Kaiser",
    "description": "Componente electronice",
    "license": "CC0 1.0",
    "licenseUrl": "https://creativecommons.org/publicdomain/zero/1.0/"
  },
  "international": {
    "url": "https://upload.wikimedia.org/wikipedia/commons/thumb/7/78/The_Blue_Marble.jpg/960px-The_Blue_Marble.jpg",
    "original": "https://upload.wikimedia.org/wikipedia/commons/7/78/The_Blue_Marble.jpg",
    "page": "https://commons.wikimedia.org/wiki/File:The_Blue_Marble.jpg",
    "title": "The Blue Marble.jpg",
    "author": "NASA / echipajul Apollo 17",
    "description": "Pământul din spațiu",
    "license": "Domeniu public (NASA)",
    "licenseUrl": "https://www.nasa.gov/nasa-brand-center/images-and-media/"
  },
  "entertainment": {
    "url": "https://upload.wikimedia.org/wikipedia/commons/thumb/6/64/The_interior_of_ARTA_cinema.jpg/960px-The_interior_of_ARTA_cinema.jpg",
    "original": "https://upload.wikimedia.org/wikipedia/commons/6/64/The_interior_of_ARTA_cinema.jpg",
    "page": "https://commons.wikimedia.org/wiki/File:The_interior_of_ARTA_cinema.jpg",
    "title": "The interior of ARTA cinema.jpg",
    "author": "Vmoraru",
    "description": "Sală de cinema",
    "license": "CC BY-SA 3.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0/"
  },
  "environment": {
    "url": "https://upload.wikimedia.org/wikipedia/commons/thumb/c/c9/Landscape_of_a_wild_forest.jpg/960px-Landscape_of_a_wild_forest.jpg",
    "original": "https://upload.wikimedia.org/wikipedia/commons/c/c9/Landscape_of_a_wild_forest.jpg",
    "page": "https://commons.wikimedia.org/wiki/File:Landscape_of_a_wild_forest.jpg",
    "title": "Landscape of a wild forest.jpg",
    "author": "SpessiG",
    "description": "Pădure",
    "license": "CC0 1.0",
    "licenseUrl": "https://creativecommons.org/publicdomain/zero/1.0/"
  },
  "traffic": {
    "url": "https://upload.wikimedia.org/wikipedia/commons/thumb/f/f0/Bucuresti_strada_Vasile_Milea_trafic.jpg/500px-Bucuresti_strada_Vasile_Milea_trafic.jpg",
    "original": "https://upload.wikimedia.org/wikipedia/commons/f/f0/Bucuresti_strada_Vasile_Milea_trafic.jpg",
    "page": "https://commons.wikimedia.org/wiki/File:Bucuresti_strada_Vasile_Milea_trafic.jpg",
    "title": "Bucuresti strada Vasile Milea trafic.jpg",
    "author": "Babu",
    "description": "Trafic, fotografie de arhivă",
    "license": "CC BY-SA 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0/"
  },
  "science": {
    "url": "https://upload.wikimedia.org/wikipedia/commons/thumb/d/d0/Laboratory_Microscope.jpg/960px-Laboratory_Microscope.jpg",
    "original": "https://upload.wikimedia.org/wikipedia/commons/d/d0/Laboratory_Microscope.jpg",
    "page": "https://commons.wikimedia.org/wiki/File:Laboratory_Microscope.jpg",
    "title": "Laboratory Microscope.jpg",
    "author": "Asamoah Daniel Kwame Oware",
    "description": "Laborator de cercetare",
    "license": "CC0 1.0",
    "licenseUrl": "https://creativecommons.org/publicdomain/zero/1.0/"
  },
  "economy": {
    "url": "https://upload.wikimedia.org/wikipedia/commons/thumb/5/56/Stock-exchange-trading-floor.jpg/960px-Stock-exchange-trading-floor.jpg",
    "original": "https://upload.wikimedia.org/wikipedia/commons/5/56/Stock-exchange-trading-floor.jpg",
    "page": "https://commons.wikimedia.org/wiki/File:Stock-exchange-trading-floor.jpg",
    "title": "Stock-exchange-trading-floor.jpg",
    "author": "S.aderogba",
    "description": "Sală de tranzacționare",
    "license": "CC BY-SA 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0/"
  }
};
function photoTopic(title,summary,cat){
  const flat=v=>String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  // Tema se alege după subiectul știrii, nu după sursă/categorie: un
  // card fără poză de la editor (ex. HotNews) primește o imagine
  // ilustrativă legată de titlu. Presele de tipografie (tema 'press')
  // apar DOAR la știri despre presă/media, niciodată generic.
  const rules=[
    ['press',/\b(tipografi\w*|presa scrisa|ziarul|ziarele|cotidian\w*|redacti\w*|jurnalist\w*|publicatie\w*)\b/],
    ['christmas',/\b(colind\w*|craciun\w*|mos craciun|bradul de craciun|targ\w* de craciun|sarbatori\w* de iarna|corul patriarhiei)\b/],
    ['traffic',/\b(trafic\w*|metrorex|metrou\w*|stb|autostrad\w*|circulati\w*|accident\w*|avion\w*|aeroport\w*|trenul|trenuri|calea ferata)\b/],
    ['auto',/\b(masini|masina|masinilor|automobil\w*|vehicul\w*|sofer\w*|camion\w*|autocar\w*|autoturism\w*|taximetrist\w*|taxi|industri\w* auto|producator\w* auto|uzina auto|dacia|renault|tesla|volkswagen|masini electrice|vehicule electrice)\b/],
    ['naval',/\b(nave|nava|navelor|fregat\w*|submarin\w*|portavion\w*|marina militara|marea neagra|sulina|bara sulina)\b/],
    ['military',/\b(armata|armatei|militari\w*|soldat\w*|rezervist\w*|bundeswehr|nato|avion de vanatoare|avioane de vanatoare|f-16|tancuri|tancul|artilerie|rachete|racheta\w* balistic\w*|aparare aeriana|fortele armate|razboi\w*|sabotaj\w*|securitate\w*|ocupat\w*|s-400|aparare\w*|sistem\w* de aparare|ministerul apararii|mapn|frontul|ofensiva|invazi\w*|dron\w*|nave lovite|spatiului aerian)\b/],
    ['film',/\b(serial\w*|film\w*|cinema\w*|actor\w*|actrita\w*|streaming|netflix|hbo|disney|amazon prime|regizor\w*|ecranizare\w*)\b/],
    ['music',/\b(vocea romaniei|concert\w*|muzic\w*|cantaret\w*|cantareata\w*|melodi\w*|album\w*|microfon\w*)\b/],
    ['culture',/\b(romanul|roman clasic|roman\w* istoric|carte|carti|cartile|scriitor\w*|autor\w*|literatur\w*|bibliotec\w*|manuscris\w*|poet\w*|poezi\w*|editur\w*|hanul|han istoric|librari\w*)\b/],
    ['education',/\b(pedagog\w*|gradinit\w*|scoala|scoli|scolar\w*|elev\w*|profesor\w*|invatator\w*|educati\w*|indoctrin\w*|liceu\w*|student\w*|universitat\w*)\b/],
    ['entertainment',/\b(festival\w*|teatru\w*|opera|vedet\w*|gastronomi\w*|bucataria|restaurant\w*)\b/],
    ['tourism',/\b(turist\w*|turism\w*|bucovina|maramures|traditii\w*|traditional\w*|manastir\w*|biseric\w*|vacant\w*|destinatie turistica)\b/],
    ['tech',/\b(tehnologi\w*|inovati\w*|android|iphone|smartphone\w*|software|laptop\w*|procesor\w*|chatgpt|openai|anthropic|claude|gemini|grok|chatbot\w*|model de limbaj|inteligenta artificiala|gadget\w*|aplicati\w*|internet\w*|tiktok|facebook|google|microsoft|apple|samsung|robot\w*|dron\w*)\b/],
    ['science',/\b(nasa|spacex|racheta\w*|laborator\w*|cercetar\w*|inovati\w*|stiinta|stiintific\w*|cercetar\w*|astronom\w*|satelit\w*|asteroid\w*|planeta marte)\b/],
    ['diplomacy',/\b(uniunea europeana|comisia europeana|parlamentul european|consiliul european|bruxelles|onu|natiunile unite|summit\w*|diplomati\w*|g20|g7)\b/],
    ['international',/\b(trump|putin|zelenski|lukasenko|congresul sua|casa alba|sua|nato|ucrain\w*|rusia|rusi\w*|israel\w*|gaza|palestin\w*|liban\w*|egipt\w*|china|chinez\w*|germania|franta|marea britanie|italia|spania|polonia|ungaria|bulgaria|moldova|europa|atac\w* terorist)\b/],
    ['health',/\b(spital\w*|sanatat\w*|medic\w*|virus\w*|vaccin\w*|ebola|gripa|covid\w*|oase|mersul pe jos|pacient\w*|clinica\w*|boala|cancer\w*|infect\w*|crucea rosie)\b/],
    ['police',/\b(politia|politiei|politist\w*|jandarm\w*|anchet\w*|arest\w*|amenint\w*|infracti\w*|bomba|bombe|impusc\w*|incendiu\w*|exploz\w*|detinut\w*)\b/],
    ['sport',/\b(fotbal\w*|fcsb|dinamo|craiova|uefa|fifa|liga|goluri|golul|meci\w*|sport\w*|tenis\w*|formula 1|antrenor\w*|jucator\w*|campionat\w*|olimpiad\w*|handbal\w*|baschet\w*|ferrari|mare\w* premiu|superliga\w*|arbitr\w*)\b/],
    ['economy',/\b(impozit\w*|taxare\w*|bursa|burse|invest\w*|investitor\w*)\b/],
    ['cities',/\b(brasov|cluj|timisoara|iasi|constanta|galati|ploiesti|oradea|sibiu|arad|pitesti|bacau)\b/],
    ['politics',/\b(referendum\w*|consultati cetatenii|consultarea cetatenilor|aleger\w*|votul|votare\w*|urne\w*|parlament\w*|guvern\w*|ordonant\w*|politic\w*|premier\w*|ministr\w*|presedinte\w*|nicusor dan|partid\w*|primar\w*|consiliul|consiliu local|consiliu judetean|usr|psd|pnl|aur|aep)\b/],
    ['economy',/\b(economi\w*|inflati\w*|bursa|burse|bitcoin|crypto\w*|salari\w*|pensi\w*|bnr|dobanz\w*|preturi|pretul|buget\w*|taxe|taxele|impozit\w*|fiscal\w*|bancnote|euro|carburant\w*|benzina|motorina|scumpir\w*|datorie\w*|imprumut\w*|banca|banci|credit\w*|ipotec\w*|chirii|imobiliar\w*|afaceri|bani|export\w*|angajator\w*|angajati|locuri de munca|somaj\w*|fabrica|uzina|productie|industrie|industrial\w*|agricultur\w*|energie|energetic\w*|tva|moda|brand\w*)\b/],
    ['weather',/\b(meteo|ninsoare|zapada|ploaie|furtun\w*|canicula|gerul|vant puternic|cod galben|cod portocaliu|cod rosu)\b/],
    ['environment',/\b(mediu|clima\w*|poluar\w*|padur\w*|natura|defris\w*|incalzire globala|cutremur\w*|seism\w*)\b/],
    ['bucharest',/\b(bucuresti|capitala|sectorul|primaria capitalei)\b/],
    ['romania',/\b(romania|romaneasc\w*|romanesc\w*|patriarh\w*)\b/]
  ];
  const match=v=>{const t=flat(v);for(const [key,re] of rules)if(re.test(t))return key;return null};
  const fromTitle=match(title);if(fromTitle)return fromTitle;
  const fromSummary=match(summary);if(fromSummary)return fromSummary;
  if(cat==='markets'||cat==='fx')return 'economy';
  if(cat==='bucharest')return 'bucharest';
  if(cat==='alerts')return 'weather';
  if(cat==='international')return 'international';
  if(cat==='home'||cat==='breaking'||cat==='press'||cat==='trending'||cat==='romania')return 'romania';
  return Object.prototype.hasOwnProperty.call(photoCatalog,cat)?cat:'romania';
}
let photoPools=null;
const photoPoolsReady=fetch('photos.json').then(r=>r.ok?r.json():null).then(d=>{photoPools=d}).catch(()=>{});
const usedPhotos=new Set();
const usedStoryTitles=[];
// Aceeași poză la URL-uri ușor diferite (query, mărime) = aceeași cheie.
function photoKey(url){
  try{const u=new URL(url);let path=decodeURIComponent(u.pathname).toLowerCase();
    path=path.replace(/\/\d{2,4}x\d{2,4}\//g,'/').replace(/\/\d{2,4}\/\d{2,4}\//g,'/')
      .replace(/\/\d{2,4}px-/g,'/').replace(/[-_]\d{2,4}x\d{2,4}(?=\.[a-z0-9]+$)/,'')
      .replace(/[-_](?:small|medium|large|thumb|thumbnail|scaled|cropped)(?=\.[a-z0-9]+$)/,'');
    return u.hostname.toLowerCase()+path;
  }catch{return String(url||'')}
}
const TITLE_STOP=new Set('a al ale au ca care ce cu de din este fost in la mai nu o pe pentru prin sa se si sunt un unei'.split(' '));
function titleTokens(title){
  const t=String(title||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  return new Set((t.match(/[a-z0-9]+/g)||[]).filter(w=>(w.length>2||/^\d+$/.test(w))&&!TITLE_STOP.has(w)));
}
function sameStory(a,b){
  if(!a.size||!b.size)return false;
  let inter=0;for(const w of a)if(b.has(w))inter++;
  return inter>=5&&inter/Math.min(a.size,b.size)>=0.5;
}
function pickPhoto(topic,a,seenTopics){
  const pool=photoPools&&photoPools[topic];
  if(pool&&pool.length){
    let h=0;const key=String(a.id||a.title||'');
    for(let i=0;i<key.length;i++)h=(h*31+key.charCodeAt(i))>>>0;
    for(let k=0;k<pool.length;k++){
      const ph=pool[(h+k)%pool.length];
      if(!usedPhotos.has(photoKey(ph.url))){usedPhotos.add(photoKey(ph.url));return ph}
    }
    // Pool epuizat: încearcă teme înrudite înainte să repeți o poză.
    // Niciodată presele de tipografie ('press') ca umplutură generică.
    const related={christmas:['entertainment','romania'],auto:['traffic','romania'],
      press:['romania'],bucharest:['romania'],romania:['politics','international'],
      international:['romania'],military:['international','romania'],politics:['romania'],economy:['romania'],
      entertainment:['film','music','romania'],film:['entertainment','romania'],music:['entertainment','christmas','romania'],tourism:['romania'],cities:['romania'],culture:['entertainment','romania'],education:['culture','romania'],diplomacy:['international','romania'],naval:['military','international'],weather:['environment','romania']};
    const seen=new Set(seenTopics||[]);seen.add(topic);
    for(const alt of (related[topic]||['romania','international']))
      if(!seen.has(alt))return pickPhoto(alt,a,seen);
    return pool[h%pool.length];
  }
  return photoCatalog[topic]||photoCatalog.romania;
}
function addArticlePhoto(visual,credit,a,cat){
  const label=visual.querySelector('.illustration-label');
  const topic=photoTopic(a.title,a.summary,cat);
  const plans=[];
  // Nicio poză repetată pe pagină: nici același URL (normalizat), nici
  // aceeași știre din altă sursă (adesea aceeași poză de agenție, URL
  // complet diferit). Duplicatele primesc poza tematică unică de mai jos.
  const tokens=titleTokens(a.title);
  if(typeof a.image==='string'&&a.image.startsWith('https://')){
    const key=photoKey(a.image);
    if(!usedPhotos.has(key)&&!usedStoryTitles.some(t=>sameStory(tokens,t))){
      usedPhotos.add(key);plans.push({url:a.image,publisher:true});
    }
    usedStoryTitles.push(tokens);
  }
  // Poza tematică se alege abia când e nevoie de ea (card fără poză de
  // la editor sau poză picată), ca să nu consume pool-ul pentru carduri
  // care afișează poza reală a sursei.
  plans.push({lazyTheme:true});
  let i=0,themeTries=0;
  function next(){
    if(i>=plans.length)return;
    let photo=plans[i++];
    if(photo.lazyTheme){
      if(++themeTries>3)return;
      photo=pickPhoto(topic,a);
      if(photo.original&&photo.original!==photo.url)
        plans.splice(i,0,{...photo,url:photo.original});
      plans.push({lazyTheme:true});
    }
    const img=E('img');
    img.alt=photo.publisher?'':`Imagine ilustrativă: ${photo.description}`;
    img.loading='lazy';img.decoding='async';img.referrerPolicy='no-referrer';
    img.onload=()=>{
      visual.classList.add('has-photo');
      label.textContent=photo.publisher?'Foto: '+(a.source||'sursa articolului'):'Imagine ilustrativă';
      credit.hidden=false;
      if(photo.publisher){credit.replaceChildren(E('span','','Foto: '+(a.source||'Sursa articolului')));}
      else{credit.replaceChildren(link(photo.page,photo.author+' · Wikimedia Commons','photo-source'),document.createTextNode(' · '),link(photo.licenseUrl,photo.license,'photo-license'),document.createTextNode(' · imagine ilustrativă, afișare decupată'));}
    };
    img.onerror=()=>{img.remove();visual.classList.remove('has-photo');credit.hidden=true;next();};
    visual.append(img);img.src=photo.url;
  }
  next();
}
function article(a,cat,hero=false){const t=tabs.find(x=>x[0]===cat)||tabs[0],el=E('article','article'+(hero?' hero':''));el.dataset.category=cat;const visual=E('div','artvisual');visual.append(E('span','symbol',t[1]),E('span','visualtag',t[2].toUpperCase()),E('span','illustration-label','Ilustrație INFO24'));el.append(visual);const b=E('div','articlebody'),meta=E('div','meta',a.source||'Flux RSS'),credit=E('div','photo-credit');credit.hidden=true;addArticlePhoto(visual,credit,a,cat);if(a.published){const tm=E('time','',date(a.published));tm.dateTime=a.published;meta.append(E('span','','·'),tm)}const h=E('h2');h.append(link(a.url,a.title));const f=E('div','articlefoot'),save=E('button','mini fav-btn'+(favorites[a.id]?' saved':''));save.innerHTML=starSvg(!!favorites[a.id]);save.title='Salvează la Favorite';save.setAttribute('aria-label','Salvează la Favorite');save.setAttribute('aria-pressed',String(!!favorites[a.id]));save.onclick=()=>{if(favorites[a.id]){delete favorites[a.id];toast('Articol eliminat din favorite.')}else{favorites[a.id]=a;toast('Articol salvat la Favorite.')}put('favorites',favorites);save.innerHTML=starSvg(!!favorites[a.id]);save.classList.toggle('saved',!!favorites[a.id]);save.setAttribute('aria-pressed',String(!!favorites[a.id]));if(current==='favorites')render()};const speak=E('button','mini listen-btn');speak.innerHTML=SPEAKER_SVG+'<span>Ascultă</span>';speak.title='Ascultă titlul';speak.setAttribute('aria-label','Ascultă titlul');speak.onclick=()=>speakTitle(a.title);f.append(link(a.url,'Citește articolul ↗','read'),speak,save);b.append(credit,meta,h);if(a.summary)b.append(E('p','article-summary',a.summary));const surse=(a.also_sources||[]).filter(s=>s&&s.name&&s.url);if(surse.length){const vs=E('p','also-sources','Vezi știrea și pe: ');surse.forEach((s,i)=>{if(i)vs.append(document.createTextNode(', '));vs.append(link(s.url,s.name,'read'))});b.append(vs)}if(cat==='international')f.append(link('https://translate.google.com/?sl=auto&tl=ro&text='+encodeURIComponent(a.title)+'&op=translate','Traducere titlu ↗','read'));b.append(f);el.append(b);return el}

// Categoria București: DOAR știri despre București (ca în build_static.py).
function isBucharest(a){const flat=v=>String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();const t=flat(a.title),sm=flat(a.summary);
if(/bursa (de la|de valori) bucuresti/.test(t))return false;
if(t.includes('bucuresti'))return true;
if(/\b(ilfov|otopeni|voluntari|popesti|chiajna|buftea|bragadiru|magurele|domnesti|corbeanca|mogosoaia|balotesti|snagov|pipera|tunari|cernica|glina|jilava)\b/.test(t))return false;
if(/\b(primaria capitalei|primarul capitalei|primar general|consiliul general al municipiului|cgmb|sectorul [1-6]|sector [1-6]|primaria sectorului|primarul sectorului|stb|metrorex|magistrala m[1-6]|termoenergetica|apa nova|arena nationala|centura (bucurestiului|capitalei)|spitalul (fundeni|floreasca|universitar|bagdasar|marie curie|elias|colentina|grigore alexandrescu|gomoiu)|institutul clinic fundeni|matei bals|aeroportul baneasa|parcul (herastrau|cismigiu|tineretului|izvor|carol)|piata (universitatii|romana|victoriei|unirii|obor|sudului|constitutiei|presei libere|revolutiei)|calea (victoriei|mosilor|rahovei|giulesti|ferentari)|soseaua (kiseleff|pantelimon|colentina|stefan cel mare|mihai bravu|virtutii|salaj|berceni|oltenitei|giurgiului|alexandriei|chitila)|bulevardul (unirii|magheru|dacia|aviatorilor|primaverii|decebal|basarabia|iuliu maniu|ghencea|eroilor|independentei|regina elisabeta|carol i|ferdinand|lacul tei|barbu vacarescu|mihai bravu|tineretului|constantin brancoveanu|dimitrie cantemir|gheorghe sincai|marasesti|ion mihalache|nicolae titulescu)|berceni|pantelimon|balta alba|dristor|colentina|floreasca|dorobanti|baneasa|rahova|ferentari|giulesti|crangasi|drumul taberei|ghencea|herastrau|cismigiu|andronache|baicului|salajan|ozana|delfinului|aviatiei|aparatorii patriei|eroii revolutiei)\b/.test(t))return true;
if(/\b(capitala|capitalei)\b(?!\s+(europeana|culturala|mondiala|ucrainei|rusiei|frantei|germaniei|italiei|spaniei|poloniei|ungariei|bulgariei|moldovei|turciei|grecei|austriei|cehiei|slovaciei|croatiei|serbiei|sloveniei))/.test(t))return true;
return /\b(primaria capitalei|primarul capitalei|primar general|consiliul general al municipiului|cgmb|sectorul [1-6]|primaria sectorului|primarul sectorului|stb|metrorex|termoenergetica|apa nova)\b/.test(sm)}

/* Breaking News: DOAR șoc + România (Alin, 2026-12-21) — oglindă a
   regulii din build_static.py, ca banda și categoria să filtreze și
   datele vechi, înainte de următoarea actualizare automată. */
function isBreakingShock(a){
  const flat=v=>String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  const title=flat(a.title),summary=flat(a.summary),source=flat(a.source);
  // v5.7: fereastra de 48h — data publicării și data explicită din
  // titlu („PREA MULT BANCIU, 17 decembrie” republicat pe 21 e vechi).
  const now=Date.now(),pub=Date.parse(a.published||'');
  if(!isNaN(pub)&&now-pub>48*3600*1000)return false;
  const months={ianuarie:0,februarie:1,martie:2,aprilie:3,mai:4,iunie:5,iulie:6,august:7,septembrie:8,octombrie:9,noiembrie:10,decembrie:11};
  for(const m of title.matchAll(/\b(\d{1,2})\s+(ianuarie|februarie|martie|aprilie|mai|iunie|iulie|august|septembrie|octombrie|noiembrie|decembrie)\b/g)){
    const named=new Date(new Date().getFullYear(),months[m[2]],+m[1]).getTime(),age=now-named;
    if(age>48*3600*1000&&age<60*24*3600*1000)return false;
  }
  const shock=/\b(sabotaj\w*|atentat\w*|atac terorist|atac armat|atac cu drone|atac cu rachete|atac cibernetic|cutremur\w*|seism\w*|virus\w*|epidemie|pandemie|focar de|alerta sanitara|carantina|ro-alert|alerta extrema|alerta aeriana|spatiul aerian|spatiu aerian|incursiune de drone|cod rosu|inundatii|evacuare|evacuati|stare de urgenta|explozie|explozii|incendiu\w*|prabusire|prabusit\w*|deraiere|accident (grav|mortal|rutier|feroviar|aviatic)|carambol|coliziune|plan rosu|victime|a murit|decesul|s-a stins din viata|a incetat din viata|gasit mort|gasita moarta|ucis\w*|impuscat\w*|ostatici|rapit\w*)\b/;
  if(!shock.test(title))return false;
  // v5.7: incendiu doar grav (victime/spital/evacuare/pagube majore).
  if(/\bincendi\w*\b/.test(title)&&!/\b(spital\w*|victime|ranit\w*|morti|decedat\w*|evacuat\w*|intoxicat\w*|arsuri|plan rosu|distrus\w* complet|pagube (majore|mari|insemnate)|milioane de (lei|euro)|hectare|a murit)\b/.test(title+' '+summary))return false;
  const roPlaces='bucuresti|cluj|timisoara|iasi|constanta|craiova|brasov|galati|ploiesti|oradea|braila|arad|pitesti|sibiu|bacau|baia mare|buzau|botosani|satu mare|suceava|targoviste|focsani|bistrita|resita|tulcea|deva|hunedoara|zalau|alba iulia|vaslui|ilfov|maramures|transilvania|moldova|oltenia|muntenia|dobrogea|banat|vrancea|arges|dambovita|prahova|neamt|ialomita|teleorman|olt|dolj|gorj|valcea|mehedinti|bihor|salaj|harghita|covasna|mures|alba';
  const roCtx=new RegExp('\\b(romania|romaniei|romanesc\\w*|romani|romanilor|ro-alert|isu|dsu|mapn|spatiul aerian romanesc|judetul|judete|in tara|'+roPlaces+')\\b');
  const ro=roCtx.test(title)||roCtx.test(summary)||roCtx.test(source);
  const foreign=/\b(sua|statele unite|rusia|rusiei|ucraina|ucrainei|germania|germaniei|franta|frantei|italia|italiei|spania|spaniei|polonia|poloniei|ungaria|ungariei|bulgaria|bulgariei|turci\w*|grecia|greciei|austria|austriei|cehia|cehiei|slovacia|slovaciei|croatia|serbia|marea britanie|anglia|londra|paris|berlin|roma|madrid|kiev|moscova|washington|china|japonia|coreea|israel|iran|irak|siria|liban|egipt|cuba|pakistan|india|brazil\w*|argentina|mexic|canada|australia|strainatate)\b/;
  if(foreign.test(title)&&!roCtx.test(title))return false;
  if(/\b(aur|psd|pnl|usr|udmr)\b.*\b(dupa|reactioneaza|critica|acuz\w*)\b/.test(title))return false;
  if(/\b(a murit|decesul|s-a stins din viata|a incetat din viata)\b/.test(title)){
    const proper=/\b[A-ZĂÂÎȘȚ][a-zăâîșț]+\s+[A-ZĂÂÎȘȚ][a-zăâîșț]+/.test(a.title||'');
    const known=/\b(fostul presedinte|fost presedinte|actor\w*|actrita|cantaret\w*|cantareata|artist\w*|sportiv\w*|fotbalist\w*|politician\w*|ministru\w*|premier\w*|senator\w*|deputat\w*|scriitor\w*|regizor\w*|prezentator\w*|vedeta|campion\w*|antrenor\w*|patriarh\w*|mitropolit\w*|academician\w*)\b/.test(title);
    const foreignPerson=/\b(american\w*|britanic\w*|francez\w*|german\w*|italian\w*|spaniol\w*|rus\w*|ucrainean\w*|turc\w*|maghiar\w*|bulgar\w*|polonez\w*|chinez\w*|japonez\w*|indian\w*|brazilian\w*|argentinian\w*|canadian\w*|australian\w*|israelian\w*|iranian\w*|egiptean\w*)\b/.test(title);
    // v5.7: legătură explicită cu România în titlu/rezumat; numele
    // propriu și sursa românească nu mai ajung (Stanley/Henriksen/Valli).
    const roDeath=new RegExp('\\b(romania|romaniei|romanesc\\w*|romanilor|romani|national\\w*|originar\\w*|din tara|la noi|'+roPlaces+')\\b');
    return (proper||known)&&!foreignPerson&&(roDeath.test(title)||roDeath.test(summary)||isBucharest(a));
  }
  if(/\b(horoscop|meci\w*|gol\w*|campionat\w*|superliga|transfer\w*|concert\w*|film\w*|serial\w*|accize|tva|impozit\w*|salariul minim|bugetul|proiect de lege|ordonanta|alegeri|vot\w*|bitcoin|crypto|bursa|actiuni|alerta de calatorie)\b/.test(title)&&!/\b(sabotaj|cutremur|ro-alert|explozie|incendiu|atentat|atac|epidemie|virus|cod rosu)\b/.test(title))return false;
  return ro;
}
function articles(items,cat,hero=false){if(cat==='bucharest')items=items.filter(isBucharest);if(cat==='breaking')items=items.filter(isBreakingShock);usedPhotos.clear();usedStoryTitles.length=0;if(!items.length)return E('div','message','Nu există articole pentru această selecție.');const g=E('div','cards');let shown=0;function add(){items.slice(shown,shown+18).forEach((a,i)=>g.append(article(a,cat,hero&&shown===0&&i===0)));shown+=18;more.hidden=shown>=items.length}const outer=E('div'),more=E('button','outline','Încarcă mai multe');more.style.marginTop='16px';more.onclick=add;outer.append(g,more);add();return outer}
function weatherCode(c){if(c==null)return['unknown','Stare nespecificată'];if(c===0)return['sun','Senin'];if(c<=2)return['partly','Parțial noros'];if(c===3)return['cloud','Noros'];if(c<50)return['fog','Ceață'];if(c<70)return['rain','Ploaie'];if(c<80)return['snow','Ninsoare'];if(c<85)return['rain','Averse'];if(c<90)return['snow','Averse de ninsoare'];return['storm','Furtună']}
// Set unic de pictograme meteo moderne: același design peste tot
// (banner, vreme curentă, prognoza 2 zile, tabul Vremea).
// Forme meteo comune v5.4: bannerul și pictogramele folosesc EXACT
// aceleași forme SVG (nor cu contur, soare cu raze scurte rotunjite,
// aceeași umplere albastru-gri închisă ușor, nu spălată).
function wxDefs(){return '<defs><radialGradient id="wxSun" cx="38%" cy="35%" r="78%"><stop offset="0%" stop-color="#ffd23e"/><stop offset="100%" stop-color="#f59e0b"/></radialGradient><linearGradient id="wxCloud" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#d9e8f4"/><stop offset="100%" stop-color="#7ea6c6"/></linearGradient><linearGradient id="wxCloudDark" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#a9bfd2"/><stop offset="100%" stop-color="#55718e"/></linearGradient></defs>'}
function wxRays(cx,cy,r,w,len){return [0,45,90,135,180,225,270,315].map(d=>`<rect x="${cx-w/2}" y="${cy-r-len}" width="${w}" height="${len}" rx="${w/2}" fill="#f59e0b" transform="rotate(${d} ${cx} ${cy})"/>`).join('')}
function wxSun(cx,cy,sc){return `<g transform="translate(${cx} ${cy}) scale(${sc}) translate(-32 -32)">${wxRays(32,32,15,5,9)}<circle cx="32" cy="32" r="13" fill="url(#wxSun)" stroke="#e8890c" stroke-width="2"/></g>`}
function wxCloud(x,y,sc,dark){return `<g transform="translate(${x} ${y}) scale(${sc})"><path d="M18 44a10 10 0 0 1-1.6-19.9A14 14 0 0 1 43.6 20 11 11 0 0 1 46 44z" fill="url(#${dark?'wxCloudDark':'wxCloud'})" stroke="${dark?'#3d5873':'#4f7699'}" stroke-width="2.4" stroke-linejoin="round"/></g>`}
function wxDrop(x,y,sc){return `<g transform="translate(${x} ${y}) scale(${sc})"><path d="M0 0c2.6 3.6 4.2 6 4.2 8.4a4.2 4.2 0 1 1-8.4 0c0-2.4 1.6-4.8 4.2-8.4z" fill="#2b7cd3"/></g>`}
function wxFlake(x,y,sc){return `<g transform="translate(${x} ${y}) scale(${sc})" stroke="#3d8bd8" stroke-width="3.2" stroke-linecap="round"><path d="M0 0v10M-4.4 2.4l8.8 5.2M4.4 2.4l-8.8 5.2"/></g>`}
function weatherIcon(kind){
  const drops=[20,32,44].map(x=>wxDrop(x,48,1)).join('');
  const flakes=[20,32,44].map(x=>wxFlake(x,50,1)).join('');
  const body={
    sun:wxSun(32,32,1),
    partly:wxSun(23,21,0.77)+wxCloud(7,15,1,false),
    cloud:wxCloud(2,6,1.05,false),
    fog:wxCloud(2,-1,1.0,false)+[46,52,58].map(y=>`<rect x="13" y="${y}" width="38" height="4" rx="2" fill="#6f93b4"/>`).join(''),
    rain:wxCloud(2,-3,1.0,false)+drops,
    snow:wxCloud(2,-3,1.0,false)+flakes,
    storm:wxCloud(2,-3,1.0,true)+'<path d="M35 40L25 55h6.5L28 63l12-15h-6.5l3.5-8z" fill="#f7b500" stroke="#d99400" stroke-width="1.6" stroke-linejoin="round"/>',
    unknown:wxCloud(2,6,1.05,false)
  }[kind]||wxCloud(2,6,1.05,false);
  return `<svg class="wx-icon" viewBox="0 0 64 64" role="img" aria-hidden="true">${wxDefs()}${body}</svg>`;
}
function weatherScene(code,isDay){
  const kind=code==null?'cloud':code===0?'sun':code<=2?'suncloud':code===3?'cloud':code<50?'fog':code<70?'rain':code<80?'snow':code<85?'rain':code<90?'snow':'storm';
  const sc=E('div','wxscene wxk-'+kind+(isDay===0?' wx-night':''));
  sc.setAttribute('aria-hidden','true');
  const dark=kind==='rain'||kind==='storm';
  let art='';
  if(isDay===0&&(kind==='sun'||kind==='suncloud'||kind==='cloud'))
    art+='<circle cx="672" cy="52" r="30" fill="#e8eff7" stroke="#9db4cc" stroke-width="3"/><circle cx="660" cy="44" r="6" fill="#c3d2e2"/><circle cx="684" cy="62" r="4.5" fill="#c3d2e2"/>';
  else if(kind==='sun'||kind==='suncloud')
    art+=wxSun(672,56,1.9);
  const clouds=kind==='sun'?[[70,58,2.6],[330,86,2.0]]
    :[[40,34,3.0],[300,66,2.4],[540,30,2.7]];
  art+=clouds.map(c=>wxCloud(c[0],c[1],c[2],dark)).join('');
  if(kind==='rain'||kind==='storm')
    art+=[90,170,250,360,450,560,650].map((x,i)=>wxDrop(x,112+(i%2)*14,1.15)).join('');
  if(kind==='snow')
    art+=[90,180,270,380,480,580,680].map((x,i)=>wxFlake(x,108+(i%2)*16,1.15)).join('');
  if(kind==='storm')
    art+='<g transform="translate(356 92) scale(1.5) translate(-32 -32)"><path d="M35 40L25 55h6.5L28 63l12-15h-6.5l3.5-8z" fill="#f7b500" stroke="#d99400" stroke-width="1.6" stroke-linejoin="round"/></g>';
  if(kind==='fog')
    art+=[104,122,140].map(y=>`<rect x="60" y="${y}" width="680" height="7" rx="3.5" fill="#6f93b4" opacity="0.75"/>`).join('');
  sc.innerHTML=`<svg viewBox="0 0 800 160" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${wxDefs()}${art}</svg>`;
  return sc;
}
function weatherPanel(res,full=false){const d=res.data,c=d.current,w=weatherCode(c.weather_code),p=E('section','panel weatherpanel');p.append(E('div','eyebrow','BUCUREȘTI · VREMEA'),weatherScene(c.weather_code,c.is_day));const big=E('div','weatherbig'),text=E('div');text.append(E('div','temp',fmt(c.temperature_2m,0)+'°C'),E('div','',w[1]));const wIcon=E('span','weathericon');wIcon.innerHTML=weatherIcon(w[0]);big.append(wIcon,text);p.append(big,E('div','muted',`Resimțită ${fmt(c.apparent_temperature,0)}°C · Umiditate ${fmt(c.relative_humidity_2m,0)}% · Vânt ${fmt(c.wind_speed_10m,0)} km/h`));const f=E('div',full?'forecast forecast-full':'forecast');d.daily.time.slice(0,full?7:2).forEach((day,i)=>{const box=E('div','day'),dw=weatherCode(d.daily.weather_code[i]);const dIcon=E('i');dIcon.innerHTML=weatherIcon(dw[0]);box.append(E('strong','',new Date(day+'T12:00:00').toLocaleDateString('ro-RO',{weekday:'short'})),dIcon,E('b','',`${fmt(d.daily.temperature_2m_max[i],0)}° / ${fmt(d.daily.temperature_2m_min[i],0)}°`),E('span','',`Ploaie ${fmt(d.daily.precipitation_probability_max[i],0)}%`));f.append(box)});p.append(f,E('p','note',`${d.source||'Open-Meteo'} · ${status(res)}`));if(d.note)p.append(E('p','note',d.note));p.append(link(d.source?.startsWith('MET')?'https://www.met.no/en':'https://open-meteo.com/','Sursa datelor meteo ↗','read'));if(!full){const b=E('button','outline','Prognoza completă ↗');b.dataset.tab='weather';p.append(b)}return p}
function fxPanel(res,full=false){const p=E('section','panel');p.append(E('h2','','Curs BNR · RON'),E('small','',`Data cursului: ${res.data.date} · ${status(res)}`));const rates=full?res.data.rates:res.data.rates.filter(x=>['EUR','USD','GBP','CHF'].includes(x.currency));rates.forEach(x=>{const row=E('div','data-row');row.append(E('span','',`${x.multiplier>1?x.multiplier+' ':''}${x.currency}`),E('strong','',fmt(x.rate,4)+' lei'));p.append(row)});if(!full){const b=E('button','outline','Toate valutele ↗');b.dataset.tab='fx';p.append(b)}else{p.append(link('https://curs.bnr.ro/nbrfxrates.xml','Sursa: BNR ↗','read'))}return p}
function cryptoPanel(res){const p=E('section','panel');p.append(E('h2','','Cotații crypto'),E('small','',`CoinGecko · ${status(res)}`));Object.entries(res.data).forEach(([name,v])=>{const row=E('div','data-row'),left=E('div'),right=E('div');left.append(E('strong','',name.toUpperCase()),E('div','muted',fmt(v.ron,2)+' RON'));right.append(E('strong','',fmt(v.usd,2)+' USD'),E('div',v.usd_24h_change>=0?'positive':'negative',fmt(v.usd_24h_change,2)+'% / 24h'));row.append(left,right);p.append(row)});p.append(E('p','note','Cotații indicative, nu reprezintă recomandări de investiții.'));return p}
function quakePanel(res){const p=E('section','panel');p.append(E('h2','','Cutremure în regiune · ultimele 7 zile'),E('small','','USGS · aria României și a țărilor vecine; catalogul poate fi incomplet.'));if(!res.data.length)p.append(E('p','muted','Niciun eveniment în catalog pentru criteriile selectate.'));res.data.forEach(x=>{const r=E('div','data-row'),l=E('div');l.append(link(x.url,x.place||'Localizare necunoscută'),E('div','muted',date(x.time)));r.append(l,E('strong','','M '+fmt(x.mag,1)));p.append(r)});return p}
function sourceLinks(cat){const urls=cat==='alerts'?[['ANM','https://www.meteoromania.ro/'],['DSU','https://www.dsu.mai.gov.ro/'],['INFP','https://www.infp.ro/']]:cat==='markets'?[['Bursa de Valori București','https://www.bvb.ro/'],['CoinGecko','https://www.coingecko.com/']]:[];const r=E('div','source-links');urls.forEach(([n,u])=>r.append(link(u,n+' ↗')));return r}
async function section(path,fn){try{return fn(await api(path))}catch{return errorBox()}}

async function weatherSection(full=false){
  try{return weatherPanel(await api('weather'),full)}catch{}
  try{const params=new URLSearchParams({latitude:'44.4268',longitude:'26.1025',current:'temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,is_day',daily:'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max',timezone:'Europe/Bucharest',forecast_days:'7'});const r=await fetch('https://api.open-meteo.com/v1/forecast?'+params,{signal:AbortSignal.timeout(9000)});if(!r.ok)throw Error();const d=await r.json();if(!d.current||!d.daily?.time)throw Error();return weatherPanel({data:{...d,source:'Open-Meteo',note:'Conexiune directă din browser (rezervă).'},updated:new Date().toISOString(),stale:false},full)}catch{const p=E('section','panel');p.append(E('div','eyebrow','BUCUREȘTI · VREMEA'),E('p','muted','Furnizorii meteo nu răspund momentan.'),link('https://www.meteoromania.ro/','Verifică prognoza ANM ↗','read'),...(full?[]:[mapPanel(true)]));return p}
}
function mapPanel(compact=false){const p=E('section','panel weather-map');p.append(E('h2','','Hartă meteo · București'));const b=E('button','outline','Deschide harta interactivă Windy');b.onclick=()=>{const f=E('iframe');f.title='Hartă meteo Windy București';f.loading='lazy';f.src='https://embed.windy.com/embed2.html?lat=44.4268&lon=26.1025&zoom=8&level=surface&overlay=wind&menu=&message=true&marker=true&type=map&location=coordinates&detail=true&detailLat=44.4268&detailLon=26.1025&metricWind=km%2Fh&metricTemp=%C2%B0C';b.replaceWith(f)};p.append(E('p','note','Harta folosește un serviciu extern și se încarcă doar la cerere.'),b,link('https://www.windy.com/44.427/26.103','Deschide Windy ↗','read'));return p}
function topicFingerprint(a){const t=String((a.title||'')+' '+(a.summary||'')).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase(),concepts=[['buget',/\bbuget\w*\b/],['tva',/\btva\b/],['finante',/\b(finante\w*|financiar\w*)\b/],['deficit',/\bdeficit\w*\b/],['impozit',/\b(impozit\w*|taxe|accize)\b/],['pensii',/\b(pensii\w*|pensionar\w*)\b/],['salarii',/\b(salari\w*|indemnizati\w*|alocati\w*)\b/],['inflatie',/\binflat\w*\b/],['bani',/\b(bani\w*|plat\w*|incasar\w*)\b/],['reducere',/\b(reducer\w*|scader\w*|micsorar\w*)\b/],['sabotaj',/\bsabotaj\w*\b/],['cutremur',/\b(cutremur\w*|seism\w*)\b/],['drona',/\bdron\w*\b/],['deces',/\b(a murit|deces\w*|s-a stins)\b/]];return new Set(concepts.filter(c=>c[1].test(t)).map(c=>c[0]))}
function sameEventTop(a,b){if(sameStory(titleTokens(a.title),titleTokens(b.title)))return true;const pa=Date.parse(a.published||''),pb=Date.parse(b.published||'');if(!isNaN(pa)&&!isNaN(pb)&&Math.abs(pa-pb)>48*3600*1000)return false;const ta=topicFingerprint(a),tb=topicFingerprint(b),shared=[...ta].filter(x=>tb.has(x));if(shared.length>=2)return true;const pref=x=>new Set([...titleTokens(x.title)].map(w=>w.length>=7?w.slice(0,6):w)),pa2=pref(a);let words=0;for(const w of pref(b))if(pa2.has(w))words++;if(shared.some(x=>['tva','buget','sabotaj','cutremur'].includes(x)))return words>=2;const groups=[['buget','tva','finante','deficit','impozit','pensii','salarii','inflatie','bani'],['sabotaj','cutremur','drona','deces']];return words>=2&&groups.some(g=>g.some(x=>ta.has(x))&&g.some(x=>tb.has(x)))}
function selectTopItems(digest,homeItems){const first=(homeItems||[]).slice(0,18),urls=new Set(first.map(a=>a.url)),titles=new Set(first.map(a=>String(a.title||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim())),picked=[];const candidates=[...((digest&&digest.data&&digest.data.top)||[]),...(homeItems||[]).slice(18)];for(const a of candidates){if(picked.length>=5)break;const t=String(a.title||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();if(urls.has(a.url)||titles.has(t))continue;if(first.some(x=>sameEventTop(a,x))||picked.some(x=>sameEventTop(a,x)))continue;if(picked.some(x=>x.url===a.url))continue;picked.push(a)}return picked}
function topPanel(res,items){const p=E('section','panel top-panel');p.append(E('div','eyebrow','TOP ȘTIRI ACUM'),E('h2','','Cele mai importante titluri'));const ol=E('ol','top-list');(items||(res&&res.data&&(res.data.top||res.data.items))||[]).slice(0,5).forEach(a=>{const li=E('li');li.append(link(a.url,a.title),E('div','muted',(a.source||'')+(a.published?' · '+date(a.published,{hour:'2-digit',minute:'2-digit'}):'')));ol.append(li)});p.append(ol);const b=E('button','outline','Rezumatul zilei ↗');b.dataset.tab='digest';p.append(b);return p}
function radioPanel(){const p=E('section','panel radio-panel'),left=E('div');left.append(E('div','eyebrow','RADIO LIVE'),E('h2','','Radio România Actualități'),E('p','note','Ascultă transmisia oficială, fără redare automată.'));p.append(left,link('https://www.romania-actualitati.ro/live/','▶ Ascultă live ↗','outline'),link('https://api.srr.ro/stream/playlist.htm','Alte posturi SRR ↗','read'));return p}
function stocksPanel(res){const p=E('section','panel');p.append(E('h2','','Cotații acțiuni'),E('p','note','Twelve Data · actualizare periodică; date posibil întârziate. '+status(res)));if(!res.data.configured){p.append(E('p','muted','Cotațiile de acțiuni nu sunt disponibile în ediția statică.'),link('https://www.bvb.ro/','Cotații BVB ↗','read'));return p}res.data.quotes.forEach(q=>{const r=E('div','data-row'),l=E('div');l.append(E('strong','',q.symbol+' · '+(q.name||'')),E('div','muted',(q.exchange||'')+' · '+(q.datetime||'')));r.append(l,E('strong','',fmt(Number(q.close),2)+' '+(q.currency||'')));p.append(r)});return p}

async function render(){const token=++seq,t=tabs.find(x=>x[0]===current)||tabs[0];nav();$('pageTitle').textContent=current==='search'?'Rezultate căutare':t[2];$('pageDesc').textContent=current==='search'?searchTerm:t[3];$('kicker').textContent=current==='home'?'EDIȚIA DE ASTĂZI':'INFO24 / ACTUALITATE';content.replaceChildren(loading());const result=E('div');try{if(current==='home'){const dash=E('div','dash'),wSlot=E('div','panel-slot'),fSlot=E('div','panel-slot'),nSlot=E('div');wSlot.append(E('div','panel muted','Se încarcă vremea…'));fSlot.append(E('div','panel muted','Se încarcă BNR…'));nSlot.append(title('Ultimele știri',''),loading());const tSlot=E('div','panel-slot');tSlot.append(E('div','panel muted','Se încarcă topul știrilor…'));dash.append(wSlot,tSlot);result.append(dash,radioPanel(),nSlot,fSlot);if(token===seq)content.replaceChildren(result);await Promise.all([weatherSection().then(w=>wSlot.replaceChildren(w)),section('fx',x=>fxPanel(x)).then(f=>fSlot.replaceChildren(f)),Promise.all([api('digest').catch(()=>null),api('news/home')]).then(([d,n])=>{const top=selectTopItems(d,n.data),rest=n.data;tSlot.replaceChildren(topPanel(d,top));nSlot.replaceChildren(title('Ultimele știri',status(n)),articles(rest,'home',true))}).catch(()=>{tSlot.replaceChildren(errorBox());nSlot.replaceChildren(title('Ultimele știri',''),errorBox())})])}else if(current==='weather'){result.append(await weatherSection(true),mapPanel())}else if(current==='fx')result.append(await section('fx',x=>fxPanel(x,true)));else if(current==='favorites')result.append(articles(Object.values(favorites).reverse(),'favorites'));else if(current==='digest'){const res=await api('digest'),p=E('section','panel digest');p.append(E('h2','','Selecția automată a zilei'),E('p','muted',res.data.method),E('p','note',res.data.note));if(res.data.summary)p.append(E('p','',res.data.summary));const ol=E('ol');res.data.items.forEach(a=>{const li=E('li');li.append(link(a.url,a.title),E('div','muted',a.source+' · '+date(a.published)));ol.append(li)});p.append(ol);result.append(p)}else{const cat=current;const extras=cat==='markets'?Promise.all([section('crypto',cryptoPanel),section('stocks',stocksPanel)]).then(xs=>{const el=E('div','extras');el.append(...xs);return el}):cat==='alerts'?section('quakes',quakePanel):Promise.resolve(null);const [res,extra]=await Promise.all([(cat==='search'?searchArticles(searchTerm):api('news/'+cat)).catch(()=>null),extras]);if(extra)result.append(extra);result.append(sourceLinks(cat));if(res)result.append(title(cat==='search'?'Articole găsite':'Flux de știri',status(res)),articles(res.data,cat));else result.append(errorBox())}if(token===seq){content.replaceChildren(result);$('status').textContent='Verificare '+date(Date.now(),{hour:'2-digit',minute:'2-digit'})}}catch{if(token===seq)content.replaceChildren(errorBox())}}
function route(){const hash=location.hash.slice(1);if(hash.startsWith('search=')){try{searchTerm=decodeURIComponent(hash.slice(7))}catch{searchTerm=''}current='search'}else current=tabs.some(t=>t[0]===hash)?hash:'home';render()}window.addEventListener('hashchange',route);$('searchForm').onsubmit=e=>{e.preventDefault();const q=$('searchInput').value.trim();if(q.length>=2){const h='search='+encodeURIComponent(q);if(location.hash==='#'+h)route();else location.hash=h}};$('refresh').onclick=()=>{render();loadTicker();toast('Datele se actualizează când intri pe site.')};
function showTicker(){const t=$('tickerText');if(!ticker.length){t.textContent='Niciun titlu Breaking disponibil momentan.';return}const a=ticker[tickerIndex%ticker.length];t.replaceChildren(link(a.url,a.title+' · '+a.source))}
async function loadTicker(){try{const res=await api('news/breaking');const items=(res.data||[]).filter(isBreakingShock);if(!res.stale&&seenBreaking.size&&get('notifications',false)&&'Notification'in window&&Notification.permission==='granted'){const a=items.find(x=>!seenBreaking.has(x.id));if(a)silentNotify(a);}seenBreaking=new Set(items.map(a=>a.id));ticker=items;tickerIndex=0;showTicker();if(res.stale)$('tickerText').append(document.createTextNode(' · cache'))}catch{if(!ticker.length)$('tickerText').textContent='Fluxul Breaking este temporar indisponibil.'}}
setInterval(()=>{if(!paused&&ticker.length){tickerIndex++;showTicker()}},9000);photoPoolsReady.finally(()=>route());loadTicker();if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
