// Liaison directe entre deux PC, commune aux deux fenêtres du jeu à distance.
/** « plus » : le relais Internet du gros PC, quand la personne en a réglé un. Il ne sert que si le chemin direct échoue. */
export const peer = (plus = []) => new RTCPeerConnection({ bundlePolicy: 'max-bundle', iceCandidatePoolSize: 1, iceServers: [{ urls: ['stun:stun.cloudflare.com:3478', 'stun:stun.l.google.com:19302', 'stun:stun.nextcloud.com:3478'] }, ...plus] });
/** Attend l'adresse Internet de ce PC : sans elle, deux maisons différentes ne se trouvent pas. Sept secondes au plus ; deux PC de la même maison se trouvent avant. */
export const settled = (pc, relais) => new Promise(ok => {
  const has = () => / typ srflx /.test(pc.localDescription?.sdp || ''), end = () => { clearTimeout(max); clearInterval(look); ok(); }; let seen = 0;
  const max = setTimeout(end, 7000), look = setInterval(() => { if (pc.iceGatheringState === 'complete' || /^(connected|completed)$/.test(pc.iceConnectionState) || (has() && ++seen > (relais && !/ typ relay /.test(pc.localDescription?.sdp || '') ? 45 : 8))) end(); }, 60);
});
/** Demande vraiment une place au relais. Une valeur fausse ou un relais muet donne une erreur lisible. */
export const essai = ice => new Promise((ok, non) => {
  const pc = new RTCPeerConnection({ iceServers: ice, iceTransportPolicy: 'relay' }); let refus = false; const fin = (f, v) => { clearTimeout(max); pc.close(); f(v); };
  const rate = () => fin(non, new Error(refus ? 'Le relais refuse ces valeurs. Recopie le nom et le mot de passe.' : 'Le relais ne répond pas. Vérifie l’adresse, ou réessaie plus tard.')), max = setTimeout(rate, 12000);
  pc.onicecandidateerror = e => { if ((e.errorCode === 401 || e.errorCode === 403) && !refus) { refus = true; setTimeout(rate, 1500); } }; pc.onicecandidate = e => { if (/ typ relay /.test(e.candidate?.candidate || '')) fin(ok, true); else if (!e.candidate) rate(); };
  pc.createDataChannel('x'); pc.createOffer().then(o => pc.setLocalDescription(o)).catch(rate);
});
/** H.264 « High » d'abord : c'est la carte graphique qui l'encode, et il tient. H.265 est plus net sur le papier, mais il a lâché en pleine partie pendant les essais à travers Internet. */
export const rank = c => { const m = c.mimeType.toLowerCase(), f = c.sdpFmtpLine || '', one = /packetization-mode=1/.test(f); return m === 'video/h265' ? 3 : m === 'video/h264' ? (one ? 0 : 4) + (/profile-level-id=64/i.test(f) ? 0 : /profile-level-id=4d/i.test(f) ? 1 : 2) : 9; };
/** Hauteur d'image que ce débit sait garder nette. Laissé seul, Chromium descend jusqu'à 340 lignes à la moindre perte. */
export const tall = (bps, fps = 60) => { const b = bps * 60 / Math.max(30, fps); return b > 5e6 ? 4320 : b > 3.2e6 ? 900 : b > 1.6e6 ? 720 : b > .8e6 ? 540 : 432; };
const fmtp = (sdp, kind, want, add) => { let on = false; const pts = new Set(); for (const l of sdp.split('\r\n')) { if (l.startsWith('m=')) on = l.startsWith('m=' + kind); const m = on && /^a=rtpmap:(\d+) ([\w-]+)\//.exec(l); if (m && want.test(m[2])) pts.add(m[1]); } return sdp.split('\r\n').map(l => { const m = /^a=fmtp:(\d+) /.exec(l); return m && pts.has(m[1]) ? `${l};${add}` : l; }).join('\r\n'); };
/** Débit de départ : sans lui, l'image reste floue les premières secondes. */
export const fast = (sdp, kbps, least = 0) => fmtp(sdp, 'video', /^(H264|H265|VP9|AV1)$/i, `x-google-start-bitrate=${kbps}${least ? `;x-google-min-bitrate=${least}` : ''}`);
/** Le son du jeu en stéréo et de bonne qualité ; sinon il arrive comme un appel téléphonique. */
export const stereo = sdp => /;stereo=1/.test(sdp) ? sdp : fmtp(sdp, 'audio', /^opus$/i, 'stereo=1;sprop-stereo=1;maxaveragebitrate=192000');
/** Le chemin retenu : sa sorte, son réseau, et si les deux sont sur le même réseau de la maison. */
const choix = l => { const p = l.find(q => q.type === 'candidate-pair' && q.nominated && q.state === 'succeeded') || l.find(q => q.type === 'candidate-pair' && q.nominated); if (!p) return ''; const a = l.find(q => q.id === p.localCandidateId), b = l.find(q => q.id === p.remoteCandidateId), adr = q => q?.address || q?.ip || '', net = q => { const s = adr(q); return !s || s.endsWith('.local') ? '' : s.includes(':') ? s.split(':').slice(0, 4).join(':') : s.split('.').slice(0, 3).join('.'); }; return ` chemin ${a?.candidateType || '?'}${adr(a).includes(':') ? '-6' : ''}>${b?.candidateType || '?'}${adr(b).includes(':') ? '-6' : ''}${a?.networkType ? ' ' + a.networkType : ''}${net(a) && net(a) === net(b) ? ' même réseau' : ''}`; };
/** Les deux appareils sortent-ils par la même box ? C'est ce qui sépare un souci de Wi-Fi d'un téléphone branché ailleurs. */
const box = l => { const pub = t => l.filter(q => q.type === t && q.candidateType === 'srflx').map(q => q.address || q.ip || '').filter(a => /^\d+\./.test(a)), a = pub('local-candidate'), b = pub('remote-candidate'); return a.length && b.length ? (a.some(x => b.includes(x)) ? ' même box' : ' autre box') : ''; };
/** État d'une liaison en une ligne, sans aucune adresse : combien de chemins de chaque sorte, et ce qui passe dans chaque sens. */
export const bilan = async pc => {
  const l = [...(await pc.getStats()).values()], sorte = q => { const a = q.address || q.ip || ''; return `${q.candidateType}${!a || a.endsWith('.local') ? '-caché' : a.includes(':') ? '-6' : ''}${q.protocol === 'tcp' ? '-tcp' : ''}`; }, group = t => { const n = {}; for (const q of l) if (q.type === t) n[sorte(q)] = (n[sorte(q)] || 0) + 1; return Object.entries(n).map(([k, v]) => `${k}:${v}`).join(' ') || 'rien'; };
  const p = l.filter(q => q.type === 'candidate-pair'), sum = k => p.reduce((n, q) => n + (q[k] || 0), 0), v = l.find(q => /bound-rtp$/.test(q.type) && q.kind === 'video');
  return `${pc.connectionState}/${pc.iceConnectionState} ici[${group('local-candidate')}] là-bas[${group('remote-candidate')}] demandes ${sum('requestsSent')} réponses ${sum('responsesReceived')} reçues ${sum('requestsReceived')}${choix(l)}${box(l)}${v ? ` image ${v.framesEncoded ?? v.framesDecoded ?? 0}` : ''}`;
};
