// Mon compte : crée le compte Borne (un fichier presque vide que l'appli remplit ensuite) et lit les fiches de PC que l'appli range dans le dossier caché du Google Drive de la personne. Aucune donnée ne passe par ce site.
{
const ID=(window.MES_LIENS||{}).googleWeb||'',DRIVE='https://www.googleapis.com/drive/v3/files',ENVOI='https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id',COMPTE='borne-compte.json',SCOPE='https://www.googleapis.com/auth/drive.appdata',$=i=>document.getElementById(i),say=t=>{for(const i of ['etat','etat2','etat3'])$(i).textContent=t},carte=i=>{for(const k of ['choix','nouveau','pret'])$(k).hidden=k!==i};
const PLAT={steam:'Steam',epic:'Epic Games',gog:'GOG',ubisoft:'Ubisoft',xbox:'Xbox',riot:'Riot',battlenet:'Battle.net',ea:'EA',rockstar:'Rockstar',amazon:'Amazon',hoyo:'HoYoPlay',americas:'Americas Launcher',recube:'Recube',pc:'PC'};
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!==undefined)e.textContent=x;return e},num=v=>Number.isFinite(+v)?Math.max(0,+v):0;
const heures=s=>s<60?'Jamais joué':s<3600?Math.round(s/60)+' min':Math.round(s/3600).toLocaleString('fr-FR')+' h';
const jour=t=>{if(!t)return'';const d=Math.floor((new Date().setHours(0,0,0,0)-new Date(t).setHours(0,0,0,0))/864e5);return d<=0?'aujourd\'hui':d===1?'hier':d<7?`il y a ${d} jours`:'le '+new Date(t).toLocaleDateString('fr-FR',{day:'numeric',month:'short',year:'numeric'})};
let pcs=[],jeton='',client,creer=false;
const lire=async u=>{const r=await fetch(u,{headers:{authorization:'Bearer '+jeton}});if(!r.ok)throw Error('Google ne répond pas bien. Réessaie dans un moment.');return r.json()};
/** Crée le compte seulement s'il n'existe pas : un compte déjà là n'est jamais remplacé. */
async function nouveau(){
  say('Je crée ton compte…');const b='borne'+crypto.randomUUID(),r=await fetch(ENVOI,{method:'POST',headers:{authorization:'Bearer '+jeton,'content-type':'multipart/related; boundary='+b},body:`--${b}\r\ncontent-type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify({name:COMPTE,parents:['appDataFolder']})}\r\n--${b}\r\ncontent-type: application/json\r\n\r\n${JSON.stringify({v:1,at:Date.now()})}\r\n--${b}--`});
  if(!r.ok)throw Error('Google n\'a pas pu créer le compte. Réessaie dans un moment.');say('');$('pret-t').textContent='Ton compte est créé';carte('pret');
}
async function charger(){
  say('Je regarde ton compte…');const f=(await lire(DRIVE+'?'+new URLSearchParams({spaces:'appDataFolder',pageSize:'100',orderBy:'modifiedTime desc',fields:'files(id,name,size)'}))).files||[];
  const l=await Promise.all(f.filter(x=>/^borne-pc-[0-9a-f-]{36}\.json$/.test(x.name)&&num(x.size)<4e6).slice(0,12).map(x=>lire(`${DRIVE}/${x.id}?alt=media`).catch(()=>null)));
  pcs=l.filter(p=>p&&Array.isArray(p.games)).map(p=>({name:String(p.name||'PC').slice(0,40),at:num(p.at),games:p.games.map(g=>({id:String(g.id),name:String(g.name||'Jeu').slice(0,80),platform:g.platform,sec:num(g.sec),last:num(g.last),app:num(g.app)}))}));
  if(!pcs.length){if(f.some(x=>x.name===COMPTE)){const encore=!$('pret').hidden;$('pret-t').textContent='Ton compte est prêt';carte('pret');return say(encore?'Rien pour l\'instant. Laisse Borne ouvert une minute après la connexion, puis réessaie.':'')}if(creer)return nouveau();say('');return carte('nouveau')}
  say('');$('pc').replaceChildren(...[...(pcs.length>1?[['-1','Tous mes PC']]:[]),...pcs.map((p,i)=>[String(i),p.name])].map(([v,t])=>{const o=el('option','',t);o.value=v;return o}));$('porte').hidden=true;$('jeux').hidden=$('sortir').hidden=false;voir();
}
/** Steam et Epic comptent déjà les heures de tous les PC : on garde la plus grande. Ailleurs, on additionne. */
function choisis(){const i=+$('pc').value;if(i>=0)return pcs[i].games;const m=new Map();for(const p of pcs)for(const g of p.games){const o=m.get(g.id);if(!o)m.set(g.id,{...g,sur:[p.name]});else{o.sec=/^(steam|epic)$/.test(g.platform)?Math.max(o.sec,g.sec):o.sec+g.sec;o.last=Math.max(o.last,g.last);o.sur.push(p.name)}}return[...m.values()]}
function voir(){
  const i=+$('pc').value,tous=choisis(),t=$('tri').value,q=$('cherche').value.trim().toLowerCase(),l=tous.filter(g=>g.name.toLowerCase().includes(q)).sort((a,b)=>t==='name'?a.name.localeCompare(b.name,'fr'):b[t]-a[t]||b.sec-a.sec);
  $('titre').textContent=i<0?'Tous mes PC':pcs[i].name;$('total').textContent=`${tous.length} jeu${tous.length>1?'x':''}, ${heures(tous.reduce((n,g)=>n+g.sec,0))} de jeu${i>=0?`. Mis à jour ${jour(pcs[i].at)}`:''}.`;
  $('liste').replaceChildren(...l.map(g=>{const li=el('li'),j=el('div','mini',(g.name[0]||'?').toUpperCase()),d=el('div');if(g.app){const m=new Image();m.alt='';m.loading='lazy';m.onerror=()=>m.replaceWith((g.name[0]||'?').toUpperCase());m.src=`https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${g.app}/library_600x900.jpg`;j.replaceChildren(m)}
    d.append(el('b','',g.name),el('span','',[PLAT[g.platform],g.sur&&g.sur.join(' et '),g.last&&'joué '+jour(g.last)].filter(Boolean).join(', ')));li.append(j,d,el('span','h',g.sec<60&&g.last?'':heures(g.sec)));return li}));
  $('vide').hidden=!!l.length;$('vide').textContent=q?`Aucun jeu ne contient « ${$('cherche').value.trim()} ».`:'Aucun jeu sur ce PC.';
}
for(const [k,e] of [['cherche','input'],['pc','change'],['tri','change']])$(k).addEventListener(e,voir);
$('sortir').addEventListener('click',()=>{pcs=[];jeton='';say('');carte('choix');$('liste').replaceChildren();$('jeux').hidden=$('sortir').hidden=true;$('porte').hidden=false});
const ouvre=(c,o)=>{creer=c;say('');client.requestAccessToken(o)},tente=p=>p.catch(e=>say(e.message));
$('entrer').addEventListener('click',()=>ouvre(false));$('creer').addEventListener('click',()=>ouvre(true));$('autre').addEventListener('click',()=>ouvre(false,{prompt:'select_account'}));
for(const [k,f] of [['creer2',()=>{creer=true;return charger()}],['revoir',charger]])$(k).addEventListener('click',async e=>{const b=e.currentTarget;b.disabled=true;await tente(f());b.disabled=false});
if(!ID)say('La connexion arrive bientôt.');else{const s=document.createElement('script');s.src='https://accounts.google.com/gsi/client';s.onerror=()=>say('Google n\'a pas pu s\'ouvrir. Vérifie internet, puis recharge la page.');s.onload=()=>{
  client=google.accounts.oauth2.initTokenClient({client_id:ID,scope:SCOPE,callback:r=>{if(r.error||!google.accounts.oauth2.hasGrantedAllScopes(r,SCOPE))return say('Il faut laisser cochée la case qui permet à Borne de ranger ses données.');jeton=r.access_token;tente(charger())},error_callback:()=>say('La fenêtre Google s\'est fermée. Réessaie.')});$('entrer').disabled=$('creer').disabled=false};document.head.append(s)}
}
