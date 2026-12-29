// Installer Borne sur le téléphone, et relier un PC depuis l'appli en visant son code.
import { ticket } from './manette-lien.js';
export const appli = ['standalone', 'fullscreen'].some(m => matchMedia(`(display-mode:${m})`).matches) || navigator.standalone === true;
const iOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
let offre = null, change = () => {};
addEventListener('beforeinstallprompt', e => { e.preventDefault(); offre = e; change(); });
addEventListener('appinstalled', () => { offre = null; change(true); });
export const quand = fn => { change = fn; };
navigator.serviceWorker?.register('manette-hors-ligne.js', { scope: '/manette' }).catch(() => { /* navigation privée : la page marche quand même */ });
/** Le bloc « Installer » : un bouton là où le téléphone le permet, sinon les gestes à faire. */
export function installer(h, touche) {
  if (appli) return null; const li = s => h('li', { textContent: s });
  return h('section', { className: 'poser' }, h('img', { src: 'icone.png', alt: '', width: 58, height: 58 }), h('div', {}, h('h2', { textContent: 'Installer Borne' }), offre ? h('p', { textContent: 'Borne se range avec tes autres applis et s’ouvre en plein écran.' }) : h('ol', {}, iOS ? [li('Dans Safari, touche Partager.'), li('Choisis « Sur l’écran d’accueil ».'), li('Ouvre Borne depuis son icône et vise le code de ton PC.')] : [li('Dans Chrome, ouvre le menu ⋮.'), li('Choisis « Ajouter à l’écran d’accueil ».')]), offre && touche('Installer', async () => { const o = offre; offre = null; await o.prompt(); await o.userChoice; change(); })));
}
/** Un lien ou un code de Borne, rien d'autre. */
export const lire = s => { const m = /#[it][\w-]{64}$/.exec(String(s).trim()); return m && ticket(m[0]) ? m[0] : ''; };
/** Vise le code avec l'appareil photo. L'image reste sur le téléphone. */
export async function viser(video, trouve) {
  const flux = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 } }, audio: false }); let fini = false; const stop = () => { fini = true; for (const t of flux.getTracks()) t.stop(); };
  try {
    video.srcObject = flux; await video.play(); const { default: jsQR } = await import('./lien/jsqr.js'), c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true });
    (async () => { while (!fini) { if (!video.isConnected) return stop(); const w = video.videoWidth, he = video.videoHeight; if (w) { const k = Math.min(1, 800 / Math.max(w, he)); c.width = w * k; c.height = he * k; x.drawImage(video, 0, 0, c.width, c.height); const r = jsQR(x.getImageData(0, 0, c.width, c.height).data, c.width, c.height, { inversionAttempts: 'dontInvert' }), l = r && lire(r.data); if (l && !fini) { stop(); return trouve(l); } } await new Promise(ok => setTimeout(ok, 120)); } })();
  } catch (e) { stop(); throw e; } return stop;
}
