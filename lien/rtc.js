// Liaison directe entre deux PC, commune aux deux fenêtres du jeu à distance.
export const peer = () => new RTCPeerConnection({ bundlePolicy: 'max-bundle', iceCandidatePoolSize: 1, iceServers: [{ urls: ['stun:stun.cloudflare.com:3478', 'stun:stun.l.google.com:19302', 'stun:stun.nextcloud.com:3478'] }] });
/** Attend l'adresse Internet de ce PC : sans elle, deux maisons différentes ne se trouvent pas. Sept secondes au plus ; deux PC de la même maison se trouvent avant. */
export const settled = pc => new Promise(ok => {
  const has = () => / typ srflx /.test(pc.localDescription?.sdp || ''), end = () => { clearTimeout(max); clearInterval(look); ok(); }; let seen = 0;
  const max = setTimeout(end, 7000), look = setInterval(() => { if (pc.iceGatheringState === 'complete' || /^(connected|completed)$/.test(pc.iceConnectionState) || (has() && ++seen > 3)) end(); }, 60);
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
