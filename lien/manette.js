// Traduit une manette en touches et en souris. Les touches sont des positions physiques : KeyW est le Z d'un clavier français.
const BUTTONS = { 0: 'k Space', 1: 'k KeyC', 2: 'k KeyR', 3: 'k KeyE', 4: 'k KeyQ', 5: 'k KeyF', 6: 'b 2', 7: 'b 0', 8: 'k Tab', 9: 'k Escape', 10: 'k ShiftLeft', 11: 'k KeyV', 12: 'k ArrowUp', 13: 'k ArrowDown', 14: 'k ArrowLeft', 15: 'k ArrowRight' };
const DEAD = .16, WALK = .4, SPEED = 1500;
/** Compare la manette à son état d'avant et renvoie seulement ce qui a changé. now en millisecondes. */
export function padOrders(p, was, now = performance.now()) {
  const on = {}, orders = [], [lx = 0, ly = 0, rx = 0, ry = 0] = p.axes;
  for (const [i, k] of Object.entries(BUTTONS)) { const b = p.buttons[i]; if (b && (b.pressed || b.value > .35)) on[k] = 1; }
  if (ly < -WALK) on['k KeyW'] = 1; if (ly > WALK) on['k KeyS'] = 1; if (lx < -WALK) on['k KeyA'] = 1; if (lx > WALK) on['k KeyD'] = 1;
  for (const k in on) if (!was.on?.[k]) orders.push(k + ' 1'); for (const k in was.on || {}) if (!on[k]) orders.push(k + ' 0');
  // Le stick droit bouge la souris : doux près du centre, rapide au bord, et le même mouvement quel que soit l'écran.
  const dt = Math.min(50, now - (was.at ?? now)) / 1000, len = Math.hypot(rx, ry); let fx = 0, fy = 0;
  if (len > DEAD) { const f = Math.min(1, (len - DEAD) / (1 - DEAD)) ** 1.8 * SPEED * dt / len; const x = rx * f + (was.fx || 0), y = ry * f + (was.fy || 0), mx = Math.trunc(x), my = Math.trunc(y); fx = x - mx; fy = y - my; if (mx || my) orders.push(`m ${mx} ${my}`); }
  return { orders, state: { on, at: now, fx, fy } };
}
// Une vraie manette Xbox : quand le gros PC sait en créer une, on lui envoie l'état complet au lieu de touches.
const XBOX = [0x1000, 0x2000, 0x4000, 0x8000, 0x100, 0x200, 0, 0, 0x20, 0x10, 0x40, 0x80, 1, 2, 4, 8, 0x400];
const axis = v => Math.round(Math.max(-1, Math.min(1, v || 0)) * 32767), trig = b => Math.round(255 * Math.max(0, Math.min(1, b?.value ?? 0)));
/** Boutons, gâchettes et sticks d'une manette, en une ligne. Le haut du stick est positif sur une manette Xbox. */
export const padState = p => `${XBOX.reduce((n, v, i) => p.buttons[i]?.pressed ? n | v : n, 0)} ${trig(p.buttons[6])} ${trig(p.buttons[7])} ${axis(p.axes[0])} ${axis(-(p.axes[1] || 0))} ${axis(p.axes[2])} ${axis(-(p.axes[3] || 0))}`;
export const REST = '0 0 0 0 0 0 0';
