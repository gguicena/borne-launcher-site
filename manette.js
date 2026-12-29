// La page du téléphone : rejoindre une partie avec un lien, ou jouer sur son propre PC. Rien n'est envoyé au site.
import { Relais, ticket } from './manette-lien.js';
import { Tactile, STYLES, styleFor, keep } from './manette-tactile.js';
import { bilan, peer, settled, stereo } from './lien/rtc.js';
import { appli, installer, lire, quand, viser } from './manette-appli.js';
import { padState, padOrders, REST } from './lien/manette.js';
const $ = s => document.querySelector(s), video = $('#ecran'), son = $('#son'), clean = (s, n) => String(s ?? '').slice(0, n), text = (s, n = 80) => clean(s, n).trim();
const key = keep.get('telCle') || (() => { const k = Relais.cle(); keep.set('telCle', k); return k; })();
let pcs = keep.get('telPcs', []), t = ticket(location.hash), far = new Map(), run = null, view = '', q = '', invite = null;
const h = (tag, o = {}, ...kids) => { const e = Object.assign(document.createElement(tag), o); e.append(...kids.flat().filter(Boolean)); return e; };
const touche = (label, fn, cls = '') => h('button', { type: 'button', className: 'touche ' + cls, textContent: label, onclick: fn });
const phone = () => /iPhone/.test(navigator.userAgent) ? 'iPhone' : /iPad/.test(navigator.userAgent) ? 'iPad' : /Android/.test(navigator.userAgent) ? 'Téléphone Android' : 'Navigateur';
const name = () => keep.get('telNom', '');

// ---------- Écrans ----------
function show(v, ...kids) { view = v; $('#accueil').hidden = false; $('#jeu').hidden = true; $('#carte').className = v; $('#carte').replaceChildren(...kids.flat().filter(Boolean)); }
quand(() => { if (view === 'seul' || view === 'liste' && document.activeElement?.type !== 'search') home(); });
const wait = (title, p = '', stop) => show('attente', h('div', { className: 'pieces', ariaHidden: 'true' }, h('i'), h('i'), h('i')), h('h1', { textContent: title }), p && h('p', { textContent: p }), stop && touche('Annuler', stop, 'claire'));
const sorry = (title, p, ...b) => show('attente', h('h1', { textContent: title }), h('p', { textContent: p }), b.length ? h('div', { className: 'rang' }, b) : null);
/** Relier un PC depuis l'appli : viser le code, ou coller le lien d'un ami. */
function link() {
  const v = h('video', { className: 'viseur', muted: true, playsInline: true }), p = h('p', { textContent: 'Sur ton PC : Borne, Amis, « Jouer à distance », « Relier un téléphone ». Vise le code affiché.', role: 'status' }), inp = h('input', { type: 'text', placeholder: 'Ou colle un lien ici', ariaLabel: 'Lien de Borne', autocomplete: 'off' });
  let stop = () => {}; const use = l => { stop(); t = ticket(l); begin(); }; inp.oninput = () => { inp.classList.remove('manque'); const l = lire(inp.value); if (l) use(l); }; inp.onchange = () => { if (inp.value.trim() && !lire(inp.value)) { inp.classList.add('manque'); p.textContent = 'Ce lien ne vient pas de Borne. Copie-le en entier.'; } };
  show('lier', h('h1', { textContent: 'Relier un PC' }), p, v, inp, touche('Retour', () => { stop(); home(); }, 'claire'));
  viser(v, use).then(f => { stop = f; if (view !== 'lier') f(); }).catch(() => { v.hidden = true; p.textContent = 'Je n’ai pas accès à l’appareil photo. Autorise-le dans les réglages du téléphone, ou scanne le code avec l’appli Appareil photo.'; });
}
function home() {
  if (pcs.length) return list();
  show('seul', h('h1', { textContent: 'Joue aux jeux de ton PC ici' }), h('p', { textContent: 'Le jeu tourne sur ton PC. Ton téléphone montre l’image et sert de manette.' }), touche('Relier mon PC', link, 'grosse'), installer(h, touche), h('ol', {}, h('li', {}, h('b', { textContent: 'Chez toi ou dehors. ' }), 'Relie ton téléphone une fois, puis lance les jeux de ton PC d’ici.'), h('li', {}, h('b', { textContent: 'Avec un ami. ' }), 'Il t’envoie son lien d’invitation, et tu joues avec lui.')));
}
function door() {
  const see = invite.see, who = invite.host, inp = h('input', { type: 'text', maxLength: 24, value: name(), placeholder: 'Ton pseudo', autocomplete: 'off', ariaLabel: 'Ton pseudo' }), go = v => { const n = inp.value.trim(); if (!n) { inp.focus(); inp.classList.add('manque'); return; } keep.set('telNom', n); join({ guest: true, see: v }); };
  const choice = (v, ti, d, svg) => h('button', { type: 'button', className: 'choix', onclick: () => go(v) }, Object.assign(document.createElement('span'), { className: 'dessin ' + svg }), h('span', {}, h('b', { textContent: ti }), h('small', { textContent: d })));
  show('porte', h('h1', { textContent: invite.game ? `Viens jouer à ${invite.game}` : 'Viens jouer' }), h('p', { textContent: `${who} t’invite. Ton téléphone te sert de manette.` }), h('label', {}, 'Ton pseudo', inp), see && choice(true, 'Je vois le jeu sur mon téléphone', 'Pour jouer de loin. Prends le Wi-Fi si tu peux : l’image consomme beaucoup.', 'tel'), choice(false, 'Je regarde l’écran du PC', 'Tu es à côté : ton téléphone montre seulement la manette.', 'pc'));
}
function list() {
  const box = pcs.map(p => { const f = far.get(p.id), up = f && Date.now() - f.at < 50000, games = up ? f.games.filter(g => g.name.toLowerCase().includes(q.toLowerCase())) : []; return h('section', {}, h('div', { className: 'pc' }, h('h2', { textContent: p.name }), h('span', { className: up ? 'on' : '', textContent: up ? f.busy ? `Joue à ${f.busy}` : 'Prêt' : 'Éteint, ou Borne n’est pas ouvert' }), h('button', { type: 'button', className: 'oter', textContent: 'Retirer', onclick: e => { const b = e.target; if (b.textContent === 'Retirer') { b.textContent = 'Vraiment ?'; setTimeout(() => { b.textContent = 'Retirer'; }, 3000); return; } pcs = pcs.filter(x => x !== p); keep.set('telPcs', pcs); home(); } })), up && f.games.length > 8 && h('input', { type: 'search', value: q, placeholder: 'Chercher un jeu', ariaLabel: 'Chercher un jeu', oninput: e => { q = e.target.value; const at = e.target.selectionStart; list(); const i = $('#carte input[type=search]'); i?.focus(); i?.setSelectionRange(at, at); } }), up && h('div', { className: 'jeux' }, games.map(g => h('button', { type: 'button', onclick: () => join({ host: p, game: g }) }, h('span', { className: 'img' }, h('em', { textContent: g.name }), g.app > 0 && h('img', { loading: 'lazy', alt: '', src: `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${g.app}/library_600x900.jpg`, onerror: e => e.target.remove() })), h('span', { textContent: g.name })))), up && !games.length && h('p', { textContent: 'Aucun jeu à ce nom.' })); });
  show('liste', h('h1', { textContent: 'Mes jeux' }), box, touche('Relier un autre PC', link, 'claire'), installer(h, touche));
}

// ---------- Messages du PC ----------
const relais = new Relais(key, (id, m) => {
  if (t && id === t.id && t.kind === 'i' && m.t === 'inv') {
    if (m.ok === true && !run) { clearInterval(asking); invite = { host: text(m.host, 40) || 'Ton ami', game: text(m.game), see: m.see === true }; if (view !== 'porte') door(); return; }
    if (m.ok === false && (!run || !m.x || m.x === run.x)) { clearInterval(asking); stop(); sorry('C’est fini', text(m.why, 200) || 'Cette invitation est terminée.'); } return;
  }
  const p = pcs.find(p => p.id === id) || (t?.kind === 't' && id === t.id ? { id, neuf: true } : null); if (!p && run?.id !== id) return;
  if (m.t === 'me' && p) { if (m.ok !== true) return; p.name = text(m.name, 40) || 'PC'; if (p.neuf) { delete p.neuf; pcs = [p, ...pcs]; clearInterval(asking); t = null; history.replaceState(null, '', location.pathname); } keep.set('telPcs', pcs); far.set(id, { at: Date.now(), busy: text(m.busy), games: (Array.isArray(m.games) ? m.games : []).slice(0, 600).map(g => ({ id: clean(g?.id, 80), name: text(g?.name), app: Number.isInteger(g?.app) ? g.app : 0 })).filter(g => g.id && g.name) }); if (!run && (view !== 'liste' || document.activeElement?.type !== 'search')) list(); return; }
  if (m.t === 'non' && p) { clearInterval(asking); if (p.neuf) { t = null; return sorry('Ce code a déjà servi', 'Un code marche une fois, pendant dix minutes. Affiche-en un nouveau dans Borne.'); } pcs = pcs.filter(x => x !== p); keep.set('telPcs', pcs); return home(); }
  if (!run || run.id !== id || m.x !== run.x) return;
  if (m.t === 'offer') { run.heard = true; offer(m.s).catch(() => again()); }
  if (m.t === 'step') { run.heard = true; if (m.s === 'fin') { stop(); sorry('Partie terminée', 'Le jeu est fermé sur ton PC.', touche('Mes jeux', home)); } if (m.s === 'non') { stop(); sorry('Ça n’a pas démarré', text(m.why, 200) || 'Ton PC a refusé la partie.', touche('Mes jeux', home)); } }
});
let asking; const ask = fn => { clearInterval(asking); let n = 0; const go = () => { if (n++ > 6) { clearInterval(asking); return sorry('Le PC ne répond pas', t?.kind === 'i' ? 'Demande à ton ami de laisser Borne ouvert et l’invitation active.' : 'Vérifie que Borne est ouvert dessus et que l’heure du téléphone est juste.', touche('Réessayer', () => begin())); } fn(); }; asking = setInterval(go, 4000); go(); };
const hi = () => { if (!document.hidden && !run) for (const p of pcs) relais.to(p.id, { t: 'hi', name: phone() }); };
function begin() {
  if (t?.kind === 'i') { wait('J’ouvre l’invitation'); return ask(() => relais.to(t.id, { t: 'inv', s: t.s })); }
  if (t?.kind === 't') { wait('Je relie ton téléphone', 'Garde Borne ouvert sur ton PC.'); return ask(() => relais.to(t.id, { t: 'tel', s: t.s, name: phone() })); }
  home(); hi();
}

// ---------- Partie ----------
const quality = () => keep.get('telImage', 'normale');
function join(o) {
  stop(); run = { ...o, id: o.guest ? t.id : o.host.id, x: crypto.randomUUID(), see: !o.guest || o.see }; const title = o.guest ? 'Je te branche sur la partie' : `Je lance ${o.game.name}`; if (!o.back) wait(title, o.guest ? '' : 'Ton PC prépare le jeu.', () => { const r = run; stop(); if (r) relais.to(r.id, { t: 'bye', x: r.x }); o.guest ? door() : home(); });
  const r = run; let n = 0; const go = () => { if (run !== r || r.heard || document.hidden && n) return; if (++n > 7) { stop(); return blocked(o); } relais.to(r.id, o.guest ? { t: 'inv', go: true, s: t.s, x: r.x, name: name(), see: o.see, q: quality() } : { t: 'play', x: r.x, g: o.game.id, q: quality(), m: false, v: 2 }); }; r.ask = setInterval(go, 4000); go();
  r.max = setTimeout(() => { if (run === r && !r.ever) rate(r); }, 45000);
}
/** Le téléphone cache son adresse aux sites. Avec le droit « appareil photo », Chrome la donne au PC, qui peut alors ouvrir le chemin lui-même. */
const vu = () => navigator.permissions?.query({ name: 'camera' }).then(p => p.state, () => 'prompt') ?? Promise.resolve('prompt');
const montrer = o => sorry('Encore une étape', 'Ton téléphone cache son adresse, et ton PC ne le trouve pas. Autorise l’appareil photo : je l’éteins aussitôt, rien n’est filmé. Ça permet juste aux deux de se trouver.', touche('Autoriser et réessayer', async () => { try { for (const t of (await navigator.mediaDevices.getUserMedia({ video: true })).getTracks()) t.stop(); join(o); } catch { sorry('Autorisation refusée', 'Touche le cadenas ou les réglages à côté de l’adresse du site, puis Autorisations, et autorise l’appareil photo.', touche('Réessayer', () => join(o)), touche('Retour', () => o.guest ? door() : home(), 'claire')); } }, 'grosse'), touche('Retour', () => o.guest ? door() : home(), 'claire'));
async function rate(r) { const o = r.guest ? { guest: true, see: r.see } : { host: r.host, game: r.game }, d = r.pc ? await bilan(r.pc).catch(() => '') : 'aucune offre'; if (run !== r) return; relais.to(r.id, { t: 'note', x: r.x, d: `échec ${d} réseau ${navigator.connection?.type || '?'} photo ${await vu()} ${/Android [\d.]+|iPhone OS [\d_]+/.exec(navigator.userAgent)?.[0] || ''} ${/(Chrome|Version|SamsungBrowser)\/\d+/.exec(navigator.userAgent)?.[0] || ''}` }); const p = await vu(); if (run !== r) return; stop(); p !== 'granted' ? montrer(o) : blocked(o); }
const blocked = o => sorry('La liaison ne passe pas', 'Coupe le VPN ou le bloqueur de pubs du téléphone s’il y en a un. Ce réseau peut aussi bloquer la liaison directe : ça arrive avec le Wi-Fi d’une école et certaines 4G. Mets le PC sur le partage de connexion de ton téléphone, puis réessaie.', touche('Réessayer', () => join(o)), touche('Retour', () => o.guest ? door() : home(), 'claire'));
function stop() { const r = run; run = null; if (!r) return; clearInterval(r.ask); clearTimeout(r.max); clearTimeout(r.fix); clearInterval(r.look); try { r.pc?.close(); } catch {} pad.release(); $('#menu').hidden = true; $('#jeu').hidden = true; lampe?.release?.().catch(() => {}); lampe = null; }
/** Coupure : on refait toute la liaison, le jeu reste ouvert sur le PC. */
function again() { const r = run; if (!r || r.fix) return; note('Liaison coupée, je la refais'); r.fix = setTimeout(() => { if (run !== r) return; const o = r.guest ? { guest: true, see: r.see } : { host: r.host, game: r.game }; const n = (r.tries || 0) + 1; if (n > 6) { stop(); return blocked(o); } join({ ...o, back: true }); run.tries = n; run.playing = r.playing; $('#accueil').hidden = true; $('#jeu').hidden = false; }, 2500); }
async function offer(sdp) {
  const r = run; if (!r || typeof sdp !== 'string' || sdp.length > 60000) return; if (r.pc) { if (r.pc.signalingState !== 'stable') return; } else {
    const pc = r.pc = peer(); r.look = setInterval(() => measure(r), 1000);
    pc.ondatachannel = e => { const c = e.channel; if (c.label === 'manette') { r.fast = c; return; } r.keys = c; c.onmessage = m => { let d; try { d = JSON.parse(m.data); } catch { return; } if (d?.hello !== 2) return; r.real = d.pad === true; if (r.guest) r.title = text(d.game); r.hide = d.hide === true; scene(); if (r.real && !r.told) { r.told = true; for (let i = 0; i < 3; i++) state(REST); } }; };
    pc.ontrack = e => { try { e.receiver.jitterBufferTarget = 0; } catch {} (e.track.kind === 'audio' ? son : video).srcObject = new MediaStream([e.track]); };
    pc.onconnectionstatechange = () => { if (run !== r) return; const s = pc.connectionState; if (s === 'connected') { clearTimeout(r.fix); r.fix = null; r.tries = 0; r.ever = true; clearTimeout(r.max); note(''); ready(r); } if (s === 'connected' || s === 'failed') bilan(pc).then(d => relais.to(r.id, { t: 'note', x: r.x, d })).catch(() => {}); if (!r.ever) { if (s === 'failed' && (r.bad = (r.bad || 0) + 1) > 1) rate(r); return; } if (s === 'disconnected' || s === 'failed') again(); };
  }
  await r.pc.setRemoteDescription({ type: 'offer', sdp }); const a = await r.pc.createAnswer(); await r.pc.setLocalDescription({ type: 'answer', sdp: stereo(a.sdp) }); await settled(r.pc); if (run === r) relais.to(r.id, { t: 'answer', x: r.x, s: r.pc.localDescription.sdp });
}
function ready(r) { if (r.playing) return enter(); show('attente', h('h1', { textContent: 'C’est prêt' }), h('p', { textContent: 'Tourne ton téléphone sur le côté pour une manette plus grande.' }), touche('Jouer', enter, 'grosse')); }
let lampe;
const awake = async () => { try { lampe = await navigator.wakeLock?.request('screen'); } catch { /* refusé : l'écran s'éteindra comme d'habitude */ } };
async function enter() {
  const r = run; if (!r) return; r.playing = true; $('#accueil').hidden = true; $('#jeu').hidden = false; $('#jeu').classList.toggle('vue', r.see); pad.use(keep.get('telStyle-' + (r.game?.name || r.title || ''), null) || styleFor(r.game?.name || r.title || '')); video.play().catch(() => {}); son.play().catch(() => {}); scene(); awake();
  try { if (!document.fullscreenElement) await document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }); } catch { /* iPhone : pas de plein écran pour une page */ }
}
/** Jamais d'écran vide : tant que l'image n'est pas là, on dit pourquoi. */
function voile() {
  const r = run, v = $('#voile'); if (!r?.playing) return; const lie = r.pc?.connectionState === 'connected';
  const m = !lie ? 'Liaison coupée. Je la refais, ton jeu reste ouvert.' : r.see && r.hide ? 'En attente du jeu' : r.see && !video.videoWidth ? 'L’image du PC arrive.' : ''; if (v.textContent !== m) v.textContent = m; v.hidden = !m; v.classList.toggle('plein', !lie || (r.see && r.hide));
}
setInterval(voile, 400);
function note(s) { const n = $('#note'); n.textContent = s; n.hidden = !s; }
function scene() { const r = run; if (!r) return; voile(); if (r.playing && r.guest && r.title && r.style !== r.title) { r.style = r.title; pad.use(keep.get('telStyle-' + r.title, null) || styleFor(r.title)); } }

// ---------- Manette ----------
let was = REST, sent = 0, order = 0, conv = {};
const state = s => { const f = run?.fast; if (f?.readyState === 'open' && f.bufferedAmount < 4000) f.send(`p ${++order} ${s}`); was = s; sent = performance.now(); };
const say = (...l) => { if (l.length && run?.keys?.readyState === 'open') run.keys.send(JSON.stringify(l)); };
const pad = new Tactile($('#manette'), () => push());
/** Une vraie manette reliée au téléphone passe devant celle de l'écran. */
let vraie = null;
function push() { const r = run; if (!r?.playing) return; const p = vraie || pad.pad; if (r.real) { const s = padState(p); if (s !== was) state(s); } else if (!r.guest) { const o = padOrders(p, conv); conv = o.state; say(...o.orders); } }
setInterval(() => { const r = run; if (!r?.playing) return; const g = [...(navigator.getGamepads?.() || [])].find(g => g?.mapping === 'standard'); if (g) vraie = { axes: [...g.axes], buttons: g.buttons }; else if (vraie) { vraie = null; } $('#jeu').classList.toggle('vraie', !!g); push(); if (r.real && performance.now() - sent > (was === REST ? 1000 : 60)) state(was); }, 12);

// ---------- Menu ----------
const seg = (label, l, cur, fn) => h('div', { className: 'reglage' }, h('span', { textContent: label }), h('div', { className: 'seg', role: 'group', ariaLabel: label }, l.map(([v, n]) => { const b = h('button', { type: 'button', textContent: n, onclick: () => { fn(v); menu(); } }); b.setAttribute('aria-pressed', String(v === cur)); return b; })));
const range = (label, min, max, v, fn) => h('label', { className: 'reglage' }, h('span', { textContent: label }), h('input', { type: 'range', min, max, step: .05, value: v, oninput: e => fn(+e.target.value) }));
const clear = v => { keep.set('telVoit', v); document.documentElement.style.setProperty('--voit', v); }; clear(keep.get('telVoit', .72));
function menu() {
  const r = run; if (!r) return; pad.release(); const m = $('#menu'), title = r.game?.name || r.title || 'La partie', close = () => { m.hidden = true; };
  m.replaceChildren(h('div', { className: 'boite' }, h('h2', { textContent: title }), h('p', { textContent: r.ms ? `Réponse : ${r.ms} ms.${r.see && r.px ? ` Image : ${r.px} lignes, ${r.fps} par seconde.` : ''}` : 'Mesure en cours.' }), touche('Reprendre', close, 'grosse'),
    seg('Manette', Object.entries(STYLES).map(([k, v]) => [k, v[0]]), pad.style, v => { keep.set('telStyle-' + (r.game?.name || r.title || ''), v); pad.use(v); }), range('Taille', .75, 1.2, pad.big, v => pad.size(v)), r.see && range('Touches visibles', .25, 1, keep.get('telVoit', .72), clear), navigator.vibrate && seg('Vibration', [[true, 'Oui'], [false, 'Non']], pad.buzz, v => { pad.buzz = v; keep.set('telVibre', v); }),
    r.see && seg('Image', [['legere', 'Légère'], ['normale', 'Normale'], ['haute', 'Haute']], quality(), v => { keep.set('telImage', v); say('Q ' + v); }), !r.guest && seg('Le vide de l’écran', [[false, 'Sticks'], [true, 'Souris']], !!pad.mouse, v => { pad.mouse = v ? (...l) => say(...l) : null; }), r.guest && invite?.see && seg('Le jeu', [[true, 'Sur mon téléphone'], [false, 'Sur l’écran du PC']], r.see, v => { if (v === r.see) return; close(); const old = r.playing; join({ guest: true, see: v, back: true }); run.playing = old; $('#accueil').hidden = true; $('#jeu').hidden = false; note('Je change la vue'); }),
    h('div', { className: 'rang' }, touche('Déplacer les touches', () => { close(); pad.edit = true; $('#jeu').classList.add('edite'); $('#edition').hidden = false; }, 'claire'), r.guest ? touche('Quitter la partie', () => { say('q'); setTimeout(() => { stop(); invite ? door() : home(); }, 200); }, 'claire') : [touche('Fermer le jeu', () => { say('q'); setTimeout(() => { const o = run; if (o === r) { stop(); home(); } }, 6000); close(); note('Je ferme le jeu sur ton PC'); }, 'claire'), touche('Partir, garder le jeu 3 min', () => { stop(); home(); }, 'claire')]))); m.hidden = false; m.querySelector('.grosse').focus();
}
$('#ouvre').onclick = menu; $('#fini').onclick = () => { pad.edit = false; $('#jeu').classList.remove('edite'); $('#edition').hidden = true; }; $('#range').onclick = () => pad.tidy();
async function measure(r) { if (run !== r || r.pc?.connectionState !== 'connected') return; try { for (const s of (await r.pc.getStats()).values()) { if (s.type === 'candidate-pair' && s.nominated && s.currentRoundTripTime !== undefined) r.ms = Math.max(1, Math.round(s.currentRoundTripTime * 1000)); if (s.type === 'inbound-rtp' && s.kind === 'video') { r.px = Math.min(s.frameHeight || 0, s.frameWidth || 0); r.fps = Math.round(s.framesPerSecond || 0); } } } catch {} }
document.addEventListener('visibilitychange', () => { if (document.hidden) { pad.release(); return; } relais.wake(); hi(); if (run?.playing) { awake(); video.play().catch(() => {}); son.play().catch(() => {}); if (run.pc && run.pc.connectionState !== 'connected') again(); } });
addEventListener('pagehide', () => { if (run?.guest) say('q'); }); addEventListener('hashchange', () => { t = ticket(location.hash); if (t) { stop(); begin(); } });
for (const n of ['gesturestart', 'dblclick']) document.addEventListener(n, e => { if (run?.playing) e.preventDefault(); }, { passive: false });
setInterval(hi, 20000); relais.start(); begin();
/** Pour les essais. */
export const etat = () => run && { real: run.real, ms: run.ms, px: run.px, fps: run.fps, see: run.see, conn: run.pc?.connectionState, hide: run.hide, was };
