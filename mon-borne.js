// Mon Borne : lit les fiches de PC que l'appli range dans le dossier caché du Google Drive de la personne. Aucune donnée ne passe par ce site.
{
const ID=(window.MES_LIENS||{}).googleWeb||'',DRIVE='https://www.googleapis.com/drive/v3/files',SCOPE='https://www.googleapis.com/auth/drive.appdata',$=i=>document.getElementById(i),say=t=>$('etat').textContent=t;
const PLAT={steam:'Steam',epic:'Epic Games',gog:'GOG',ubisoft:'Ubisoft',xbox:'Xbox',riot:'Riot',battlenet:'Battle.net',ea:'EA',rockstar:'Rockstar',amazon:'Amazon',hoyo:'HoYoPlay',americas:'Americas Launcher',recube:'Recube',pc:'PC'};
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!==undefined)e.textContent=x;return e},num=v=>Number.isFinite(+v)?Math.max(0,+v):0;
const heures=s=>s<60?'Jamais joué':s<3600?Math.round(s/60)+' min':Math.round(s/3600).toLocaleString('fr-FR')+' h';
const jour=t=>{if(!t)return'';const d=Math.floor((new Date().setHours(0,0,0,0)-new Date(t).setHours(0,0,0,0))/864e5);return d<=0?'aujourd\'hui':d===1?'hier':d<7?`il y a ${d} jours`:'le '+new Date(t).toLocaleDateString('fr-FR',{day:'numeric',month:'short',year:'numeric'})};
let pcs=[],jeton='',client;
const lire=async u=>{const r=await fetch(u,{headers:{authorization:'Bearer '+jeton}});if(!r.ok)throw Error('Google ne répond pas bien. Réessaie dans un moment.');return r.json()};
async function charger(){
  say('Je cherche tes PC…');const f=(await lire(DRIVE+'?'+new URLSearchParams({spaces:'appDataFolder',pageSize:'100',orderBy:'modifiedTime desc',fields:'files(id,name,size)'}))).files||[];
  const l=await Promise.all(f.filter(x=>/^borne-pc-[0-9a-f-]{36}\.json$/.test(x.name)&&num(x.size)<4e6).slice(0,12).map(x=>lire(`${DRIVE}/${x.id}?alt=media`).catch(()=>null)));
  pcs=l.filter(p=>p&&Array.isArray(p.games)).map(p=>({name:String(p.name||'PC').slice(0,40),at:num(p.at),games:p.games.map(g=>({id:String(g.id),name:String(g.name||'Jeu').slice(0,80),platform:g.platform,sec:num(g.sec),last:num(g.last),app:num(g.app)}))}));
  if(!pcs.length)return say('Je ne trouve rien. Ouvre Borne sur ton PC, page Comptes, et relie ce même compte Google.');
  say('');$('pc').replaceChildren(...[...(pcs.length>1?[['-1','Tous mes PC']]:[]),...pcs.map((p,i)=>[String(i),p.name])].map(([v,t])=>{const o=el('option','',t);o.value=v;return o}));$('porte').hidden=true;$('jeux').hidden=$('sortir').hidden=false;voir();
}
/** Steam et Epic comptent déjà les heures de tous les PC : on garde la plus grande. Ailleurs, on additionne. */
function choisis(){const i=+$('pc').value;if(i>=0)return pcs[i].games;const m=new Map();for(const p of pcs)for(const g of p.games){const o=m.get(g.id);if(!o)m.set(g.id,{...g,sur:[p.name]});else{o.sec=/^(steam|epic)$/.test(g.platform)?Math.max(o.sec,g.sec):o.sec+g.sec;o.last=Math.max(o.last,g.last);o.sur.push(p.name)}}return[...m.values()]}
function voir(){
  const i=+$('pc').value,tous=choisis(),t=$('tri').value,q=$('cherche').value.trim().toLowerCase(),l=tous.filter(g=>g.name.toLowerCase().includes(q)).sort((a,b)=>t==='name'?a.name.localeCompare(b.name,'fr'):b[t]-a[t]||b.sec-a.sec);
  $('titre').textContent=i<0?'Tous mes PC':pcs[i].name;$('total').textContent=`${tous.length} jeu${tous.length>1?'x':''}, ${heures(tous.reduce((n,g)=>n+g.sec,0))} de jeu${i>=0?`. Mis à jour ${jour(pcs[i].at)}`:''}.`;
  $('liste').replaceChildren(...l.map(g=>{const li=el('li'),j=el('div','jaq',(g.name[0]||'?').toUpperCase()),d=el('div');if(g.app){const m=new Image();m.alt='';m.loading='lazy';m.onerror=()=>m.replaceWith((g.name[0]||'?').toUpperCase());m.src=`https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${g.app}/library_600x900.jpg`;j.replaceChildren(m)}
    d.append(el('b','',g.name),el('span','',[PLAT[g.platform],g.sur&&g.sur.join(' et '),g.last&&'joué '+jour(g.last)].filter(Boolean).join(', ')));li.append(j,d,el('span','h',g.sec<60&&g.last?'':heures(g.sec)));return li}));
  $('vide').hidden=!!l.length;$('vide').textContent=q?`Aucun jeu ne contient « ${$('cherche').value.trim()} ».`:'Aucun jeu sur ce PC.';
}
for(const [k,e] of [['cherche','input'],['pc','change'],['tri','change']])$(k).addEventListener(e,voir);
$('sortir').addEventListener('click',()=>{pcs=[];jeton='';$('liste').replaceChildren();$('jeux').hidden=$('sortir').hidden=true;$('porte').hidden=false});
$('entrer').addEventListener('click',()=>{say('');client.requestAccessToken()});
if(!ID)say('La connexion arrive bientôt.');else{const s=document.createElement('script');s.src='https://accounts.google.com/gsi/client';s.onerror=()=>say('Google n\'a pas pu s\'ouvrir. Vérifie internet, puis recharge la page.');s.onload=()=>{
  client=google.accounts.oauth2.initTokenClient({client_id:ID,scope:SCOPE,callback:r=>{if(r.error||!google.accounts.oauth2.hasGrantedAllScopes(r,SCOPE))return say('Il faut accepter que Borne lise ses données pour les afficher ici.');jeton=r.access_token;charger().catch(e=>say(e.message))},error_callback:()=>say('La fenêtre Google s\'est fermée. Réessaie.')});$('entrer').disabled=false};document.head.append(s)}
}
