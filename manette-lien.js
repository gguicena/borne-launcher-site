// Messages chiffrés entre ce téléphone et le PC, portés par les mêmes relais publics que Borne. L'image et la manette, elles, passent en direct.
import { secp256k1, schnorr } from './lien/curves-secp256k1.js';
const RELAYS = ['wss://relay.primal.net', 'wss://nos.lol', 'wss://nostr.mom', 'wss://relay.damus.io', 'wss://relay.snort.social'], LIVE = 27313;
const enc = new TextEncoder(), hex = b => Array.from(b, v => v.toString(16).padStart(2, '0')).join(''), b64 = b => { let s = ''; for (const v of b) s += String.fromCharCode(v); return btoa(s); }, un64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
/** Lit ce qui suit le # : la clé du PC et le secret de l'invitation. */
export function ticket(hash) { const m = /^#([it])([\w-]{64})$/.exec(hash); if (!m) return null; const b = un64(m[2].replaceAll('-', '+').replaceAll('_', '/')); return { kind: m[1], id: hex(b.subarray(0, 32)), s: b64(b.subarray(32)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '') }; }
export class Relais {
  constructor(key, on) { this.key = key; this.me = hex(schnorr.getPublicKey(key)); this.on = on; this.socks = new Map(); this.seen = new Set(); this.keys = new Map(); this.wait = []; }
  static cle() { return hex(secp256k1.utils.randomPrivateKey()); }
  get ready() { return [...this.socks.values()].some(s => s.readyState === 1); }
  start() { for (const u of RELAYS) this.open(u, 1500); }
  open(u, ms) {
    const old = this.socks.get(u); if (old && old.readyState < 2) return; let ws; try { ws = new WebSocket(u); } catch { return; } this.socks.set(u, ws);
    ws.onopen = () => { ms = 1500; ws.send(JSON.stringify(['REQ', 'tel', { kinds: [LIVE], '#p': [this.me], since: Math.floor(Date.now() / 1000) - 20 }])); for (const w of this.wait) if (Date.now() - w.at < 15000) ws.send(w.e); };
    ws.onmessage = async m => { let a; try { a = JSON.parse(m.data); } catch { return; } const e = a[0] === 'EVENT' && a[2]; if (!e || e.kind !== LIVE || this.seen.has(e.id) || Math.abs(Date.now() / 1000 - e.created_at) > 90) return; this.seen.add(e.id); try { const b = un64(e.content), k = await this.secret(e.pubkey), d = new Uint8Array(b.length - 12); d.set(b.subarray(28)); d.set(b.subarray(12, 28), b.length - 28); const o = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.subarray(0, 12) }, k, d))); if (o && typeof o === 'object') this.on(e.pubkey, o); } catch { /* pas pour nous, ou abîmé */ } };
    ws.onclose = () => { if (this.socks.get(u) === ws) setTimeout(() => { if (this.socks.get(u) === ws) this.open(u, Math.min(ms * 2, 60000)); }, ms); };
  }
  /** Le téléphone coupe tout quand l'écran s'éteint : au retour, on rouvre sans attendre. */
  wake() { for (const [u, s] of this.socks) if (s.readyState > 1) this.open(u, 1500); }
  async secret(pub) { if (!this.keys.has(pub)) { const k = await crypto.subtle.importKey('raw', secp256k1.getSharedSecret(this.key, '02' + pub).slice(1, 33), 'HKDF', false, ['deriveKey']); this.keys.set(pub, await crypto.subtle.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt: enc.encode('borne-amis'), info: enc.encode('v1') }, k, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'])); } return this.keys.get(pub); }
  async to(id, msg) {
    const iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await this.secret(id), enc.encode(JSON.stringify(msg)))), n = c.length - 16, out = new Uint8Array(12 + c.length); out.set(iv); out.set(c.subarray(n), 12); out.set(c.subarray(0, n), 28);
    const e = { pubkey: this.me, created_at: Math.floor(Date.now() / 1000), kind: LIVE, tags: [['p', id]], content: b64(out) }; e.id = hex(new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(JSON.stringify([0, e.pubkey, e.created_at, e.kind, e.tags, e.content]))))); e.sig = hex(schnorr.sign(e.id, this.key));
    const s = JSON.stringify(['EVENT', e]); this.wait = [...this.wait.filter(w => Date.now() - w.at < 15000), { e: s, at: Date.now() }]; for (const w of this.socks.values()) if (w.readyState === 1) w.send(s);
  }
}
