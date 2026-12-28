// La page Admin : elle parle seulement à Borne, ouvert sur ce PC. La clé reste en mémoire et part avec la page.
{
const PONT='http://127.0.0.1:47813/',BASE='https://raw.githubusercontent.com/gguicena/borne-launcher-site/main/jeux/',$=i=>document.getElementById(i);let cle='',minuteur,suivi=false,retrait=null;const choix={},valeurs={};
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!==undefined)e.textContent=x;return e},poids=n=>n>=2**30?(n/2**30).toFixed(1).replace('.',',')+' Go':n>=2**20?Math.round(n/2**20)+' Mo':Math.max(1,Math.round(n/1024))+' Ko',euros=n=>n.toLocaleString('fr-FR',{style:'currency',currency:'EUR'});
async function dire(quoi,corps={}){let r;try{r=await fetch(PONT+quoi,{method:'POST',headers:{'content-type':'application/json',...(cle?{authorization:'Bearer '+cle}:{})},body:JSON.stringify(corps)})}catch{throw Error('Borne ne répond pas. Ouvre Borne sur ton PC. Si le navigateur demande l\'accès à ton PC ou à ton réseau, accepte, puis réessaie.')}const v=await r.json().catch(()=>null);if(r.status===401)fermer('Reconnecte-toi avec Borne.');if(!r.ok)throw Error(v?.erreur||'Borne a refusé.');return v}
function fermer(m=''){cle='';clearTimeout(minuteur);suivi=false;$('zone').hidden=true;$('porte').hidden=false;$('etat').textContent=m}
const note=(m,mal)=>{$('info').textContent=m;$('info').classList.toggle('mal',!!mal);if(m)$('info').scrollIntoView({block:'center'})};
async function occupe(b,f){b.disabled=true;try{return await f()}catch(e){if(cle)note(e.message,true);else $('etat').textContent=e.message}finally{b.disabled=false}}
const ETAPES={analyse:'Contrôle antivirus',envoi:'Envoi'};
function ligne(j){const li=el('li'),m=el('div','mini',j.nom[0].toUpperCase()),t=el('div'),b=el('button','touche claire','Retirer');if(j.jaquette&&j.jaquette.startsWith(BASE)){const i=new Image;i.alt='';i.onerror=()=>i.replaceWith(j.nom[0].toUpperCase());i.src=j.jaquette;m.replaceChildren(i)}
  t.append(el('b','',j.nom),el('span','',[j.prix?euros(j.prix):'Gratuit',j.enligne===null?'':j.enligne?'marche en ligne':'ne marche pas en ligne','version '+j.version,j.size?poids(j.size):''].filter(Boolean).join(', ')));b.type='button';b.setAttribute('aria-label','Retirer '+j.nom);b.addEventListener('click',()=>{retrait=j;$('r-nom').textContent=`Retirer ${j.nom} ?`;$('retrait').showModal()});li.append(m,t,b);return li}
let avant='';
async function voir(){clearTimeout(minuteur);const v=await dire('liste'),s=JSON.stringify(v.jeux);if(s!==avant){avant=s;$('liste').replaceChildren(...v.jeux.map(ligne))}$('rien').hidden=v.jeux.length>0;$('nombre').textContent=v.jeux.length;
  const e=v.envoi;$('envoi').hidden=!e;$('poster').disabled=!!e;if(e){suivi=true;const p=e.step==='envoi'&&e.total?Math.min(100,Math.floor(e.got/e.total*100)):0;$('envoi-t').textContent=(ETAPES[e.step]||'Préparation')+(p?` : ${p} %, ${poids(e.got)} sur ${poids(e.total)}`:'…');$('barre').value=p}
  else if(suivi&&v.fin){suivi=false;if(v.fin.erreur)note(v.fin.erreur,true);else{note(`${v.fin.nom} est en ligne. Il apparaît sur le site dans les cinq minutes.`);vider()}}
  if(suivi)minuteur=setTimeout(()=>voir().catch(x=>note(x.message,true)),900)}
$('entrer').addEventListener('click',e=>occupe(e.currentTarget,async()=>{$('etat').textContent='Regarde la fenêtre de Borne et clique sur « Oui, c\'est moi ».';cle=(await dire('entrer')).cle;$('etat').textContent='';avant='';await voir();$('porte').hidden=true;$('zone').hidden=false;note('');scrollTo(0,0)}));
$('sortir').addEventListener('click',()=>{dire('sortir').catch(()=>{});fermer('Tu es déconnecté.')});
function duo(nom,suite){const l=[...document.querySelectorAll(`[data-duo=${nom}]`)];const mettre=x=>{valeurs[nom]=x;l.forEach(b=>b.setAttribute('aria-pressed',x!==null&&b.value===String(x)));suite?.(x)};l.forEach(b=>b.addEventListener('click',()=>mettre(b.value==='true')));return mettre}
const payant=duo('payant',x=>{$('si-payant').hidden=!x;$('si-gratuit').hidden=!!x}),enligne=duo('enligne');
for(const [quoi,genre] of [['fichier','jeu'],['jaquette','image'],['fond','image']])$('c-'+quoi).addEventListener('click',e=>occupe(e.currentTarget,async()=>{$('t-'+quoi).textContent='Choisis dans la fenêtre de Borne…';let f=null;try{f=await dire('choisir',{quoi:genre})}finally{if(f)choix[quoi]=f;const c=choix[quoi];$('t-'+quoi).textContent=c?c.nom+(c.taille?', '+poids(c.taille):''):'Rien de choisi'}if(f&&quoi==='fichier'&&!$('nom').value)$('nom').value=f.titre}));
$('droits').addEventListener('change',()=>{$('si-autre').hidden=!$('droits').value||$('droits').value==='moi'});
const CHAMPS=['nom','version','description','prix','achat','createur','page','droits'];
function vider(){for(const c of CHAMPS)$(c).value='';for(const c of ['fichier','jaquette','fond']){delete choix[c];$('t-'+c).textContent='Rien de choisi'}$('si-autre').hidden=true;payant(false);enligne(null)}
$('ajout').addEventListener('submit',e=>{e.preventDefault();occupe($('poster'),async()=>{note('');const x=Object.fromEntries(CHAMPS.map(c=>[c,$(c).value]));
  if(!valeurs.payant&&!choix.fichier)throw Error('Choisis le fichier du jeu.');if(!x.nom.trim())throw Error('Donne un nom au jeu.');if(typeof valeurs.enligne!=='boolean')throw Error('Indique si le jeu marche en ligne.');if(!x.droits)throw Error('Indique d\'où vient ce jeu.');
  await dire('publier',{...x,payant:!!valeurs.payant,enligne:valeurs.enligne,fichier:valeurs.payant?'':choix.fichier.id,jaquette:choix.jaquette?.id||'',fond:choix.fond?.id||''});suivi=true;await voir()}).then(()=>{$('poster').disabled=suivi})});
$('annuler').addEventListener('click',e=>occupe(e.currentTarget,()=>dire('annuler')));
$('r-non').addEventListener('click',()=>$('retrait').close());
$('r-oui').addEventListener('click',e=>occupe(e.currentTarget,async()=>{const j=retrait;$('r-oui').textContent='Je le retire…';try{await dire('retirer',{id:j.id});note(`${j.nom} est retiré.`);await voir()}finally{$('r-oui').textContent='Retirer pour de bon';$('retrait').close()}}));
vider();
}
