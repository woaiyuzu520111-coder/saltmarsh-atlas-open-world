// Drawing the island: sea, shore, river, biome washes, roads, fields,
// forests and the hand-built landmarks. Everything is canvas shapes —
// no images, so the game plays offline from its own files.

import { WORLD, BIOMES, ROADS, RIVER, shoreX, roadPoints, landmark } from './world-data.js';

const TAU = Math.PI * 2;

export function drawSea(ctx, cam, t) {
  const grad = ctx.createLinearGradient(cam.x, 0, cam.x + 900, 0);
  grad.addColorStop(0, '#1d5f7a');
  grad.addColorStop(0.55, '#2a7d9c');
  grad.addColorStop(1, '#57a8b8');
  ctx.fillStyle = grad;
  ctx.fillRect(cam.x - 60, cam.y - 60, cam.w + 120, cam.h + 120);
  // Slow foam arcs drifting toward the shore.
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 2.5;
  for (let i = 0; i < 26; i++) {
    const y = cam.y + ((i * 173 + t * 14) % (cam.h + 160)) - 80;
    const x = shoreX(y) - 40 - (i % 5) * 55 + Math.sin(t * 0.7 + i) * 12;
    if (x < cam.x - 80 || x > cam.x + cam.w + 80) continue;
    ctx.beginPath();
    ctx.arc(x, y, 26 + (i % 3) * 10, Math.PI * 0.15, Math.PI * 0.85);
    ctx.stroke();
  }
  // Sun glitter further out.
  ctx.fillStyle = 'rgba(255,244,190,0.5)';
  for (let i = 0; i < 40; i++) {
    const x = cam.x + ((i * 331) % Math.max(1, cam.w));
    const y = cam.y + ((i * 197 + Math.sin(t + i) * 8) % Math.max(1, cam.h));
    if (x > shoreX(y) - 90) continue;
    ctx.fillRect(x, y, 14, 2.4);
  }
}

export function drawLand(ctx, cam, props) {
  // The island silhouette: one path down the shore, around the world edge.
  ctx.beginPath();
  ctx.moveTo(shoreX(-80), -80);
  for (let y = -80; y <= WORLD.h + 80; y += 40) ctx.lineTo(shoreX(y), y);
  ctx.lineTo(WORLD.w + 80, WORLD.h + 80);
  ctx.lineTo(WORLD.w + 80, -80);
  ctx.closePath();
  ctx.fillStyle = '#86b364';
  ctx.fill();
  ctx.save();
  ctx.clip();

  for (const b of BIOMES) {
    const g = ctx.createRadialGradient(b.x, b.y, b.r * 0.15, b.x, b.y, b.r);
    g.addColorStop(0, b.c);
    g.addColorStop(1, b.c + '00');
    ctx.fillStyle = g;
    ctx.fillRect(b.x - b.r, b.y - b.r, b.r * 2, b.r * 2);
  }
  // Sandy beach hugging the waterline.
  ctx.beginPath();
  for (let y = -80; y <= WORLD.h + 80; y += 40) {
    const x = shoreX(y);
    if (y === -80) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.strokeStyle = '#ecd9a0';
  ctx.lineWidth = 54;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 5;
  ctx.stroke();

  // Farm fields with plough stripes.
  for (const f of props.fields) {
    if (!near(cam, f.x, f.y, 420)) continue;
    ctx.save();
    ctx.translate(f.x, f.y); ctx.rotate(f.a);
    ctx.fillStyle = f.c;
    roundRect(ctx, -f.w / 2, -f.h / 2, f.w, f.h, 14); ctx.fill();
    ctx.strokeStyle = 'rgba(90,70,30,0.25)'; ctx.lineWidth = 3;
    for (let x = -f.w / 2 + 14; x < f.w / 2; x += 22) {
      ctx.beginPath(); ctx.moveTo(x, -f.h / 2 + 6); ctx.lineTo(x, f.h / 2 - 6); ctx.stroke();
    }
    ctx.restore();
  }

  drawRiver(ctx);
  drawRoads(ctx);

  // Ground texture: grass strokes, flowers, shells.
  ctx.strokeStyle = 'rgba(46,94,44,0.55)';
  ctx.lineWidth = 2;
  for (const g of props.grass) {
    if (!near(cam, g.x, g.y, 30)) continue;
    ctx.beginPath();
    ctx.moveTo(g.x, g.y);
    ctx.lineTo(g.x + Math.cos(g.a) * 7, g.y - 9);
    ctx.moveTo(g.x + 4, g.y);
    ctx.lineTo(g.x + 4 + Math.sin(g.a) * 6, g.y - 8);
    ctx.stroke();
  }
  for (const f of props.flowers) {
    if (!near(cam, f.x, f.y, 30)) continue;
    ctx.fillStyle = f.c;
    ctx.beginPath(); ctx.arc(f.x, f.y, 3.4, 0, TAU); ctx.fill();
    ctx.fillStyle = '#e8a13a';
    ctx.beginPath(); ctx.arc(f.x, f.y, 1.5, 0, TAU); ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,250,238,0.9)';
  for (const s of props.shells) {
    if (!near(cam, s.x, s.y, 30)) continue;
    ctx.beginPath(); ctx.ellipse(s.x, s.y, 5, 3.4, s.a, 0, TAU); ctx.fill();
  }
  ctx.restore();
}

function drawRiver(ctx) {
  const path = () => {
    ctx.beginPath();
    ctx.moveTo(RIVER[0][0], RIVER[0][1]);
    for (let i = 1; i < RIVER.length - 1; i++) {
      const mx = (RIVER[i][0] + RIVER[i + 1][0]) / 2;
      const my = (RIVER[i][1] + RIVER[i + 1][1]) / 2;
      ctx.quadraticCurveTo(RIVER[i][0], RIVER[i][1], mx, my);
    }
    ctx.lineTo(RIVER[RIVER.length - 1][0], RIVER[RIVER.length - 1][1]);
  };
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  path(); ctx.strokeStyle = '#d9c98d'; ctx.lineWidth = 86; ctx.stroke();
  path(); ctx.strokeStyle = '#3f8fb5'; ctx.lineWidth = 66; ctx.stroke();
  path(); ctx.strokeStyle = 'rgba(190,230,245,0.55)'; ctx.lineWidth = 22; ctx.stroke();
}

function drawRoads(ctx) {
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const [a, b] of ROADS) {
    const pts = roadPoints(a, b);
    const trace = () => {
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (const p of pts) ctx.lineTo(p[0], p[1]);
    };
    trace(); ctx.strokeStyle = 'rgba(120,92,52,0.35)'; ctx.lineWidth = 40; ctx.stroke();
    trace(); ctx.strokeStyle = '#dec493'; ctx.lineWidth = 32; ctx.stroke();
    trace(); ctx.strokeStyle = 'rgba(255,248,220,0.5)'; ctx.lineWidth = 4;
    ctx.setLineDash([16, 22]); ctx.stroke(); ctx.setLineDash([]);
  }
}

// The quest route: a dotted lantern-lit line from the player to the goal.
export function drawRoute(ctx, from, to, t) {
  ctx.save();
  ctx.lineCap = 'round';
  // A dark underlay first, so the gold dots read on pale roads and sand.
  for (const [style, width] of [['rgba(90,58,10,0.55)', 10], ['rgba(255,196,64,0.98)', 6]]) {
    ctx.strokeStyle = style;
    ctx.lineWidth = width;
    ctx.setLineDash([2, 19]);
    ctx.lineDashOffset = -t * 46;
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    const mx2 = (from.x + to.x) / 2, my2 = Math.min(from.y, to.y) - 130;
    ctx.quadraticCurveTo(mx2, my2, to.x, to.y);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(255,196,64,0.95)';
  ctx.lineWidth = 5;
  ctx.setLineDash([2, 20]);
  ctx.lineDashOffset = -t * 46;
  ctx.beginPath();
  ctx.moveTo(from.x, from.y);
  const mx = (from.x + to.x) / 2, my = Math.min(from.y, to.y) - 130;
  ctx.quadraticCurveTo(mx, my, to.x, to.y);
  ctx.stroke();
  ctx.setLineDash([]);
  // Beacon of light standing over the objective.
  const g = ctx.createLinearGradient(to.x, to.y - 240, to.x, to.y);
  g.addColorStop(0, 'rgba(255,214,90,0)');
  g.addColorStop(1, 'rgba(255,214,90,0.5)');
  ctx.fillStyle = g;
  ctx.fillRect(to.x - 17, to.y - 240, 34, 240);
  ctx.fillStyle = '#ffd65a';
  ctx.beginPath(); ctx.arc(to.x, to.y - 8 + Math.sin(t * 2.4) * 6, 10, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#fff3c4'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(to.x, to.y, 26 + Math.sin(t * 2.4) * 5, 0, TAU); ctx.stroke();
  ctx.restore();
}

export function drawProps(ctx, cam, props, t, night = 0) {
  const sorted = [];
  for (const h of props.houses) if (near(cam, h.x, h.y, 260)) sorted.push([h.y, () => drawHouse(ctx, h, night)]);
  for (const p of props.pines) if (near(cam, p.x, p.y, 120)) sorted.push([p.y, () => drawPine(ctx, p)]);
  for (const o of props.oaks) if (near(cam, o.x, o.y, 140)) sorted.push([o.y, () => drawOak(ctx, o, t)]);
  for (const r of props.rocks) if (near(cam, r.x, r.y, 90)) sorted.push([r.y, () => drawRock(ctx, r)]);
  for (const c of props.cacti) if (near(cam, c.x, c.y, 90)) sorted.push([c.y, () => drawCactus(ctx, c)]);
  sorted.sort((a, b) => a[0] - b[0]);
  for (const [, fn] of sorted) fn();
}

function shadow(ctx, x, y, rx, ry) {
  ctx.fillStyle = 'rgba(24,44,30,0.28)';
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU); ctx.fill();
}
function drawPine(ctx, p) {
  shadow(ctx, p.x + 8, p.y + 4, 26 * p.s, 9 * p.s);
  ctx.fillStyle = '#6b4a2f';
  ctx.fillRect(p.x - 4 * p.s, p.y - 16 * p.s, 8 * p.s, 18 * p.s);
  const greens = p.snow ? ['#3d6b5e', '#4c8272', '#5f9a86'] : ['#2f6038', '#3c7a44', '#4c9455'];
  for (let i = 0; i < 3; i++) {
    const w = (44 - i * 11) * p.s, top = p.y - (34 + i * 30) * p.s;
    ctx.fillStyle = greens[i];
    ctx.beginPath();
    ctx.moveTo(p.x - w / 2, top + 34 * p.s);
    ctx.lineTo(p.x, top);
    ctx.lineTo(p.x + w / 2, top + 34 * p.s);
    ctx.closePath(); ctx.fill();
    if (p.snow) {
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.beginPath();
      ctx.moveTo(p.x - w * 0.22, top + 15 * p.s);
      ctx.lineTo(p.x, top);
      ctx.lineTo(p.x + w * 0.22, top + 15 * p.s);
      ctx.closePath(); ctx.fill();
    }
  }
}
function drawOak(ctx, o, t) {
  shadow(ctx, o.x + 10, o.y + 5, 34 * o.s, 11 * o.s);
  ctx.fillStyle = '#71502f';
  ctx.fillRect(o.x - 5 * o.s, o.y - 26 * o.s, 10 * o.s, 28 * o.s);
  const sway = Math.sin(t * 0.9 + o.x * 0.01) * 2.2;
  const blobs = [[0, -58, 36], [-28, -42, 26], [28, -44, 27], [0, -34, 30]];
  const tones = o.hue > 0.82 ? ['#c97e35', '#dd9a45', '#e8b25c', '#d18a3d']
                             : ['#4d8a3f', '#5da34c', '#74bb5c', '#67ac52'];
  blobs.forEach(([dx, dy, r], i) => {
    ctx.fillStyle = tones[i];
    ctx.beginPath(); ctx.arc(o.x + (dx + sway) * o.s, o.y + dy * o.s, r * o.s, 0, TAU); ctx.fill();
  });
  ctx.fillStyle = 'rgba(255,255,220,0.35)';
  ctx.beginPath(); ctx.arc(o.x - 12 * o.s + sway, o.y - 66 * o.s, 13 * o.s, 0, TAU); ctx.fill();
}
function drawRock(ctx, r) {
  shadow(ctx, r.x + 5, r.y + 3, 20 * r.s, 7 * r.s);
  ctx.save(); ctx.translate(r.x, r.y); ctx.rotate(r.a);
  ctx.fillStyle = '#8d9299';
  ctx.beginPath();
  ctx.moveTo(-18 * r.s, 6 * r.s); ctx.lineTo(-10 * r.s, -13 * r.s);
  ctx.lineTo(7 * r.s, -17 * r.s); ctx.lineTo(19 * r.s, -2 * r.s);
  ctx.lineTo(14 * r.s, 8 * r.s); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#aeb4ba';
  ctx.beginPath();
  ctx.moveTo(-10 * r.s, -13 * r.s); ctx.lineTo(7 * r.s, -17 * r.s);
  ctx.lineTo(4 * r.s, -2 * r.s); ctx.lineTo(-6 * r.s, 0); ctx.closePath(); ctx.fill();
  ctx.restore();
}
function drawCactus(ctx, c) {
  shadow(ctx, c.x + 6, c.y + 3, 16 * c.s, 6 * c.s);
  ctx.fillStyle = '#4e8a5a';
  roundRect(ctx, c.x - 7 * c.s, c.y - 52 * c.s, 14 * c.s, 54 * c.s, 7 * c.s); ctx.fill();
  roundRect(ctx, c.x - 22 * c.s, c.y - 38 * c.s, 10 * c.s, 22 * c.s, 5 * c.s); ctx.fill();
  roundRect(ctx, c.x + 12 * c.s, c.y - 44 * c.s, 10 * c.s, 26 * c.s, 5 * c.s); ctx.fill();
  ctx.fillStyle = '#f2a7c3';
  ctx.beginPath(); ctx.arc(c.x, c.y - 54 * c.s, 5 * c.s, 0, TAU); ctx.fill();
}
function drawHouse(ctx, h, night = 0) {
  shadow(ctx, h.x + 10, h.y + h.h / 2, h.w * 0.62, 13);
  ctx.fillStyle = '#f3e6cf';
  roundRect(ctx, h.x - h.w / 2, h.y - h.h / 2, h.w, h.h, 5); ctx.fill();
  ctx.fillStyle = h.roof;
  ctx.beginPath();
  ctx.moveTo(h.x - h.w / 2 - 9, h.y - h.h / 2 + 4);
  ctx.lineTo(h.x, h.y - h.h / 2 - h.h * 0.62);
  ctx.lineTo(h.x + h.w / 2 + 9, h.y - h.h / 2 + 4);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.16)';
  ctx.beginPath();
  ctx.moveTo(h.x, h.y - h.h / 2 - h.h * 0.62);
  ctx.lineTo(h.x + h.w / 2 + 9, h.y - h.h / 2 + 4);
  ctx.lineTo(h.x, h.y - h.h / 2 + 4);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#7a5230';
  roundRect(ctx, h.x - 8, h.y + h.h / 2 - 30, 16, 30, 7); ctx.fill();
  // Windows wake with the dark: by day they mirror the sky, at dusk the
  // lit houses kindle first, and by full night every pane is warm —
  // with a soft spill of light on the wall around each one.
  const awake = Math.max(h.lit ? night : 0, Math.max(0, night - 0.35) / 0.65);
  if (awake > 0.03) {
    for (const wx of [h.x - h.w / 2 + 17, h.x + h.w / 2 - 17]) {
      const spill = ctx.createRadialGradient(wx, h.y + 1, 2, wx, h.y + 1, 34);
      spill.addColorStop(0, `rgba(255,205,92,${(0.42 * awake).toFixed(3)})`);
      spill.addColorStop(1, 'rgba(255,205,92,0)');
      ctx.fillStyle = spill;
      ctx.beginPath(); ctx.arc(wx, h.y + 1, 34, 0, TAU); ctx.fill();
    }
  }
  ctx.fillStyle = awake > 0.25 ? '#ffd65a' : h.lit && night > 0.1 ? '#f2c96b' : '#9fc6d4';
  roundRect(ctx, h.x - h.w / 2 + 10, h.y - 6, 14, 14, 3); ctx.fill();
  roundRect(ctx, h.x + h.w / 2 - 24, h.y - 6, 14, 14, 3); ctx.fill();
  if (awake > 0.25) {
    ctx.fillStyle = 'rgba(255,246,200,0.9)';
    roundRect(ctx, h.x - h.w / 2 + 13, h.y - 3, 8, 8, 2); ctx.fill();
    roundRect(ctx, h.x + h.w / 2 - 21, h.y - 3, 8, 8, 2); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(122,82,48,0.7)'; ctx.lineWidth = 2;
  ctx.strokeRect(h.x - h.w / 2 + 10, h.y - 6, 14, 14);
  ctx.strokeRect(h.x + h.w / 2 - 24, h.y - 6, 14, 14);
}

// ---- The big hand-built landmarks, each with its own silhouette. ----
export function drawLandmarks(ctx, cam, t, beaconLit) {
  const L = (id) => landmark(id);
  if (near(cam, L('lighthouse').x, L('lighthouse').y, 520)) drawLighthouse(ctx, L('lighthouse'), t, beaconLit);
  if (near(cam, L('windmill').x, L('windmill').y, 420)) drawWindmill(ctx, L('windmill'), t);
  if (near(cam, L('keep').x, L('keep').y, 520)) drawKeep(ctx, L('keep'), t);
  if (near(cam, L('bridge').x, L('bridge').y, 420)) drawBridge(ctx, L('bridge'));
  if (near(cam, L('stones').x, L('stones').y, 420)) drawStones(ctx, L('stones'), t);
  if (near(cam, L('harbour').x, L('harbour').y, 620)) drawHarbour(ctx, L('harbour'), t);
  if (near(cam, L('village').x, L('village').y, 460)) drawMarket(ctx, L('village'), t);
  if (near(cam, L('dunes').x, L('dunes').y, 520)) drawArches(ctx, L('dunes'));
  if (near(cam, L('snow').x, L('snow').y, 560)) drawFrostcap(ctx, L('snow'));
}

function drawLighthouse(ctx, l, t, lit) {
  shadow(ctx, l.x + 16, l.y + 8, 70, 18);
  ctx.fillStyle = '#8d9299';
  ctx.beginPath(); ctx.ellipse(l.x, l.y + 6, 86, 30, 0, 0, TAU); ctx.fill();
  for (let i = 0; i < 5; i++) {
    const w = 54 - i * 5, y = l.y - i * 46;
    ctx.fillStyle = i % 2 ? '#f6f1e6' : '#c8452c';
    ctx.beginPath();
    ctx.moveTo(l.x - w / 2, y); ctx.lineTo(l.x - (w - 5) / 2, y - 46);
    ctx.lineTo(l.x + (w - 5) / 2, y - 46); ctx.lineTo(l.x + w / 2, y);
    ctx.closePath(); ctx.fill();
  }
  const topY = l.y - 5 * 46;
  ctx.fillStyle = '#33414e';
  roundRect(ctx, l.x - 24, topY - 34, 48, 36, 6); ctx.fill();
  ctx.fillStyle = lit ? '#ffe98a' : '#7d8b96';
  ctx.beginPath(); ctx.arc(l.x, topY - 16, 13, 0, TAU); ctx.fill();
  ctx.fillStyle = '#c8452c';
  ctx.beginPath();
  ctx.moveTo(l.x - 30, topY - 32); ctx.lineTo(l.x, topY - 62); ctx.lineTo(l.x + 30, topY - 32);
  ctx.closePath(); ctx.fill();
  if (lit) {
    const a = t * 0.45;
    const g = ctx.createRadialGradient(l.x, topY - 16, 10, l.x, topY - 16, 460);
    g.addColorStop(0, 'rgba(255,233,138,0.55)');
    g.addColorStop(1, 'rgba(255,233,138,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(l.x, topY - 16);
    ctx.arc(l.x, topY - 16, 460, a - 0.16, a + 0.16);
    ctx.closePath(); ctx.fill();
  }
  label(ctx, l, -300);
}

function drawWindmill(ctx, l, t) {
  shadow(ctx, l.x + 14, l.y + 6, 62, 16);
  ctx.fillStyle = '#e8dcc2';
  ctx.beginPath();
  ctx.moveTo(l.x - 42, l.y); ctx.lineTo(l.x - 24, l.y - 170);
  ctx.lineTo(l.x + 24, l.y - 170); ctx.lineTo(l.x + 42, l.y);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#b5523c';
  ctx.beginPath();
  ctx.moveTo(l.x - 32, l.y - 168); ctx.lineTo(l.x, l.y - 216); ctx.lineTo(l.x + 32, l.y - 168);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#7a5230';
  roundRect(ctx, l.x - 11, l.y - 42, 22, 42, 9); ctx.fill();
  ctx.fillStyle = '#ffd65a';
  roundRect(ctx, l.x - 8, l.y - 120, 16, 16, 3); ctx.fill();
  ctx.save();
  ctx.translate(l.x, l.y - 178);
  ctx.rotate(t * 0.55);
  for (let i = 0; i < 4; i++) {
    ctx.rotate(Math.PI / 2);
    ctx.fillStyle = '#f6f1e6';
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(14, -34); ctx.lineTo(20, -118); ctx.lineTo(2, -118);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(122,82,48,0.6)'; ctx.lineWidth = 2.5; ctx.stroke();
  }
  ctx.fillStyle = '#7a5230';
  ctx.beginPath(); ctx.arc(0, 0, 11, 0, TAU); ctx.fill();
  ctx.restore();
  label(ctx, l, -320);
}

function drawKeep(ctx, l, t) {
  shadow(ctx, l.x + 20, l.y + 14, 150, 30);
  ctx.fillStyle = '#9aa38e';
  ctx.beginPath(); ctx.ellipse(l.x, l.y + 16, 185, 52, 0, 0, TAU); ctx.fill();
  const tower = (x, y, w, h) => {
    ctx.fillStyle = '#cfd4d8';
    roundRect(ctx, x - w / 2, y - h, w, h, 6); ctx.fill();
    ctx.fillStyle = '#aeb6bc';
    for (let i = 0; i < 4; i++) ctx.fillRect(x - w / 2 + i * (w / 4) + 2, y - h - 14, w / 4 - 5, 16);
    ctx.fillStyle = '#3f6d8e';
    ctx.beginPath();
    ctx.moveTo(x - w / 2 - 6, y - h - 12); ctx.lineTo(x, y - h - 58); ctx.lineTo(x + w / 2 + 6, y - h - 12);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd65a';
    roundRect(ctx, x - 6, y - h + 34, 12, 18, 5); ctx.fill();
  };
  ctx.fillStyle = '#c3c9ce';
  roundRect(ctx, l.x - 118, l.y - 108, 236, 108, 8); ctx.fill();
  ctx.fillStyle = '#aeb6bc';
  for (let i = 0; i < 8; i++) ctx.fillRect(l.x - 114 + i * 29, l.y - 124, 18, 18);
  tower(l.x - 118, l.y, 62, 178);
  tower(l.x + 118, l.y, 62, 196);
  tower(l.x, l.y - 30, 84, 262);
  ctx.strokeStyle = '#7a5230'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(l.x, l.y - 350); ctx.lineTo(l.x, l.y - 392); ctx.stroke();
  ctx.fillStyle = '#c8452c';
  ctx.beginPath();
  const wave = Math.sin(t * 3) * 5;
  ctx.moveTo(l.x, l.y - 392); ctx.lineTo(l.x + 52, l.y - 380 + wave); ctx.lineTo(l.x, l.y - 366);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#4a3a2a';
  roundRect(ctx, l.x - 24, l.y - 64, 48, 64, 20); ctx.fill();
  label(ctx, l, -430);
}

function drawBridge(ctx, l) {
  ctx.save();
  ctx.translate(l.x, l.y); ctx.rotate(-0.62);
  ctx.fillStyle = '#b9b0a0';
  roundRect(ctx, -170, -34, 340, 68, 10); ctx.fill();
  ctx.fillStyle = '#cfc6b4';
  roundRect(ctx, -170, -34, 340, 18, 9); ctx.fill();
  ctx.strokeStyle = 'rgba(90,80,60,0.45)'; ctx.lineWidth = 3;
  for (let x = -150; x <= 150; x += 30) {
    ctx.beginPath(); ctx.moveTo(x, -32); ctx.lineTo(x, 32); ctx.stroke();
  }
  ctx.fillStyle = '#8a7f6a';
  for (let x = -160; x <= 160; x += 40) {
    ctx.beginPath(); ctx.arc(x, -40, 9, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(x, 40, 9, 0, TAU); ctx.fill();
  }
  ctx.restore();
  label(ctx, l, -110);
}

function drawStones(ctx, l, t) {
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU;
    const x = l.x + Math.cos(a) * 130, y = l.y + Math.sin(a) * 84;
    const h = 74 + (i % 3) * 22;
    shadow(ctx, x + 8, y + 4, 26, 8);
    ctx.fillStyle = i % 2 ? '#9aa0a6' : '#868e96';
    ctx.beginPath();
    ctx.moveTo(x - 17, y); ctx.lineTo(x - 12, y - h); ctx.lineTo(x + 8, y - h - 10);
    ctx.lineTo(x + 17, y - h + 16); ctx.lineTo(x + 15, y);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,214,90,0.8)';
    ctx.beginPath(); ctx.arc(x, y - h * 0.55, 3.4 + Math.sin(t * 2 + i) * 1.2, 0, TAU); ctx.fill();
  }
  label(ctx, l, -170);
}

function drawHarbour(ctx, l, t) {
  // Dock planks reaching into the water, boats bobbing alongside.
  ctx.fillStyle = '#8a6540';
  ctx.save();
  ctx.translate(l.x - 150, l.y + 40); ctx.rotate(0.32);
  ctx.fillRect(-190, -13, 300, 26);
  ctx.strokeStyle = 'rgba(60,40,20,0.5)'; ctx.lineWidth = 3;
  for (let x = -180; x < 110; x += 26) {
    ctx.beginPath(); ctx.moveTo(x, -13); ctx.lineTo(x, 13); ctx.stroke();
  }
  ctx.restore();
  const boat = (x, y, hull, sail) => {
    const bob = Math.sin(t * 1.6 + x * 0.02) * 4;
    shadow(ctx, x, y + 16 + bob, 52, 11);
    ctx.fillStyle = hull;
    ctx.beginPath();
    ctx.moveTo(x - 54, y + bob); ctx.lineTo(x + 54, y + bob);
    ctx.lineTo(x + 36, y + 24 + bob); ctx.lineTo(x - 36, y + 24 + bob);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#6b4a2f'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(x, y + bob); ctx.lineTo(x, y - 86 + bob); ctx.stroke();
    ctx.fillStyle = sail;
    ctx.beginPath();
    ctx.moveTo(x + 4, y - 84 + bob); ctx.lineTo(x + 4, y - 8 + bob); ctx.lineTo(x + 44, y - 8 + bob);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.moveTo(x - 4, y - 78 + bob); ctx.lineTo(x - 4, y - 8 + bob); ctx.lineTo(x - 34, y - 8 + bob);
    ctx.closePath(); ctx.fill();
  };
  boat(l.x - 300, l.y + 130, '#b5523c', '#f6e8c8');
  boat(l.x - 250, l.y - 60, '#3f6d8e', '#f2d8a7');
  boat(l.x - 380, l.y + 300, '#5b8a5a', '#ffffff');
  // Crates and barrels on the quay.
  for (const [dx, dy] of [[-90, 90], [-58, 104], [-74, 62], [60, 120]]) {
    ctx.fillStyle = '#a97c4c';
    roundRect(ctx, l.x + dx, l.y + dy, 30, 30, 4); ctx.fill();
    ctx.strokeStyle = 'rgba(90,60,30,0.6)'; ctx.lineWidth = 2.5;
    ctx.strokeRect(l.x + dx + 3, l.y + dy + 3, 24, 24);
  }
  label(ctx, l, -250);
}

function drawMarket(ctx, l, t) {
  // The village well and striped market stalls around the square.
  shadow(ctx, l.x, l.y + 8, 46, 14);
  ctx.fillStyle = '#9aa0a6';
  ctx.beginPath(); ctx.ellipse(l.x, l.y, 40, 24, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#3f8fb5';
  ctx.beginPath(); ctx.ellipse(l.x, l.y - 3, 30, 16, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#b5523c';
  ctx.beginPath();
  ctx.moveTo(l.x - 44, l.y - 52); ctx.lineTo(l.x, l.y - 86); ctx.lineTo(l.x + 44, l.y - 52);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#6b4a2f'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(l.x - 34, l.y); ctx.lineTo(l.x - 34, l.y - 54); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(l.x + 34, l.y); ctx.lineTo(l.x + 34, l.y - 54); ctx.stroke();
  const stall = (x, y, c1) => {
    shadow(ctx, x, y + 26, 52, 12);
    ctx.fillStyle = '#a97c4c';
    roundRect(ctx, x - 46, y, 92, 30, 4); ctx.fill();
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = i % 2 ? '#f6f1e6' : c1;
      ctx.beginPath();
      ctx.moveTo(x - 52 + i * 18, y - 6);
      ctx.lineTo(x - 40 + i * 18, y - 40);
      ctx.lineTo(x - 22 + i * 18, y - 40);
      ctx.lineTo(x - 34 + i * 18, y - 6);
      ctx.closePath(); ctx.fill();
    }
    const goods = ['#e86a4a', '#f6d365', '#8fce62', '#c96f9a'];
    goods.forEach((c, i) => {
      ctx.fillStyle = c;
      ctx.beginPath(); ctx.arc(x - 30 + i * 20, y + 12, 8, 0, TAU); ctx.fill();
    });
  };
  stall(l.x - 150, l.y + 96, '#c8452c');
  stall(l.x + 150, l.y + 96, '#3f6d8e');
  stall(l.x + 165, l.y - 120, '#5b8a5a');
  // Bunting strung across the square, fluttering.
  ctx.strokeStyle = 'rgba(90,70,40,0.7)'; ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(l.x - 190, l.y - 130);
  ctx.quadraticCurveTo(l.x, l.y - 84, l.x + 190, l.y - 130);
  ctx.stroke();
  const flags = ['#e86a4a', '#f6d365', '#5da34c', '#4a90c2', '#c96f9a'];
  for (let i = 0; i < 13; i++) {
    const u = i / 12;
    const x = (1 - u) * (1 - u) * (l.x - 190) + 2 * (1 - u) * u * l.x + u * u * (l.x + 190);
    const y = (1 - u) * (1 - u) * (l.y - 130) + 2 * (1 - u) * u * (l.y - 84) + u * u * (l.y - 130);
    ctx.fillStyle = flags[i % flags.length];
    ctx.beginPath();
    ctx.moveTo(x - 9, y); ctx.lineTo(x + 9, y);
    ctx.lineTo(x + Math.sin(t * 4 + i) * 3, y + 20);
    ctx.closePath(); ctx.fill();
  }
  label(ctx, l, -300);
}

function drawArches(ctx, l) {
  const arch = (x, y, s) => {
    shadow(ctx, x + 12, y + 6, 90 * s, 16 * s);
    ctx.fillStyle = '#d9b878';
    roundRect(ctx, x - 84 * s, y - 130 * s, 34 * s, 130 * s, 10 * s); ctx.fill();
    roundRect(ctx, x + 50 * s, y - 130 * s, 34 * s, 130 * s, 10 * s); ctx.fill();
    roundRect(ctx, x - 96 * s, y - 168 * s, 192 * s, 44 * s, 12 * s); ctx.fill();
    ctx.fillStyle = 'rgba(160,120,60,0.5)';
    roundRect(ctx, x - 96 * s, y - 138 * s, 192 * s, 12 * s, 6 * s); ctx.fill();
  };
  arch(l.x, l.y, 1);
  arch(l.x - 330, l.y + 240, 0.62);
  // Dune ridges.
  ctx.strokeStyle = 'rgba(190,145,70,0.65)';
  ctx.lineWidth = 5;
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.arc(l.x - 260 + i * 110, l.y + 330 - (i % 2) * 60, 130, Math.PI * 1.08, Math.PI * 1.72);
    ctx.stroke();
  }
  label(ctx, l, -230);
}

function drawFrostcap(ctx, l) {
  const peak = (x, y, w, h) => {
    ctx.fillStyle = '#aebfc6';
    ctx.beginPath();
    ctx.moveTo(x - w / 2, y); ctx.lineTo(x, y - h); ctx.lineTo(x + w / 2, y);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(x - w * 0.2, y - h * 0.62); ctx.lineTo(x, y - h); ctx.lineTo(x + w * 0.2, y - h * 0.62);
    ctx.lineTo(x + w * 0.07, y - h * 0.52); ctx.lineTo(x - w * 0.05, y - h * 0.58);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(90,120,140,0.35)';
    ctx.beginPath();
    ctx.moveTo(x, y - h); ctx.lineTo(x + w / 2, y); ctx.lineTo(x + w * 0.08, y);
    ctx.closePath(); ctx.fill();
  };
  peak(l.x - 260, l.y + 130, 460, 330);
  peak(l.x + 40, l.y + 150, 560, 430);
  peak(l.x + 360, l.y + 130, 420, 300);
  label(ctx, l, -340);
}

export function label(ctx, l, dy) {
  ctx.save();
  ctx.font = '700 25px Georgia, serif';
  ctx.textAlign = 'center';
  const w = ctx.measureText(l.name).width + 34;
  ctx.fillStyle = 'rgba(16,34,43,0.72)';
  roundRect(ctx, l.x - w / 2, l.y + dy - 26, w, 38, 19); ctx.fill();
  ctx.strokeStyle = 'rgba(255,214,90,0.8)'; ctx.lineWidth = 2;
  roundRect(ctx, l.x - w / 2, l.y + dy - 26, w, 38, 19); ctx.stroke();
  ctx.fillStyle = '#fff6dd';
  ctx.fillText(l.name, l.x, l.y + dy + 2);
  ctx.restore();
}

export function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}
export function near(cam, x, y, pad) {
  return x > cam.x - pad && x < cam.x + cam.w + pad &&
         y > cam.y - pad && y < cam.y + cam.h + pad;
}
