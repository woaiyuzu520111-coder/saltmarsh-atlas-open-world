// The living layer: the hooded traveller you play, the villagers who wander
// their squares, the rideable road-cart, glowing shards and drifting weather.

import { roundRect } from './render-world.js';

const TAU = Math.PI * 2;

// One character painter for player and villagers alike: cloak, hood, satchel,
// swinging arms and a bob that sells the walking. `walk` is a phase in radians.
export function drawTraveller(ctx, who, t) {
  const bob = who.moving ? Math.abs(Math.sin(who.walk)) * 5 : Math.sin(t * 2 + who.x) * 1.2;
  const swing = who.moving ? Math.sin(who.walk) * 10 : 0;
  ctx.save();
  ctx.translate(who.x, who.y);
  ctx.fillStyle = 'rgba(24,44,30,0.32)';
  ctx.beginPath(); ctx.ellipse(3, 4, 22, 8, 0, 0, TAU); ctx.fill();
  ctx.scale(who.face < 0 ? -1 : 1, 1);
  // Boots stepping under the cloak hem.
  ctx.fillStyle = '#4a3421';
  roundRect(ctx, -13 + swing, -8 - bob * 0.4, 11, 9, 4); ctx.fill();
  roundRect(ctx, 3 - swing, -8 - bob * 0.4, 11, 9, 4); ctx.fill();
  // Cloak body, wider at the hem, with a darker fold down the back.
  ctx.fillStyle = who.cloak;
  ctx.beginPath();
  ctx.moveTo(-19, -4 - bob);
  ctx.quadraticCurveTo(-21, -44 - bob, -9, -56 - bob);
  ctx.lineTo(11, -56 - bob);
  ctx.quadraticCurveTo(21, -42 - bob, 19, -4 - bob);
  ctx.quadraticCurveTo(0, 3 - bob, -19, -4 - bob);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath();
  ctx.moveTo(-19, -4 - bob);
  ctx.quadraticCurveTo(-21, -44 - bob, -9, -56 - bob);
  ctx.lineTo(-2, -56 - bob);
  ctx.quadraticCurveTo(-8, -30 - bob, -6, -3 - bob);
  ctx.closePath(); ctx.fill();
  // Belt, satchel and a rolled map on the back.
  ctx.fillStyle = '#6b4a2f';
  ctx.fillRect(-15, -30 - bob, 31, 6);
  ctx.fillStyle = '#a97c4c';
  roundRect(ctx, 8, -27 - bob, 15, 17, 4); ctx.fill();
  ctx.fillStyle = '#f3e6cf';
  ctx.save();
  ctx.translate(-13, -52 - bob); ctx.rotate(0.7);
  roundRect(ctx, -4, -16, 8, 32, 4); ctx.fill();
  ctx.restore();
  // Arm reaching forward, holding the lantern out when it is the player.
  ctx.strokeStyle = who.cloak;
  ctx.lineWidth = 10; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(8, -48 - bob);
  ctx.lineTo(22 + swing * 0.5, -34 - bob);
  ctx.stroke();
  ctx.fillStyle = '#f0c297';
  ctx.beginPath(); ctx.arc(23 + swing * 0.5, -33 - bob, 5.5, 0, TAU); ctx.fill();
  // Hooded head: skin, hair fringe, one bright eye.
  ctx.fillStyle = who.cloak;
  ctx.beginPath(); ctx.arc(1, -66 - bob, 17, 0, TAU); ctx.fill();
  ctx.fillStyle = '#f6cfa5';
  ctx.beginPath(); ctx.arc(5, -64 - bob, 12.5, 0, TAU); ctx.fill();
  ctx.fillStyle = '#5a3d24';
  ctx.beginPath(); ctx.arc(3, -72 - bob, 11, Math.PI * 1.02, Math.PI * 1.95); ctx.fill();
  ctx.fillStyle = '#26313a';
  ctx.beginPath(); ctx.arc(11, -64 - bob, 2.4, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#b5714d'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(10, -57 - bob, 4, 0.15, Math.PI * 0.75); ctx.stroke();
  // Scarf tail fluttering behind.
  ctx.fillStyle = who.scarf || '#e8b13a';
  ctx.beginPath();
  const flut = Math.sin(t * 5 + who.x * 0.02) * 4;
  ctx.moveTo(-8, -56 - bob);
  ctx.quadraticCurveTo(-30, -50 - bob + flut, -38, -36 - bob + flut);
  ctx.quadraticCurveTo(-24, -38 - bob, -10, -46 - bob);
  ctx.closePath(); ctx.fill();
  ctx.restore();

  if (who.lantern) drawLantern(ctx, who, t, bob, swing);
  if (who.name) {
    ctx.save();
    ctx.font = '700 17px Georgia, serif';
    ctx.textAlign = 'center';
    const w = ctx.measureText(who.name).width + 20;
    ctx.fillStyle = 'rgba(16,34,43,0.66)';
    roundRect(ctx, who.x - w / 2, who.y - 116 - bob, w, 26, 13); ctx.fill();
    ctx.fillStyle = '#fff6dd';
    ctx.fillText(who.name, who.x, who.y - 97 - bob);
    ctx.restore();
  }
}

function drawLantern(ctx, who, t, bob, swing) {
  const x = who.x + who.face * (30 + swing * 0.5);
  const y = who.y - 22 - bob + Math.sin(t * 3.2) * 2.5;
  const glow = ctx.createRadialGradient(x, y, 4, x, y, 120);
  glow.addColorStop(0, 'rgba(255,214,90,0.5)');
  glow.addColorStop(1, 'rgba(255,214,90,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(x, y, 120, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#4a3421'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(x, y - 12, 7, Math.PI, TAU); ctx.stroke();
  ctx.fillStyle = '#33414e';
  roundRect(ctx, x - 9, y - 12, 18, 24, 4); ctx.fill();
  ctx.fillStyle = '#ffe98a';
  roundRect(ctx, x - 5.5, y - 8, 11, 16, 3); ctx.fill();
  ctx.fillStyle = '#fffbe8';
  ctx.beginPath(); ctx.arc(x, y, 3.6, 0, TAU); ctx.fill();
}

// The road-cart: two big spoked wheels, a canvas hood, crates and a lantern
// on a pole. Parked by the village well until you climb aboard with E.
export function drawCart(ctx, cart, t, rider) {
  ctx.save();
  ctx.translate(cart.x, cart.y);
  ctx.fillStyle = 'rgba(24,44,30,0.32)';
  ctx.beginPath(); ctx.ellipse(4, 12, 74, 17, 0, 0, TAU); ctx.fill();
  ctx.scale(cart.face < 0 ? -1 : 1, 1);
  const bounce = cart.moving ? Math.sin(t * 14) * 2.2 : 0;
  ctx.translate(0, bounce);
  // Shafts and the patient pony.
  ctx.strokeStyle = '#7a5230'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(38, -26); ctx.lineTo(96, -34); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(38, -12); ctx.lineTo(96, -22); ctx.stroke();
  drawPony(ctx, 128, -6, t, cart.moving);
  // Cart bed and rails.
  ctx.fillStyle = '#8a6540';
  roundRect(ctx, -62, -44, 112, 34, 6); ctx.fill();
  ctx.fillStyle = '#a97c4c';
  roundRect(ctx, -62, -44, 112, 11, 5); ctx.fill();
  ctx.strokeStyle = 'rgba(70,45,20,0.55)'; ctx.lineWidth = 3;
  for (let x = -48; x <= 40; x += 22) {
    ctx.beginPath(); ctx.moveTo(x, -42); ctx.lineTo(x, -12); ctx.stroke();
  }
  // Canvas hood arched over the back half.
  ctx.fillStyle = '#e8dcc2';
  ctx.beginPath();
  ctx.moveTo(-64, -42);
  ctx.quadraticCurveTo(-58, -104, -6, -106);
  ctx.quadraticCurveTo(22, -104, 24, -42);
  ctx.lineTo(6, -42);
  ctx.quadraticCurveTo(4, -88, -8, -88);
  ctx.quadraticCurveTo(-42, -88, -46, -42);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(160,130,80,0.35)';
  ctx.beginPath();
  ctx.moveTo(-64, -42);
  ctx.quadraticCurveTo(-58, -104, -6, -106);
  ctx.lineTo(-6, -88);
  ctx.quadraticCurveTo(-42, -88, -46, -42);
  ctx.closePath(); ctx.fill();
  // Crates, a barrel and the driver's bench.
  ctx.fillStyle = '#b5854f';
  roundRect(ctx, -40, -66, 30, 26, 4); ctx.fill();
  ctx.strokeStyle = 'rgba(90,60,30,0.6)'; ctx.lineWidth = 2.5;
  ctx.strokeRect(-37, -63, 24, 20);
  ctx.fillStyle = '#7d5a36';
  roundRect(ctx, 26, -58, 34, 12, 5); ctx.fill();
  // Wheels with spokes that turn as it rolls.
  for (const wx of [-38, 34]) {
    ctx.save();
    ctx.translate(wx, -4);
    ctx.strokeStyle = '#5f4023'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.arc(0, 0, 25, 0, TAU); ctx.stroke();
    ctx.lineWidth = 4;
    for (let i = 0; i < 6; i++) {
      const a = cart.wheel + (i / 6) * TAU;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * 23, Math.sin(a) * 23);
      ctx.stroke();
    }
    ctx.fillStyle = '#c9a35c';
    ctx.beginPath(); ctx.arc(0, 0, 7, 0, TAU); ctx.fill();
    ctx.restore();
  }
  // Lantern pole at the front corner.
  ctx.strokeStyle = '#4a3421'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(48, -44); ctx.lineTo(54, -96); ctx.stroke();
  const glow = ctx.createRadialGradient(56, -88, 3, 56, -88, 76);
  glow.addColorStop(0, 'rgba(255,214,90,0.55)');
  glow.addColorStop(1, 'rgba(255,214,90,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(56, -88, 76, 0, TAU); ctx.fill();
  ctx.fillStyle = '#ffe98a';
  roundRect(ctx, 49, -97, 14, 18, 4); ctx.fill();
  ctx.restore();
  if (rider) {
    drawTraveller(ctx, { ...rider, x: cart.x + cart.face * 34, y: cart.y - 46,
                         moving: false, walk: 0, lantern: false }, t);
  }
}

function drawPony(ctx, x, y, t, moving) {
  const trot = moving ? Math.sin(t * 11) * 9 : 0;
  ctx.fillStyle = '#8a5a3b';
  // Legs first, then the barrel body.
  ctx.strokeStyle = '#7a4e32'; ctx.lineWidth = 9; ctx.lineCap = 'round';
  for (const [lx, ph] of [[-26, 0], [-14, Math.PI], [24, Math.PI], [36, 0]]) {
    ctx.beginPath();
    ctx.moveTo(x + lx, y - 26);
    ctx.lineTo(x + lx + Math.sin(t * 11 + ph) * (moving ? 12 : 0), y + 4);
    ctx.stroke();
  }
  ctx.beginPath(); ctx.ellipse(x, y - 44, 48, 27, 0, 0, TAU); ctx.fill();
  // Neck and head reaching forward.
  ctx.save();
  ctx.translate(x + 42, y - 58);
  ctx.rotate(0.5 + (moving ? Math.sin(t * 11) * 0.05 : 0));
  roundRect(ctx, -12, -34, 24, 52, 11); ctx.fill();
  ctx.beginPath(); ctx.ellipse(16, -34, 24, 13, 0.35, 0, TAU); ctx.fill();
  ctx.fillStyle = '#5f4023';
  ctx.beginPath();
  ctx.moveTo(-8, -40); ctx.lineTo(-2, -58); ctx.lineTo(5, -40);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#26313a';
  ctx.beginPath(); ctx.arc(18, -38, 3, 0, TAU); ctx.fill();
  ctx.fillStyle = '#4a3421';
  ctx.beginPath(); ctx.arc(34, -27, 3.4, 0, TAU); ctx.fill();
  ctx.restore();
  // Mane and tail in dark chestnut.
  ctx.fillStyle = '#4a3421';
  ctx.beginPath();
  ctx.moveTo(x + 26, y - 92);
  ctx.quadraticCurveTo(x + 8, y - 60, x + 20, y - 34);
  ctx.quadraticCurveTo(x + 34, y - 58, x + 40, y - 84);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  const swish = Math.sin(t * 2.6) * 7;
  ctx.moveTo(x - 46, y - 58);
  ctx.quadraticCurveTo(x - 66 + swish, y - 30, x - 58 + swish, y + 2);
  ctx.quadraticCurveTo(x - 44, y - 24, x - 38, y - 46);
  ctx.closePath(); ctx.fill();
  // Saddle blanket in harbour teal.
  ctx.fillStyle = '#2a7d9c';
  roundRect(ctx, x - 22, y - 72, 44, 26, 6); ctx.fill();
  ctx.fillStyle = '#ffd65a';
  ctx.fillRect(x - 22, y - 52, 44, 5);
  void trot;
}

// A fallen shard of the Beacon's lamp: a floating crystal that sings light.
export function drawShard(ctx, s, t, i) {
  const y = s.y - 26 + Math.sin(t * 2 + i * 1.7) * 7;
  const glow = ctx.createRadialGradient(s.x, y, 2, s.x, y, 74);
  glow.addColorStop(0, 'rgba(255,224,120,0.65)');
  glow.addColorStop(1, 'rgba(255,224,120,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(s.x, y, 74, 0, TAU); ctx.fill();
  ctx.save();
  ctx.translate(s.x, y);
  ctx.rotate(Math.sin(t * 1.4 + i) * 0.24);
  ctx.fillStyle = '#ffd65a';
  ctx.beginPath();
  ctx.moveTo(0, -24); ctx.lineTo(13, -4); ctx.lineTo(7, 22);
  ctx.lineTo(-7, 22); ctx.lineTo(-13, -4);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath();
  ctx.moveTo(0, -24); ctx.lineTo(7, -2); ctx.lineTo(0, 18); ctx.lineTo(-7, -2);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.fillStyle = 'rgba(24,44,30,0.3)';
  ctx.beginPath(); ctx.ellipse(s.x, s.y + 4, 17, 6, 0, 0, TAU); ctx.fill();
}

// Gulls over the harbour by day; after dusk they roost and the fireflies
// take over — more of them than before, each with a breathing halo so the
// night meadows genuinely sparkle through the dark wash.
export function drawAmbient(ctx, cam, t, dusk) {
  ctx.strokeStyle = `rgba(255,255,255,${(0.9 * (1 - dusk * 0.85)).toFixed(3)})`;
  ctx.lineWidth = 2.6; ctx.lineCap = 'round';
  for (let i = 0; i < 9; i++) {
    const gx = cam.x + ((i * 419 + t * (26 + i * 3)) % (cam.w + 240)) - 120;
    const gy = cam.y + 70 + (i % 4) * 46 + Math.sin(t * 1.3 + i * 2) * 14;
    const flap = Math.sin(t * 7 + i * 1.9) * 6;
    ctx.beginPath();
    ctx.moveTo(gx - 13, gy + flap);
    ctx.quadraticCurveTo(gx - 4, gy - 5, gx, gy);
    ctx.quadraticCurveTo(gx + 4, gy - 5, gx + 13, gy + flap);
    ctx.stroke();
  }
  for (let i = 0; i < 56; i++) {
    const lx = cam.x + ((i * 271 + t * 34) % (cam.w + 80)) - 40;
    const ly = cam.y + ((i * 167 + t * 21) % (cam.h + 80)) - 40;
    if (dusk > 0.4) {
      const tw = 0.35 + 0.65 * Math.abs(Math.sin(t * 2.2 + i * 2.4));
      const fy = ly + Math.sin(t * 1.3 + i) * 11;
      const halo = ctx.createRadialGradient(lx, fy, 1, lx, fy, 15);
      halo.addColorStop(0, `rgba(255,232,140,${(0.55 * tw * dusk).toFixed(3)})`);
      halo.addColorStop(1, 'rgba(255,232,140,0)');
      ctx.fillStyle = halo;
      ctx.beginPath(); ctx.arc(lx, fy, 15, 0, TAU); ctx.fill();
      ctx.fillStyle = `rgba(255,244,190,${Math.min(1, tw * dusk + 0.2).toFixed(3)})`;
      ctx.beginPath(); ctx.arc(lx, fy, 2.6, 0, TAU); ctx.fill();
    } else if (i < 34) {
      ctx.fillStyle = i % 3 ? 'rgba(255,246,200,0.5)' : 'rgba(140,200,110,0.55)';
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(t * 1.8 + i);
      ctx.beginPath(); ctx.ellipse(0, 0, 5.5, 2.8, 0, 0, TAU); ctx.fill();
      ctx.restore();
    }
  }
}

// Soft clouds and their shadows sliding over the island. When a rain
// front is in, the same clouds go slate-grey and heavy (`gloom` 0..1).
export function drawClouds(ctx, cam, t, gloom = 0) {
  for (let i = 0; i < 7; i++) {
    const span = cam.w + 900;
    const x = cam.x - 450 + ((i * 613 + t * 17) % span);
    const y = cam.y + ((i * 229) % Math.max(1, cam.h)) - 60;
    ctx.fillStyle = `rgba(30,60,50,${(0.08 + gloom * 0.1).toFixed(3)})`;
    cloudPuffs(ctx, x + 70, y + 120, 1.15);
    const tone = Math.round(255 - gloom * 150);
    ctx.fillStyle = `rgba(${tone},${tone + 4},${tone + 10},${(0.2 + gloom * 0.3).toFixed(3)})`;
    cloudPuffs(ctx, x, y, 1 + gloom * 0.25);
  }
}
function cloudPuffs(ctx, x, y, s) {
  ctx.beginPath();
  ctx.ellipse(x, y, 120 * s, 34 * s, 0, 0, TAU);
  ctx.ellipse(x - 70 * s, y + 8 * s, 76 * s, 26 * s, 0, 0, TAU);
  ctx.ellipse(x + 78 * s, y + 6 * s, 84 * s, 28 * s, 0, 0, TAU);
  ctx.ellipse(x + 6 * s, y - 22 * s, 72 * s, 30 * s, 0, 0, TAU);
  ctx.fill();
}
