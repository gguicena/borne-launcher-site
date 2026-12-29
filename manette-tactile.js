// La manette dessinée sur l'écran. Elle se présente comme une vraie : mêmes boutons, mêmes sticks, donc le reste du code ne voit pas la différence.
const $ = s => document.querySelector(s), keep = { get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
export { keep };
// Place de chaque touche : côté, distance au côté, bord haut (h) ou bas (b), distance au bord, largeur, hauteur. L'unité grandit avec l'écran.
const COUCHE = { lt: ['g', 14, 'h', 12, 104, 48], lb: ['g', 14, 'h', 68, 104, 40], rt: ['d', 14, 'h', 12, 104, 48], rb: ['d', 14, 'h', 68, 104, 40], l3: ['g', 128, 'h', 12, 44, 44], r3: ['d', 128, 'h', 12, 44, 44], stickg: ['g', 26, 'b', 24, 144, 144], croix: ['g', 190, 'b', 14, 112, 112], faces: ['d', 18, 'b', 24, 164, 164], stickd: ['d', 196, 'b', 14, 112, 112], vue: ['c', -84, 'h', 12, 52, 34], menu: ['c', 84, 'h', 12, 52, 34] };
const DEBOUT = { lt: ['g', 12, 'h', 56, 84, 50], lb: ['g', 102, 'h', 56, 74, 50], rt: ['d', 12, 'h', 56, 84, 50], rb: ['d', 102, 'h', 56, 74, 50], l3: ['g', 10, 'b', 290, 42, 42], r3: ['d', 10, 'b', 290, 42, 42], stickg: ['g', 16, 'b', 30, 144, 144], croix: ['g', 56, 'b', 196, 112, 112], faces: ['d', 14, 'b', 24, 160, 160], stickd: ['d', 56, 'b', 196, 112, 112], vue: ['c', -84, 'h', 12, 52, 34], menu: ['c', 84, 'h', 12, 52, 34] };
const N = { a: 0, b: 1, x: 2, y: 3, lb: 4, rb: 5, lt: 6, rt: 7, vue: 8, menu: 9, l3: 10, r3: 11, haut: 12, bas: 13, gauche: 14, droite: 15 };
export const STYLES = { normale: ['Normale', {}], foot: ['Foot', { a: 'Passe', b: 'Tir', x: 'Centre', y: 'Profondeur', rt: 'Sprint', lb: 'Changer', rb: 'Finesse', lt: 'Protéger' }], action: ['Action', { lt: 'Viser', rt: 'Tirer' }] };
/** Un jeu de foot reçoit tout de suite la bonne manette. */
export const styleFor = game => /\bfc ?2\d\b|fifa|football|efootball|\bpes\b|soccer/i.test(game) ? 'foot' : /\bgta\b|grand theft|call of duty|fortnite|cyberpunk|red dead|far cry/i.test(game) ? 'action' : 'normale';
const LET = { lt: 'LT', rt: 'RT', lb: 'LB', rb: 'RB', l3: 'L3', r3: 'R3', a: 'A', b: 'B', x: 'X', y: 'Y' }, SAY = { vue: 'Select', menu: 'Start', croix: 'Croix' };
const el = (c, t = '') => { const d = document.createElement('div'); d.className = c; if (t) d.textContent = t; return d; };

export class Tactile {
  constructor(root, changed) {
    this.root = root; this.changed = changed; this.style = 'normale'; this.big = keep.get('telTaille', 1); this.moved = keep.get('telPlaces', {}); this.buzz = keep.get('telVibre', true); this.fingers = new Map(); this.lock = false; this.edit = false; this.parts = {}; this.reset();
    for (const id of Object.keys(COUCHE)) { const e = this.parts[id] = el('p-' + id); e.dataset.part = id; root.append(e); }
    for (const id of ['lt', 'lb', 'rt', 'rb', 'l3', 'r3', 'vue', 'menu']) { const e = this.parts[id]; e.classList.add('t'); e.dataset.b = id; e.append(el('n', LET[id] || ''), el('q')); if (SAY[id]) { e.setAttribute('aria-label', SAY[id]); e.classList.add('petit'); } }
    for (const id of ['y', 'x', 'b', 'a']) { const e = el('t rond f-' + id); e.dataset.b = id; e.append(el('n', LET[id]), el('q')); this.parts.faces.append(e); }
    this.parts.croix.dataset.croix = '1'; for (const d of ['haut', 'droite', 'bas', 'gauche']) { const e = el('br br-' + d); e.dataset.d = d; this.parts.croix.append(e); }
    for (const id of ['stickg', 'stickd']) { this.parts[id].dataset.stick = id; this.parts[id].append(el('boule')); }
    root.addEventListener('pointerdown', e => this.down(e)); root.addEventListener('pointermove', e => this.move(e)); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) root.addEventListener(n, e => this.up(e));
    root.addEventListener('contextmenu', e => e.preventDefault()); addEventListener('resize', () => this.place()); this.place();
  }
  reset() { this.pad = { axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) }; }
  get debout() { return innerHeight > innerWidth; }
  slot() { return `${this.style}-${this.debout ? 'debout' : 'couche'}`; }
  use(style) { this.style = Object.hasOwn(STYLES, style) ? style : 'normale'; const n = STYLES[this.style][1]; for (const e of this.root.querySelectorAll('[data-b]')) { const q = n[e.dataset.b] || ''; e.querySelector('.q').textContent = q; e.classList.toggle('mot', !!q); } this.root.dataset.style = this.style; this.place(); }
  place() {
    const up = this.debout, L = up ? DEBOUT : COUCHE, k = (up ? Math.min(innerWidth / 390, innerHeight / 700) : Math.min(innerHeight / 390, innerWidth / 800)) * this.big, m = this.moved[this.slot()] || {}; this.k = k; this.root.style.setProperty('--k', k + 'px');
    for (const [id, [c, x, v, y, w, h]] of Object.entries(L)) { const s = this.parts[id].style, [dx, dy] = m[id] || [0, 0]; s.width = w * k + 'px'; s.height = h * k + 'px'; s.left = s.right = s.top = s.bottom = 'auto'; if (c === 'g') s.left = `calc(${x * k}px + env(safe-area-inset-left))`; if (c === 'd') s.right = `calc(${x * k}px + env(safe-area-inset-right))`; if (c === 'c') s.left = `calc(50% + ${(x - w / 2) * k}px)`; s[v === 'h' ? 'top' : 'bottom'] = `calc(${y * k}px + env(safe-area-inset-${v === 'h' ? 'top' : 'bottom'}))`; s.transform = `translate(${dx * innerWidth}px,${dy * innerHeight}px)`; }
  }
  set(id, on) { const b = this.pad.buttons[N[id]]; if (!b || b.pressed === on) return; b.pressed = on; b.value = +on; const e = this.root.querySelector(`[data-b="${id}"],[data-d="${id}"]`); e?.classList.toggle('on', on); if (on && this.buzz) navigator.vibrate?.(9); this.dirty = true; }
  /** Deux doigts peuvent tenir la même touche : elle ne se relâche qu'au dernier. */
  recount() { const on = new Set(this.lock ? ['rt'] : []); for (const f of this.fingers.values()) for (const b of f.on || []) on.add(b); for (const id in N) this.set(id, on.has(id)); if (this.dirty) { this.dirty = false; this.changed(); } }
  stick(f, e) {
    const r = f.r, dx = e.clientX - f.x, dy = e.clientY - f.y, len = Math.hypot(dx, dy), s = len > r ? r / len : 1, x = dx * s, y = dy * s, i = f.stick === 'stickd' ? 2 : 0;
    // Le pouce qui sort du cercle entraîne le stick avec lui : on ne le perd jamais.
    if (f.free && len > r * 1.5) { f.x = e.clientX - dx / len * r * 1.5; f.y = e.clientY - dy / len * r * 1.5; }
    const n = Math.min(1, len / r), v = n < .09 ? 0 : (n - .09) / .91; this.pad.axes[i] = len ? dx / len * v : 0; this.pad.axes[i + 1] = len ? dy / len * v : 0; this.parts[f.stick].firstChild.style.transform = `translate(${x}px,${y}px)`; this.changed();
  }
  croix(e) { const r = this.parts.croix.getBoundingClientRect(), x = (e.clientX - r.left - r.width / 2) / r.width, y = (e.clientY - r.top - r.height / 2) / r.height, l = Math.hypot(x, y); if (l < .1) return []; const o = []; if (x / l > .38) o.push('droite'); if (x / l < -.38) o.push('gauche'); if (y / l > .38) o.push('bas'); if (y / l < -.38) o.push('haut'); return o; }
  down(e) {
    e.preventDefault(); const t = e.target; if (this.edit) return this.grab(e); try { this.root.setPointerCapture(e.pointerId); } catch {}
    const b = t.closest('[data-b]')?.dataset.b, st = t.closest('[data-stick]')?.dataset.stick, f = {};
    if (b) { f.on = [b]; f.slide = 'axby'.includes(b); if (b === 'rt' && this.style === 'foot') { const n = performance.now(); if (this.lock) this.lock = false; else if (n - (this.tap || 0) < 300) this.lock = true; this.tap = n; this.parts.rt.classList.toggle('garde', this.lock); } }
    else if (t.closest('[data-croix]')) { f.croix = true; f.on = this.croix(e); }
    else {
      // Le vide sert aussi : à gauche on marche, à droite on regarde, là où le pouce se pose.
      const side = st || (this.mouse ? '' : e.clientX < innerWidth / 2 ? 'stickg' : 'stickd'); if (side) { if ([...this.fingers.values()].some(o => o.stick === side)) return; const r = this.parts[side].getBoundingClientRect(); Object.assign(f, { stick: side, free: !st, r: r.width * .42, x: st ? r.left + r.width / 2 : e.clientX, y: st ? r.top + r.height / 2 : e.clientY }); this.parts[side].classList.add('on'); } else Object.assign(f, { mouse: true, x: e.clientX, y: e.clientY, at: performance.now(), far: 0 });
    }
    this.fingers.set(e.pointerId, f); if (f.stick) this.stick(f, e); this.recount();
  }
  move(e) {
    if (this.drag) return this.pull(e); const f = this.fingers.get(e.pointerId); if (!f) return;
    if (f.stick) return this.stick(f, e); if (f.croix) { f.on = this.croix(e); return this.recount(); }
    if (f.mouse) { const x = Math.round((e.clientX - f.x) * 1.8), y = Math.round((e.clientY - f.y) * 1.8); if (x || y) { f.far += Math.abs(x) + Math.abs(y); f.x = e.clientX; f.y = e.clientY; this.mouse(`m ${x} ${y}`); } return; }
    // Glisser de A à B sans lever le doigt : la touche suivante prend le relais.
    if (f.slide) { const b = document.elementFromPoint(e.clientX, e.clientY)?.closest('.rond[data-b]')?.dataset.b; if (b && b !== f.on[0]) { f.on = [b]; this.recount(); } }
  }
  up(e) {
    if (this.drag?.id === e.pointerId) { this.drag = null; keep.set('telPlaces', this.moved); return; } const f = this.fingers.get(e.pointerId); if (!f) return; this.fingers.delete(e.pointerId);
    if (f.stick) { const i = f.stick === 'stickd' ? 2 : 0; this.pad.axes[i] = this.pad.axes[i + 1] = 0; this.parts[f.stick].classList.remove('on'); this.parts[f.stick].firstChild.style.transform = ''; this.changed(); }
    if (f.mouse && f.far < 12 && performance.now() - f.at < 350) this.mouse?.('b 0 1', 'b 0 0'); this.recount();
  }
  release() { this.fingers.clear(); this.lock = false; this.parts.rt.classList.remove('garde'); for (const s of ['stickg', 'stickd']) { this.parts[s].classList.remove('on'); this.parts[s].firstChild.style.transform = ''; } this.pad.axes.fill(0); this.recount(); }
  // ---------- Déplacer les touches ----------
  grab(e) { const p = e.target.closest('[data-part]')?.dataset.part; if (!p) return; const o = ((this.moved[this.slot()] ||= {})[p] ||= [0, 0]); this.drag = { id: e.pointerId, p, x: e.clientX, y: e.clientY, o: [...o] }; try { this.root.setPointerCapture(e.pointerId); } catch {} }
  pull(e) { const d = this.drag; if (d.id !== e.pointerId) return; const r = this.parts[d.p].getBoundingClientRect(), o = this.moved[this.slot()][d.p], nx = d.o[0] + (e.clientX - d.x) / innerWidth, ny = d.o[1] + (e.clientY - d.y) / innerHeight, l = r.left + (nx - o[0]) * innerWidth, t = r.top + (ny - o[1]) * innerHeight; if (l >= 0 && l + r.width <= innerWidth) o[0] = nx; if (t >= 0 && t + r.height <= innerHeight) o[1] = ny; this.place(); }
  tidy() { delete this.moved[this.slot()]; keep.set('telPlaces', this.moved); this.place(); }
  size(v) { this.big = v; keep.set('telTaille', v); this.place(); }
}
